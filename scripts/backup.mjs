import 'dotenv/config'
import { spawnSync } from 'node:child_process'
import { mkdirSync, cpSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
if (!process.argv[2])
  throw Error('Provide a private backup directory outside the project.')
const folder = resolve(process.argv[2])
const source = resolve(process.env.DATA_DIR || '.data')
if (folder.startsWith(process.cwd()) || folder.startsWith(source))
  throw Error('Choose a separate backup location.')
mkdirSync(folder, { recursive: true, mode: 0o700 })
const name = join(
  folder,
  'piplo-' + new Date().toISOString().replaceAll(':', '-'),
)
if (process.env.DATABASE_URL) {
  const p = spawnSync(
    'pg_dump',
    ['--format=custom', '--file', name + '.dump'],
    {
      env: { ...process.env, PGDATABASE: process.env.DATABASE_URL },
      stdio: 'inherit',
    },
  )
  if (p.error || p.status !== 0)
    throw Error('pg_dump failed. Check client installation and connection.')
} else {
  if (!existsSync(source) || process.argv[3] !== '--server-stopped')
    throw Error('Stop the local server, then supply --server-stopped.')
  cpSync(source, name, { recursive: true, errorOnExist: true, force: false })
}
console.log(
  'Backup written. Validate an isolated restore before relying on it.',
)
