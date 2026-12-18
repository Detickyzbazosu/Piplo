import { Result, Note } from './Result'
import { Readable, Words } from './Words'
import {
  beginLesson,
  question,
  checkAnswer,
  proceed,
  stableOptions,
  type Draft,
} from '../shared/journey'
import { Recorder, Feedback, silence } from './Speech'
import { Dialogue } from './Dialogue'
import { Picture } from './Picture'
import { useState, useEffect, useRef } from 'react'
import { X, ArrowRight, Flag, Microphone } from '@phosphor-icons/react'
import { useApp, api, Progress, Speak, useTimer, type Session } from './core'
import { type Exercise } from '../shared/model'
import { sendRun, savePosition } from './cache'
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
  const { s, reload, toast, report, offline } = useApp()
  const { lesson: l, kind } = session
  const required = kind === 'lesson'
  const assessment = kind === 'assessment' || !!l.assessment
  const [d, update] = useState<Draft>(
    () =>
      (required &&
        s.drafts?.find((x) => x.lesson === l.id && x.version === l.version)) ||
      beginLesson(l),
  )
  const [leave, confirm] = useState(false),
    [busy, wait] = useState(false),
    [result, done] = useState<any>()
  const [saveError, problem] = useState('')
  const last = useRef(Date.now()),
    started = useRef(Date.now()),
    latest = useRef(d),
    finished = useRef(false),
    timer = useRef<number>(0)
  const e = question(d, l.questions)
  const index = l.questions.indexOf(e)
  const show = !!d.feedback
  const review = d.phase === 'review'
  const speech = kind === 'speech' || e.kind === 'speak',
    audio = e.kind === 'listen' || e.kind === 'dictate',
    build = !speech && ['build', 'order'].includes(e.kind),
    match = e.kind === 'match' && !speech
  const expected: Exercise =
    kind === 'speech'
      ? { ...e, kind: 'speak', options: [], accept: [e.target] }
      : e
  const choices = stableOptions(d, e)
  const { typed, order } = d
  const pairs = e.target.split(' | ')
  const val =
    match && order.length !== pairs.length
      ? ''
      : match || build
        ? order.map((i) => choices[i]).join(match ? ' | ' : ' ')
        : typed
  const locale = s.courses.find((c) => c.id === s.profile.course)?.locale
  const seconds = useTimer(!!session.timed && !leave && !result)
  const total = l.questions.length
  const next = proceed(d, total)
  const main = useRef<HTMLHeadingElement>(null)
  const partial = useRef(0)
  const reviewHelp = d.misses[e.id] || 0
  const step =
    d.phase +
    '-' +
    index +
    '-' +
    d.answers.length +
    '-' +
    d.corrections.length +
    '-' +
    reviewHelp
  function elapsed() {
    const ms = partial.current + Math.max(0, Date.now() - last.current)
    partial.current = ms % 1000
    return Math.floor(ms / 1000)
  }
  function write(data: Draft, instant = true) {
    latest.current = data
    update(data)
    if (!required) return
    window.clearTimeout(timer.current)
    const save = () =>
      savePosition(data, s, offline)
        .then(() => problem(''))
        .catch((err) => problem(err.message))
    if (instant) void save()
    else timer.current = window.setTimeout(save, 360)
  }
  function patch(values: Partial<Draft>) {
    write(
      { ...latest.current, ...values, revision: latest.current.revision + 1 },
      false,
    )
  }
  function arrange(order: number[]) {
    patch({ order })
  }
  function type(typed: string) {
    patch({ typed })
  }
  useEffect(() => {
    if (!required) return
    if (
      latest.current.revision === 1 &&
      !s.drafts?.some((x) => x.id === latest.current.id)
    )
      void savePosition(latest.current, s, offline).catch((err) =>
        problem(err.message),
      )
    function save() {
      if (finished.current) return
      clearTimeout(timer.current)
      const prev = latest.current
      const x = {
        ...prev,
        revision: prev.revision + 1,
        seconds: prev.seconds + elapsed(),
      }
      last.current = Date.now()
      latest.current = x
      void savePosition(x, s, offline).catch(() => {})
    }
    function visibility() {
      if (document.hidden) save()
      else last.current = Date.now()
    }
    window.addEventListener('pagehide', save)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', save)
      document.removeEventListener('visibilitychange', visibility)
      clearTimeout(timer.current)
      if (latest.current.revision > 1) save()
    }
  }, [required, offline])
  useEffect(() => {
    if (!show) {
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
      started.current = Date.now()
    }
    return () => silence()
  }, [step, show])
  useEffect(() => {
    if (show)
      document.querySelector('.correction')?.scrollIntoView({ block: 'start' })
  }, [show])
  async function pause() {
    clearTimeout(timer.current)
    wait(true)
    try {
      if (required) {
        const x = {
          ...latest.current,
          seconds: latest.current.seconds + elapsed(),
          revision: latest.current.revision + 1,
        }
        last.current = Date.now()
        latest.current = x
        await savePosition(x, s, offline)
        await reload()
      }
      finished.current = true
      exit()
    } catch (err: any) {
      toast(err.message)
    } finally {
      wait(false)
    }
  }
  async function advance() {
    if (busy) return
    const current = latest.current
    const now = { ...current, seconds: current.seconds + elapsed() }
    last.current = Date.now()
    if (d.phase === 'intro') {
      write(proceed(now, total)!)
      return
    }
    if (!show) {
      if (!val.trim()) return
      write(
        checkAnswer(
          now,
          expected,
          val,
          Math.min(3600, Math.round((Date.now() - started.current) / 1000)),
          required,
        ),
      )
      return
    }
    const after = proceed(now, total)
    if (after) {
      write(after)
      return
    }
    wait(true)
    clearTimeout(timer.current)
    try {
      const r = await sendRun(
        {
          lesson: l.id,
          version: l.version,
          id: d.id,
          kind,
          answers: d.answers,
          corrections: d.corrections,
          retries: d.misses,
          seconds: now.seconds,
        },
        s,
      )
      finished.current = true
      update(now)
      await reload()
      done(r)
      window.scrollTo(0, 0)
    } catch (err: any) {
      toast(err.message)
    } finally {
      wait(false)
    }
  }
  if (result)
    return <Result session={session} d={d} result={result} exit={exit} />
  return (
    <section className="player">
      <div className="row playerTop">
        <button
          aria-label="Exit"
          className="round"
          onClick={() => confirm(!leave)}
        >
          <X />
        </button>
        <Progress n={d.answers.length - d.queue.length} total={total} />
        <b>
          {session.timed
            ? seconds + 's'
            : d.phase !== 'first'
              ? d.queue.length + ' left'
              : index + 1 + ' / ' + total}
        </b>
        <button
          title="Report a problem"
          className="round"
          onClick={() => report(l.id + ' · ' + e.id)}
        >
          <Flag />
        </button>
      </div>
      {saveError && <p role="alert">{saveError}</p>}
      {leave ? (
        <div className="center pausePanel">
          <img src="/pip.svg" alt="" />
          <h2>{required ? 'Take a break?' : 'Leave this session?'}</h2>
          <p>
            {required
              ? 'Your answers and remaining corrections will be saved.'
              : 'Only completed practice sessions are saved.'}
          </p>
          <button className="primary" onClick={() => confirm(false)}>
            Keep learning
          </button>
          <button className="link" disabled={busy} onClick={pause}>
            {required ? 'Save and pause' : 'Leave'}
          </button>
        </div>
      ) : d.phase === 'intro' ? (
        <div className="center pausePanel">
          <img src="/pip.svg" alt="" />
          <span className="label">One more step</span>
          <h1 ref={main} tabIndex={-1}>
            Let’s revisit {d.queue.length}{' '}
            {d.queue.length === 1 ? 'answer' : 'answers'}
          </h1>
          <p>
            Practise each one until it’s right. Take as many tries as you need.
            Your first-try score stays the same.
          </p>
          <button className="primary big" onClick={advance}>
            Start review <ArrowRight />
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
          <div className="label">
            {review ? 'Mistake review · ' + d.queue.length + ' left' : l.title}
          </div>
          {review && !show && reviewHelp > 1 && (
            <div className="feedback">
              <b>{reviewHelp === 2 ? 'Hint' : 'Guided practice'}</b>
              <p>
                <Words
                  smart
                  hide={assessment}
                  text={reviewHelp === 2 ? l.note : e.explain}
                />
              </p>
              {reviewHelp >= 3 && (
                <>
                  <b>Try “{expected.accept[0]}”</b> <Speak text={e.target} />
                </>
              )}
            </div>
          )}
          <h1 ref={main} tabIndex={-1}>
            {speech ? (
              'Say the phrase'
            ) : build ? (
              'Build the translation'
            ) : e.kind === 'translate' ? (
              'Translate the phrase'
            ) : e.kind === 'blank' ? (
              'Fill in the blank'
            ) : (
              <Readable text={e.prompt} hide={assessment} />
            )}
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
                <Words text={e.script || e.target} hide={assessment} />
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
                    <Words
                      text={e.target}
                      hide={assessment}
                      meaning={l.words.find((w) => w[0] === e.target)?.[1]}
                    />
                  </>
                ) : e.kind === 'blank' ? (
                  <span>
                    <Words text={e.prompt.split(' · ')[0]} hide={assessment} />
                    {e.prompt.includes(' · ')
                      ? ' · ' + e.prompt.split(' · ').slice(1).join(' · ')
                      : ''}
                  </span>
                ) : (
                  e.prompt
                )}
              </div>
            )
          )}
          {speech && (
            <>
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
                  {choices[i]}
                </button>
              ))}
            </div>
          )}
          {match ? (
            <>
              <div className="card stack">
                {pairs.map((k, i) => (
                  <div className="row split" key={k}>
                    <b>
                      <Words text={k} hide={assessment} />
                    </b>
                    <span>
                      {choices[order[i]] ||
                        (order.length === i ? 'Choose below' : '…')}
                    </span>
                  </div>
                ))}
              </div>
              <div className="tiles">
                {choices.map((o, i) => (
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
          ) : choices.length && !speech ? (
            <div className={build ? 'tiles' : 'options'}>
              {choices.map((o, i) => (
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
              maxLength={800}
              placeholder="Type your answer"
              value={typed}
              onChange={(ev) => type(ev.target.value)}
              disabled={show}
            />
          )}
          {!show &&
            val &&
            choices.length > 0 &&
            (build ||
              ['context', 'dialogue', 'correct'].includes(e.kind) ||
              l.words.some(([term]) => term === typed)) && (
              <div className="modelLine row">
                <Speak text={val} />
                <Words text={val} hide={assessment} />
              </div>
            )}
          {show && (
            <Note
              e={expected}
              l={l}
              answer={d.feedback!.value}
              speech={speech}
              assessment={assessment}
            />
          )}
          {speech && show && (
            <Feedback target={e.target} value={d.feedback!.value} />
          )}
          {kind === 'speech' && show && (
            <button
              type="button"
              className="secondary"
              onClick={() =>
                write({
                  ...d,
                  answers: d.answers.slice(0, -1),
                  feedback: undefined,
                  typed: '',
                })
              }
            >
              Try speaking again
            </button>
          )}
          <button
            disabled={(!show && !val.trim()) || busy}
            className="primary big"
          >
            {busy
              ? 'Saving…'
              : show
                ? next
                  ? 'Continue'
                  : 'Finish'
                : 'Check answer'}
            <ArrowRight />
          </button>
          {!assessment && (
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
