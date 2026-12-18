import { wordsIn } from '../shared/tokens.ts'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import {
  readdir,
  mkdir,
  readFile,
  writeFile,
  rename,
  stat,
} from 'node:fs/promises'
import { z } from 'zod'
import { tx, production, type Q } from './db.ts'
import { requireThat, visible, type User } from './core.ts'
import { planFor, join } from './learn.ts'
export const cast: Record<string, string[]> = {
  'es-ES': ['Elvira', 'Alvaro', 'Abril', 'Dario'],
  'de-DE': ['Katja', 'Conrad', 'Amala', 'Bernd'],
  'fr-FR': ['Denise', 'Henri', 'Brigitte', 'Alain'],
  'it-IT': ['Elsa', 'Diego', 'Isabella', 'Gianni'],
}
export const stock = ['F1', 'M1', 'F2', 'M2']
export type Engine = {
  id: string
  voice: (locale: string, slot: number) => string
  micros: number
  render: (phrase: string, locale: string, voice: string) => Promise<Buffer>
}
export const local: Engine = {
  id: 'supertonic3-v1',
  micros: 0,
  voice: (_, i) => stock[i],
  async render(phrase, locale, voice) {
    const path = '../speech-tools/render.mjs'
    return (await import(path)).render(phrase, locale, voice)
  },
}
export const azure: Engine = {
  id: 'azure-mp3-v1',
  micros: Number(process.env.SPEECH_MICROS_PER_CHARACTER),
  voice: (locale, slot) => locale + '-' + cast[locale][slot] + 'Neural',
  async render(text, locale, voice) {
    const secret = process.env.AZURE_SPEECH_KEY,
      region = process.env.AZURE_SPEECH_REGION
    requireThat(
      secret &&
        region &&
        /^[a-z0-9]+$/.test(region) &&
        process.env.SPEECH_BILLING_APPROVED === 'yes',
      'Owner approval and Azure configuration required',
    )
    const clean = text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
    const r = await fetch(
      'https://' + region + '.tts.speech.microsoft.com/cognitiveservices/v1',
      {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': secret,
          'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
          'Content-Type': 'application/ssml+xml',
          'User-Agent': 'PiploCourseWorker',
        },
        body:
          '<speak version="1.0" xml:lang="' +
          locale +
          '"><voice name="' +
          voice +
          '">' +
          clean +
          '</voice></speak>',
        signal: AbortSignal.timeout(25000),
      },
    )
    if (!r.ok) throw Error('Speech provider HTTP ' + r.status)
    return Buffer.from(await r.arrayBuffer())
  },
}
export function fingerprint(
  engine: Engine,
  locale: string,
  slot: number,
  text: string,
) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        engine.id,
        locale,
        engine.voice(locale, slot),
        text.normalize('NFC').trim(),
      ]),
    )
    .digest('hex')
}
const folder = () => process.env.SPEECH_FOLDER || '.data-voices'
function object(key: string) {
  requireThat(/^[a-f0-9]{64}\.mp3$/.test(key))
  const base = process.env.AUDIO_PRIVATE_CONTAINER_SAS
  if (!base) {
    requireThat(!production, 'Private container required')
    return
  }
  const url = new URL(base)
  requireThat(
    url.protocol === 'https:' &&
      url.hostname.endsWith('.blob.core.windows.net') &&
      url.searchParams.has('sig'),
  )
  url.pathname = url.pathname.replace(/\/$/, '') + '/' + key
  return url
}
export async function saveAudio(key: string, data: Buffer) {
  const url = object(key)
  if (url) {
    const r = await fetch(url, {
      method: 'PUT',
      body: new Uint8Array(data),
      redirect: 'error',
      headers: { 'x-ms-blob-type': 'BlockBlob', 'Content-Type': 'audio/mpeg' },
      signal: AbortSignal.timeout(30000),
    })
    if (!r.ok) throw Error('Storage HTTP ' + r.status)
  } else {
    await mkdir(folder(), { recursive: true })
    const name = folder() + '/' + key
    await writeFile(name + '.tmp', data, { mode: 0o600 })
    await rename(name + '.tmp', name)
  }
}
export async function fetchAudio(key: string) {
  const url = object(key)
  if (!url) return readFile(folder() + '/' + key)
  const r = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  if (!r.ok) throw Error('Private audio unavailable')
  return Buffer.from(await r.arrayBuffer())
}
export async function listen(b: any, u: User) {
  const ids = z
    .array(z.string().regex(/^[a-f0-9]{64}$/))
    .min(1)
    .max(8)
    .parse(b.ids)
  const files = await tx(async (q) => {
    const plan = await planFor(q, u.id)
    return q(
      'select distinct v.fingerprint,v.object_key ' +
        join +
        "join enrollments en on en.course=c.id join lesson_audio a on a.lesson=l.id join voice_assets v on v.fingerprint=a.fingerprint where v.state='ready' and v.locale=coalesce(c.accent,lang.locale) and v.fingerprint=any($1::text[]) and ($2 or not coalesce(l.paid_override,un.paid)) and " +
        visible,
      [ids, plan !== 'free'],
    )
  }, u.id)
  requireThat(
    files.length === new Set(ids).size,
    'Audio unavailable for this account.',
  )
  return Object.fromEntries(
    await Promise.all(
      files.map(async (f) => [
        f.fingerprint,
        (await fetchAudio(f.object_key)).toString('base64'),
      ]),
    ),
  )
}
export type Clip = {
  phrase: string
  locale: string
  slot: number
  lessons: string[]
  id: string
}
export async function manifest(
  q: Q,
  engine: Engine,
  draft: boolean,
  includeWords = false,
) {
  const rows = await q(
    'select l.id,l.position,l.body,coalesce(c.accent,lang.locale) locale,lv.cefr,un.position unit_no,se.position section_no ' +
      join +
      "where (c.status='published' or ($1 and c.preview and c.status='draft')) and lang.active order by coalesce(l.paid_override,un.paid),l.position,un.position,se.position,lv.cefr,c.id",
    [draft && !production],
  )
  const map = new Map<string, Clip>()
  for (const row of rows) {
    if (!Object.hasOwn(cast, row.locale)) continue
    for (const [i, [text]] of row.body.words.entries()) {
      const phrase = text.trim()
      if (!phrase) continue
      const slot = (i % 2) + (row.unit_no % 2 === 0 ? 2 : 0)
      const id = fingerprint(engine, row.locale, slot, phrase)
      const clip: Clip = map.get(id) || {
        id,
        locale: row.locale,
        phrase,
        slot,
        lessons: [],
      }
      if (!clip.lessons.includes(row.id)) clip.lessons.push(row.id)
      map.set(id, clip)
    }
  }
  if (includeWords) {
    const words = new Map<string, Clip>()
    for (const row of rows) {
      if (!Object.hasOwn(cast, row.locale)) continue
      const tokens = new Set<string>([
        ...row.body.words.flatMap(([t]: string[]) => wordsIn(t)),
        ...wordsIn(row.body.context || ''),
      ])
      for (const phrase of tokens) {
        const id = fingerprint(engine, row.locale, 0, phrase)
        const clip: Clip = words.get(id) || {
          id,
          locale: row.locale,
          phrase,
          slot: 0,
          lessons: [],
        }
        clip.lessons.push(row.id)
        words.set(id, clip)
      }
    }
    for (const c of words.values()) map.set(c.id, c)
  }
  return [...map.values()]
}
export async function register(q: Q, e: Engine, clip: Clip, size: number) {
  const { id, locale, phrase, slot, lessons } = clip
  await q(
    "insert into voice_assets(fingerprint,locale,voice,engine,chars,estimated_micros,state,object_key,bytes) values($1,$2,$3,$4,$5,0,'ready',$6,$7) on conflict(fingerprint) do update set state='ready',bytes=$7",
    [id, locale, e.voice(locale, slot), e.id, phrase.length, id + '.mp3', size],
  )
  await q(
    'insert into lesson_audio(lesson,fingerprint,phrase,slot) select unnest($1::text[]),$2,$3,$4 on conflict (lesson,phrase,slot) do update set fingerprint=$2',
    [lessons, id, phrase, slot],
  )
}
// Local previews can be built in a separate disposable DB. Only associate files matching exact current text.
export async function indexLocal() {
  if (
    production ||
    process.env.AUDIO_PRIVATE_CONTAINER_SAS ||
    !existsSync(folder()) ||
    process.env.NODE_ENV === 'test'
  )
    return
  await tx(async (q) => {
    const known = new Map(
      (
        await q(
          'select fingerprint,count(*)::int n from lesson_audio group by fingerprint',
        )
      ).map((x) => [x.fingerprint, x.n]),
    )
    const files = new Set(await readdir(folder()))
    for (const clip of await manifest(q, local, true, true)) {
      if (!files.has(clip.id + '.mp3')) continue
      if (known.get(clip.id) === clip.lessons.length) continue
      const size = await stat(folder() + '/' + clip.id + '.mp3')
        .then((s) => s.size)
        .catch(() => 0)
      if (size > 500) await register(q, local, clip, size)
    }
  })
}
export async function renderBatch(
  engine: Engine,
  limit: number,
  drafts = false,
  filter = (clip: Clip) => true,
  wordsOnly = false,
) {
  if (
    !Number.isSafeInteger(engine.micros) ||
    engine.micros < 0 ||
    (engine === azure && engine.micros === 0)
  )
    throw Error(
      'Configure a positive integer cost per character for cloud speech',
    )
  if (engine === azure) {
    requireThat(
      !drafts &&
        process.env.SPEECH_BILLING_APPROVED === 'yes' &&
        process.env.AZURE_SPEECH_KEY &&
        /^[a-z0-9]+$/.test(process.env.AZURE_SPEECH_REGION || ''),
      'Owner approval and Azure configuration required',
    )
    requireThat(
      object('0'.repeat(64) + '.mp3'),
      'Configure private cloud storage before generating paid audio.',
    )
  }
  let clips = (await tx((q) => manifest(q, engine, drafts, wordsOnly))).filter(
    filter,
  )
  if (wordsOnly) {
    const ranked = new Map<string, Clip[]>()
    for (const c of clips)
      if (c.slot === 0 && wordsIn(c.phrase)[0] === c.phrase) {
        if (!ranked.has(c.locale)) ranked.set(c.locale, [])
        ranked.get(c.locale)!.push(c)
      }
    const groups = [...ranked.values()].map((g) =>
      g.sort((a, b) => b.lessons.length - a.lessons.length),
    )
    clips = Array.from(
      { length: Math.max(0, ...groups.map((g) => g.length)) },
      (_, i) => groups.flatMap((g) => (g[i] ? [g[i]] : [])),
    ).flat()
  }
  let made = 0,
    skipped = 0,
    failed = 0
  for (const clip of clips) {
    const { id, phrase, locale, slot } = clip,
      key = id + '.mp3'
    const task = await tx(async (q) => {
      const [{ value: budget }] = await q(
        "select value from settings where key='audio' for update",
      )
      const [old] = await q(
        'select state,bytes from voice_assets where fingerprint=$1',
        [id],
      )
      if (
        !old &&
        !production &&
        !engine.micros &&
        engine === local &&
        !process.env.AUDIO_PRIVATE_CONTAINER_SAS &&
        existsSync(folder() + '/' + key)
      ) {
        await register(q, engine, clip, (await stat(folder() + '/' + key)).size)
        return 'cached'
      }
      if (
        old?.state === 'ready' &&
        (process.env.AUDIO_PRIVATE_CONTAINER_SAS ||
          existsSync(folder() + '/' + key))
      ) {
        await register(q, engine, clip, old.bytes)
        return 'cached'
      }
      if (old?.state === 'rendering' || (old && engine.micros > 0))
        return 'held'
      const [usage] = await q(
        'select coalesce(sum(chars),0)::int chars,coalesce(sum(estimated_micros),0)::bigint cost from voice_assets where created>=current_date',
      )
      const price = phrase.length * engine.micros
      if (
        usage.chars + phrase.length > budget.dailyCharacters ||
        Number(usage.cost) + price > budget.dailyMicros
      )
        return 'stop'
      await q(
        "insert into voice_assets(fingerprint,locale,voice,engine,chars,estimated_micros,state,object_key) values($1,$2,$3,$4,$5,$6,'rendering',$7) on conflict(fingerprint) do update set state='rendering',created=now()",
        [
          id,
          locale,
          engine.voice(locale, slot),
          engine.id,
          phrase.length,
          price,
          key,
        ],
      )
      return 'render'
    })
    if (task === 'stop') {
      console.log('Daily budget reached')
      break
    }
    if (task !== 'render') {
      skipped++
      continue
    }
    try {
      const bytes = await engine.render(
        phrase,
        locale,
        engine.voice(locale, slot),
      )
      if (
        bytes.length < 500 ||
        bytes.length > 3000000 ||
        !(
          bytes.toString('ascii', 0, 3) === 'ID3' ||
          (bytes[0] === 255 && bytes[1] >= 224)
        )
      )
        throw Error('Invalid MP3')
      await saveAudio(key, bytes)
      await tx((q) => register(q, engine, clip, bytes.length))
      made++
      if (made % 25 === 0) console.log('Rendered', made)
    } catch (err) {
      await tx((q) =>
        q("update voice_assets set state='failed' where fingerprint=$1", [id]),
      )
      failed++
      console.error(
        'Render failed',
        id,
        err instanceof Error ? err.name : 'Error',
      )
      if (failed >= 3) throw Error('Worker stopped after three failures')
    }
    if (made >= limit) break
  }
  return { made, failed, skipped, total: clips.length }
}
