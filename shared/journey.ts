import { z } from 'zod'
import { normalize, type Exercise, type Lesson, submit } from './model.ts'

const answer = submit.shape.answers.element
export const draftSchema = z.object({
  id: z.string().uuid(),
  lesson: z.string().max(500),
  version: z.number().int(),
  revision: z.number().int().positive(),
  seconds: z.number().int().min(0).max(2147483647),
  answers: z.array(answer).max(40),
  corrections: z.array(answer).max(40),
  queue: z.array(z.string().max(500)).max(40),
  misses: z.record(z.string().max(500), z.number().int().min(1).max(10000000)),
  phase: z.enum(['first', 'intro', 'review']),
  feedback: answer.optional(),
  typed: z.string().max(800),
  order: z.array(z.number().int().min(0).max(35)).max(36),
})
export type Draft = z.infer<typeof draftSchema>
export function beginLesson(l: Lesson): Draft {
  return {
    id: crypto.randomUUID(),
    lesson: l.id,
    version: l.version,
    revision: 1,
    answers: [],
    corrections: [],
    queue: [],
    misses: {},
    phase: 'first',
    seconds: 0,
    typed: '',
    order: [],
  }
}
// A conservative single slip within a long word. Preserve accents, inflections and short function words.
function slip(x: string, y: string) {
  if (
    y.length < 6 ||
    x[0] !== y[0] ||
    x.at(-1) !== y.at(-1) ||
    Math.abs(x.length - y.length) > 1
  )
    return false
  if (x.replace(/[a-z]/g, '') !== y.replace(/[a-z]/g, '')) return false
  let i = 0
  while (x[i] === y[i] && i < y.length) i++
  if (x.length === y.length)
    return (
      x[i] === y[i + 1] &&
      x[i + 1] === y[i] &&
      x.slice(i + 2) === y.slice(i + 2)
    )
  const [long, short] = x.length > y.length ? [x, y] : [y, x]
  return long.slice(i + 1) === short.slice(i)
}
type Checkable = Pick<Exercise, 'kind' | 'accept' | 'options' | 'target'>
export function grade(e: Checkable, value: string) {
  const input = normalize(value),
    exact = e.accept.find((a) => normalize(a) === input)
  if (exact) return { ok: true, typo: false, correct: exact }
  const words = input.split(' ')
  let best = e.accept[0],
    distance = Infinity
  for (const target of e.accept) {
    const expected = normalize(target).split(' ')
    const bad =
      expected.filter((w, i) => w !== words[i]).length +
      Math.abs(words.length - expected.length)
    if (bad < distance) {
      best = target
      distance = bad
    }
    if (
      !e.options.length &&
      ['write', 'dictate', 'translate'].includes(e.kind) &&
      bad === 1 &&
      words.length === expected.length &&
      expected.every((w, i) => w === words[i] || slip(words[i], w))
    )
      return { ok: true, typo: true, correct: target }
  }
  return { ok: false, typo: false, correct: best }
}
export function question(d: Draft, items: Exercise[]) {
  const key =
    d.feedback?.id ||
    (d.phase === 'first' ? items[d.answers.length]?.id : d.queue[0])
  return items.find((x) => x.id === key) || items[0]
}
export function checkAnswer(
  d: Draft,
  e: Exercise,
  value: string,
  seconds: number,
  required = true,
) {
  const a = { id: e.id, value, seconds }
  const next = { ...d, feedback: a, revision: d.revision + 1 }
  const ok = grade(e, value).ok
  if (d.phase === 'first') next.answers = [...d.answers, a]
  else next.queue = d.queue.slice(1)
  if (!ok && required) {
    next.queue = [...next.queue, e.id]
    next.misses = { ...d.misses, [e.id]: (d.misses[e.id] || 0) + 1 }
  } else if (d.phase === 'review' && ok)
    next.corrections = [...d.corrections, a]
  return next
}
export function proceed(d: Draft, total: number): Draft | null {
  const next = {
    ...d,
    feedback: undefined,
    order: [],
    typed: '',
    revision: d.revision + 1,
  }
  if (d.answers.length < total) return next
  if (!d.queue.length) return null
  return { ...next, phase: d.phase === 'first' ? 'intro' : 'review' }
}
export function validDraft(d: Draft, items: Exercise[]) {
  if (!items.length || d.answers.some((x, i) => items[i]?.id !== x.id))
    return false
  const wrong = d.answers
    .filter((a, i) => !grade(items[i], a.value).ok)
    .map((a) => a.id)
  const keys = [...d.queue, ...d.corrections.map((c) => c.id)]
  if (
    new Set(keys).size !== keys.length ||
    keys.length !== wrong.length ||
    wrong.some((id) => !keys.includes(id) || !d.misses[id])
  )
    return false
  if (
    d.corrections.some(
      (c) =>
        !grade(
          items.find((x) => x.id === c.id)!,
          c.value,
        ).ok,
    )
  )
    return false
  if (d.phase !== 'first' && d.answers.length !== items.length) return false
  if (d.phase === 'intro' && (d.feedback || !d.queue.length)) return false
  if (d.feedback && d.phase === 'review' && !wrong.includes(d.feedback.id))
    return false
  if (
    d.phase === 'first' &&
    d.feedback &&
    d.answers.at(-1)?.value !== d.feedback.value
  )
    return false
  if (d.phase !== 'review' && d.corrections.length) return false
  if (d.feedback && !items.some((x) => x.id === d.feedback!.id)) return false
  if (
    d.phase === 'first' &&
    d.feedback &&
    d.answers.at(-1)?.id !== d.feedback.id
  )
    return false
  if (
    !d.feedback &&
    (d.phase === 'first' ? d.answers.length >= items.length : !d.queue.length)
  )
    return false
  const e = question(d, items)
  return (
    d.order.every((n) => n < e.options.length) &&
    new Set(d.order).size === d.order.length
  )
}
export function stableOptions(d: Draft, e: Exercise) {
  let seed = 1
  for (const c of d.id + e.id)
    seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0
  const a = [...e.options]
  for (let i = a.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const j = seed % (i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
