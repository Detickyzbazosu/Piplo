import React, { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  Barbell,
  Books,
  Sparkle,
  ChartBar,
  Medal,
  Trophy,
  GearSix,
  Question,
  Bell,
  Crown,
  Lightning,
  Fire,
  CaretDown,
  UserCircle,
  DotsThree,
  SignIn,
  ShieldCheck,
  ArrowRight,
  X,
  GraduationCap,
  House,
  ChatsCircle,
  CloudSlash,
} from '@phosphor-icons/react'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/nunito'
import './styles.css'
import './journey.css'
import {
  api,
  AppContext,
  pickLesson,
  Avatar,
  Brand,
  Country,
  local,
  type Session,
} from './core'
import { stats, type State } from '../shared/model'
import { sync, fallback, forget, status } from './cache'
import { Capacitor } from '@capacitor/core'
if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
import { Home } from './Home'
import { Player } from './Player'
const More = React.lazy(() =>
  import('./More').then((m) => ({ default: m.More })),
)
const routes = [
  ['learn', 'Learn', 'Učiť sa', BookOpen],
  ['practice', 'Practice', 'Cvičenie', Barbell],
  ['library', 'Library', 'Knižnica', Books],
  ['tutor', 'AI Tutor', 'AI lektor', Sparkle],
  ['progress', 'Progress', 'Pokrok', ChartBar],
  ['achievements', 'Achievements', 'Úspechy', Medal],
  ['league', 'Leaderboard', 'Rebríček', Trophy],
  ['settings', 'Settings', 'Nastavenia', GearSix],
  ['help', 'Help center', 'Pomoc', Question],
] as const
const current = () =>
  location.hash.slice(1).split('/')[0] ||
  (location.pathname === '/admin' ? 'admin' : 'learn')
function App() {
  const [s, set] = useState<State>(),
    [page, path] = useState(current),
    [msg, note] = useState(''),
    timer = useRef<any>(0),
    [switching, switchCourse] = useState(false),
    [menu, open] = useState(''),
    [session, play] = useState<Session>(),
    [error, fail] = useState(''),
    [offline, off] = useState(false),
    [issue, report] = useState<string>()
  function toast(text: string) {
    note(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => note(''), 5500)
  }
  async function reload() {
    try {
      const data = await api('state', { tz: local() })
      set(data)
      off(false)
      fail('')
      try {
        if (await sync(data)) {
          set(await api('state'))
          toast('Offline lessons synced.')
        }
      } catch (e: any) {
        toast(e.message)
      }
    } catch (e) {
      if (!(e instanceof TypeError)) throw e
      set(await fallback())
      off(true)
    }
  }
  function go(p: string) {
    open('')
    location.hash = p
    path(p.split('/')[0])
    window.scrollTo(0, 0)
  }
  async function change(body: any, p?: string) {
    const moving = body.course && body.course !== s?.profile.course
    if (moving) switchCourse(true)
    try {
      await api('update', body)
      await reload()
      if (p) go(p)
    } finally {
      if (moving) switchCourse(false)
    }
  }
  useEffect(() => {
    reload().catch((e) => fail(e.message))
    const reconnect = () => reload().catch((e) => toast(e.message))
    window.addEventListener('online', reconnect)
    function navigate() {
      path(current())
      open('')
      play(undefined)
      window.scrollTo(0, 0)
    }
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        open('')
        report(undefined)
      }
    }
    function warn(e: PromiseRejectionEvent) {
      toast(e.reason?.message || 'Please try again.')
    }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', close)
    window.addEventListener('unhandledrejection', warn)
    return () => {
      window.removeEventListener('online', reconnect)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', close)
      window.removeEventListener('unhandledrejection', warn)
    }
  }, [])
  useEffect(() => {
    if (!s) return
    const p = s.profile.prefs
    document.documentElement.className = [
      p.theme,
      p.motion ? 'reduce' : '',
      p.big ? 'bigtext' : '',
    ].join(' ')
    if (!p.remind) return
    const check = () => {
      const time = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: p.tz,
        hourCycle: 'h23',
      }).format(new Date())
      if (
        time === p.time &&
        time >= '08:00' &&
        time < '21:00' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const key = s.profile.user_id + new Date().toDateString()
        if (localStorage.getItem('reminded') !== key) {
          new Notification('Piplo', {
            body: 'Ready for a little language practice?',
          })
          localStorage.setItem('reminded', key)
        }
      }
    }
    const interval = setInterval(check, 30000)
    return () => clearInterval(interval)
  }, [s])
  if (!s)
    return (
      <div className="center loading">
        <img alt="" src="/pip.svg" />
        {error ? (
          <>
            <p>{error}</p>
            <button className="primary" onClick={() => location.reload()}>
              Retry
            </button>
          </>
        ) : (
          <span>Opening Piplo…</span>
        )}
      </div>
    )
  const a = stats(s),
    p = s.profile.prefs,
    c = s.courses.find((x) => x.id === s.profile.course)
  const nav = routes.map(([id, en, sk, Icon]) => (
    <button
      key={id}
      aria-label={p.language === 'sk' ? sk : en}
      className={'navitem ' + (id === page ? 'active' : '')}
      onClick={() => go(id)}
    >
      <Icon weight={id === page ? 'fill' : 'regular'} />
      {p.language === 'sk' ? sk : en}
    </button>
  ))
  const openMenu = (n: string) => open(menu === n ? '' : n)
  const provider: React.ContextType<typeof AppContext> = {
    s,
    page,
    go,
    reload,
    change,
    offline,
    toast,
    report,
    start: (lesson, kind = 'lesson', timed) => {
      if (lesson.locked) return go('plans')
      play({ lesson, kind, timed })
      window.scrollTo(0, 0)
    },
  }
  return (
    <AppContext.Provider value={provider}>
      {msg && (
        <button role="status" onClick={() => note('')} className="toast">
          {msg}
          <X />
        </button>
      )}
      {issue !== undefined && (
        <div className="scrim">
          <form
            className="card stack dialog"
            onSubmit={async (e) => {
              e.preventDefault()
              await api('report', {
                message:
                  issue + ' ' + new FormData(e.currentTarget).get('body'),
              })
              report(undefined)
              toast('Thanks! Your report was saved.')
            }}
          >
            <div className="row split">
              <h2>Send feedback</h2>
              <button
                type="button"
                className="round"
                onClick={() => report(undefined)}
              >
                <X />
              </button>
            </div>
            <textarea
              name="body"
              required
              maxLength={1500}
              placeholder="What can we improve? Leave out personal information."
            />
            <button className="primary">Send report</button>
          </form>
        </div>
      )}
      {session ? (
        <Player
          key={session.lesson.id + session.kind}
          session={session}
          exit={() => {
            play(undefined)
            window.scrollTo(0, 0)
          }}
        />
      ) : (
        <>
          {menu && (
            <button
              className="dismiss"
              aria-label="Close menu"
              onClick={() => open('')}
            />
          )}
          <nav className="rail" aria-label="Main">
            <Brand />
            <div className="navgroup">{nav.slice(0, 5)}</div>
            <div className="navgroup">{nav.slice(5, 7)}</div>
            <div className="railbase">
              {s.plan === 'free' && (
                <button className="plus" onClick={() => go('plans')}>
                  <b className="row">
                    <Crown weight="fill" />
                    Piplo Plus
                  </b>
                  <span>Unlock every course and learn ad-free.</span>
                  <strong>
                    Explore Plus <ArrowRight weight="bold" />
                  </strong>
                </button>
              )}
              {nav.slice(7)}
              {s.role && (
                <button className="navitem" onClick={() => go('admin')}>
                  <ShieldCheck />
                  Admin
                </button>
              )}
            </div>
          </nav>
          <nav className="bottom" aria-label="Mobile">
            {nav.slice(0, 4)}
            <button className="navitem" onClick={() => go('more')}>
              <DotsThree weight="bold" />
              More
            </button>
          </nav>
          <div className="shell">
            <header>
              <div className="top">
                <div className="row course">
                  <button
                    className="row"
                    disabled={switching}
                    onClick={() => openMenu('courses')}
                  >
                    {c && <Country code={c.flag} />}
                    {c?.name || 'Courses'}
                    <CaretDown weight="bold" size={16} />
                  </button>
                  <span className="level">
                    {pickLesson(s)?.cefr || s.lessons[0]?.cefr || 'Course'}
                    {' · ' +
                      (s.courses.find((x) => x.id === s.profile.course)
                        ?.status === 'published'
                        ? 'Published'
                        : 'Draft')}
                  </span>
                  {menu === 'courses' && (
                    <div className="popover">
                      {s.courses.map((x) => (
                        <button
                          key={x.id}
                          onClick={() => {
                            open('')
                            change({ course: x.id }, 'learn')
                          }}
                        >
                          <Country code={x.flag} />
                          {x.name}
                        </button>
                      ))}
                      <button className="link" onClick={() => go('courses')}>
                        Browse courses <ArrowRight />
                      </button>
                    </div>
                  )}
                </div>
                <div className="row counters">
                  <button
                    className="row"
                    aria-label={a.streak + ' day streak'}
                    onClick={() => go('progress')}
                  >
                    <Fire className="fire" weight="fill" />
                    {a.streak}
                  </button>
                  <button className="row" onClick={() => go('progress')}>
                    <Lightning className="bolt" weight="fill" />
                    {a.xp} XP
                  </button>
                  <button
                    aria-label="Notifications"
                    className="round bell"
                    onClick={() => go('notifications')}
                  >
                    <Bell weight="bold" />
                  </button>
                  <button
                    aria-label="Account"
                    className="account row"
                    onClick={() => openMenu('account')}
                  >
                    <Avatar n={p.avatar} />
                    <CaretDown weight="bold" size={15} />
                  </button>
                  {menu === 'account' && (
                    <div className="popover rightMenu">
                      <strong>
                        {s.email ? s.profile.name : 'Guest learner'}
                      </strong>
                      {!s.email && (
                        <>
                          <button onClick={() => go('login')}>Sign in</button>
                          <button onClick={() => go('register')}>
                            Create account
                          </button>
                        </>
                      )}
                      <button onClick={() => go('profile')}>Profile</button>
                      <button onClick={() => go('plans')}>Membership</button>
                      <button onClick={() => go('settings')}>Settings</button>
                      {s.email && (
                        <button
                          onClick={async () => {
                            if (
                              (await status())?.queued &&
                              !confirm(
                                'Signing out removes unsynced sessions. Continue?',
                              )
                            )
                              return
                            await api('auth', { action: 'logout' })
                            await forget()
                            location.assign('/#welcome')
                            location.reload()
                          }}
                        >
                          Sign out
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </header>
            <main>
              {offline && (
                <div className="feedback row">
                  <CloudSlash />
                  Offline · Completed lessons will sync when connected.
                </div>
              )}
              {switching ? (
                <p role="status">Loading course…</p>
              ) : page === 'learn' ? (
                <Home key={s.profile.course} />
              ) : page === 'more' ? (
                <div className="stack">
                  {nav.slice(4)}
                  <button className="secondary" onClick={() => go('plans')}>
                    Membership
                  </button>
                  {s.role && (
                    <button className="secondary" onClick={() => go('admin')}>
                      Admin
                    </button>
                  )}
                </div>
              ) : (
                <React.Suspense fallback={<p>Loading…</p>}>
                  <More key={page + s.profile.course} />
                </React.Suspense>
              )}
            </main>
          </div>
        </>
      )}
    </AppContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
