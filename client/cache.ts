import type { State, Submission } from '../shared/model'
import { grade, type Draft } from '../shared/journey'
import { api } from './core'
type Saved = { s: State; queue: Submission[] }
let opened: Promise<IDBDatabase>
function database() {
  if (!opened)
    opened = new Promise((resolve, reject) => {
      const request = indexedDB.open('piplo-download', 1)
      request.onupgradeneeded = () => request.result.createObjectStore('vault')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  return opened
}
async function vault(key: string, data?: any): Promise<any> {
  const db = await database()
  return new Promise((resolve, reject) => {
    const tr = db.transaction(
        'vault',
        data === undefined ? 'readonly' : 'readwrite',
      ),
      st = tr.objectStore('vault')
    const op =
      data === undefined
        ? st.get(key)
        : data === null
          ? st.delete(key)
          : st.put(data, key)
    tr.oncomplete = () => resolve(op.result)
    tr.onabort = () => reject(tr.error)
  })
}
export async function forget() {
  localStorage.removeItem('reminded')
  sessionStorage.removeItem('writing')
  sessionStorage.removeItem('writingLevel')
  if (window.indexedDB) {
    const db = await database()
    await new Promise<void>((ok, fail) => {
      const t = db.transaction('vault', 'readwrite')
      t.objectStore('vault').clear()
      t.oncomplete = () => ok()
      t.onabort = () => fail(t.error)
    })
  }
}
async function write(value: Saved) {
  const key =
    (await vault('key')) ||
    (await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ]))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const bytes = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(JSON.stringify(value)),
  )
  await vault('key', key)
  await vault('data', { iv, bytes })
}
async function read(): Promise<Saved | undefined> {
  if (!window.indexedDB) return
  const d = await vault('data')
  if (!d) return
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: d.iv },
    await vault('key'),
    d.bytes,
  )
  const saved = JSON.parse(new TextDecoder().decode(plain))
  saved.s.audio ??= {}
  return saved
}
export async function download(
  s: State,
  progress?: (current: number, total: number) => void,
) {
  if (
    s.plan === 'free' ||
    !s.subscription ||
    Date.parse(s.subscription.expires) <= Date.now()
  )
    throw Error('An active paid test membership is required.')
  const old = await read()
  if (old?.queue.length) throw Error('Sync completed lessons first.')
  await forget()
  await write({
    s: {
      ...s,
      role: undefined,
      email: null,
      verified: false,
      profile: { ...s.profile, name: 'Offline learner' },
      ai: false,
      notices: [],
      payments: [],
      league: [],
    },
    queue: [],
  })
  const ids = [
    ...new Set(
      Object.values(s.audio || {})
        .flat()
        .map((x) => x.id),
    ),
  ]
  const key = await vault('key')
  for (let i = 0; i < ids.length; i += 8) {
    const block = ids.slice(i, i + 8)
    const result = await api('listen', { ids: block })
    for (const id of block) {
      const iv = crypto.getRandomValues(new Uint8Array(12))
      const bytes = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        new TextEncoder().encode(result[id]),
      )
      await vault('clip:' + id, { iv, bytes })
    }
    progress?.(i + block.length, ids.length)
  }
  await vault('clipCount', ids.length)
}
export async function cachedAudio(id: string) {
  if (!window.indexedDB) return
  const d = await vault('clip:' + id)
  if (!d) return
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: d.iv },
    await vault('key'),
    d.bytes,
  )
  return new TextDecoder().decode(data)
}
export async function status() {
  const v = await read()
  return (
    v && {
      title: v.s.profile.course,
      queued: v.queue.length,
      clips: (await vault('clipCount')) || 0,
    }
  )
}
export async function fallback() {
  const d = await read()
  if (!d?.s.subscription || Date.parse(d.s.subscription.expires) <= Date.now())
    throw Error('Connect to Piplo or renew a downloaded course to continue.')
  return { ...d.s, audio: d.s.audio || {} }
}
let pending = Promise.resolve()
export function savePosition(draft: Draft, s: State, offline: boolean) {
  const send = async () => {
    if (!offline)
      try {
        const r = await api('checkpoint', draft)
        if (r.stale)
          throw Error('Newer progress is available. Reload to continue.')
        return
      } catch (e) {
        if (!(e instanceof TypeError)) throw e
      }
    const d = await read()
    if (
      !d ||
      d.s.profile.user_id !== s.profile.user_id ||
      d.s.profile.course !== s.profile.course ||
      !d.s.subscription ||
      Date.parse(d.s.subscription.expires) <= Date.now()
    )
      throw Error('Reconnect to save this lesson.')
    d.s.drafts = [
      draft,
      ...(d.s.drafts || []).filter((x) => x.lesson !== draft.lesson),
    ]
    await write(d)
  }
  const job = pending.then(send)
  pending = job.catch(() => {})
  return job
}
export async function sync(s: State) {
  await pending
  const d = await read()
  if (!d) return false
  if (d.s.profile.user_id !== s.profile.user_id) {
    if (d.queue.length)
      throw Error(
        'Sign back into the original account to sync downloaded lessons.',
      )
    await forget()
    return false
  }
  let changed = false
  for (const b of [...d.queue]) {
    try {
      await api('finish', b)
    } catch (e: any) {
      if ([409, 403].includes(e.status))
        throw Error(
          'A saved lesson changed or access expired. Restore access or remove the download in Settings.',
        )
      throw e
    }
    changed = true
    d.queue.shift()
    await write(d)
  }
  if (s.plan !== 'free' && s.profile.course === d.s.profile.course) {
    for (const draft of d.s.drafts || []) {
      const previous = s.drafts?.find((x) => x.lesson === draft.lesson)
      if (
        s.runs.some((x) => x.id === draft.id) ||
        !s.lessons.some(
          (l) =>
            l.id === draft.lesson && !l.locked && l.version === draft.version,
        )
      )
        continue
      if (
        !previous ||
        (previous.id === draft.id && draft.revision > previous.revision)
      ) {
        await api('checkpoint', draft)
        changed = true
      }
    }
    if (!changed) {
      d.s.drafts = s.drafts
      await write(d)
    }
  }
  if (s.plan === 'free') await forget()
  return changed
}
export async function sendRun(b: Submission, s: State) {
  await pending
  try {
    return await api('finish', b)
  } catch (e: any) {
    if (!(e instanceof TypeError)) throw e
    const d = await read(),
      l = d?.s.lessons.find(
        (l) => l.id === b.lesson && l.version === b.version && !l.locked,
      )
    if (
      !d ||
      !l ||
      s.profile.user_id !== d.s.profile.user_id ||
      !d.s.subscription ||
      Date.parse(d.s.subscription.expires) <= Date.now()
    )
      throw Error('Reconnect to save this lesson.')
    if (!d.queue.some((x) => x.id === b.id)) d.queue.push(b)
    if (b.kind === 'lesson') {
      l.done = true
      d.s.drafts = d.s.drafts?.filter((x) => x.lesson !== b.lesson)
    }
    await write(d)
    return {
      queued: true,
      total: b.answers.length,
      score: b.answers.filter((a) => {
        const e = (
          b.kind === 'assessment'
            ? d.s.lessons.flatMap((x) => x.questions)
            : l.questions
        ).find((x) => x.id === a.id)!
        return grade(
          b.kind === 'speech' ? { ...e, accept: [e.target] } : e,
          a.value,
        ).ok
      }).length,
    }
  }
}
