import {
  ArrowRight,
  CheckCircle,
  Clock,
  Fire,
  Lightning,
  Target,
  ArrowCounterClockwise,
  Lightbulb,
} from '@phosphor-icons/react'
import { stats, normalize, type Exercise, type Lesson } from '../shared/model'
import { grade, type Draft } from '../shared/journey'
import { useApp, Speak, Progress, type Session } from './core'
import { Words } from './Words'

export function duration(n: number) {
  return Math.floor(n / 60) + 'm ' + (n % 60) + 's'
}
export function Note({
  e,
  l,
  answer,
  speech,
  assessment,
}: {
  e: Exercise
  l: Lesson
  answer: string
  speech: boolean
  assessment: boolean
}) {
  const { s } = useApp()
  const { ok, typo, correct } = grade(e, answer)
  const contrast =
    !ok &&
    e.options.length &&
    ['choice', 'listen', 'read', 'context', 'dialogue'].includes(e.kind)
      ? s.lessons
          .flatMap((row) => row.words)
          .find((pair) =>
            pair.some((part) => normalize(part) === normalize(answer)),
          )
      : undefined
  const expected = normalize(correct).split(' ')
  const actual = answer.split(/\s+/)
  const wrongForm = /\byo tiene\b/i.test(answer) && /\btengo\b/i.test(correct)
  const targets =
    e.kind === 'match'
      ? e.target.split(' | ')
      : [e.kind === 'image' ? correct : e.target]
  const hint = e.explain.includes(l.note) || assessment ? '' : l.note
  return (
    <section className={'correction ' + (ok ? 'good' : 'oops')} role="status">
      <h3>
        {ok ? (
          <CheckCircle weight="fill" />
        ) : (
          <ArrowCounterClockwise weight="bold" />
        )}
        {typo
          ? 'Accepted · Check the spelling'
          : ok
            ? 'Nicely done!'
            : 'Not quite · Let’s fix it'}
      </h3>
      {(!ok || typo) && (
        <>
          <small>Your answer</small>
          <p className="mistyped">
            {actual.map((w, i) => (
              <span key={i}>
                {expected[i] !== normalize(w) ? <mark>{w}</mark> : w}{' '}
              </span>
            ))}
          </p>
          <small>{typo ? 'Standard spelling' : 'Correct answer'}</small>
          <b className="rightAnswer">{correct}</b>
        </>
      )}
      {(!ok || typo || speech) &&
        targets.map((text, i) => (
          <div className="modelLine row" key={i}>
            <Speak text={text} role={e.speaker} />
            <Words text={text} hide={assessment} />
          </div>
        ))}
      {contrast && (
        <p>
          <Words text={contrast[0]} hide={assessment} /> means “{contrast[1]}”.
        </p>
      )}
      {wrongForm && (
        <p>
          Use <Words text="tengo" hide={assessment} /> with{' '}
          <Words text="yo" hide={assessment} />. The form{' '}
          <Words text="tiene" hide={assessment} /> goes with él, ella or usted.
        </p>
      )}
      {(!contrast || !e.explain.includes(' → ')) && (
        <p>
          <Words text={e.explain} smart hide={assessment} />
        </p>
      )}
      {!ok && hint && (
        <p className="tip">
          <Lightbulb weight="duotone" /> <Words text={hint} smart />
        </p>
      )}
    </section>
  )
}
export function Result({
  session,
  d,
  result,
  exit,
}: {
  session: Session
  d: Draft
  result: any
  exit: () => void
}) {
  const { s, go, start } = useApp()
  const l = session.lesson,
    isLesson = session.kind === 'lesson'
  const rows = s.lessons.filter((x) => x.unit === l.unit)
  const done = rows.filter((x) => x.done || (isLesson && x.id === l.id)).length
  const learnt = new Set(
    s.lessons
      .filter((x) => x.done && x.id !== l.id)
      .flatMap((x) => x.words.map((w) => w[0])),
  )
  const fresh =
    !l.done && isLesson ? l.words.filter(([w]) => !learnt.has(w)) : []
  const next = s.lessons
    .slice(s.lessons.findIndex((x) => x.id === l.id) + 1)
    .find((x) => !x.done && !x.locked)
  const milestone = isLesson && rows.length === done && !l.done
  const percent = Math.round((100 * result.score) / result.total)
  return (
    <section className="sessionResult">
      <div className="rays" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <i
            key={i}
            style={{ transform: 'rotate(' + 36 * i + 'deg) translateY(-70px)' }}
          />
        ))}
        <img src="/pip.svg" alt="" />
      </div>
      <span className="label">
        {l.cefr} · {l.title}
      </span>
      <h1>
        {result.queued
          ? 'Saved for sync'
          : isLesson
            ? milestone
              ? 'Unit complete!'
              : 'Lesson complete!'
            : session.kind === 'assessment'
              ? 'Level check complete!'
              : 'Practice complete!'}
      </h1>
      <div className="scoreGrid">
        <div>
          <Lightning weight="fill" />
          <b>{result.queued ? 'Pending' : '+' + result.xp + ' XP'}</b>
          <small>Experience</small>
        </div>
        <div>
          <Target weight="duotone" />
          <b>{percent}%</b>
          <small>
            First try ·{' '}
            <span>
              {result.score} / {result.total}
            </span>
          </small>
        </div>
        <div>
          <CheckCircle weight="duotone" />
          <b>{result.total}</b>
          <small>Exercises</small>
        </div>
        <div>
          <ArrowCounterClockwise />
          <b>{d.corrections.length}</b>
          <small>Corrected</small>
        </div>
        <div>
          <Clock />
          <b>{duration(d.seconds)}</b>
          <small>Study time</small>
        </div>
        <div>
          <Fire weight="fill" />
          <b>
            {result.queued
              ? 'Pending'
              : stats(s).streak + (stats(s).streak === 1 ? ' day' : ' days')}
          </b>
          <small>Daily streak</small>
        </div>
      </div>
      {isLesson && (
        <div className="card stack resultUnit">
          <div className="row split">
            <b>{l.heading}</b>
            <small>
              {done} / {rows.length} lessons
            </small>
          </div>
          <Progress n={done} total={rows.length} />
          {!!fresh.length && (
            <details>
              <summary>
                New vocabulary · {fresh.length}{' '}
                {fresh.length === 1 ? 'entry' : 'entries'}
              </summary>
              {fresh.map(([term, definition], i) => (
                <div className="row modelLine" key={i}>
                  <Speak text={term} />
                  <div>
                    <Words text={term} meaning={definition} />
                    <small>{definition}</small>
                  </div>
                </div>
              ))}
            </details>
          )}
        </div>
      )}
      {session.kind === 'assessment' && (
        <p>
          {percent >= 80
            ? 'Try the next unit.'
            : 'Return to the more difficult exchanges.'}{' '}
          This practice check does not certify a CEFR level.
        </p>
      )}
      {isLesson && next && (
        <button className="primary big" onClick={() => start(next)}>
          Continue to next lesson <ArrowRight />
        </button>
      )}
      <button
        className="secondary"
        onClick={() => {
          exit()
          go('learn')
        }}
      >
        Return to learning path
      </button>
      <button
        className="link"
        onClick={() => {
          exit()
          go('practice')
        }}
      >
        More practice
      </button>
      {result.ad && (
        <div className="testad">
          <small>Test advertisement</small>Paper Trail · A notebook for your
          next adventure.
        </div>
      )}
    </section>
  )
}
