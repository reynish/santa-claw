import test from 'node:test'
import assert from 'node:assert/strict'
import { santaReactions, slotSeconds } from '../src/santa.js'

test('Santa alternates two reprimands across wins and uses one Christmas greeting', () => {
  const draw = santaReactions()
  const win = { text: 'Ho ho ho, Merry Christmas!', offset: 0 }
  const naughty = { text: 'You must have been naughty this year.', offset: slotSeconds }
  const coal = { text: "Looks like it's coal for you.", offset: 2 * slotSeconds }
  assert.deepEqual(draw('fail'), naughty)
  assert.deepEqual(draw('win'), win)
  assert.deepEqual(draw('win'), win)
  assert.deepEqual(draw('fail'), coal)
  assert.deepEqual(draw('fail'), naughty)
})
