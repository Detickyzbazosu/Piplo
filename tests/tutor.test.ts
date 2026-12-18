import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tutor } from '../server/tutor.ts'
test('unverified learner cannot incur AI cost', async () => {
  await assert.rejects(
    tutor({}, { verified: false } as any),
    /verified account/,
  )
})
