import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accepts, points, schedule, localDay } from '../shared/model.ts'
test('punctuation and alternatives are flexible, meaning-changing accents matter', () => {
  const e: any = { accept: ['Sí', 'Claro'] }
  assert.ok(accepts(e, ' ¡CLARO! '))
  assert.ok(!accepts(e, 'si'))
})
test('repeat credits and interval bounds', () => {
  assert.equal(points('lesson', 4, 5, false), 18)
  assert.equal(points('lesson', 5, 5, true), 0)
  assert.ok(schedule(3, true, 20).minutes > schedule(2, true, 20).minutes)
  assert.equal(schedule(6, false, 9).level, 0)
  assert.equal(
    localDay('2026-03-29T22:30Z', 'Europe/Bratislava') -
      localDay('2026-03-28T22:30Z', 'Europe/Bratislava'),
    2,
  )
})
