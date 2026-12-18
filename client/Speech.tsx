import { useEffect, useRef, useState } from 'react'
import {
  Ear,
  SpeakerHigh,
  Stop,
  Microphone,
  ArrowCounterClockwise,
  Play,
} from '@phosphor-icons/react'
import { useApp, api } from './core'
import { cachedAudio } from './cache'
import { normalize, type State } from '../shared/model'
let active: HTMLAudioElement | undefined
let version = 0
let cancel: undefined | (() => void)
export function silence() {
  version++
  active?.pause()
  active = undefined
  cancel?.()
  cancel = undefined
  window.speechSynthesis?.cancel()
}
const clips = new Map<string, string>()
async function speakLine(
  s: State,
  text: string,
  locale: string,
  slot: number,
  slow: boolean,
  current: number,
  offline: boolean,
) {
  const list = Object.hasOwn(s.audio || {}, text) ? s.audio[text] : []
  const clip =
    list.find((c) => c.slot === slot) ||
    list.find((c) => c.slot % 2 === slot % 2) ||
    list[0]
  if (clip) {
    try {
      const bytes =
        clips.get(clip.id) ||
        (await cachedAudio(clip.id)) ||
        (!offline && (await api('listen', { ids: [clip.id] }))[clip.id])
      if (bytes && current === version) {
        if (clips.size >= 48) clips.delete(clips.keys().next().value!)
        clips.set(clip.id, bytes)
        const audio = new Audio('data:audio/mpeg;base64,' + bytes)
        active = audio
        audio.preservesPitch = true
        audio.playbackRate = slow ? 0.82 : 1
        await new Promise<void>((ok, fail) => {
          cancel = ok
          audio.onended = () => ok()
          audio.onerror = fail
          audio.play().catch(fail)
        })
        return
      }
    } catch {
      /* device fallback if the stored asset is unavailable */
    }
  }
  if (current !== version) return
  if (!window.speechSynthesis)
    throw Error('Use the transcript. No voice available.')
  const a = new SpeechSynthesisUtterance(text)
  const voices = speechSynthesis
    .getVoices()
    .filter(
      (v) =>
        v.lang.replace('_', '-') === locale && (!offline || v.localService),
    )
  if (voices.length) a.voice = voices[slot % voices.length]
  else if (offline || speechSynthesis.getVoices().length)
    throw Error('Regional voice unavailable')
  a.lang = locale
  a.rate = slow ? 0.82 : 1
  return new Promise<void>((ok, fail) => {
    cancel = ok
    a.onend = () => ok()
    a.onerror = () =>
      fail(Error('No suitable voice available. Use the transcript.'))
    speechSynthesis.speak(a)
  })
}
export function playWord(
  s: State,
  word: string,
  locale: string,
  offline: boolean,
) {
  silence()
  return speakLine(s, word, locale, 0, false, version, offline)
}
function lines(text: string) {
  return text
    .split(/(?:^|\s)—\s*/u)
    .map((x) => x.trim())
    .filter(Boolean)
}
export function Speak({
  text,
  locale,
  full = false,
  auto = false,
  role = 0,
}: {
  text: string
  locale?: string
  full?: boolean
  auto?: boolean
  role?: number
}) {
  const { s, toast, offline } = useApp()
  const [playing, set] = useState(false),
    [played, mark] = useState(false)
  const session = useRef(-1)
  const p = s.profile.prefs
  const lang =
    locale ||
    s.courses.find((c) => c.id === s.profile.course)?.locale ||
    'es-ES'
  const parts = lines(text)
  const ready = parts.every((t) => Object.hasOwn(s.audio || {}, t))
  async function run(slow: boolean) {
    silence()
    const id = version
    session.current = id
    set(true)
    mark(true)
    try {
      for (const [i, t] of parts.entries()) {
        if (id !== version) break
        const slot =
          parts.length === 1 && p.voice ? Number(p.voice) - 1 : (i + role) % 2
        await speakLine(s, t, lang, slot, slow, id, offline)
        if (parts.length > 1) await new Promise((r) => setTimeout(r, 220))
      }
    } catch {
      if (id === version)
        toast(
          'Audio unavailable. Use the transcript or enable a ' +
            lang +
            ' voice.',
        )
    } finally {
      if (session.current === id) set(false)
    }
  }
  useEffect(() => {
    mark(false)
    set(false)
    if (auto && p.autoplay && !p.mute) void run(p.slow)
    return () => {
      if (session.current === version) silence()
    }
  }, [text])
  if (!full)
    return (
      <button
        type="button"
        className="round soft"
        aria-label={playing ? 'Stop playback' : 'Listen'}
        title={ready ? 'Recorded lesson audio' : 'Device speech'}
        onClick={() => (playing ? silence() : run(p.slow))}
      >
        {playing ? <Stop weight="fill" /> : <SpeakerHigh weight="bold" />}
      </button>
    )
  return (
    <div className="speechTools">
      <div className="row wrap">
        <button
          type="button"
          className="primary"
          onClick={() => (playing ? silence() : run(false))}
        >
          {playing ? (
            <>
              <Stop />
              Stop
            </>
          ) : played ? (
            <>
              <ArrowCounterClockwise />
              Replay
            </>
          ) : (
            <>
              <Play weight="fill" />
              Listen
            </>
          )}
        </button>
        <button type="button" className="secondary" onClick={() => run(true)}>
          <Ear />
          Slow
        </button>
      </div>
      <small>
        {ready ? 'Neural preview' : 'Device speech where needed'} · {lang}
        {parts.length > 1 ? ' · Dialogue' : ''}
      </small>
    </div>
  )
}
export function WordAudio({ text }: { text: string }) {
  const { s, offline, toast } = useApp()
  const lang =
    s.courses.find((c) => c.id === s.profile.course)?.locale || 'es-ES'
  return (
    <div className="row wrap wordChips">
      {text
        .split(/\s+/)
        .filter((w) => normalize(w))
        .map((w, i) => (
          <button
            type="button"
            key={i}
            title={'Hear ' + w}
            onClick={() => {
              silence()
              speakLine(s, w, lang, 0, true, version, offline).catch(() =>
                toast('Device voice unavailable.'),
              )
            }}
          >
            {w}
          </button>
        ))}
    </div>
  )
}
export function Recorder({ prompt }: { prompt: string }) {
  const [url, set] = useState(''),
    [busy, record] = useState(false)
  const { toast } = useApp()
  const alive = useRef(false),
    waiting = useRef(false)
  const ref = useRef<MediaRecorder | undefined>(undefined)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      const r = ref.current
      if (r) {
        r.onstop = null
        r.stream.getTracks().forEach((x) => x.stop())
      }
    }
  }, [])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  async function turn() {
    if (busy) {
      ref.current?.stop()
      return
    }
    if (waiting.current) return
    waiting.current = true
    let stream: MediaStream | undefined
    silence()
    try {
      if (!window.MediaRecorder || !navigator.mediaDevices) throw Error()
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!alive.current) {
        stream.getTracks().forEach((x) => x.stop())
        return
      }
      const r = new MediaRecorder(stream)
      ref.current = r
      const chunks: Blob[] = []
      r.ondataavailable = (ev) => chunks.push(ev.data)
      r.onstop = () => {
        r.stream.getTracks().forEach((x) => x.stop())
        record(false)
        set(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })))
      }
      r.start()
      record(true)
      setTimeout(() => {
        if (r.state === 'recording') r.stop()
      }, 60000)
    } catch {
      stream?.getTracks().forEach((x) => x.stop())
      toast('Recording unavailable. You can type or practise aloud.')
    } finally {
      waiting.current = false
    }
  }
  return (
    <div className="stack">
      <small>
        Self-check · Record for up to one minute. Playback stays on this device.
        Compare the stress and pauses with the model.
      </small>
      <button type="button" className="secondary" onClick={turn}>
        {busy ? (
          <>
            <Stop />
            Stop recording
          </>
        ) : (
          <>
            <Microphone />
            {url ? 'Record again' : 'Record for myself'}
          </>
        )}
      </button>
      {url && !busy && (
        <audio aria-label={'Your recording of ' + prompt} controls src={url} />
      )}
    </div>
  )
}
export function Feedback({ target, value }: { target: string; value: string }) {
  const heard = normalize(value).split(' ')
  const missed = normalize(target)
    .split(' ')
    .filter((x) => {
      const idx = heard.indexOf(x)
      if (idx < 0) return true
      heard.splice(idx, 1)
      return false
    })
  return (
    <div>
      <small>
        {missed.length
          ? 'The transcript missed these words. Tap to practise, then try the sentence again.'
          : normalize(value) === normalize(target)
            ? 'The words match. Compare your rhythm with the recording.'
            : 'Check word order and extra words. Regional variants may be valid.'}{' '}
        This checks words, not accent quality.
      </small>
      {!!missed.length && <WordAudio text={missed.join(' ')} />}
    </div>
  )
}
