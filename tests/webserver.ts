// Standalone browser test harness. Never start against a persistent database.
import { randomBytes } from 'node:crypto'
import { writeFileSync, mkdirSync } from 'node:fs'
if (
  process.env.DATA_DIR !== 'memory://' ||
  process.env.NODE_ENV !== 'test' ||
  process.env.DATABASE_URL
)
  throw Error('Requires ephemeral test environment')
process.env.PIPLO_TEST = '1'
const { createApp } = await import('../server/index.ts')
const { tx } = await import('../server/db.ts')
const { hash } = await import('../server/auth.ts')
const app = await createApp()
const password = randomBytes(32).toString('hex')
const digest = await hash(password)
await tx(async (q) => {
  const [row] = await q(
    "insert into users(email,password,verified) values('staff@example.com',$1,true) returning id",
    [digest],
  )
  await q('insert into profiles(user_id) values($1)', [row.id])
  await q("insert into staff values($1,'admin')", [row.id])
})
mkdirSync('.data-test', { recursive: true })
writeFileSync('.data-test/fixture', password, { mode: 0o600 })
app.listen(4198, '127.0.0.1')
