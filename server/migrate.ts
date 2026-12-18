import { migrate, close } from './db.ts'
try {
  await migrate()
  await migrate()
  console.log('Schema ready. Verified second migration pass.')
} finally {
  await close()
}
