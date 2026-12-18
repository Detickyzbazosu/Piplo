import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
Object.assign(process.env, {
  PIPLO_TEST: '1',
  NODE_ENV: 'test',
  PUBLIC_ORIGIN: 'http://127.0.0.1:4197',
  SPEECH_FOLDER: '.data-test/audio',
  AUDIO_PRIVATE_CONTAINER_SAS: '',
  DATA_DIR: 'memory://',
  DATABASE_URL: '',
  STRIPE_SECRET_KEY: '',
  SMTP_URL: '',
  OPENAI_API_KEY: '',
  PORT: '4197',
})
const { createApp } = await import('../server/index.ts')
const { tx, close } = await import('../server/db.ts')
let server: any
before(async () => {
  server = (await createApp()).listen(4197, '127.0.0.1')
  await once(server, 'listening')
})
after(async () => {
  server.close()
  await close()
})
function browser() {
  let cookie = ''
  return async (path = 'state', data: any = {}, status = 200) => {
    const r = await fetch('http://127.0.0.1:4197/api/' + path, {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json', 'x-piplo': '1' },
      body: JSON.stringify(data),
    })
    if (r.headers.has('set-cookie'))
      cookie = r.headers.get('set-cookie')!.split(';')[0]
    const body: any = await r.json()
    assert.equal(
      r.status,
      status,
      path + ' ' + JSON.stringify(body).slice(0, 200),
    )
    return body
  }
}
const run = (l: any) => ({
  id: crypto.randomUUID(),
  lesson: l.id,
  version: l.version,
  kind: 'lesson',
  answers: l.questions.map((e: any) => ({
    id: e.id,
    value: e.accept[0],
    seconds: 10,
  })),
})
const plus = {
  action: 'checkout',
  period: 'monthly',
  plan: 'plus',
  currency: 'EUR',
  amount: 699,
}
test('registration, email challenge, recovery, session revocation, sign-in, export and erasure', async () => {
  const b = browser(),
    first = await b(),
    email = crypto.randomUUID() + '@example.com'
  const login = { email, password: 'integration example password' }
  await b('auth', { action: 'register', ...login, name: 'Ada', role: 'admin' })
  assert.equal((await b()).profile.user_id, first.profile.user_id)
  await b('admin', { action: 'view' }, 403)
  const link = () =>
    readFileSync('.data-mail.log', 'utf8').trim().split('/').at(-1)
  const code = link()
  await b('auth', { action: 'verify', code })
  assert.equal((await b()).verified, true)
  await b('auth', { action: 'verify', code }, 400)
  const b2 = browser()
  await b2('auth', { action: 'login', ...login })
  await b('auth', { action: 'forgot', email })
  const password = 'replacement password'
  await b('auth', { action: 'reset', code: link(), password })
  await b2('export', {}, 401)
  await b('auth', { action: 'login', ...login }, 401)
  await b('auth', { action: 'login', email, password })
  assert.equal((await b('export')).email, email)
  await b('auth', { action: 'delete', password })
  await b('auth', { action: 'login', email, password }, 401)
})
test('enrollment, scoring, idempotency, study history and RLS', async () => {
  const b = browser(),
    s = await b(),
    l = s.lessons[0],
    r = run(l),
    neighbor = await browser()()
  const { batches, validateLesson } = await import('../content/compile.ts')
  const groups = batches().filter((x) => x.lang === 'es')
  assert.equal(s.lessons.length, 48 + 8 * groups.length)
  await tx(async (q) => {
    for (const l of await q(
      'select l.id,l.body,l.title,(select jsonb_agg(data order by position) from exercises where lesson=l.id) questions from lessons l',
    )) {
      validateLesson({ ...l.body, ...l })
    }
  })
  assert.equal(
    s.lessons.flatMap((l: any) => l.questions).length,
    480 + groups.filter((b) => b.level === 'A1').length * 82 + 30,
  )
  assert.equal(s.plan, 'free')
  await b('finish', { ...r, answers: r.answers.slice(1) }, 400)
  const responses = await Promise.all([b('finish', r), b('finish', r)])
  assert.equal(responses[0].xp, 20)
  assert.equal(responses.filter((x) => x.replayed).length, 1)
  const second = run(s.lessons[1])
  second.answers[0].value = 'incorrect'
  await b('finish', second, 409)
  assert.equal((await b()).lessons[1].done, false)
  const result = await b('finish', {
    ...second,
    corrections: [run(s.lessons[1]).answers[0]],
  })
  assert.equal(result.ad, true)
  assert.equal(result.score, 9)
  const next = await b()
  assert.equal(next.runs.length, 2)
  assert.equal(next.mastery.length, 20)
  assert.equal(next.lessons[0].done, true)
  assert.equal(next.mastery[0].level, 0)
  const uid = neighbor.profile.user_id
  await tx(async (q) => {
    assert.equal((await q('select * from runs')).length, 0)
    assert.equal((await q('select * from profiles')).length, 1)
  }, uid)
  await assert.rejects(
    tx(
      (q) =>
        q("insert into notices(user_id,message) values ($1,'bad')", [
          s.profile.user_id,
        ]),
      uid,
    ),
    /policy|security/,
  )
  await assert.rejects(
    tx((q) => q("update subscriptions set plan='premium'"), uid),
    /permission/,
  )
  await assert.rejects(
    tx((q) => q('select * from users'), uid),
    /permission/,
  )
  await b('finish', { ...r, id: crypto.randomUUID(), version: 45 }, 409)
  assert.equal((await b('finish', run(l))).xp, 0)
})
test('checkpoint preserves first attempts, isolates learners and requires correction before XP', async () => {
  const b = browser(),
    peer = browser(),
    s = await b(),
    l = s.lessons[0]
  const { beginLesson, checkAnswer, proceed } =
    await import('../shared/journey.ts')
  let d = beginLesson(l)
  for (const [i, e] of l.questions.entries()) {
    d = checkAnswer(d, e, i === 0 ? 'incorrect' : e.accept[0], 2)
    d = proceed(d, l.questions.length)!
  }
  assert.equal(d.phase, 'intro')
  await b('checkpoint', d)
  assert.equal((await b()).drafts[0].queue[0], l.questions[0].id)
  assert.deepEqual((await peer()).drafts, [])
  await b('checkpoint', { ...d, queue: [] }, 400)
  const signIn = {
    email: crypto.randomUUID() + '@example.com',
    password: 'cross device test password',
  }
  await b('auth', { action: 'register', ...signIn, name: 'Nia' })
  await peer('auth', { action: 'login', ...signIn })
  assert.deepEqual((await peer()).drafts[0].queue, d.queue)
  await peer('checkpoint', { ...d, typed: 'conflicting answer' }, 409)
  const fake = { ...run(l), id: d.id }
  await b('finish', fake, 409)
  await b(
    'finish',
    { ...fake, answers: d.answers, corrections: [d.answers[0]] },
    409,
  )
  const retry = checkAnswer(proceed(d, 10)!, l.questions[0], 'wrong again', 3)
  await peer('checkpoint', retry)
  assert.ok((await b('checkpoint', d)).stale)
  assert.equal((await b()).runs.length, 0)
  const final = checkAnswer(
    proceed(retry, 10)!,
    l.questions[0],
    l.questions[0].accept[0],
    3,
  )
  await b('checkpoint', final)
  const submission = {
    ...fake,
    answers: final.answers,
    corrections: final.corrections,
    retries: final.misses,
    seconds: 73,
  }
  const result = await b('finish', submission)
  assert.deepEqual(
    [result.score, result.corrected, result.xp, result.duration_seconds],
    [9, 1, 19, 73],
  )
  assert.ok((await b('finish', submission)).replayed)
  assert.ok((await b('checkpoint', final)).finished)
  const completed = await b()
  assert.equal(completed.runs.length, 1)
  assert.equal(completed.drafts.length, 0)
  assert.equal(
    completed.mastery.find((x: any) => x.exercise === l.questions[0].id).misses,
    1,
  )
  const exported = await b('export')
  const missed = exported.attempts.find(
    (x: any) => x.exercise === l.questions[0].id,
  )
  assert.deepEqual(
    [missed.answer, missed.correction, missed.retries],
    ['incorrect', l.questions[0].accept[0], 2],
  )
})
test('locked units omit content, local billing, removal of ads, cancellation and expiration', async () => {
  const b = browser()
  await b()
  await b('update', { course: 'fr', settings: { plan: 'premium' } })
  const initial = await b()
  const gated = initial.lessons.findIndex(
    (l: any) => l.cefr === 'A2' && l.position === 2,
  )
  assert.equal(initial.lessons[gated].locked, true)
  assert.deepEqual(initial.lessons[gated].questions, [])
  await b('billing', { ...plus, amount: 0 }, 409)
  await b('billing', plus)
  await b('billing', plus)
  const paid = await b()
  assert.equal(paid.payments.length, 1)
  assert.equal(paid.plan, 'plus')
  const r = run(paid.lessons[gated])
  assert.equal((await b('finish', run(paid.lessons[0]))).ad, false)
  assert.equal((await b('finish', r)).ad, false)
  await b('billing', { action: 'cancel' })
  assert.equal((await b()).plan, 'free')
  await b('finish', { ...r, id: crypto.randomUUID() }, 403)
  await b('billing', {
    ...plus,
    plan: 'premium',
    period: 'annual',
    amount: 9999,
  })
  assert.equal((await b()).plan, 'premium')
  await tx((q) =>
    q(
      "update subscriptions set expires=now()-interval '1 day' where user_id=$1",
      [paid.profile.user_id],
    ),
  )
  assert.equal((await b()).plan, 'free')
})
test('regional level checks, samples, grading and entitlement enforcement', async () => {
  const { assess } = await import('../shared/model.ts')
  const b = browser()
  await b()
  for (const course of ['es', 'fr', 'it', 'de']) {
    await b('update', { course })
    const s = await b()
    for (const level of ['A1', 'A2', 'B1', 'B2']) {
      const path = s.lessons.filter((x: any) => x.cefr === level)
      const available = path.filter((x: any) => !x.locked)
      assert.equal(available.length, level === 'A1' ? path.length : 1)
      assert.ok(
        available.every(
          (x: any) => x.questions.length >= 10 && x.unit_objective,
        ),
      )
      const questions = assess(available.map((x: any) => x.questions))
      assert.ok(questions.length >= 10)
      if (course === 'de' && level === 'A1') {
        const submission = {
          ...run({ ...available[0], questions }),
          kind: 'assessment',
        }
        await b(
          'finish',
          { ...submission, answers: submission.answers.slice(1) },
          409,
        )
        const grade = await b('finish', submission)
        assert.equal(grade.score, 12)
        assert.equal((await b()).breakdown, undefined)
        assert.ok(!(await b()).lessons[0].done)
      }
    }
  }
  await b('billing', plus)
  const stats = (await b()).breakdown
  assert.equal(
    stats.reduce((n: number, x: any) => n + x.attempts, 0),
    12,
  )
  const all = (await b()).lessons
  assert.ok(all.every((x: any) => !x.locked && x.questions.length >= 10))
  const path = all.filter((x: any) => x.cefr === 'B2')
  const questions = assess<any>(path.map((x: any) => x.questions))
  assert.ok(questions.at(-1)?.script)
  assert.equal(
    (
      await b('finish', {
        ...run({ ...path[0], questions }),
        kind: 'assessment',
      })
    ).score,
    12,
  )
})
test('voice generation deduplicates, validates, accounts for budget and protects locked audio', async () => {
  const { renderBatch, manifest, cast, azure } =
    await import('../server/audio.ts')
  for (const region of Object.keys(cast))
    assert.equal(new Set(cast[region]).size, 4)
  assert.equal(azure.voice('de-DE', 0), 'de-DE-KatjaNeural')
  const b = browser()
  await b()
  await b('update', { course: 'de' })
  let calls = 0
  const engine = {
    id: 'fixture',
    micros: 0,
    voice: (_: string, i: number) => String(i),
    async render() {
      calls++
      return Buffer.concat([Buffer.from('ID3'), Buffer.alloc(600)])
    },
  }
  const clips = await tx((q) => manifest(q, engine, true))
  const words = await tx((q) => manifest(q, engine, true, true))
  const greeting = words.find(
    (c) => c.locale === 'de-DE' && c.phrase === 'hallo',
  )
  assert.ok(greeting)
  assert.ok(greeting.lessons.includes('depathA1u1l1'))
  assert.equal(new Set(greeting.lessons).size, greeting.lessons.length)
  const paid = clips.find((c) => c.lessons.every((l) => l === 'depathB2u2l8'))!
  const free = clips.find((c) => c.lessons.includes('depathA1u1l1'))!
  const filter = (c: any) => c.id === paid.id || c.id === free.id
  assert.equal(
    (await renderBatch({ ...engine, micros: 1 }, 2, true, () => true)).made,
    0,
  )
  assert.equal((await renderBatch(engine, 2, true, filter)).made, 2)
  assert.equal((await renderBatch(engine, 2, true, filter)).skipped, 2)
  assert.equal(calls, 2)
  assert.ok((await b('listen', { ids: [free.id] }))[free.id])
  await b('listen', { ids: [paid.id] }, 403)
  await b('billing', plus)
  const state = await b()
  assert.ok(state.audio[paid.phrase])
  assert.ok((await b('listen', { ids: [paid.id] }))[paid.id])
  await tx((q) =>
    q(
      "update subscriptions set expires=now()-interval '1 day' where user_id=$1",
      [state.profile.user_id],
    ),
  )
  await b('listen', { ids: [paid.id] }, 403)
})
test('content editing, review separation, publication, staff log and feedback', async () => {
  const a = browser(),
    b = browser()
  for (const [client, role] of [
    [a, 'admin'],
    [b, 'reviewer'],
  ] as const) {
    const { profile } = await client()
    await tx(async (q) => {
      await q('update users set verified=true where id=$1', [profile.user_id])
      await q('insert into staff values($1,$2)', [profile.user_id, role])
    })
  }
  const w = await a('admin', { action: 'view' })
  const l = w.tree.find((x: any) => x.course === 'it')
  await a('admin', { action: 'lesson', value: l, version: 1 })
  await a('admin', { action: 'submit', value: 'it', version: 2 })
  await a('admin', { action: 'approve', value: 'it', version: 3 }, 403)
  await b('admin', { action: 'approve', value: 'it', version: 3 }, 409)
  const ids = new Map<string, string>()
  for (const entry of w.tree)
    if (entry.course === 'it') ids.set(entry.unit_id, entry.id)
  const review = (id: string) => ({
    action: 'unitReview',
    version: 3,
    value: { id, verdict: 'approved', feedback: 'Test fixture only' },
  })
  await a('admin', review(l.id), 403)
  for (const id of ids.values()) await b('admin', review(id))
  await b('admin', { action: 'approve', value: 'it', version: 3 })
  await a('admin', { action: 'publish', value: 'it', version: 4 })
  await b('report', { message: 'A translation suggestion' })
  const updated = await a('admin', { action: 'view' })
  assert.equal(updated.audit.length, 4 + ids.size)
  const access = {
    action: 'access',
    version: 5,
    value: { id: l.id, paid: true },
  }
  await b('admin', access, 403)
  await a('admin', access)
  await b('update', { course: 'it' })
  assert.equal((await b()).lessons[0].locked, true)
  await a('admin', { ...access, version: 6, value: { id: l.id, paid: null } })
  assert.equal((await b()).lessons[0].locked, false)
  await b('admin', { action: 'audio', value: w.audio }, 403)
  await a('admin', { action: 'audio', value: w.audio })
  assert.equal(updated.reports.length, 1)
  assert.equal(
    updated.courses.find((x: any) => x.id === 'it').status,
    'published',
  )
})
