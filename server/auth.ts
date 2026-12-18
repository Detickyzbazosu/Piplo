import { randomBytes, scrypt, createHash, timingSafeEqual } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { z } from 'zod'
import nodemailer from 'nodemailer'
import type { Request, Response } from 'express'
import { tx, production, type Q } from './db.ts'
import { origin, requireThat, type User, prefs } from './core.ts'
const token = () => randomBytes(32).toString('hex')
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
export async function hash(password: string, salt = token()) {
  const key = await new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 },
      (e, b) => (e ? reject(e) : resolve(b)),
    ),
  )
  return salt + '.' + key.toString('hex')
}
async function check(p: string, stored: string) {
  const test = await hash(p, stored.split('.')[0])
  return timingSafeEqual(Buffer.from(test), Buffer.from(stored))
}
export async function identity(req: Request): Promise<User | undefined> {
  const raw = req.headers.cookie?.match(
    /(?:^|;\s*)piplosid=([a-f0-9]{64})/,
  )?.[1]
  if (!raw) return
  return tx(
    async (q) =>
      (
        await q(
          'select u.id,u.email,u.verified,staff.role,s.token from sessions s join users u on u.id=s.user_id left join staff on u.id=staff.user_id where token=$1 and expires>now() and not disabled',
          [digest(raw)],
        )
      )[0],
  )
}
export async function issue(q: Q, id: string, res: Response, old?: User) {
  if (old) await q('delete from sessions where token=$1', [old.token])
  const raw = token()
  await q("insert into sessions values($1,$2,now()+interval '30 days')", [
    digest(raw),
    id,
  ])
  res.cookie('piplosid', raw, {
    httpOnly: true,
    secure: origin.startsWith('https://'),
    sameSite: origin.startsWith('https://') ? 'none' : 'lax',
    maxAge: 2592000000,
    path: '/',
  })
}
export async function guest(res: Response, timezone?: string) {
  const tz = prefs.shape.tz.safeParse(timezone)
  return tx(async (q) => {
    const [{ id }] = await q('insert into users default values returning id')
    await q('insert into profiles(user_id,prefs) values($1,$2)', [
      id,
      JSON.stringify({ tz: tz.success ? tz.data : 'UTC' }),
    ])
    await issue(q, id, res)
    return { id, email: null, verified: false, token: '' } as User
  })
}
const pass = z.string().min(12, 'Use at least 12 characters.').max(128)
const mail = z.string().trim().toLowerCase().email().max(254)
async function send(id: string, email: string, purpose: string) {
  const raw = token()
  await tx(async (q) => {
    await q('delete from codes where user_id=$1 and purpose=$2', [id, purpose])
    await q("insert into codes values($1,$2,$3,now()+interval '30 minutes')", [
      digest(raw),
      id,
      purpose,
    ])
  })
  const text = origin + '/#' + purpose + '/' + raw
  if (process.env.SMTP_URL)
    await nodemailer
      .createTransport(process.env.SMTP_URL)
      .sendMail({
        from: process.env.MAIL_FROM,
        to: email,
        subject: 'Piplo • ' + purpose,
        text: 'Open within 30 minutes: ' + text,
      })
  else if (!production)
    appendFileSync('.data-mail.log', email + ' ' + text + '\n', { mode: 0o600 })
  else throw Error('Mail unavailable')
}
export async function auth(b: any, user: User | undefined, res: Response) {
  const action = z
    .enum([
      'register',
      'login',
      'logout',
      'forgot',
      'reset',
      'verify',
      'resend',
      'delete',
    ])
    .parse(b.action)
  if (action === 'logout' || action === 'delete') {
    requireThat(user)
    if (action === 'delete' && user.email) {
      const [row] = await tx((q) =>
        q('select password from users where id=$1', [user.id]),
      )
      requireThat(
        await check(pass.parse(b.password), row.password),
        'Check your password.',
      )
    }
    await tx((q) =>
      action === 'delete'
        ? q('delete from users where id=$1', [user.id])
        : q('delete from sessions where token=$1', [user.token]),
    )
    res.clearCookie('piplosid')
    return {}
  }
  if (action === 'resend') {
    requireThat(user?.email)
    await send(user.id, user.email, 'verify')
    return {}
  }
  if (action === 'reset' || action === 'verify') {
    const password =
      action === 'reset' ? await hash(pass.parse(b.password)) : null
    return tx(async (q) => {
      const [found] = await q(
        'delete from codes where token=$1 and expires>now() and purpose=$2 returning user_id',
        [digest(z.string().length(64).parse(b.code)), action],
      )
      requireThat(found, 'This link has expired. Request a new one.', 400)
      await q(
        'update users set password=coalesce($2,password),verified=true where id=$1',
        [found.user_id, password],
      )
      if (password)
        await q('delete from sessions where user_id=$1', [found.user_id])
      return {}
    })
  }
  const email = mail.parse(b.email)
  const [found] = await tx((q) =>
    q('select * from users where email=$1', [email]),
  )
  if (action === 'forgot') {
    if (found && !found.disabled) await send(found.id, email, 'reset')
    return {}
  }
  const password = pass.parse(b.password)
  if (action === 'login') {
    const good = found
      ? await check(password, found.password)
      : await hash(password).then(() => false)
    requireThat(good && !found.disabled, 'Email or password is incorrect.', 401)
    await tx((q) => issue(q, found.id, res, user))
    return {}
  }
  requireThat(
    !found && !user?.email,
    'Sign in or try a different address.',
    409,
  )
  const name = z.string().trim().min(1).max(40).parse(b.name)
  const pw = await hash(password)
  const id = await tx(async (q) => {
    const [row] = user
      ? await q(
          'update users set email=$2,password=$3 where id=$1 and email is null returning id',
          [user.id, email, pw],
        )
      : await q(
          'insert into users(email,password) values($1,$2) returning id',
          [email, pw],
        )
    requireThat(row)
    await q(
      'insert into profiles(user_id,name) values($1,$2) on conflict(user_id) do update set name=$2',
      [row.id, name],
    )
    await q('delete from sessions where user_id=$1', [row.id])
    await issue(q, row.id, res)
    return row.id
  })
  await send(id, email, 'verify')
  return { local: !production && !process.env.SMTP_URL }
}
