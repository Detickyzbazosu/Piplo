import { Recorder, Feedback, WordAudio, silence } from './Speech'
import { Dialogue } from './Dialogue'
import { Picture } from './Picture'
import { useState, useEffect, useRef } from 'react'
import {
  X,
  ArrowRight,
  CheckCircle,
  Info,
  Flag,
  Lightning,
  Microphone,
  SpeakerHigh,
  ArrowLeft,
} from '@phosphor-icons/react'
import { useApp, api, Progress, Speak, useTimer, type Session } from './core'
import {
  accepts,
  shuffle,
  type Submission,
  type Exercise,
} from '../shared/model'
import { sendRun } from './cache'
export function mic(
  lang: string,
  set: (s: string) => void,
  onError: (s: string) => void,
) {
  const S =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  if (!S)
    return onError('Speech recognition unavailable. Type the phrase instead.')
  const rec = new S()
  rec.lang = lang
  rec.onresult = (ev: any) => set(ev.results[0][0].transcript)
  rec.onerror = () => onError('Speech unavailable. Type your answer instead.')
  rec.start()
}
export function Player({
  session,
  exit,
}: {
  session: Session
  exit: () => void
}) {
  const { s, reload, toast, go, report } = useApp()
  const { lesson: l, kind } = session
  const [index, next] = useState(0),
    [record, set] = useState<Submission['answers']>([]),
    [result, done] = useState<any>(),
    [busy, wait] = useState(false)
  const id = useRef(crypto.randomUUID()),
    ts = useRef(Date.now())
  const [leave, confirm] = useState(false)
  const e = l.questions[index] as Exercise
  const seconds = useTimer(!!session.timed && !result)
  const [order, arrange] = useState<number[]>([]),
    [typed, type] = useState(''),
    [feedback, check] = useState<boolean | null>(null)
  const [options] = useState(() => l.questions.map((q) => shuffle(q.options)))
  const build = ['build', 'order'].includes(e.kind),
    audio = e.kind === 'listen' || e.kind === 'dictate',
    speech = kind === 'speech' || e.kind === 'speak'
  const match = e.kind === 'match' && !speech
  const pairs = e.target.split(' | ')
  const val = match
    ? order.length === pairs.length
      ? order.map((i) => options[index][i]).join(' | ')
      : ''
    : speech
      ? typed
      : build
        ? order.map((i) => options[index][i]).join(' ')
        : typed
  const show = feedback !== null
  const expected = kind === 'speech' ? { ...e, accept: [e.target] } : e
  const locale = s.courses.find((c) => c.id === s.profile.course)?.locale
  useEffect(() => () => silence(), [index])
  async function advance() {
    if (busy) return
    if (!show) {
      if (!val.trim()) return
      check(accepts(expected, val))
      set([
        ...record,
        {
          id: e.id,
          value: val,
          seconds: Math.min(3600, Math.round((Date.now() - ts.current) / 1000)),
        },
      ])
      return
    }
    if (index < l.questions.length - 1) {
      next(index + 1)
      type('')
      arrange([])
      check(null)
      ts.current = Date.now()
      return
    }
    wait(true)
    try {
      const r = await sendRun(
        {
          lesson: l.id,
          version: l.version,
          id: id.current,
          kind,
          answers: record,
        },
        s,
      )
      done(r)
      await reload()
    } catch (error: any) {
      toast(error.message)
    } finally {
      wait(false)
    }
  }
  if (result)
    return (
      <div className="center finish">
        <img src="/pip.svg" alt="Pip" />
        <h1>
          {result.queued
            ? 'Saved for sync'
            : kind === 'lesson'
              ? 'Lesson complete!'
              : kind === 'assessment'
                ? 'Level check complete!'
                : 'Practice complete!'}
        </h1>
        <p>{l.title}</p>
        <div className="row">
          <div className="card">
            <b>{result.queued ? 'Pending' : '+' + result.xp + ' XP'}</b>
            <small>Experience</small>
          </div>
          <div className="card">
            <b>
              {result.score} / {result.total}
            </b>
            <small>Correct</small>
          </div>
        </div>
        {kind === 'assessment' && (
          <p>
            {result.score / result.total >= 0.8
              ? 'Try the next unit.'
              : 'Revisit these topics and try again.'}{' '}
            This checks available lessons and does not certify a CEFR level.
          </p>
        )}
        {result.ad && (
          <div className="testad">
            <small>Test advertisement</small>Paper Trail · A notebook for your
            next adventure.
          </div>
        )}
        <button className="primary big" onClick={exit}>
          Done <ArrowRight />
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
      </div>
    )
  return (
    <section className="player">
      <div className="row">
        <button
          aria-label="Exit"
          className="round"
          onClick={() => confirm(!leave)}
        >
          <X />
        </button>
        <Progress n={index + (show ? 1 : 0)} total={l.questions.length} />
        <b>
          {session.timed
            ? seconds + 's'
            : index + 1 + ' / ' + l.questions.length}
        </b>
        <button
          title="Report a problem"
          className="round"
          onClick={() => report(l.id + ' · ' + e.id)}
        >
          <Flag />
        </button>
      </div>
      {leave ? (
        <div className="center">
          <h2>Leave this session?</h2>
          <p>Only completed sessions are saved.</p>
          <button className="primary" onClick={() => confirm(false)}>
            Keep learning
          </button>
          <button className="link" onClick={exit}>
            Leave
          </button>
        </div>
      ) : (
        <form
          className="question"
          onSubmit={(ev) => {
            ev.preventDefault()
            advance()
          }}
        >
          <div className="label">{l.title}</div>
          <h1>
            {speech
              ? 'Say the phrase'
              : build
                ? 'Build the translation'
                : e.kind === 'translate'
                  ? 'Translate the phrase'
                  : e.kind === 'blank'
                    ? 'Fill in the blank'
                    : e.prompt}
          </h1>
          {e.kind === 'image' && !speech ? (
            <Picture name={e.target} />
          ) : audio && !speech ? (
            <div className="audio stack">
              <Speak
                key={index}
                text={e.script || e.target}
                full
                auto
                role={e.speaker}
              />
              <details key={index} open={s.profile.prefs.mute || undefined}>
                <summary>Show transcript</summary>
                {!e.script && <WordAudio text={e.target} />}
                {e.script || e.target}
              </details>
            </div>
          ) : (
            (build ||
              speech ||
              ['choice', 'translate', 'blank', 'image'].includes(e.kind)) && (
              <div className="prompt row">
                {speech || ['choice', 'image'].includes(e.kind) ? (
                  <>
                    <Speak text={e.target} role={e.speaker} />
                    {e.target}
                  </>
                ) : (
                  e.prompt
                )}
              </div>
            )
          )}
          {speech && (
            <>
              <WordAudio text={e.target} />
              <Recorder key={index} prompt={e.target} />
              <small>
                Speech recognition may send audio to your device provider. You
                can type instead. Feedback compares the transcript.
              </small>
              <button
                type="button"
                className="secondary"
                onClick={() => mic(locale, type, toast)}
              >
                <Microphone />
                Use microphone
              </button>
            </>
          )}
          {build && !speech && (
            <div className="tiles answer">
              {order.map((i) => (
                <button
                  type="button"
                  disabled={show}
                  key={i}
                  onClick={() => arrange(order.filter((x) => x !== i))}
                >
                  {options[index][i]}
                </button>
              ))}
            </div>
          )}
          {match ? (
            <>
              <div className="card stack">
                {pairs.map((k, i) => (
                  <div className="row split" key={k}>
                    <b>{k}</b>
                    <span>
                      {options[index][order[i]] ||
                        (order.length === i ? 'Choose below' : '…')}
                    </span>
                  </div>
                ))}
              </div>
              <div className="tiles">
                {options[index].map((o, i) => (
                  <button
                    type="button"
                    disabled={show || order.includes(i)}
                    key={i}
                    onClick={() => arrange([...order, i])}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={show || !order.length}
                className="link"
                onClick={() => arrange(order.slice(0, -1))}
              >
                Undo last pair
              </button>
            </>
          ) : options[index].length && !speech ? (
            <div className={build ? 'tiles' : 'options'}>
              {options[index].map((o, i) => (
                <button
                  type="button"
                  className={
                    (build ? order.includes(i) : typed === o) ? 'selected' : ''
                  }
                  key={i}
                  disabled={show || (build && order.includes(i))}
                  onClick={() => (build ? arrange([...order, i]) : type(o))}
                >
                  {!build && <span>{i + 1}</span>}
                  {o}
                </button>
              ))}
            </div>
          ) : (
            <input
              aria-label="Your answer"
              autoComplete="off"
              placeholder="Type your answer"
              value={typed}
              onChange={(ev) => type(ev.target.value)}
              disabled={show}
            />
          )}
          {show && (
            <div
              role="status"
              className={'feedback ' + (feedback ? 'good' : 'oops')}
            >
              <b>
                {feedback
                  ? 'Nicely done!'
                  : 'One answer is “' + expected.accept[0] + '”'}
              </b>
              <div>{e.explain}</div>
            </div>
          )}
          {speech && show && (
            <div className="stack">
              <Feedback target={e.target} value={typed} />
              <button
                type="button"
                className="link"
                onClick={() => {
                  check(null)
                  type('')
                  set(record.slice(0, -1))
                  ts.current = Date.now()
                }}
              >
                Repeat phrase
              </button>
            </div>
          )}
          <button disabled={!val.trim() || busy} className="primary big">
            {busy
              ? 'Saving…'
              : show
                ? index === l.questions.length - 1
                  ? 'Finish'
                  : 'Continue'
                : 'Check answer'}
            <ArrowRight />
          </button>
          {kind !== 'assessment' && (
            <details className="card" key={'study' + index}>
              <summary>Study dialogue & grammar</summary>
              <Dialogue lesson={l} />
            </details>
          )}
        </form>
      )}
    </section>
  )
}
