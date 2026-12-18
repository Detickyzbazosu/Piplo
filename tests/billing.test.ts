import { test } from 'node:test'
import assert from 'node:assert/strict'
import Stripe from 'stripe'
import { verify } from '../server/billing.ts'
test('Stripe signatures require the original payload', () => {
  const payload = JSON.stringify({
      id: 'evt_fixture',
      type: 'customer.subscription.updated',
    }),
    secret = crypto.randomUUID()
  const signed = Stripe.webhooks.generateTestHeaderString({ payload, secret })
  assert.equal(verify(Buffer.from(payload), signed, secret).id, 'evt_fixture')
  assert.throws(() => verify(Buffer.from(payload + ' '), signed, secret))
})
