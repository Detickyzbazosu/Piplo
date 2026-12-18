import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { batches, languages } from '../content/compile.ts'
import { catalog } from '../content/courses.ts'
import type { Exercise, Lesson } from '../shared/model.ts'
import { wordsIn } from '../shared/tokens.ts'
import {
  beginLesson,
  checkAnswer,
  grade,
  proceed,
  question,
  validDraft,
} from '../shared/journey.ts'

test('every word in the seeded phrases and dialogues has a gloss', () => {
  const groups = batches()
  for (const lang of languages) {
    const entries = readFileSync('content/glossary/' + lang + '.txt', 'utf8')
      .trim()
      .split(/\r?\n/)
      .map((x) => x.split('|'))
    const gloss = new Map(entries.map(([term, meaning]) => [term, meaning]))
    assert.equal(gloss.size, entries.length, lang + ' duplicate')
    const lessons = [
      ...(catalog.find((c) => c.id === lang)?.units.flatMap((u) => u.lessons) ||
        []),
      ...groups.filter((x) => x.lang === lang).flatMap((b) => b.lessons),
    ]
    const missing = new Set<string>()
    for (const l of lessons)
      for (const text of [...l.words.map((w) => w[0]), l.context])
        for (const w of wordsIn(text)) if (!gloss.get(w)?.trim()) missing.add(w)
    assert.deepEqual([...missing], [], lang + ' missing')
  }
  assert.deepEqual(wordsIn('Écoute, s’il te plaît !'), [
    'écoute',
    "s'il",
    'te',
    'plaît',
  ])
})
test('regional alternatives and a minor slip are accepted while accents and verb forms matter', () => {
  const e: Exercise = {
    id: 'a',
    kind: 'translate',
    prompt: 'I have a computer',
    target: 'Tengo un ordenador',
    explain: 'Tener',
    options: [],
    accept: ['Tengo un ordenador', 'Tengo una computadora'],
  }
  assert.ok(grade(e, '¡Tengo una computadora!').ok)
  assert.ok(grade(e, 'Tengo un ordenaodr').typo)
  assert.ok(!grade(e, 'Tiene un ordenador').ok)
  assert.ok(!grade({ ...e, accept: ['mañana'] }, 'manana').ok)
  assert.ok(
    !grade({ ...e, options: ['Tengo un ordenaodr'] }, 'Tengo un ordenaodr').ok,
  )
})
test('a repeated miss rotates behind other outstanding exercises and keeps both first answers', () => {
  const items = ['a', 'b'].map(
    (id) =>
      ({
        id,
        kind: 'choice',
        prompt: 'Say hello',
        target: 'Hola',
        explain: 'Greeting',
        options: ['Bye', 'Hello'],
        accept: ['Hello'],
      }) as Exercise,
  )
  let d = beginLesson({ id: 's', version: 1 } as Lesson)
  for (const value of ['Bye', 'Bye', 'Bye', 'Hello', 'Hello']) {
    if (d.phase === 'intro') d = proceed(d, items.length)!
    d = checkAnswer(d, question(d, items), value, 1)
    assert.ok(validDraft(d, items))
    if (d.misses.a === 2 && !d.corrections.length)
      assert.deepEqual(d.queue, ['b', 'a'])
    const next = proceed(d, items.length)
    if (next) d = next
  }
  assert.equal(proceed(d, 2), null)
  assert.deepEqual(
    d.answers.map((a) => a.value),
    ['Bye', 'Bye'],
  )
  assert.deepEqual(
    d.corrections.map((a) => a.id),
    ['b', 'a'],
  )
})
