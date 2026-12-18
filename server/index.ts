import { indexLocal } from './audio.ts'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { tx, production, migrate, close } from './db.ts'
import { seed } from './content.ts'
import { auth, guest, identity } from './auth.ts'
import { origin, requireThat } from './core.ts'
import { state, finish, update, personal } from './learn.ts'
import { extra, webhooks } from './routes.ts'
export async function createApp() {
  await migrate()
  await seed()
  await indexLocal()
  const app = express()
  app.disable('x-powered-by')
  if (process.env.TRUST_PROXY_HOPS) {
    const hops = z.coerce
      .number()
      .int()
      .min(1)
      .max(5)
      .parse(process.env.TRUST_PROXY_HOPS)
    app.set('trust proxy', hops)
  }
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'media-src': ["'self'", 'blob:', 'data:'],
          'img-src': ["'self'", 'data:'],
          'upgrade-insecure-requests': production ? [] : null,
        },
      },
      strictTransportSecurity: production ? undefined : false,
    }),
  )
  app.get('/health', (_req, res) => {
    res.json({ ok: true })
  })
  webhooks(app)
  app.use(
    '/api',
    rateLimit({
      limit: 180,
      windowMs: 60000,
      skip: (req) => req.path === '/listen' || req.path === '/checkpoint',
    }),
    express.json({ limit: '96kb' }),
    (req, res, next) => {
      const o = req.headers.origin
      if (
        o &&
        ![
          origin,
          'capacitor://localhost',
          'https://localhost',
          ...(!production
            ? ['http://localhost:' + (process.env.PORT || 4180)]
            : []),
        ].includes(o)
      )
        return res.status(403).json({ error: 'Origin not allowed' })
      if (o) {
        res.set({
          'Access-Control-Allow-Origin': o,
          'Access-Control-Allow-Headers': 'Content-Type,X-Piplo',
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Methods': 'POST,OPTIONS',
        })
        res.vary('Origin')
      }
      res.set('Cache-Control', 'no-store')
      if (req.method === 'OPTIONS') return res.sendStatus(204)
      requireThat(
        req.headers['x-piplo'] === '1' && req.is('json'),
        'Invalid request',
        400,
      )
      next()
    },
  )
  app.use('/api/checkpoint', rateLimit({ limit: 360, windowMs: 60000 }))
  app.use('/api/listen', rateLimit({ limit: 360, windowMs: 60000 }))
  app.use('/api/auth', rateLimit({ limit: 18, windowMs: 600000 }))
  app.post('/api/:name', async (req, res) => {
    const b = z.record(z.string(), z.unknown()).parse(req.body),
      k = req.params.name
    const u = await identity(req)
    if (k === 'auth') return res.json(await auth(b, u, res))
    if (k === 'state')
      return res.json(
        await state(
          u || (await guest(res, typeof b.tz === 'string' ? b.tz : undefined)),
        ),
      )
    requireThat(u, 'Please reload to sign in.', 401)
    if (k === 'finish') return res.json(await finish(b, u))
    if (k === 'update') return res.json(await update(b, u))
    if (k === 'export') return res.json(await personal(u))
    if (k === 'report')
      return res.json(
        await tx(
          (q) =>
            q('insert into reports(user_id,message) values($1,$2)', [
              u.id,
              z.string().trim().min(1).max(2000).parse(b.message),
            ]),
          u.id,
        ),
      )
    requireThat(Object.hasOwn(extra, k), 'Unknown endpoint', 404)
    res.json(await extra[k](b, u, req, res))
  })
  app.use(express.static('dist', { index: 'index.html' }))
  app.get('/admin', (_req, res) => {
    res.sendFile('index.html', { root: 'dist' })
  })
  app.use(
    (
      err: any,
      req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      if (err instanceof z.ZodError)
        return res
          .status(400)
          .json({ error: err.issues[0]?.message || 'Invalid input' })
      if (err.code === '23505')
        return res.status(409).json({ error: 'This entry already exists.' })
      if (err.status && err.status >= 400 && err.status < 500)
        return res.status(err.status).json({ error: err.message })
      console.error(production ? err.name : err)
      tx((q) =>
        q('insert into errors(path,kind) values($1,$2)', [
          req.path.slice(0, 100),
          err.name || 'Error',
        ]),
      ).catch(() => {})
      res
        .status(500)
        .json({ error: 'Unable to complete that request. Try again.' })
    },
  )
  return app
}
if (process.env.PIPLO_TEST !== '1') {
  const app = await createApp()
  const server = app.listen(
    Number(process.env.PORT || 4180),
    process.env.HOST || '127.0.0.1',
    () => console.log('Piplo ready at ' + origin),
  )
  for (const s of ['SIGINT', 'SIGTERM'])
    process.on(s, () =>
      server.close(async () => {
        await close()
        process.exit()
      }),
    )
}
