import assert from 'node:assert/strict'
import { test } from 'node:test'
import { advanceReview } from './review.ts'

test('a hold cannot clear until verification starts, and decisions are terminal', () => {
  assert.deepEqual(advanceReview([], 'confirmed'), [])
  const sent = advanceReview([], 'contacted')
  assert.deepEqual(advanceReview(sent, 'confirmed'), ['contacted', 'confirmed'])
  const escalated = advanceReview(sent, 'escalated')
  assert.deepEqual(escalated, ['contacted', 'escalated'])
  const rejected = advanceReview(escalated, 'rejected')
  assert.deepEqual(rejected, ['contacted', 'escalated', 'rejected'])
  assert.equal(advanceReview(rejected, 'confirmed'), rejected)
})
