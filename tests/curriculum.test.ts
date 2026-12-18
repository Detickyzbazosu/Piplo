import { test } from 'node:test'
import assert from 'node:assert/strict'
import { batches, languages, validateLesson } from '../content/compile.ts'
import { levels, blueprint, targets } from '../content/syllabus.ts'
test('syllabus has four distinct ordered paths and precise targets', () => {
  for (const lang of languages)
    for (const l of levels) {
      const path = blueprint(lang, l)
      assert.equal(path.length, targets[l])
      assert.ok(
        path.every(
          (x) => x.objective && x.grammar && x.lang === lang && x.level === l,
        ),
      )
    }
})
test('each eight-lesson batch passes QA, including the summative exchange', () => {
  const groups = batches()
  for (const lang of languages) {
    const path = groups.filter((b) => b.lang === lang)
    for (const level of levels) {
      const section = path.filter((b) => b.level === level)
      assert.ok(section.length >= 2)
      if (level === 'A1') assert.equal(section.length, targets.A1)
      assert.deepEqual(
        section.map((b) => b.index),
        section.map((_, i) => i + 1),
      )
    }
  }
  for (const b of groups) {
    assert.equal(b.lessons.length, 8)
    assert.equal(b.lessons.at(-1)?.assessment, 'unit')
  }
  console.log(
    groups.length,
    'units',
    groups.flatMap((b) => b.lessons).length,
    'lessons',
  )
})
test('rejects broken and duplicate educational material', () => {
  const l = batches()[0].lessons[0]
  assert.throws(() => validateLesson({ ...l, objective: '' }), /objective/)
  assert.throws(
    () => validateLesson({ ...l, questions: l.questions.slice(0, 4) }),
    /Incomplete/,
  )
  assert.throws(
    () => validateLesson({ ...l, words: [['', '']] }),
    /translation/,
  )
  assert.throws(
    () => validateLesson({ ...l, questions: [...l.questions, l.questions[0]] }),
    /Duplicate/,
  )
  assert.throws(
    () =>
      validateLesson({
        ...l,
        questions: [
          { ...l.questions[0], accept: ['wrong'] },
          ...l.questions.slice(1),
        ],
      }),
    /Ambiguous/,
  )
  assert.throws(
    () => validateLesson({ ...l, words: [['other', 'other']] }),
    /audio/,
  )
})
