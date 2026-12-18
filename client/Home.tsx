import { useState } from 'react'
import {
  ArrowRight,
  CaretDown,
  Lightning,
  Target,
  Check,
  HandWaving,
  ChatCircleDots,
  Heart,
  Trophy,
  CheckCircle,
  CaretRight,
  LockKey,
  Play,
  Clock,
  BookOpen,
  Star,
  BookmarkSimple,
  PencilSimple,
  Fire,
  Medal,
  MapTrifold,
  Headphones,
  PaperPlaneTilt,
  Books,
  FlagCheckered,
} from '@phosphor-icons/react'
import { Progress, useApp, pickLesson, Speak } from './core'
import { stats, localDay } from '../shared/model'
const icons = [
  HandWaving,
  ChatCircleDots,
  Heart,
  Trophy,
  BookOpen,
  Headphones,
  PaperPlaneTilt,
  FlagCheckered,
]
const colors = [
  'teal',
  'purple',
  'pink',
  'amber',
  'blue',
  'teal',
  'purple',
  'amber',
]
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
          <h2 dir="auto">{word[0]}</h2>
          <span>{word[1]}</span>
          <BookOpen className="wordart" weight="duotone" />
        </section>
      )}
    </aside>
  )
}
export function Home() {
  const { s, start, go } = useApp(),
    next = pickLesson(s)
  const [selected, set] = useState(0),
    [open, show] = useState(false)
  if (!next)
    return (
      <section className="card">
        <h2>No available lessons</h2>
        <p>Choose another course or check back after publication.</p>
        <button className="primary" onClick={() => go('courses')}>
          Courses
        </button>
      </section>
    )
  const units = [...new Map(s.lessons.map((l) => [l.number, l])).values()]
  const unit = selected || next.number,
    rows = s.lessons.filter((l) => l.number === unit)
  const done = rows.filter((l) => l.done).length
  const course = s.courses.find((c) => c.id === s.profile.course)
  return (
    <div className="dashboard">
      <section className="maincol">
        <section className="hero">
          <div className="heroContent">
            <span className="eyebrow">
              Unit {next.number} <i /> Lesson {next.position}
            </span>
            <h1 className={next.title.length > 25 ? 'long' : ''}>
              {next.title}
            </h1>
            <button className="primary big" onClick={() => start(next)}>
              {next.done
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
          <div className="relative">
            <button
              aria-expanded={open}
              className="selectButton"
              onClick={() => show(!open)}
            >
              All units
              <CaretDown weight="bold" />
            </button>
            {open && (
              <button
                aria-label="Close unit list"
                className="dismiss"
                onClick={() => show(false)}
              />
            )}
            {open && (
              <div className="popover units">
                {units.map((l) => (
                  <button
                    className={unit === l.number ? 'current' : ''}
                    key={l.unit}
                    onClick={() => {
                      set(l.number)
                      show(false)
                    }}
                  >
                    {l.number}. {l.heading}
                    {l.locked && <LockKey />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="card path">
          <div className="unitHead">
            <div>
              <span className="label">Unit {unit}</span>
              <h3>{rows[0]?.heading}</h3>
            </div>
            <div className="unitProgress">
              <small>
                {done} / {rows.length} lessons
              </small>
              <Progress n={done} total={rows.length} />
            </div>
          </div>
          {rows.map((l, i) => {
            const current = l.id === next.id && !l.done,
              Icon = l.done ? Check : icons[((unit - 1) * 4 + i) % icons.length]
            return (
              <button
                className={'lessonRow ' + (current ? 'next' : '')}
                key={l.id}
                onClick={() => (l.locked ? go('plans') : start(l))}
              >
                <span
                  className={
                    'node ' +
                    (l.done
                      ? 'teal'
                      : colors[((unit - 1) * 4 + i) % colors.length])
                  }
                >
                  <Icon weight={l.done ? 'bold' : 'duotone'} />
                </span>
                <span className="grow">
                  <b>{l.title}</b>
                  <small>
                    {i === 3 ? 'Unit review' : 'Lesson ' + l.position} <i>•</i>{' '}
                    {l.locked
                      ? 'Plus'
                      : l.done
                        ? 'Completed'
                        : l.questions.length + ' min'}
                  </small>
                </span>
                {l.locked ? (
                  <LockKey />
                ) : current ? (
                  <span className="play">
                    <Play weight="fill" />
                  </span>
                ) : l.done ? (
                  <CheckCircle weight="fill" color="var(--teal)" />
                ) : (
                  <CaretRight weight="bold" />
                )}
              </button>
            )
          })}
        </div>
        {unit < units.length && (
          <button className="nextUnit" onClick={() => set(unit + 1)}>
            Unit {unit + 1} · {units[unit].heading} <ArrowRight />
          </button>
        )}
        <small className="status">
          {course.status === 'published'
            ? 'Published'
            : 'Course preview · Awaiting teacher review'}{' '}
          · {course.title}
        </small>
      </section>
      <Aside />
    </div>
  )
}
