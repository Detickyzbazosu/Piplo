import { Capacitor } from '@capacitor/core'
import { useState } from 'react'
import { api, Field, Page, Select, Tile, Avatar, useApp, goals } from './core'
import {
  UserCircle,
  Crown,
  Flag,
  Sliders,
  Question,
  ArrowRight,
  Export,
  Trash,
  ShieldCheck,
  Bell,
  Medal,
  BookOpen,
} from '@phosphor-icons/react'
import { forget } from './cache'
import { Downloads } from './Downloads'
export function Account() {
  const { s, page, change, go, reload, toast, report } = useApp()
  const [p, set] = useState({
    ...s.profile.prefs,
    name: s.profile.name,
    course: s.profile.course,
  } as any)
  const [busy, wait] = useState(false)
  const bind = (key: string) => ({
    value: p[key],
    onChange: (e: any) => set({ ...p, [key]: e.target.value }),
  })
  const toggle = (key: string, title: string) => (
    <label className="row">
      <input
        type="checkbox"
        checked={!!p[key]}
        onChange={(e) => set({ ...p, [key]: e.target.checked })}
      />
      {title}
    </label>
  )
  const titles: any = {
    login: 'Sign in',
    register: 'Create account',
    forgot: 'Reset password',
    reset: 'Save password',
    verify: 'Verify email',
    delete: 'Delete account',
  }
  if (page === 'welcome')
    return (
      <section className="page">
        <div className="hero">
          <div className="heroContent">
            <span className="eyebrow">Meet Piplo</span>
            <h1>A little language every day</h1>
            <button className="primary" onClick={() => go('onboarding')}>
              Start learning <ArrowRight />
            </button>
          </div>
        </div>
        <h2>Find the words for your next adventure.</h2>
        <p>
          Start with everyday phrases. Try a conversation, check what you
          remember and revisit tricky words at your own pace.
        </p>
        <div className="row">
          <button className="secondary" onClick={() => go('register')}>
            Create account
          </button>
          <button className="link" onClick={() => go('login')}>
            Sign in
          </button>
        </div>
      </section>
    )
  if (titles[page])
    return (
      <Page title={titles[page]}>
        <form
          className="card stack compact"
          onSubmit={async (e) => {
            e.preventDefault()
            wait(true)
            try {
              const b = Object.fromEntries(new FormData(e.currentTarget))
              await api('auth', {
                action: page,
                ...b,
                code: location.hash.split('/')[1],
              })
              if (page === 'delete') await forget()
              await reload()
              if (page === 'forgot')
                toast(
                  'If the address exists, check the inbox for a recovery link.',
                )
              if (page === 'verify') toast('Email verified.')
              if (page === 'register')
                toast('Open your verification link within 30 minutes.')
              go(
                page === 'register'
                  ? 'onboarding'
                  : page === 'delete'
                    ? 'welcome'
                    : ['forgot', 'reset'].includes(page)
                      ? 'login'
                      : 'learn',
              )
            } finally {
              wait(false)
            }
          }}
        >
          {location.hash.includes('provider-error') && (
            <p>
              Sign-in could not be completed. If the email already belongs to an
              account, use the original sign-in method.
            </p>
          )}
          {['login', 'register'].includes(page) &&
            !Capacitor.isNativePlatform() &&
            s.providers.map((provider) => (
              <button
                type="button"
                className="secondary"
                key={provider}
                onClick={async () => {
                  const { url } = await api('begin', { provider })
                  location.assign(url)
                }}
              >
                Continue with {provider}
              </button>
            ))}
          {page === 'register' && (
            <Field name="name" label="Display name" required maxLength={40} />
          )}
          {['login', 'forgot', 'register'].includes(page) && (
            <Field
              name="email"
              label="Email"
              type="email"
              required
              autoComplete="email"
            />
          )}
          {page === 'delete' && (
            <p>
              If you signed in with Google or Apple, set a password through
              recovery before deletion. This permanently removes your Piplo
              profile, progress and test plan. Clear downloads on your other
              devices as well.
            </p>
          )}
          {page === 'verify' && (
            <p>Confirm this address for your Piplo account.</p>
          )}
          {!['forgot', 'verify'].includes(page) &&
            (page !== 'delete' || s.email) && (
              <Field
                name="password"
                label="Password · 12 characters minimum"
                type="password"
                minLength={12}
                maxLength={128}
                required
                autoComplete={
                  page === 'login' ? 'current-password' : 'new-password'
                }
              />
            )}
          {s.local && ['register', 'forgot'].includes(page) && (
            <small>
              Development mode · Without SMTP, links are delivered to the
              server’s .data-mail.log file.
            </small>
          )}
          <button className="primary" disabled={busy}>
            {busy ? 'Please wait…' : titles[page]}
          </button>
          {page === 'login' && (
            <>
              <button
                type="button"
                className="link"
                onClick={() => go('forgot')}
              >
                Forgot password?
              </button>
              <button
                type="button"
                className="link"
                onClick={() => go('register')}
              >
                Create an account
              </button>
            </>
          )}
          <button
            type="button"
            className="link"
            onClick={() => go(page === 'register' ? 'login' : 'settings')}
          >
            {page === 'register'
              ? 'Already registered? Sign in'
              : 'Back to settings'}
          </button>
        </form>
      </Page>
    )
  if (['goals', 'profile', 'onboarding', 'settings'].includes(page)) {
    const setup = page === 'onboarding',
      settings = page === 'settings'
    return (
      <Page
        title={
          setup
            ? 'Set up your learning'
            : settings
              ? 'Settings'
              : page === 'goals'
                ? 'Learning goals'
                : 'Your profile'
        }
      >
        {settings && (
          <Tile
            icon={UserCircle}
            title={s.email || 'Guest learner'}
            sub={
              s.email
                ? 'Your profile'
                : 'Create an account to sync across devices'
            }
            onClick={() => go(s.email ? 'profile' : 'register')}
          />
        )}
        {!s.email && !setup && (
          <div className="row">
            <button className="link" onClick={() => go('login')}>
              Sign in
            </button>
            <button className="link" onClick={() => go('register')}>
              Create account
            </button>
          </div>
        )}
        {s.email && !s.verified && (
          <button
            className="link"
            onClick={async () => {
              await api('auth', { action: 'resend' })
              toast('Verification link sent.')
            }}
          >
            Resend verification link
          </button>
        )}
        <form
          className="card stack"
          onSubmit={async (e) => {
            e.preventDefault()
            const { name, course, ...settings } = p
            if (p.remind && !s.profile.prefs.remind) {
              if (
                !('Notification' in window) ||
                (await Notification.requestPermission()) !== 'granted'
              ) {
                toast('Notifications are unavailable or blocked.')
                return
              }
            }
            await change(
              {
                name,
                course,
                settings: {
                  ...settings,
                  daily: Number(settings.daily),
                  voice: Number(settings.voice || 0),
                },
              },
              setup ? 'placement' : page === 'goals' ? 'learn' : undefined,
            )
            toast('Saved')
          }}
        >
          {(setup || page === 'profile') && (
            <>
              <Field
                label="Display name"
                required
                maxLength={40}
                {...bind('name')}
              />
              <div className="row wrap">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <button
                    aria-label={'Avatar ' + (i + 1)}
                    className={'round ' + (p.avatar === i ? 'picked' : '')}
                    key={i}
                    type="button"
                    onClick={() => set({ ...p, avatar: i })}
                  >
                    <Avatar n={i} />
                  </button>
                ))}
              </div>
              <Select
                label="My first language"
                options={s.languages.map((l) => [l.code, l.name])}
                {...bind('native')}
              />
              <Select
                label="I want to learn"
                options={s.courses.map((c) => [
                  c.id,
                  c.name + ' · from ' + c.source,
                ])}
                {...bind('course')}
              />
              <small>These draft courses use English explanations.</small>
            </>
          )}
          {!settings && (
            <div className="grid">
              <Select label="My motivation" options={goals} {...bind('goal')} />
              <Select
                label="Daily goal"
                options={[10, 20, 30, 50, 80, 100].map((n) => [n, n + ' XP'])}
                {...bind('daily')}
              />
            </div>
          )}
          {settings && (
            <>
              <h3>Appearance and accessibility</h3>
              <div className="grid">
                <Select
                  label="Theme"
                  options={['light', 'dark']}
                  {...bind('theme')}
                />
                <Select
                  label="Navigation labels"
                  options={[
                    ['en', 'English'],
                    ['sk', 'Slovenčina'],
                  ]}
                  {...bind('language')}
                />
              </div>
              {toggle('motion', 'Reduce motion')}
              {toggle('big', 'Larger text')}
              {toggle('mute', 'Show transcripts by default')}
              {toggle('autoplay', 'Play listening prompts automatically')}
              {toggle('slow', 'Prefer slow playback for quick listens')}
              <Select
                label="Preferred voice when available"
                {...bind('voice')}
                options={[
                  [0, 'Dialogue cast'],
                  [1, 'Voice 1'],
                  [2, 'Voice 2'],
                  [3, 'Voice 3'],
                  [4, 'Voice 4'],
                ]}
              />
              <small>
                Recorded lines use the available cast. Device voices depend on
                the language packs installed.
              </small>
              <h3>Notifications</h3>
              {toggle('updates', 'Show course announcements')}
              {toggle('remind', 'Daily reminder while Piplo is open')}
              {p.remind && (
                <>
                  <Field
                    label={'Time in ' + p.tz}
                    type="time"
                    min="08:00"
                    max="20:59"
                    {...bind('time')}
                  />
                  <small>Quiet hours are 9 pm to 8 am.</small>
                </>
              )}
            </>
          )}
          <button className="primary">
            Save{setup ? ' and continue' : ''}
          </button>
        </form>
        {settings && (
          <>
            <Tile
              icon={Flag}
              title="Learning goals"
              onClick={() => go('goals')}
            />
            <Tile
              icon={Bell}
              title="Notifications"
              onClick={() => go('notifications')}
            />
            <Tile
              icon={Crown}
              color="purple"
              title="Membership"
              onClick={() => go('plans')}
            />
            <Downloads />
            <Tile
              icon={Export}
              title="Export your data"
              onClick={async () => {
                const data = await api('export')
                const a = document.createElement('a')
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(data, null, 2)], {
                    type: 'application/json',
                  }),
                )
                a.download = 'piplo.json'
                a.click()
                setTimeout(() => URL.revokeObjectURL(a.href), 1000)
              }}
            />
            <div className="row wrap">
              {['privacy', 'terms', 'help', 'welcome'].map((x) => (
                <button key={x} className="link" onClick={() => go(x)}>
                  {x}
                </button>
              ))}
            </div>
            <button className="link danger" onClick={() => go('delete')}>
              Delete account
            </button>
          </>
        )}
      </Page>
    )
  }
  if (page === 'notifications')
    return (
      <Page title="Notifications">
        <button className="link" onClick={() => go('settings')}>
          Manage reminders
        </button>
        {p.updates && s.platform.announcement && (
          <div className="card">{s.platform.announcement}</div>
        )}
        {s.notices.length ? (
          s.notices.map((n) => (
            <div key={n.id} className="card">
              {n.message}
              <small>{new Date(n.created).toLocaleString()}</small>
            </div>
          ))
        ) : (
          <p>Your completed lessons will appear here.</p>
        )}
      </Page>
    )
  if (['privacy', 'terms'].includes(page))
    return (
      <Page
        title={page === 'privacy' ? 'Privacy notice' : 'Terms of use'}
        sub="Internal draft · Requires professional review before release."
      >
        <section className="card stack">
          {page === 'privacy' ? (
            <>
              <h3>What is saved</h3>
              <p>
                We use an essential session cookie. We store a learner ID, email
                if supplied, a password hash, preferences, scores, review dates
                and subscription events. A guest profile is created on first
                use. Reports include the text you send.
              </p>
              <h3>Your choices</h3>
              <p>
                Weekly rankings are off by default. Joining shows your display
                name and weekly XP. Test ads use no external trackers.
                Microphone and voice services may process audio outside Piplo.
                Connected tutoring sends your question and recent conversation
                to OpenAI. Leave out personal details.
              </p>
              <p>
                Use Settings to export or delete your data. Remove downloaded
                lessons from each device. The owner must specify contacts, legal
                bases, retention and backup schedules, countries, providers, age
                requirements and rights procedures before launch.
              </p>
            </>
          ) : (
            <>
              <p>
                Piplo is an internal learning preview. Course drafts may contain
                mistakes. Quiz results are informal and do not certify
                proficiency. Review automated feedback with a teacher.
              </p>
              <p>
                Use your own account. Avoid posting identifying or sensitive
                details. Do not misuse the service or disrupt other learners.
                Test subscriptions have no cash value or real charges.
              </p>
              <p>
                The owner must review age rules, ownership, billing, renewal,
                refunds, cancellation, termination, dispute procedures and local
                consumer rights before offering a public service.
              </p>
            </>
          )}
        </section>
      </Page>
    )
  return (
    <Page title="Help center">
      <div className="card stack">
        {[
          [
            'How do I keep my progress?',
            'Register from the account menu before clearing cookies. Signing in to an existing account switches to its saved progress.',
          ],
          [
            'Can I skip audio?',
            'Open the transcript on listening questions. Speaking exercises also accept typed phrases.',
          ],
          [
            'Where are my courses?',
            'Use the flag at the top to switch languages. All units opens the unit list.',
          ],
          [
            'How do I change plans?',
            'Open Membership from Settings. Development subscriptions use test payments only.',
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
      <button className="primary" onClick={() => report('Help center')}>
        Send feedback or report an issue
      </button>
      <button className="link" onClick={() => go('welcome')}>
        About Piplo
      </button>
    </Page>
  )
}
