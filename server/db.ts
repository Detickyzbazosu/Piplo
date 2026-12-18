import 'dotenv/config'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'
import { readFileSync, readdirSync } from 'node:fs'
export const dir = process.env.DATA_DIR || '.data'
export const production = process.env.NODE_ENV === 'production'
if (
  production &&
  (!process.env.DATABASE_URL ||
    !process.env.PUBLIC_ORIGIN?.startsWith('https://'))
)
  throw Error('Production requires DATABASE_URL and HTTPS origin')
const pool = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL })
  : null
let embedded: PGlite | undefined
function localDatabase() {
  return (embedded ??= new PGlite(dir))
}
export type Q = (sql: string, params?: any[]) => Promise<any[]>
export async function tx<T>(
  fn: (q: Q) => Promise<T>,
  uid?: string,
): Promise<T> {
  const run = async (c: any) => {
    const q: Q = async (s, p = []) => (await c.query(s, p)).rows
    if (uid) {
      await q('set local role piplo_learner')
      await q("select set_config('app.uid',$1,true)", [uid])
    }
    return fn(q)
  }
  if (!pool) return localDatabase().transaction(run)
  const c = await pool!.connect()
  try {
    await c.query('begin')
    const v = await run(c)
    await c.query('commit')
    return v
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}
export async function migrate() {
  const exec = async (c: any) => {
    await c.query(
      'create table if not exists migrations(name text primary key, applied timestamptz default now())',
    )
    for (const name of readdirSync('migrations')
      .filter((x) => x.endsWith('.sql'))
      .sort()) {
      if (
        (await c.query('select 1 from migrations where name=$1', [name])).rows
          .length
      )
        continue
      const sql = readFileSync('migrations/' + name, 'utf8')
      if (embedded) await c.exec(sql)
      else await c.query(sql)
      await c.query('insert into migrations(name) values($1)', [name])
    }
  }
  if (!pool) return localDatabase().transaction(exec)
  const c = await pool!.connect()
  try {
    await c.query('begin')
    await c.query('select pg_advisory_xact_lock(174932)')
    await exec(c)
    await c.query('commit')
  } catch (e) {
    await c.query('rollback')
    throw e
  } finally {
    c.release()
  }
}
export async function close() {
  if (embedded) await embedded.close()
  else if (pool) await pool.end()
}
