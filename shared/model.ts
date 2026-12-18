import { z } from 'zod'
const text = z.string().trim().min(1).max(500)
export const exercise = z.object({
  kind: z.enum([
    'choice',
    'listen',
    'build',
    'translate',
    'blank',
    'read',
    'speak',
    'dictate',
    'correct',
    'order',
    'dialogue',
    'image',
    'context',
    'match',
    'write',
  ]),
  prompt: text,
  target: text,
  accept: z.array(text).min(1).max(12),
  options: z.array(text).max(36).default([]),
  explain: z.string().trim().min(1).max(2000),
  script: z.string().min(1).max(5000).optional(),
  speaker: z.number().int().min(0).max(3).optional(),
})
export type Exercise = z.infer<typeof exercise> & { id: string }
export const lessonSchema = z.object({
  title: text,
  note: text,
  words: z.array(z.tuple([text, text])).max(60),
  context: z.string().trim().min(1).max(5000),
  objective: text.optional(),
  assessment: z.enum(['unit', 'level']).optional(),
  task: text.optional(),
  questions: z.array(exercise).min(1).max(40),
})
export type Lesson = Omit<z.infer<typeof lessonSchema>, 'questions'> & {
  id: string
  questions: Exercise[]
  unit: string
  position: number
  paid: boolean
  locked: boolean
  done: boolean
  number: number
  heading: string
  unit_objective?: string
  section: string
  cefr: string
  version: number
}
export type Profile = {
  user_id: string
  name: string
  course: string
  prefs: Record<string, any>
}
export interface State {
  drafts?: import('./journey').Draft[]
  breakdown?: {
    cefr: string
    kind: string
    correct: number
    attempts: number
  }[]
  audio: Record<string, { slot: number; id: string; engine: string }[]>
  providers: string[]
  profile: Profile
  email: string | null
  verified: boolean
  role?: string
  courses: any[]
  languages: any[]
  lessons: Lesson[]
  runs: any[]
  mastery: any[]
  notices: any[]
  plan: string
  plans: any[]
  subscription?: any
  payments: any[]
  usage: number
  platform: any
  ai: boolean
  league: any[]
  stripe: boolean
  local: boolean
  placement?: number
}
export const normalize = (s: string) =>
  s
    .normalize('NFC')
    .toLocaleLowerCase()
    .replace(/[.,!?¿¡:;“”"'’…\-]/gu, ' ')
    .trim()
    .replace(/\s+/gu, ' ')
export function accepts(e: z.infer<typeof exercise>, s: string) {
  return e.accept.some((x) => normalize(x) === normalize(s))
}
export function schedule(level: number, correct: boolean, seconds: number) {
  const next = correct ? Math.min(7, level + 1) : 0
  return {
    level: next,
    minutes: Math.round(
      [10, 1440, 4320, 10080, 20160, 43200, 86400, 172800][next] *
        (correct && seconds > 45 ? 0.75 : 1),
    ),
  }
}
export function points(
  kind: string,
  score: number,
  total: number,
  repeat: boolean,
) {
  return repeat
    ? 0
    : kind === 'lesson'
      ? 10 + Math.round((score * 10) / total)
      : 5
}
export function localDay(date: string | number, tz: string) {
  const d = new Intl.DateTimeFormat('sv-SE', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(date))
  return Date.parse(d + 'T00:00:00Z') / 86400000
}
export function stats(s: State, at = Date.now()) {
  const tz = s.profile.prefs.tz,
    today = localDay(at, tz),
    days: Record<number, number> = {}
  let xp = 0,
    correct = 0,
    total = 0
  for (const r of s.runs) {
    const d = localDay(r.created, tz)
    days[d] = (days[d] || 0) + r.xp
    xp += r.xp
    correct += r.score
    total += r.total
  }
  let streak = 0
  for (let i = days[today] ? today : today - 1; days[i]; i--) streak++
  const monday = today - ((today + 3) % 7)
  const week = Array.from({ length: 7 }, (_, i) => days[monday + i] || 0)
  return {
    days,
    today,
    week,
    monday,
    xp,
    streak,
    daily: days[today] || 0,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    lessons: new Set(
      s.runs.filter((r) => r.kind === 'lesson').map((r) => r.lesson),
    ).size,
  }
}
export const shuffle = <T>(a: T[]) => {
  const out = [...a]
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
// Select across the available progression. The server verifies the exact same questions.
export function assess<T extends { id: string; kind: string; script?: string }>(
  groups: T[][],
) {
  const kinds = [
    'choice',
    'listen',
    'build',
    'blank',
    'dialogue',
    'dictate',
    'read',
    'speak',
    'context',
    'write',
    'match',
    'listen',
  ]
  const result: T[] = []
  const used = new Set<string>()
  const available = groups.filter((g) => g.length)
  if (!available.length) return result
  for (const [i, kind] of kinds.entries()) {
    const group =
      available[Math.round((i * (available.length - 1)) / (kinds.length - 1))]
    const remaining = group.filter((e) => !used.has(e.id))
    const e =
      (i === 11 && remaining.find((e) => e.script)) ||
      remaining.find((e) => e.kind === kind) ||
      remaining[0]
    if (e) {
      used.add(e.id)
      result.push(e)
    }
  }
  return result
}
export const submit = z.object({
  seconds: z.number().int().min(0).max(2147483647).optional(),
  corrections: z
    .array(
      z.object({
        id: text,
        value: z.string().max(800),
        seconds: z.number().int().min(0).max(3600),
      }),
    )
    .max(40)
    .optional(),
  retries: z
    .record(z.string().max(500), z.number().int().min(1).max(10000000))
    .optional(),
  id: z.string().uuid(),
  lesson: text,
  version: z.number().int(),
  kind: z.enum(['lesson', 'practice', 'review', 'speech', 'assessment']),
  answers: z
    .array(
      z.object({
        id: text,
        value: z.string().max(800),
        seconds: z.number().int().min(0).max(3600),
      }),
    )
    .min(1)
    .max(40),
})
export type Submission = z.infer<typeof submit>
