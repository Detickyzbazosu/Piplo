import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalog, languages } from '../content/courses.ts'
import { accepts } from '../shared/model.ts'
test('catalog, distinct units, answers and distractors', () => {
  assert.equal(languages.length, 21)
  assert.equal(catalog[0].units.length, 12)
  for (const c of catalog)
    for (const u of c.units)
      for (const l of u.lessons)
        for (const e of l.questions) {
          assert.ok(accepts(e, e.accept[0]))
          if (e.options.length && e.kind !== 'build')
            assert.ok(
              e.options.some((x) => accepts(e, x)) &&
                new Set(e.options).size >= 2,
              l.title,
            )
        }
})
