import React, { createContext, useContext, useState, useEffect } from 'react'
import {
  CaretRight,
  SpeakerHigh,
  Flag,
  Clock,
  CheckCircle,
} from '@phosphor-icons/react'
import type { Lesson, State, Submission } from '../shared/model'
export const api = async (name: string, body: any = {}) => {
  const r = await fetch(
    (import.meta.env.VITE_API_ORIGIN || '') + '/api/' + name,
    {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'X-Piplo': '1' },
      body: JSON.stringify(body),
    },
  )
  if (r.status === 429)
    throw Error('Please wait a few minutes before trying again.')
  const json = await r.json()
  if (!r.ok)
    throw Object.assign(Error(json.error || 'Please try again.'), {
      status: r.status,
    })
  return json
}
export const useApp = () => useContext(AppContext)
export type Session = {
  lesson: Lesson
  kind: Submission['kind']
  timed?: boolean
}
export const AppContext = createContext<{
  s: State
  go: (path: string) => void
  page: string
  start: (lesson: Lesson, kind?: Submission['kind'], timed?: boolean) => void
  reload: () => Promise<void>
  change: (body: any, path?: string) => Promise<void>
  toast: (text: string) => void
  offline: boolean
  report: (message: string) => void
}>(null!)
export function Brand() {
  return (
    <button className="brand" onClick={() => (location.hash = 'learn')}>
      <img alt="" src="/pip.svg" />
      piplo
    </button>
  )
}
export function Avatar({ n }: { n: number }) {
  return (
    <span className={'avatar a' + n}>
      {n ? (
        <span>{['', '🐨', '🐳', '🐯', '🐱', '🌵'][n]}</span>
      ) : (
        <img src="/pip.svg" alt="" />
      )}
    </span>
  )
}
export function Country({ code }: { code: string }) {
  if (!['ES', 'FR', 'IT', 'DE', 'UA', 'PL'].includes(code))
    return <span className="flagcode">{code}</span>
  return (
    <span aria-hidden className={'flag ' + code}>
      {code === 'ES' && (
        <svg viewBox="0 0 32 22">
          <path d="M7 9h6v4q-3 4-6 0" fill="#b62334" />
          <path d="M8 9v4l2 1v-5m1 0v5l1-1v-4" fill="white" />
          <path d="M7 7h6l-1 1h-4z" fill="#cd5143" />
        </svg>
      )}
    </span>
  )
}
export function Progress({
  n,
  total = 100,
  tone = 'teal',
}: {
  n: number
  total?: number
  tone?: string
}) {
  return (
    <div
      role="progressbar"
      aria-label="Progress"
      aria-valuenow={Math.min(n, total)}
      aria-valuemin={0}
      aria-valuemax={total}
      className={'bar ' + tone}
    >
      <i style={{ width: Math.min(100, (n / total) * 100) + '%' }} />
    </div>
  )
}
export function Speak({ text, locale }: { text: string; locale?: string }) {
  const { s, toast } = useApp()
  return (
    <button
      type="button"
      aria-label="Listen"
      className="round soft"
      onClick={() => {
        if (!window.speechSynthesis)
          return toast('Audio unavailable. Use the transcript.')
        speechSynthesis.cancel()
        const a = new SpeechSynthesisUtterance(text)
        a.lang =
          locale ||
          s.courses.find((c) => c.id === s.profile.course)?.locale ||
          'es-ES'
        a.rate = 0.84
        a.onerror = () =>
          toast('Choose a voice on this device or use the transcript.')
        speechSynthesis.speak(a)
      }}
    >
      <SpeakerHigh weight="bold" />
    </button>
  )
}
export function Tile({
  icon: Icon,
  color = 'teal',
  title,
  sub,
  onClick,
  children,
}: any) {
  return (
    <button className="tile" onClick={onClick}>
      <span className={'square ' + color}>
        <Icon weight="duotone" />
      </span>
      <span className="grow">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      {children || <CaretRight />}
    </button>
  )
}
export function Page({ title, sub, children, actions }: any) {
  return (
    <section className="page">
      <div className="row split">
        <h1>{title}</h1>
        {actions}
      </div>
      {sub && <p>{sub}</p>}
      {children}
    </section>
  )
}
export function Field({ label, ...props }: any) {
  return (
    <label>
      {label}
      <input {...props} />
    </label>
  )
}
export function Select({ label, options, ...props }: any) {
  return (
    <label>
      {label}
      <select {...props}>
        {options.map((x: any) =>
          Array.isArray(x) ? (
            <option key={x[0]} value={x[0]}>
              {x[1]}
            </option>
          ) : (
            <option key={x}>{x}</option>
          ),
        )}
      </select>
    </label>
  )
}
export function useTimer(active: boolean) {
  const [seconds, set] = useState(0)
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => set((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [active])
  return seconds
}
export function local() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}
export function pickLesson(s: State) {
  return (
    s.lessons.find(
      (l) => !l.done && !l.locked && l.number >= (s.placement || 1),
    ) ||
    s.lessons.find((l) => !l.done && !l.locked) ||
    s.lessons.find((l) => !l.locked)
  )
}
export const goals = [
  'Everyday conversation',
  'Travel',
  'School',
  'Career',
  'Studying abroad',
  'Exams',
  'Personal interest',
]
export const badges = [
  ['First flight', 'Finish one lesson', 1],
  ['Finding your voice', 'Finish five lessons', 5],
  ['Explorer', 'Finish twelve lessons', 12],
  ['High flier', 'Finish forty lessons', 40],
] as const
