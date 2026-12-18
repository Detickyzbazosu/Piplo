import { Trail } from './Trail'
import { Words } from './Words'
import {
  ArrowRight,
  Lightning,
  Target,
  Check,
  Clock,
  BookOpen,
  BookmarkSimple,
  PencilSimple,
} from '@phosphor-icons/react'
import { Progress, useApp, pickLesson, Speak } from './core'
import { stats, localDay } from '../shared/model'
function Aside() {
  const { s, go } = useApp(),
    p = s.profile.prefs
  const a = stats(s),
    day = a.today - a.monday
  const runs = s.runs.filter((r) => localDay(r.created, p.tz) === a.today)
  const words = s.lessons.filter((l) => !l.locked).flatMap((l) => l.words)
  const word = words[a.today % words.length]
  const quests = [
    {
      icon: BookOpen,
      title: 'Complete 2 lessons',
      num: runs.filter((r) => r.kind === 'lesson').length,
      max: 2,
      tone: 'blue',
    },
    {
      icon: Target,
      title: 'Get 10 answers right',
      num: runs.reduce((n, r) => n + r.score, 0),
      max: 10,
      tone: 'pink',
    },
    {
      icon: Lightning,
      title: 'Earn 50 XP',
      num: a.daily,
      max: 50,
      tone: 'amber',
    },
  ]
  return (
    <aside className="right">
      <section className="card goal">
        <div className="row split">
          <h3>Daily goal</h3>
          <button className="link" onClick={() => go('goals')}>
            Edit <PencilSimple weight="bold" size={15} />
          </button>
        </div>
        <div className="row goalbody">
          <div
            className="donut"
            style={{
              background:
                'conic-gradient(var(--teal) ' +
                Math.min(100, (a.daily / p.daily) * 100) +
                '%,var(--track) 0)',
            }}
          >
            <div>
              <Lightning weight="fill" className="bolt" />
            </div>
          </div>
          <div>
            <h2>
              {a.daily} <span className="lighter">/ {p.daily} XP</span>
            </h2>
            <small>
              {a.daily >= p.daily
                ? 'Goal reached!'
                : a.daily
                  ? 'Keep it up!'
                  : 'Ready when you are!'}
            </small>
          </div>
        </div>
        <div className="week">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div className={day === i ? 'today' : ''} key={i}>
              {d}
              <span className={a.week[i] ? 'achieved' : ''}>
                {a.week[i] ? <Check weight="bold" /> : day === i ? <i /> : null}
              </span>
            </div>
          ))}
        </div>
      </section>
      <section className="card quests">
        <div className="row split">
          <h3>Daily quests</h3>
          <span className="muted row tiny">
            <Clock />{' '}
            {Math.max(
              1,
              24 -
                Number(
                  new Intl.DateTimeFormat('en-GB', {
                    hour: '2-digit',
                    timeZone: p.tz,
                    hourCycle: 'h23',
                  }).format(new Date()),
                ),
            )}
            h left
          </span>
        </div>
        {quests.map(({ icon: Icon, title, num, max, tone }) => (
          <button
            key={title}
            className="quest row"
            onClick={() => go('progress')}
          >
            <span className={'qicon ' + tone}>
              <Icon weight={tone === 'amber' ? 'fill' : 'duotone'} />
            </span>
            <div className="grow">
              <b>{title}</b>
              <div className="row">
                <Progress n={num} total={max} tone={tone} />
                <small>
                  {Math.min(max, num)}/{max}
                </small>
              </div>
            </div>
          </button>
        ))}
      </section>
      {word && (
        <section className="card word">
          <div className="row split">
            <div className="row tiny">
              <BookmarkSimple weight="fill" /> Word of the day
            </div>
            <Speak text={word[0]} />
          </div>
          <h2 dir="auto">
            <Words text={word[0]} meaning={word[1]} />
          </h2>
          <span>{word[1]}</span>
          <BookOpen className="wordart" weight="duotone" />
        </section>
      )}
    </aside>
  )
}
export function Home() {
  const { s, start, go } = useApp(),
    suggested = pickLesson(s)
  if (!suggested)
    return (
      <section className="card">
        <h2>No available lessons</h2>
        <p>Choose another course or check back after publication.</p>
        <button className="primary" onClick={() => go('courses')}>
          Courses
        </button>
      </section>
    )
  const next = suggested,
    draft = s.drafts?.find((d) => d.lesson === next.id)
  const course = s.courses.find((c) => c.id === s.profile.course)
  return (
    <div className="dashboard">
      <section className="maincol">
        <section className="hero">
          <div className="heroContent">
            <span className="eyebrow">
              {next.cefr} <i /> Lesson {next.position}
            </span>
            <h1 className={next.title.length > 25 ? 'long' : ''}>
              {next.title}
            </h1>
            <button
              className="primary big"
              onClick={() => (next.locked ? go('plans') : start(next))}
            >
              {draft
                ? 'Resume lesson'
                : next.locked
                  ? 'View Plus'
                  : next.done
                    ? 'Review lesson'
                    : s.runs.length
                      ? 'Continue'
                      : 'Start lesson'}
              <ArrowRight weight="bold" />
            </button>
          </div>
        </section>
        <div className="row split pathTitle">
          <h2>Learning path</h2>
          <span className="muted">
            {s.lessons.filter((l) => l.done).length} / {s.lessons.length}{' '}
            lessons
          </span>
        </div>
        <Trail next={next} />
        <small className="status">
          {course.status === 'published'
            ? 'Published'
            : 'Draft · Awaiting teacher review'}{' '}
          · {course.title}
        </small>
      </section>
      <Aside />
    </div>
  )
}
