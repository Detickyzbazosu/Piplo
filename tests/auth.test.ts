import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hash } from '../server/auth.ts'
test('scrypt is salted and repeatable only for the same salt and password', async () => {
  const a = await hash('sample test pass')
  assert.notEqual(a, await hash('sample test pass'))
  assert.equal(a, await hash('sample test pass', a.split('.')[0]))
})
