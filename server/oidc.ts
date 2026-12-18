import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import express from 'express'
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose'
import { tx } from './db.ts'
import { hash, identity, issue } from './auth.ts'
import { origin, requireThat, type Action } from './core.ts'
const sources = {
  Google: {
    authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
    token: 'https://oauth2.googleapis.com/token',
    issuer: 'https://accounts.google.com',
    keys: createRemoteJWKSet(
      new URL('https://www.googleapis.com/oauth2/v3/certs'),
    ),
  },
  Apple: {
    authorize: 'https://appleid.apple.com/auth/authorize',
    token: 'https://appleid.apple.com/auth/token',
    issuer: 'https://appleid.apple.com',
    keys: createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys')),
  },
}
const provider = z.enum(['Google', 'Apple'])
const client = (p: string) => process.env[p.toUpperCase() + '_CLIENT_ID']
const secret = (p: string) => process.env[p.toUpperCase() + '_CLIENT_SECRET']
export const providers = Object.keys(sources).filter(
  (p) =>
    client(p) && secret(p) && (p !== 'Apple' || origin.startsWith('https://')),
)
const digest = (s: string) => createHash('sha256').update(s).digest('hex')
const callback = (p: string) => origin + '/signin/' + p
export const begin: Action = async (b, u) => {
  const name = provider.parse(b.provider)
  requireThat(
    !u.email && providers.includes(name),
    'Sign out before switching identities.',
  )
  const state = randomBytes(32).toString('hex'),
    nonce = randomBytes(32).toString('hex')
  await tx((q) =>
    q("insert into codes values($1,$2,$3,now()+interval '10 minutes')", [
      digest(state),
      u.id,
      'oidc:' + name + ':' + nonce,
    ]),
  )
  const options = new URLSearchParams({
    response_type: 'code',
    client_id: client(name)!,
    redirect_uri: callback(name),
    state,
    nonce,
    scope: name === 'Apple' ? 'email' : 'openid email',
  })
  if (name === 'Apple') options.set('response_mode', 'form_post')
  return { url: sources[name].authorize + '?' + options }
}
export function claims(payload: JWTPayload, nonce: string) {
  requireThat(
    nonce &&
      payload.nonce === nonce &&
      [true, 'true'].includes(payload.email_verified as any),
    'Could not verify identity.',
  )
  return {
    subject: z.string().min(1).max(255).parse(payload.sub),
    email: z.string().email().max(254).parse(payload.email).toLowerCase(),
  }
}
export function oidc(app: express.Express) {
  app.all(
    '/signin/:provider',
    express.urlencoded({ extended: false, limit: '12kb' }),
    async (req, res) => {
      res.set('Cache-Control', 'no-store')
      try {
        const name = provider.parse(req.params.provider),
          p = sources[name],
          u = await identity(req)
        requireThat(u && !u.email && providers.includes(name))
        const { state, code } = z
          .object({ state: z.string().length(64), code: z.string().max(4096) })
          .parse(req.method === 'POST' ? req.body : req.query)
        const [found] = await tx((q) =>
          q(
            "delete from codes where token=$1 and user_id=$2 and expires>now() and purpose like 'oidc:%' returning purpose",
            [digest(state), u.id],
          ),
        )
        requireThat(found?.purpose.startsWith('oidc:' + name + ':'))
        const response = await fetch(p.token, {
          method: 'POST',
          body: new URLSearchParams({
            client_id: client(name)!,
            client_secret: secret(name)!,
            redirect_uri: callback(name),
            grant_type: 'authorization_code',
            code,
          }),
          signal: AbortSignal.timeout(10000),
        })
        requireThat(response.ok)
        const { id_token } = (await response.json()) as any
        const { payload } = await jwtVerify(id_token, p.keys, {
          algorithms: ['RS256'],
          issuer: p.issuer,
          audience: client(name),
          requiredClaims: ['sub', 'exp', 'iat', 'nonce'],
        })
        const { subject, email } = claims(payload, found.purpose.split(':')[2])
        const pw = await hash(randomBytes(40).toString('hex'))
        const newcomer = await tx(async (q) => {
          const [old] = await q(
            'select u.id,u.disabled from users u join identities i on i.user_id=u.id where provider=$1 and subject=$2',
            [name, subject],
          )
          requireThat(!old?.disabled)
          if (!old) {
            // A matching email alone is never authority to link an existing account.
            const [claimed] = await q(
              'update users set email=$2,password=$3,verified=true where id=$1 and email is null returning id',
              [u.id, email, pw],
            )
            requireThat(claimed)
            await q('insert into identities values($1,$2,$3)', [
              name,
              subject,
              u.id,
            ])
          }
          await issue(q, old?.id || u.id, res, u)
          return !old
        })
        res.redirect(303, '/#' + (newcomer ? 'onboarding' : 'learn'))
      } catch {
        res.redirect(303, '/#login/provider-error')
      }
    },
  )
}
