import test from 'node:test'
import assert from 'node:assert/strict'
import { santaReactions, slotSeconds } from '../src/santa.js'

test('Santa cycles through every appropriate clip without immediate repeats', () => {
  const draw = santaReactions()
  for (const [event, points, first, count] of [
    ['win', 1, 0, 4],
    ['win', 5, 4, 2],
    ['fail', 0, 6, 6],
  ]) {
    let previous
    for (let cycle = 0; cycle < 5; cycle++) {
      const captions = new Set()
      for (let i = 0; i < count; i++) {
        const clip = draw(event, points)
        assert.notEqual(clip.text, previous)
        assert.ok(clip.offset >= first * slotSeconds && clip.offset < (first + count) * slotSeconds)
        assert.equal(clip.text.includes('points'), points === 5)
        captions.add(clip.text)
        previous = clip.text
      }
      assert.equal(captions.size, count)
    }
  }
})
