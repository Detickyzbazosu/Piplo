import { migrate, close, tx, production } from './db.ts'
import { seed } from './content.ts'
import { azure, local, renderBatch } from './audio.ts'
import { z } from 'zod'
try {
  await migrate()
  await seed()
  const engine = process.argv.includes('--azure') ? azure : local
  const limit = z.coerce
    .number()
    .int()
    .min(1)
    .max(5000)
    .parse(process.env.AUDIO_BATCH || 32)
  const draft = process.argv.includes('--preview')
  if (draft && engine === azure) throw Error('Draft preview is local only')
  // Override for a standalone, zero-cost CPU preview only. Never change persistent or paid budgets.
  if (
    draft &&
    engine === local &&
    !production &&
    process.env.DATA_DIR === 'memory://' &&
    !process.env.DATABASE_URL &&
    !process.env.AUDIO_PRIVATE_CONTAINER_SAS &&
    process.env.PREVIEW_CHARACTERS
  ) {
    const max = z.coerce
      .number()
      .int()
      .min(0)
      .max(100000)
      .parse(process.env.PREVIEW_CHARACTERS)
    await tx((q) =>
      q("update settings set value=$1 where key='audio'", [
        JSON.stringify({ dailyCharacters: max, dailyMicros: 0 }),
      ]),
    )
  }
  const result = await renderBatch(
    engine,
    limit,
    draft,
    (c) => !process.env.AUDIO_LANG || c.locale === process.env.AUDIO_LANG,
    process.argv.includes('--words'),
  )
  console.log(result)
  if (result.failed) process.exitCode = 1
} finally {
  await close()
}
