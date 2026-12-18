import { test } from 'node:test'
import assert from 'node:assert/strict'
import { claims } from '../server/oidc.ts'
test('federated identity rejects nonce mismatch and unverified email', () => {
  const p = {
    sub: '123',
    email: 'case@example.com',
    nonce: 'request',
    email_verified: true,
  }
  assert.equal(claims(p, 'request').subject, '123')
  assert.throws(() => claims(p, 'other'))
  assert.throws(() => claims({ ...p, email_verified: 'false' }, 'request'))
})
