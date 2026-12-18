// Windows-friendly loopback launcher. Reserve the port before opening PGlite.
import { createServer } from 'node:http'
import { existsSync, unlinkSync, writeFileSync } from 'node:fs'
import 'dotenv/config'
const port = Number(process.env.PORT || 4180)
const stopFile = '.data-local-' + port + '.stop'
if (process.argv[2] === 'stop') {
  writeFileSync(stopFile, 'stop')
  console.log(
    'Requested a graceful shutdown of the local preview. Allow a few seconds for the database to close.',
  )
} else {
  process.env.PIPLO_TEST = '1'
  let app
  const server = createServer((req, res) => {
    if (app) return app(req, res)
    res.writeHead(503, { 'Retry-After': '2' })
    res.end('Piplo is starting. Refresh in a few seconds.')
  })
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE'
        ? 'Port already in use. Check http://127.0.0.1:' + port
        : e.message,
    )
    process.exitCode = 1
  })
  server.listen(port, '127.0.0.1', async () => {
    if (existsSync(stopFile)) unlinkSync(stopFile)
    const { createApp } = await import('../server/index.ts')
    const { close } = await import('../server/db.ts')
    app = await createApp()
    console.log('Piplo is ready at http://127.0.0.1:' + port)
    let stopping = false
    const stop = () => {
      if (stopping) return
      stopping = true
      clearInterval(timer)
      server.close(async () => {
        await close()
        process.exit(0)
      })
    }
    const timer = setInterval(() => {
      if (existsSync(stopFile)) {
        unlinkSync(stopFile)
        stop()
      }
    }, 1200)
    process.once('SIGINT', stop)
    process.once('SIGTERM', stop)
  })
}
