import { test } from 'node:test'
import assert from 'node:assert/strict'
import { authorize } from '../server/admin.ts'
test('roles separate publishing, review, support and teaching', () => {
  for (const r of ['editor', 'teacher', 'reviewer', 'support', undefined])
    assert.throws(() => authorize(r, 'publish'))
  assert.throws(() => authorize('editor', 'approve'))
  assert.throws(() => authorize('reviewer', 'lesson'))
  authorize('teacher', 'lesson')
  authorize('support', 'resolve')
  authorize('reviewer', 'approve')
})
