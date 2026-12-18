import { Words } from './Words'
import { Dialogue } from './Dialogue'
import { useState } from 'react'
import {
  BookOpen,
  Barbell,
  Brain,
  Microphone,
  Cards,
  Clock,
  CheckCircle,
  Medal,
  Target,
  Crown,
  Trophy,
  Flag,
  LockKey,
  GraduationCap,
  Waveform,
  ArrowRight,
} from '@phosphor-icons/react'
import {
  badges,
  Page,
  Progress,
  Tile,
  Select,
  useApp,
  pickLesson,
  Country,
  Speak,
  api,
} from './core'
import { stats, shuffle, type State } from '../shared/model'
export function recommend(s: State) {
  const ready = s.lessons.filter((l) => !l.locked)
  const topic: Record<string, number[]> = {
    Travel: [7, 10],
    School: [8, 6],
    'Studying abroad': [8, 10],
    Career: [8, 6],
    Exams: [12, 11],
  }
  const mastery = new Map(s.mastery.map((m) => [m.exercise, m]))
  const current = pickLesson(s)?.id
  const priority = (l: (typeof ready)[number]) =>
    l.questions.reduce(
      (v, e) => {
        const m = mastery.get(e.id)
        return (
          v +
          (m?.ready ? 12 : 0) +
          (m && m.level === 0 ? 8 : 0) +
          (m ? 1 / (m.level + 1) : 0)
        )
      },
      (topic[s.profile.prefs.goal]?.includes(l.number) ? 3 : 0) +
        (l.id === current ? 2 : 0),
    )
  return [...ready].sort((a, b) => priority(b) - priority(a))[0]
}
export function Study() {
  const { s, go, page, start, change } = useApp(),
    a = stats(s),
    p = s.profile.prefs
  const [limit, showMore] = useState(12)
  const [query, search] = useState(''),
    [i, next] = useState(0),
    [back, flip] = useState(false),
    [points, add] = useState(0),
    [custom, choose] = useState(''),
    [timed, time] = useState(false)
  const available = s.lessons.filter((l) => !l.locked),
    words = [
      ...new Map(
        available.flatMap((l) => l.words).map((w) => [w[0], w]),
      ).values(),
    ]
  const [tests] = useState(() =>
    available
      .filter((l) => l.cefr === 'A1' && l.questions[0]?.kind === 'choice')
      .filter((_, idx, all) => idx % Math.ceil(all.length / 8) === 0)
      .map((l) => ({
        ...l.questions[0],
        number: l.number,
        options: shuffle(l.questions[0].options),
      })),
  )
  if (page === 'courses')
    return (
      <Page title="Courses" sub="Choose a language to see its learning path.">
        <div className="grid">
          {s.courses.map((c) => (
            <button
              key={c.id}
              className="card stack"
              onClick={() => change({ course: c.id }, 'learn')}
            >
              <div className="row">
                <Country code={c.flag} />
                <h3>{c.name}</h3>
                {s.profile.course === c.id && (
                  <CheckCircle color="var(--teal)" />
                )}
              </div>
              <div>{c.title}</div>
              <small>
                {c.syllabus
                  ? 'Free A1 · A2–B2 previews'
                  : 'See access by lesson'}{' '}
                · {c.status === 'published' ? 'Published' : 'Draft preview'}
              </small>
            </button>
          ))}
        </div>
        <button className="link" onClick={() => go('placement')}>
          Find your starting unit
        </button>
      </Page>
    )
  if (page === 'league')
    return (
      <Page
        title="Weekly leaderboard"
        sub="Optional · Monday to Sunday, server time. Only your display name and weekly XP appear. Choose a nickname in Profile."
      >
        <button
          className="secondary"
          onClick={() => change({ settings: { league: !p.league } })}
        >
          {p.league ? 'Leave leaderboard' : 'Join leaderboard'}
        </button>
        {s.league.map((l, i) => (
          <div className="card row split" key={i}>
            <b>
              {i + 1}. {l.name}
            </b>
            {l.xp} XP
          </div>
        ))}
        {p.league && !s.league.length && <p>No scores yet this week.</p>}
      </Page>
    )
  if (page === 'achievements')
    return (
      <Page
        title="Achievements"
        sub={Math.floor(a.xp / 10) + ' feathers earned · One for every 10 XP'}
      >
        <div className="grid">
          {badges.map(([title, sub, n], i) => (
            <div className="card stack" key={title}>
              <span className={'square ' + (a.lessons >= n ? 'amber' : '')}>
                {a.lessons >= n ? <Medal weight="fill" /> : <LockKey />}
              </span>
              <h3>{title}</h3>
              <p>{sub}</p>
              <Progress n={a.lessons} total={n} />
            </div>
          ))}
        </div>
      </Page>
    )
  if (page === 'progress')
    return (
      <Page title="Your progress" sub="Across all your languages">
        <div className="grid">
          {[
            ['Experience', a.xp + ' XP'],
            ['Streak', a.streak + ' days'],
            ['Lessons', a.lessons],
            ['Accuracy', a.accuracy + '%'],
            ['Due for review', s.mastery.filter((m) => m.ready).length],
            ['Daily goal', a.daily + ' / ' + p.daily + ' XP'],
          ].map(([k, v]) => (
            <div className="card" key={k}>
              <small>{k}</small>
              <h2>{v}</h2>
            </div>
          ))}
        </div>
        <div className="card stack">
          <h3>Accuracy by exercise · Current course</h3>
          {s.plan === 'free' ? (
            <button className="link" onClick={() => go('plans')}>
              Explore Plus statistics
            </button>
          ) : !s.breakdown?.length ? (
            <small>
              Complete a session to see which exercises need practice.
            </small>
          ) : (
            ['A1', 'A2', 'B1', 'B2'].map((level) => {
              const details = s
                .breakdown!.filter((x) => x.cefr === level)
                .sort((a, b) => a.correct / a.attempts - b.correct / b.attempts)
              return details.length ? (
                <details key={level}>
                  <summary>
                    {level} · {details.reduce((n, x) => n + x.attempts, 0)}{' '}
                    attempts
                  </summary>
                  {details.map((x) => (
                    <div className="row" key={x.kind}>
                      <b>{x.kind}</b>
                      <Progress n={x.correct} total={x.attempts} />
                      <small>
                        {x.correct}/{x.attempts}
                      </small>
                    </div>
                  ))}
                </details>
              ) : null
            })
          )}
        </div>
        <div className="card stack">
          <h3>This week · Earn 100 XP</h3>
          <Progress n={a.week.reduce((n, x) => n + x, 0)} />
          {a.week.map((xp, i) => (
            <div className="row" key={i}>
              <b>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</b>
              <Progress n={xp} total={Math.max(...a.week, p.daily)} />
              <small>{xp} XP</small>
            </div>
          ))}
        </div>
        <Tile
          icon={Medal}
          title="Achievements"
          onClick={() => go('achievements')}
        />
        <Tile
          icon={Trophy}
          title="Weekly leaderboard"
          onClick={() => go('league')}
        />
      </Page>
    )
  if (!available.length)
    return (
      <Page title="Select a course">
        <button className="primary" onClick={() => go('courses')}>
          Browse courses
        </button>
      </Page>
    )
  if (page === 'placement') {
    const test = tests[i],
      unit = tests[Math.min(points, tests.length - 1)]?.number || 1
    return (
      <Page
        title="Find your starting point"
        sub="A short A1 vocabulary check. You can always choose another unit."
      >
        {test ? (
          <div className="card stack">
            <Progress n={i} total={tests.length} />
            <div className="row modelLine">
              <Speak text={test.target} />
              <h2>
                <Words text={test.target} hide />
              </h2>
            </div>
            {test.options.map((o: string) => (
              <button
                className="secondary"
                key={o}
                onClick={() => {
                  if (test.accept.includes(o)) add(points + 1)
                  next(i + 1)
                }}
              >
                {o}
              </button>
            ))}
          </div>
        ) : (
          <div className="card stack">
            <h2>
              {points} / {tests.length} correct
            </h2>
            <p>Suggested starting point · Unit {unit}</p>
            <button
              className="primary"
              onClick={() =>
                change({ course: s.profile.course, placement: unit }, 'learn')
              }
            >
              Start at unit {unit}
            </button>
          </div>
        )}
        <button
          className="link"
          onClick={() =>
            change({ course: s.profile.course, placement: 1 }, 'learn')
          }
        >
          Start from the beginning
        </button>
      </Page>
    )
  }
  if (page === 'flashcards') {
    const w = words[i % words.length]
    return (
      <Page title="Flashcards">
        <Progress n={(i % words.length) + 1} total={words.length} />
        <div className="card center flash" onClick={() => flip(!back)}>
          <button
            className="link"
            onClick={(e) => {
              e.stopPropagation()
              flip(!back)
            }}
          >
            {back ? 'Meaning' : 'Phrase'} · Tap to flip
          </button>
          <h1>{back ? w[1] : <Words text={w[0]} meaning={w[1]} />}</h1>
        </div>
        <div className="row split">
          <Speak text={w[0]} />
          <button
            className="primary"
            onClick={() => {
              flip(false)
              next(i + 1)
            }}
          >
            Next card <ArrowRight />
          </button>
        </div>
      </Page>
    )
  }
  if (page === 'library') {
    const matches = (value: string) =>
      value.toLowerCase().includes(query.toLowerCase())
    const dialogues = available.filter((l) =>
      matches(
        l.title +
          ' ' +
          l.note +
          ' ' +
          l.context +
          ' ' +
          l.cefr +
          ' ' +
          l.heading,
      ),
    )
    const terms = words.filter((w) => matches(w.join(' ')))
    return (
      <Page title="Library">
        <div className="row wrap">
          {['Vocabulary', 'Grammar & dialogues'].map((t, j) => (
            <button
              className={'secondary ' + (i === j ? 'selected' : '')}
              key={j}
              onClick={() => {
                next(j)
                search('')
                showMore(12)
              }}
            >
              {t}
            </button>
          ))}
          <button className="link" onClick={() => go('flashcards')}>
            Flashcards
          </button>
        </div>
        <input
          aria-label="Search library"
          type="search"
          value={query}
          onChange={(e) => {
            search(e.target.value)
            showMore(12)
          }}
          placeholder="Search the library"
        />
        {i ? (
          dialogues.slice(0, limit).map((l) => (
            <div key={l.id} className="card stack">
              <h3>{l.title}</h3>
              <Dialogue lesson={l} />
              <button className="link" onClick={() => start(l)}>
                Open lesson
              </button>
            </div>
          ))
        ) : (
          <div className="card stack">
            {terms.slice(0, limit * 4).map(([word, en], j) => (
              <div key={j} className="row split">
                <div>
                  <b>
                    <Words text={word} meaning={en} />
                  </b>
                  <small>{en}</small>
                </div>
                <Speak text={word} />
              </div>
            ))}
          </div>
        )}
        {(i ? dialogues.length > limit : terms.length > limit * 4) && (
          <button className="secondary" onClick={() => showMore(limit + 12)}>
            Show more
          </button>
        )}
      </Page>
    )
  }
  const best = recommend(s)
  const missed = new Map(
    s.mastery
      .filter((m) => m.misses > 0)
      .map((m) => [m.exercise, Date.parse(m.due)]),
  )
  const scheduled = (id: string) => missed.get(id) ?? Infinity
  const due = (id: string) => Number(scheduled(id) <= Date.now())
  const mistakes = available
    .map((l) => {
      const questions = l.questions
        .filter((e) => missed.has(e.id))
        .sort((a, b) => scheduled(a.id) - scheduled(b.id))
      return { ...l, questions, due: questions.filter((e) => due(e.id)).length }
    })
    .filter((l) => l.questions.length)
    .sort((a, b) => scheduled(a.questions[0].id) - scheduled(b.questions[0].id))
  const picked = available.find((l) => l.id === custom) || best
  return (
    <Page
      title="Practice"
      sub="Revisit a phrase, speak out loud or prepare for your next unit."
    >
      <div className="card stack">
        <span className="label">Suggested review</span>
        <h2>{best.title}</h2>
        <p>
          <Words text={best.note} smart />
        </p>
        <button className="primary" onClick={() => start(best, 'practice')}>
          Practice now <ArrowRight />
        </button>
      </div>
      <Tile
        icon={Cards}
        title="Flashcards"
        sub={words.length + ' phrases'}
        onClick={() => go('flashcards')}
      />
      <Tile
        icon={Microphone}
        title="Speaking practice"
        sub={'Read aloud or type · ' + picked.title}
        color="purple"
        onClick={() =>
          start(
            {
              ...picked,
              questions: picked.questions.filter(
                (e) => e.kind !== 'match' && e.kind !== 'image',
              ),
            },
            'speech',
          )
        }
      />
      <Tile
        icon={Target}
        title="Mistake review"
        sub={mistakes.length + ' lessons · Spaced review'}
        color="pink"
        onClick={() => go('mistakes')}
      />
      {page === 'mistakes' &&
        (mistakes.length ? (
          mistakes.map((l) => (
            <Tile
              key={l.id}
              title={l.title}
              icon={Brain}
              sub={
                l.questions.length +
                ' to review · ' +
                (l.due ? l.due + ' due now' : 'Practise early')
              }
              onClick={() =>
                start(l, s.plan === 'free' ? 'practice' : 'review')
              }
            />
          ))
        ) : (
          <p>No mistakes to review in this course.</p>
        ))}
      <div className="card stack">
        <h3>Choose a session</h3>
        <Select
          label="Lesson"
          value={picked.id}
          onChange={(e: any) => choose(e.target.value)}
          options={available.map((l) => [l.id, l.title])}
        />
        <label className="row">
          <input
            type="checkbox"
            checked={timed}
            onChange={() => time(!timed)}
          />
          Show a stopwatch
        </label>
        <button
          className="secondary"
          onClick={() => start(picked, 'practice', timed)}
        >
          Start practice
        </button>
      </div>
      <Tile
        icon={GraduationCap}
        title="Placement check"
        onClick={() => go('placement')}
      />
    </Page>
  )
}
