import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Round, Scorebook, niceListRank } from '../src/round.js'

function storage() {
  const data = new Map()
  return {
    get length() {
      return data.size
    },
    key: (i) => [...data.keys()][i],
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
  }
}

test('round starts once and uses a 60-second deadline, including when frames are skipped', () => {
  const round = new Round(new Scorebook(storage))
  assert.equal(round.tick(1000), false)
  round.start(1000)
  round.start(9000)
  assert.equal(round.tick(60999), false)
  assert.equal(round.seconds, 1)
  assert.equal(round.tick(61000), true)
  assert.equal(round.seconds, 0)
  assert.equal(round.record, false)
  assert.equal(round.tick(62000), false)
  assert.equal(round.book.history().length, 1)
  assert.equal(round.book.history()[0].score, 0)
})

test('the last drop counts exactly once and no further drops can start', () => {
  const round = new Round(new Scorebook(storage))
  round.start(0)
  round.drop()
  assert.equal(round.tick(60000), false)
  assert.equal(round.state, 'last')
  round.drop()
  round.resolve(5)
  round.resolve(5)
  assert.equal(round.tick(63000), true)
  assert.equal(round.entry.score, 5)
  assert.equal(round.entry.toys, 1)
  assert.equal(round.entry.drops, 1)
})

test('reload preserves all scores, unfinished attempts and the best completed score', () => {
  const db = storage()
  const load = () => new Scorebook(() => db)
  for (const [i, points] of [0, 1, 1, 5, 1].entries()) {
    const round = new Round(load())
    round.start(i * 80000)
    round.drop()
    round.resolve(points)
    round.tick(i * 80000 + 60000)
    assert.equal(round.record, i === 1 || i === 3)
  }
  const partial = new Round(load())
  partial.start(500000)
  for (let i = 0; i < 2; i++) {
    partial.drop()
    partial.resolve(5)
  }
  assert.equal(load().best, 5)
  assert.deepEqual(
    load()
      .history()
      .map((e) => e.score),
    [10, 1, 5, 1, 1, 0],
  )
})

test('blocked storage still allows play and keeps a session score', () => {
  const book = new Scorebook(() => {
    throw Error('disabled')
  })
  const round = new Round(book)
  round.start(0)
  round.drop()
  round.resolve(1)
  round.tick(60000)
  assert.equal(book.best, 1)
  assert.equal(book.storage, null)
})

test('scores earn festive Nice List ranks', () => {
  assert.equal(niceListRank(0), 'Lump of Coal Club')
  assert.equal(niceListRank(2), 'Stocking Stuffer')
  assert.equal(niceListRank(5), 'Workshop Apprentice')
  assert.equal(niceListRank(9), 'Head Elf Toymaker')
  assert.equal(niceListRank(14), 'Santa’s Nice List VIP')
})
