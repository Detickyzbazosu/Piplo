import { useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { Crown, Check, ArrowRight } from '@phosphor-icons/react'
import { Page, api, useApp } from './core'
const mobile = Capacitor.isNativePlatform(),
  key =
    Capacitor.getPlatform() === 'ios'
      ? import.meta.env.VITE_RC_IOS
      : import.meta.env.VITE_RC_ANDROID
async function store(id: string, product?: string) {
  if (!key?.startsWith('test_'))
    throw Error('A RevenueCat Test Store key is required.')
  const { Purchases } = await import('@revenuecat/purchases-capacitor')
  if (!(await Purchases.isConfigured()).isConfigured)
    await Purchases.configure({ apiKey: key, appUserID: id })
  else await Purchases.logIn({ appUserID: id })
  if (product) {
    const item = (
      await Purchases.getOfferings()
    ).current?.availablePackages.find((p) => p.product.identifier === product)
    if (!item) throw Error('Test product unavailable.')
    await Purchases.purchasePackage({ aPackage: item })
  } else await Purchases.restorePurchases()
  await api('billing', { action: 'restore' })
}
export function Plans() {
  const { s, reload, go, toast } = useApp()
  const [cycle, set] = useState('monthly'),
    [tier, select] = useState<any>(),
    [busy, wait] = useState(false)
  const amount = (t: any) => Math.round((t[cycle] * (100 - t.discount)) / 100)
  const money = (t: any) =>
    new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: t.currency,
    }).format(amount(t) / 100)
  async function purchase(action: string) {
    wait(true)
    try {
      if (mobile && key && action !== 'cancel') {
        if (!s.email) return go('register')
        await store(s.profile.user_id, tier?.id && tier.id + '_' + cycle)
      } else {
        const r = await api('billing', {
          action,
          plan: tier?.id,
          period: cycle,
          amount: tier && amount(tier),
          currency: tier?.currency,
        })
        if (r.url) {
          location.assign(r.url)
          return
        }
      }
      await reload()
      select(undefined)
      toast('Membership updated')
    } finally {
      wait(false)
    }
  }
  if (tier)
    return (
      <Page title="Test checkout">
        <div className="card stack">
          <h2>
            {tier.name} · {money(tier)} /{' '}
            {cycle === 'annual' ? 'year' : 'month'}
          </h2>
          <p>
            No real charge.{' '}
            {s.stripe || (mobile && key)
              ? 'Test subscription renews automatically until cancelled. Review the provider price before confirming.'
              : 'Local simulation expires in ' +
                (cycle === 'monthly' ? 30 : 365) +
                ' days. Replaces your previous test plan immediately. No automatic renewal.'}
          </p>
          <button
            disabled={busy}
            className="primary"
            onClick={() => purchase('checkout')}
          >
            Confirm test subscription
          </button>
          <button className="link" onClick={() => select(undefined)}>
            Back to plans
          </button>
        </div>
      </Page>
    )
  return (
    <Page title="Membership" sub="Test mode only · No live purchases">
      <div className="row">
        {['monthly', 'annual'].map((c) => (
          <button
            key={c}
            className={'secondary ' + (cycle === c ? 'selected' : '')}
            onClick={() => set(c)}
          >
            {c === 'annual' ? 'Annual' : 'Monthly'}
          </button>
        ))}
      </div>
      <div className="grid">
        {s.plans
          .filter((t) => t.available || t.id === s.plan)
          .map((t) => (
            <div key={t.id} className="card stack">
              <div className="row">
                <Crown weight="duotone" />
                <h2>{t.name}</h2>
              </div>
              <h3>
                {money(t)} / {cycle === 'annual' ? 'year' : 'month'}
              </h3>
              {t.discount > 0 && <b>{t.discount}% off</b>}
              {t.features.map((f: string) => (
                <span className="row" key={f}>
                  <Check color="var(--teal)" />
                  {f}
                </span>
              ))}
              <small>{t.quota} tutor messages per day when connected</small>
              {t.id === s.plan &&
              (t.id === 'free' || cycle === s.subscription?.period) ? (
                <b>Current plan</b>
              ) : (
                t.id !== 'free' &&
                s.local &&
                (!mobile || key || !s.stripe) &&
                (s.plan === 'free' || s.subscription?.provider === 'local') && (
                  <button className="primary" onClick={() => select(t)}>
                    Choose {t.name}
                  </button>
                )
              )}
            </div>
          ))}
      </div>
      {s.subscription && (
        <div className="card stack">
          <h3>Manage plan</h3>
          <span>
            {s.subscription.provider} · {s.subscription.status} ·{' '}
            {s.subscription.renew ? 'Renews' : 'Ends'}{' '}
            {new Date(s.subscription.expires).toLocaleDateString()}
          </span>
          {s.plan !== 'free' && s.subscription.provider === 'store' ? (
            <p>Manage this test subscription through RevenueCat.</p>
          ) : (
            s.plan !== 'free' &&
            (s.subscription.renew || s.subscription.provider === 'local') && (
              <button
                disabled={busy}
                className="secondary"
                onClick={() => purchase('cancel')}
              >
                {s.subscription.provider === 'local'
                  ? 'Cancel test plan now'
                  : 'Stop renewal'}
              </button>
            )
          )}
        </div>
      )}
      {mobile && key && (
        <button className="secondary" onClick={() => purchase('restore')}>
          Restore purchases
        </button>
      )}
      <button
        className="link"
        onClick={() => reload().then(() => toast('Access refreshed'))}
      >
        Refresh access
      </button>
      {!!s.payments.length && (
        <div className="card stack">
          <h3>Test billing history</h3>
          {s.payments.map((b, i) => (
            <div key={i}>
              {new Date(b.created).toLocaleDateString()} · {b.details.tier} ·{' '}
              {b.kind}
            </div>
          ))}
        </div>
      )}
    </Page>
  )
}
