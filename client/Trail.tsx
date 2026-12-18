import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  ArrowCounterClockwise,
  FlagCheckered,
  Check,
  LockKey,
  Play,
  BookOpen,
  Headphones,
  ChatCircleDots,
  Compass,
  Medal,
  Star,
  PencilLine,
} from '@phosphor-icons/react'
import { Progress, useApp } from './core'
import { assess, type Lesson } from '../shared/model'
const titles: Record<string, string> = {
  A1: 'Beginner',
  A2: 'Elementary',
  B1: 'Intermediate',
  B2: 'Upper intermediate',
}
const icons = [
  ChatCircleDots,
  Headphones,
  PencilLine,
  BookOpen,
  Star,
  ChatCircleDots,
  Headphones,
  FlagCheckered,
]
const Landscape = memo(function Landscape({ level }: { level: string }) {
  const night = level === 'B2',
    mountain = level === 'B1'
  return (
    <svg viewBox="0 0 170 96" className="landscape" aria-hidden="true">
      <circle fill={night ? '#ffe9a7' : '#ffc85e'} cx="112" cy="33" r="20" />
      {night && (
        <>
          <circle fill="#7065bb" cx="118" cy="26" r="17" />
          <path
            d="M66 21h10m-5-5v10m75 5h8m-4-4v8M40 43h8m-4-4v8"
            stroke="#fff9cd"
            strokeWidth="2"
          />
        </>
      )}
      {!night && (
        <path
          d="M39 36q0-6 10-6 9-16 21 0 15-1 16 6M127 49q0-5 8-5 9-15 17 0 12 0 13 5"
          fill="#ffffffc4"
        />
      )}
      <path
        d="M0 81Q24 62 47 67T95 65T170 45V98H0"
        fill="#416496"
        opacity=".25"
      />
      <path d="M18 96Q43 73 70 76T137 70L170 63V96" fill="#347e89" />
      {level === 'A1' ? (
        <>
          <path fill="#228377" d="M40 86q26-30 57-12t57 7v15H30Z" />
          <path fill="#fffdf3" d="M71 79l6-43h15l6 43z" />
          <path fill="#f46248" d="M76 45h17l2 10H75zm-3 19h23l2 10H72z" />
          <path
            fill="#113d54"
            d="M73 36h23v4H73zm4-14h15v14H77zM81 79V69q4-6 8 0v10Z"
          />
          <path fill="#ffdd6c" d="M79 26h11v8H79z" />
          <path fill="#ed6044" d="M73 23l11-10 12 10Z" />
          <path fill="#62c9d1" d="M8 92q35-9 68-4t94-3v11H8" />
          <path stroke="#fff" strokeWidth="2" d="M119 88h13m-91 4h23m37 0h8" />
          <path
            stroke="#235574"
            strokeWidth="2"
            d="M117 37q4-4 9 0 3-6 8-6M41 49q5-2 8 2 4-5 8-4"
            fill="none"
          />
        </>
      ) : level === 'A2' ? (
        <>
          <path fill="#7ab0e4" d="M5 88q23-10 50-7t48 2 67-8v22H5" />
          <path stroke="#233d6b" strokeWidth="3" d="M93 21v60" />
          <path fill="#ff835b" d="M89 25 54 68h35z" />
          <path fill="#fff" d="M97 30q20 13 30 39H97z" />
          <path fill="#1e4564" d="M49 73h83l-12 11H62z" />
          <path stroke="white" strokeWidth="2" d="M67 89h30m18 4h25" />
        </>
      ) : mountain ? (
        <>
          <path fill="#98769a" d="M30 90 83 21l45 60 14-13 28 28H28z" />
          <path fill="#fff9ed" d="M59 52 83 21l20 27-16-5-7 10-6-10Z" />
          <path fill="#277567" d="M8 96q65-32 99-17t63-1v18Z" />
          {[42, 113, 139].map((x) => (
            <path
              key={x}
              fill="#155966"
              d={'M' + x + ' 54l-9 17h4l-9 13h28l-9-13h4Z'}
            />
          ))}
        </>
      ) : (
        <>
          <path fill="#383871" d="M9 96q57-29 89-21t72 1v20Z" />
          <path fill="#f0cef3" d="M61 84V63a24 24 0 0 1 48 0v21Z" />
          <path fill="#395984" d="M60 62h50v6H60zm19 22V73q6-7 12 0v11Z" />
          <path fill="#263660" d="M76 51l20-19 6 8-22 16Z" />
          <path stroke="#ffd779" strokeWidth="5" d="M95 30l9 12" />
        </>
      )}
    </svg>
  )
})
function Unit({
  rows,
  next,
  n,
  due,
}: {
  rows: Lesson[]
  next: Lesson
  n: number
  due: Set<string>
}) {
  const { s, start, go } = useApp()
  const l = rows[0],
    done = rows.filter((x) => x.done).length
  const practice = rows.filter((x) => !x.locked && !x.assessment)
  const review = practice.flatMap((x) =>
    x.questions.filter((e) => e.kind === 'choice' || e.kind === 'listen'),
  )
  const difficult =
    practice.find((x) => x.questions.some((e) => due.has(e.id))) || practice[0]
  const nodes = [...rows]
  const pos = nodes.findIndex((x) => x.assessment === 'unit')
  const offsets = [0, 24, 44, 32, 8, 0, 20, 42, 28, 5]
  const style = {
    containIntrinsicSize:
      'auto ' + (94 + (rows.length + (practice.length ? 1 : 0)) * 95) + 'px',
  } as CSSProperties
  const items = nodes.map((x) => ({ x, practice: false }))
  if (difficult && review.length)
    items.splice(pos < 0 ? items.length : pos, 0, {
      x: difficult,
      practice: true,
    })
  return (
    <section
      className="pathUnit"
      style={style}
      aria-label={l.cefr + ' unit ' + n + ' ' + l.heading}
    >
      <div className="station">
        <div className="grow">
          <span className="label">
            {l.cefr} · Unit {n}
          </span>
          <h3>{l.heading}</h3>
          {l.section === 'In conversation' && (
            <small>Focus · {l.unit_objective?.split(' · ').at(-1)}</small>
          )}
        </div>
        <div className="trackCount">
          <small>
            {done} / {rows.length} lessons
          </small>
          <Progress n={done} total={rows.length} />
        </div>
      </div>
      <div className="trackItems">
        {items.map(({ x, practice }, i) => {
          const current = !practice && x.id === next.id,
            done = !practice && x.done,
            locked = x.locked
          const draft = !practice && s.drafts?.find((d) => d.lesson === x.id)
          const check =
            !practice &&
            (x.assessment === 'unit' || (i === items.length - 1 && locked))
          const Icon = locked
            ? LockKey
            : done
              ? Check
              : practice
                ? ArrowCounterClockwise
                : check
                  ? FlagCheckered
                  : current
                    ? Play
                    : icons[(x.position - 1) % icons.length]
          const offset = offsets[i % offsets.length],
            end = offsets[(i + 1) % offsets.length]
          return (
            <div
              key={practice ? 'practice' : x.id}
              className="trailStop"
              style={{ '--shift': offset + 'px' } as CSSProperties}
            >
              {i < items.length - 1 && (
                <svg
                  aria-hidden
                  className={'connector ' + (done ? 'filled' : '')}
                  viewBox="0 0 120 100"
                  preserveAspectRatio="none"
                >
                  <path
                    d={
                      'M' +
                      (offset + 32) +
                      ' 0 C' +
                      (offset + 32) +
                      ' 53 ' +
                      (end + 32) +
                      ' 47 ' +
                      (end + 32) +
                      ' 100'
                    }
                  />
                </svg>
              )}
              <button
                type="button"
                className={
                  'trailNode ' +
                  (current ? 'now ' : '') +
                  (done ? 'passed ' : '') +
                  (locked ? 'gated ' : '') +
                  (practice ? 'practice ' : '') +
                  (check ? 'exam' : '')
                }
                data-lesson={practice ? undefined : x.id}
                aria-current={current ? 'step' : undefined}
                onClick={() =>
                  locked
                    ? go('plans')
                    : practice
                      ? start(
                          {
                            ...x,
                            questions: x.questions
                              .filter(
                                (e) => !['match', 'image'].includes(e.kind),
                              )
                              .slice(0, 5),
                          },
                          'practice',
                        )
                      : start(x)
                }
              >
                <span className="medallion">
                  <Icon weight={done ? 'bold' : 'fill'} />
                </span>
                <span className="stopCopy">
                  <small>
                    {practice
                      ? 'Quick practice'
                      : check
                        ? 'Unit assessment'
                        : 'Lesson ' + x.position}
                    {draft
                      ? ' · Resume ' +
                        draft.answers.length +
                        '/' +
                        x.questions.length
                      : current
                        ? ' · Up next'
                        : done
                          ? ' · Completed'
                          : locked
                            ? ' · Plus'
                            : ''}
                  </small>
                  <b>{practice ? 'Review · ' + x.title : x.title}</b>
                </span>
                {current ? (
                  <span className="currentPill">
                    {draft ? 'Resume' : 'Start'} <ArrowRight />
                  </span>
                ) : locked ? (
                  <span className="plusBadge">Plus</span>
                ) : check ? (
                  <Medal className="endMedal" />
                ) : null}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
export function Trail({ next }: { next: Lesson }) {
  const { s, start } = useApp()
  const host = useRef<HTMLDivElement>(null)
  const [away, set] = useState(false)
  const due = new Set(s.mastery.filter((x) => x.ready).map((x) => x.exercise))
  const levels = new Map<string, Map<string, Lesson[]>>()
  for (const l of s.lessons) {
    if (!levels.has(l.cefr)) levels.set(l.cefr, new Map())
    const group = levels.get(l.cefr)!
    if (!group.has(l.unit)) group.set(l.unit, [])
    group.get(l.unit)!.push(l)
  }
  function jump(initial = false) {
    const el = host.current?.querySelector<HTMLElement>('[aria-current=step]')
    if (!el) return
    el.scrollIntoView({
      block: 'center',
      behavior:
        initial ||
        s.profile.prefs.motion ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
    })
    if (!initial) el.focus({ preventScroll: true })
  }
  useEffect(() => {
    const el = host.current?.querySelector<HTMLElement>('[aria-current=step]')
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => set(!entry.isIntersecting),
      { rootMargin: '-80px 0px -90px' },
    )
    observer.observe(el)
    const handle = requestAnimationFrame(() => {
      if (
        s.lessons[0]?.id !== next.id ||
        el.getBoundingClientRect().top > window.innerHeight - 80
      )
        jump(true)
    })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(handle)
    }
  }, [next.id])
  return (
    <div ref={host} className="trail">
      {[...levels].map(([level, units]) => {
        const all = [...units.values()].flat(),
          open = all.filter((x) => !x.locked),
          done = all.filter((x) => x.done).length
        const check = assess(open.map((x) => x.questions))
        const previous = s.runs.find(
          (x) => x.kind === 'assessment' && x.lesson === open[0]?.id,
        )
        return (
          <section
            key={level}
            data-level={level}
            className="region"
            aria-label={level + ' ' + titles[level]}
          >
            <div className="regionBanner">
              <div className="grow">
                <h2>
                  <span>{level}</span> {titles[level]}
                </h2>
                <small>
                  {done} of {all.length} lessons · {units.size} units
                </small>
                <Progress n={done} total={all.length} />
              </div>
              <Landscape level={level} />
            </div>
            {[...units.values()].map((rows, i) => (
              <Unit
                due={due}
                key={rows[0].unit}
                rows={rows}
                n={i + 1}
                next={next}
              />
            ))}
            {check.length > 0 && (
              <button
                className="levelGate"
                onClick={() =>
                  start(
                    {
                      ...open[0],
                      title:
                        level +
                        ' progress check' +
                        (open.length === all.length ? '' : ' · Preview'),
                      questions: check,
                    },
                    'assessment',
                  )
                }
              >
                <Medal weight="duotone" />
                <span className="grow">
                  {level}{' '}
                  {open.length !== all.length
                    ? 'preview check'
                    : 'progress check'}
                  <small>
                    {previous
                      ? 'Last result · ' +
                        previous.score +
                        ' / ' +
                        previous.total
                      : check.length + ' exercises'}
                  </small>
                </span>
                <ArrowRight />
              </button>
            )}
          </section>
        )
      })}
      {away && (
        <button className="backTo" onClick={() => jump()}>
          <Compass weight="fill" />
          Current lesson
        </button>
      )}
    </div>
  )
}
