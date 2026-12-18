import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { once } from 'node:events'
Object.assign(process.env, {
  PIPLO_TEST: '1',
  NODE_ENV: 'test',
  PUBLIC_ORIGIN: 'http://127.0.0.1:4197',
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
  assert.equal(s.lessons.length, 48)
  assert.equal(s.lessons.flatMap((l: any) => l.questions).length, 270)
  assert.equal(s.plan, 'free')
  await b('finish', { ...r, answers: r.answers.slice(1) }, 400)
  const responses = await Promise.all([b('finish', r), b('finish', r)])
  assert.equal(responses[0].xp, 20)
  assert.equal(responses.filter((x) => x.replayed).length, 1)
  const second = run(s.lessons[1])
  second.answers[0].value = 'incorrect'
  const result = await b('finish', second)
  assert.equal(result.ad, true)
  assert.equal(result.score, 5)
  const next = await b()
  assert.equal(next.runs.length, 2)
  assert.equal(next.mastery.length, 11)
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
test('locked units omit content, local billing, removal of ads, cancellation and expiration', async () => {
  const b = browser()
  await b()
  await b('update', { course: 'fr', settings: { plan: 'premium' } })
  const initial = await b()
  assert.equal(initial.lessons[2].locked, true)
  assert.deepEqual(initial.lessons[2].questions, [])
  await b('billing', { ...plus, amount: 0 }, 409)
  await b('billing', plus)
  await b('billing', plus)
  const paid = await b()
  assert.equal(paid.payments.length, 1)
  assert.equal(paid.plan, 'plus')
  const r = run(paid.lessons[2])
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
  await b('admin', { action: 'approve', value: 'it', version: 3 })
  await a('admin', { action: 'publish', value: 'it', version: 4 })
  await b('report', { message: 'A translation suggestion' })
  const updated = await a('admin', { action: 'view' })
  assert.equal(updated.audit.length, 4)
  assert.equal(updated.reports.length, 1)
  assert.equal(
    updated.courses.find((x: any) => x.id === 'it').status,
    'published',
  )
})
