import express from 'express'
import Stripe from 'stripe'
import { z } from 'zod'
import { tx, production, type Q } from './db.ts'
import { origin, requireThat, type User } from './core.ts'
const key = process.env.STRIPE_SECRET_KEY
if (key && (!key.startsWith('sk_test_') || !process.env.STRIPE_WEBHOOK_SECRET))
  throw Error('Use Stripe test keys and configure signing secret')
const stripe = key ? new Stripe(key) : null
const plan = z.enum(['plus', 'premium'])
const period = z.enum(['monthly', 'annual'])
async function record(
  q: Q,
  id: string,
  event: string,
  tier: string,
  provider: string,
  ext: string | null,
  cycle: string,
  end: Date,
  renew: boolean,
  status: string,
  details: any,
) {
  const receipt = await q(
    'insert into payments values($1,$2,$3,$4,now()) on conflict do nothing returning id',
    [
      event,
      id,
      provider + ' · ' + status,
      JSON.stringify({ tier, cycle, ...details }),
    ],
  )
  if (!receipt.length) return
  await q(
    'insert into subscriptions values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(user_id) do update set plan=$2,provider=$3,external_id=$4,period=$5,expires=$6,renew=$7,status=$8',
    [id, tier, provider, ext, cycle, end, renew, status],
  )
}
export async function billing(b: any, u: User) {
  requireThat(!production, 'Development billing is disabled.')
  if (b.action === 'restore') {
    requireThat(
      u.email && process.env.REVENUECAT_KEY,
      'Mobile test store unavailable.',
    )
    const r = await fetch('https://api.revenuecat.com/v1/subscribers/' + u.id, {
      headers: { Authorization: 'Bearer ' + process.env.REVENUECAT_KEY },
      signal: AbortSignal.timeout(10000),
    })
    requireThat(r.ok, 'Could not verify purchase.', 400)
    const { subscriber } = (await r.json()) as any
    for (const t of ['premium', 'plus']) {
      const e = subscriber.entitlements[t],
        sub = e && subscriber.subscriptions[e.product_identifier]
      if (
        !sub?.is_sandbox ||
        Date.parse(e.expires_date) <= Date.now() ||
        !Number.isFinite(Date.parse(e.expires_date)) ||
        sub.refunded_at
      )
        continue
      requireThat(
        [t + '_monthly', t + '_annual'].includes(e.product_identifier),
      )
      await tx(async (q) => {
        const [current] = await q(
          'select * from subscriptions where user_id=$1 for update',
          [u.id],
        )
        requireThat(
          !current ||
            current.provider === 'store' ||
            current.status !== 'active' ||
            new Date(current.expires) <= new Date(),
          'Manage your existing plan first.',
        )
        await record(
          q,
          u.id,
          'rc:' + u.id + ':' + e.product_identifier + ':' + e.expires_date,
          t,
          'store',
          null,
          e.product_identifier.split('_')[1],
          new Date(e.expires_date),
          !sub.unsubscribe_detected_at,
          'active',
          {},
        )
      })
      return {}
    }
    throw Object.assign(Error('No active test purchase was found.'), {
      status: 404,
    })
  }
  return tx(async (q) => {
    await q('select id from users where id=$1 for update', [u.id])
    const [current] = await q(
      "select * from subscriptions where user_id=$1 and status='active' and expires>now()",
      [u.id],
    )
    if (b.action === 'cancel') {
      requireThat(
        current && current.provider !== 'store',
        'Manage this plan in the test store.',
      )
      if (current.provider === 'stripe') {
        requireThat(stripe)
        await stripe.subscriptions.update(current.external_id, {
          cancel_at_period_end: true,
        })
        await q('update subscriptions set renew=false where user_id=$1', [u.id])
      } else
        await record(
          q,
          u.id,
          crypto.randomUUID(),
          current.plan,
          'local',
          null,
          current.period,
          new Date(),
          false,
          'cancelled',
          {},
        )
      return {}
    }
    requireThat(b.action === 'checkout', 'Unknown action', 400)
    const tier = plan.parse(b.plan),
      cycle = period.parse(b.period)
    const [p] = await q('select * from plans where id=$1 and available', [tier])
    requireThat(p, 'Plan unavailable.')
    const cents = Math.round((p[cycle] * (100 - p.discount)) / 100)
    requireThat(
      cents === b.amount && b.currency === p.currency,
      'Price changed. Reload first.',
      409,
    )
    requireThat(
      !current || current.provider === 'local',
      'An external plan is already active. Cancel it before switching.',
    )
    if (stripe) {
      requireThat(u.verified, 'Verify your email first.')
      const [old] = await q(
        'select * from checkout where user_id=$1 and expires>now()',
        [u.id],
      )
      if (old) {
        const pending = await stripe.checkout.sessions.retrieve(old.session)
        requireThat(
          pending.status === 'open',
          'Waiting for checkout confirmation.',
          409,
        )
        return { url: old.url }
      }
      const session = await stripe.checkout.sessions.create(
        {
          mode: 'subscription',
          client_reference_id: u.id,
          customer_email: u.email!,
          success_url: origin + '/#plans',
          cancel_url: origin + '/#plans',
          allow_promotion_codes: true,
          subscription_data: { metadata: { uid: u.id, tier, cycle } },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: p.currency.toLowerCase(),
                unit_amount: cents,
                recurring: { interval: cycle === 'monthly' ? 'month' : 'year' },
                product_data: { name: 'Piplo ' + p.name },
              },
            },
          ],
        },
        {
          idempotencyKey: [
            u.id,
            tier,
            cycle,
            cents,
            Math.floor(Date.now() / 3600000),
          ].join('.'),
        },
      )
      await q(
        'insert into checkout values($1,$2,$3,$4) on conflict(user_id) do update set session=$2,expires=$3,url=$4',
        [u.id, session.id, new Date(session.expires_at * 1000), session.url],
      )
      return { url: session.url }
    }
    if (current?.plan === tier && current.period === cycle) return {}
    const end = new Date()
    end.setUTCDate(end.getUTCDate() + (cycle === 'monthly' ? 30 : 365))
    await record(
      q,
      u.id,
      crypto.randomUUID(),
      tier,
      'local',
      null,
      cycle,
      end,
      false,
      'active',
      { amount: cents, currency: p.currency },
    )
    return {}
  })
}
export function verify(raw: Buffer, sig: string, secret: string) {
  return Stripe.webhooks.constructEvent(raw, sig, secret)
}
export function registerStripe(app: express.Express) {
  app.post(
    '/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      requireThat(stripe && !production)
      let event: Stripe.Event
      try {
        event = verify(
          req.body,
          req.get('stripe-signature') || '',
          process.env.STRIPE_WEBHOOK_SECRET!,
        )
      } catch {
        return res.sendStatus(400)
      }
      requireThat(!event.livemode)
      if (
        [
          'customer.subscription.created',
          'customer.subscription.updated',
          'customer.subscription.deleted',
        ].includes(event.type)
      ) {
        const external = (event.data.object as Stripe.Subscription).id
        await tx(async (q) => {
          const uid = z
            .string()
            .uuid()
            .parse((event.data.object as Stripe.Subscription).metadata.uid)
          if (
            !(await q('select id from users where id=$1 for update', [uid]))
              .length
          )
            return
          if (
            (await q('select 1 from payments where id=$1', [event.id])).length
          )
            return
          const sub = await stripe.subscriptions.retrieve(external)
          const [active] = await q(
            "select external_id from subscriptions where user_id=$1 and status='active' and expires>now()",
            [uid],
          )
          if (active && active.external_id !== external) return
          requireThat(!sub.livemode && sub.metadata.uid === uid)
          const item = sub.items.data[0]
          await record(
            q,
            uid,
            event.id,
            plan.parse(sub.metadata.tier),
            'stripe',
            external,
            period.parse(sub.metadata.cycle),
            new Date(item.current_period_end * 1000),
            !sub.cancel_at_period_end,
            ['active', 'trialing'].includes(sub.status) ? 'active' : sub.status,
            { amount: item.price.unit_amount, currency: item.price.currency },
          )
          if (sub.status === 'active')
            await q('delete from checkout where user_id=$1', [uid])
        })
      }
      res.json({ received: true })
    },
  )
}
