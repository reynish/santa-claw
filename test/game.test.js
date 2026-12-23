import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'

function run(game, frames) {
  for (let i = 0; i < frames; i++) game.update(1 / 60)
}

test('two holds travel on separate axes and ignore input during the drop', () => {
  const game = new Game()
  const { anchorX, anchorZ } = game.claw
  game.press()
  run(game, 30)
  assert.ok(game.claw.anchorZ < anchorZ)
  assert.equal(game.claw.anchorX, anchorX)
  game.release()
  assert.equal(game.phase, 'right')
  const z = game.claw.anchorZ
  game.press()
  run(game, 30)
  assert.equal(game.claw.anchorZ, z)
  assert.ok(game.claw.anchorX > anchorX)
  game.release()
  game.press()
  assert.equal(game.phase, 'drop')
  assert.equal(game.holding, false)
})

test('an empty drop returns home and starts a new round', () => {
  const events = []
  const game = new Game((e) => events.push(e))
  game.press()
  game.release()
  game.press()
  game.release()
  run(game, 480)
  assert.deepEqual(events, ['move', 'stop', 'move', 'stop', 'drop', 'grab', 'fail', 'ready'])
  assert.equal(game.phase, 'back')
})

test('the center ornament can be delivered and is replaced', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const won = []
  const game = new Game((e, p) => {
    if (e === 'win') won.push(p)
  })
  const start = game.prizes.length
  game.press()
  run(game, 62)
  game.release()
  game.press()
  run(game, 91)
  game.release()
  run(game, 600)
  assert.equal(won.length, 1)
  assert.equal(won[0].kind, 'ball')
  assert.ok(!game.prizes.includes(won[0]))
  assert.equal(game.prizes.length, start)
  assert.equal(game.phase, 'back')
})
