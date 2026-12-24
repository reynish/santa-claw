import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { makeClaw, makePrize } from '../src/models.js'
import { random } from '../src/pixel.js'

function readyGame(onEvent) {
  const game = new Game(onEvent)
  game.finishFill()
  return game
}

function run(game, frames) {
  for (let i = 0; i < frames; i++) game.update(1 / 60)
}

test('a new machine drops its toys before accepting input', (t) => {
  t.mock.method(Math, 'random', random(12345))
  const events = []
  const game = new Game((event) => events.push(event))
  assert.equal(game.phase, 'fill')
  assert.equal(game.prizes.length, 0)
  run(game, 30)
  assert.ok(game.prizes.length > 0 && game.prizes.length < game.capacity)
  assert.ok(game.prizes.every(({ body }) => body.velocity.y < 0))
  game.press()
  game.release()
  assert.deepEqual(events, [])
  run(game, 135)
  assert.equal(game.phase, 'back')
  assert.equal(game.prizes.length, 71)
  game.press()
  assert.equal(game.holding, true)
})

test('different fills change the layout but keep the same prize mix', (t) => {
  const rng = t.mock.method(Math, 'random', random(54321))
  const a = readyGame()
  rng.mock.mockImplementation(random(74832))
  const b = readyGame()
  const kinds = (game) => game.prizes.map((p) => p.kind).sort()
  const bears = (game) => game.prizes.filter((p) => p.kind === 'bear')
    .map((p) => Math.round(p.body.position.x)).sort()
  assert.deepEqual(kinds(a), kinds(b))
  assert.notDeepEqual(bears(a), bears(b))
})

test('two holds travel on separate axes and ignore input during the drop', () => {
  const game = readyGame()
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

test('after idling, a full back hold and right hold put the physical claw over the preview', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const game = readyGame()
  run(game, 120)
  function stepAndCheck() {
    game.step()
    const { x, y, z } = game.claw
    const head = game.head.position
    assert.ok(Math.hypot(head.x - x, head.y - y, head.z - z) < 1e-6)
    for (const { arm } of game.arms) {
      assert.ok(Math.abs(arm.position.distanceTo(head) - 0.19) < 1e-6)
    }
  }
  game.press()
  for (let i = 0; i < 120; i++) stepAndCheck()
  game.release()
  const back = game.claw.z
  assert.ok(back < -2)
  game.press()
  for (let i = 0; i < 91; i++) {
    stepAndCheck()
    assert.equal(game.claw.z, back)
  }
  const preview = game.aim()
  assert.equal(preview.prize?.kind, 'star')
  assert.ok(preview.prize.body.position.z < -2)
  game.release()
  for (let i = 0; i < 60 && game.phase === 'drop'; i++) {
    stepAndCheck()
    assert.equal(game.claw.x, preview.x)
    assert.equal(game.claw.z, preview.z)
  }
  assert.equal(game.phase, 'grab')
  assert.equal(game.target?.id, preview.prize.id)
  assert.ok(game.target.body.position.distanceTo(game.head.position) < 0.8)
})

test('a different toy moving into the drop path cannot replace the preview', (t) => {
  const { game } = drop(t, 120, 91)
  const preview = game.aim().prize
  const front = game.prizes.find((p) => p.body.position.z > 2 && p.body.position.y > 0)
  const original = front.body.position.clone()
  front.body.position.copy(preview.body.position)
  preview.body.position.copy(original)
  assert.equal(game.aim().prize, null)
  for (let i = 0; i < 60 && game.phase === 'drop'; i++) game.step()
  assert.equal(game.phase, 'grab')
  assert.equal(game.target, null)
})

test('an empty drop returns home and starts a new round', () => {
  const events = []
  const game = readyGame((e) => events.push(e))
  game.press()
  game.release()
  game.press()
  game.release()
  run(game, 480)
  assert.deepEqual(events, ['move', 'stop', 'move', 'stop', 'drop', 'grab', 'fail', 'ready'])
  assert.equal(game.phase, 'back')
})

function drop(t, back, right) {
  t.mock.method(Math, 'random', () => 0.5)
  const won = []
  const game = readyGame((e, p) => {
    if (e === 'win') won.push(p)
  })
  for (const frames of [back, right]) {
    game.press()
    run(game, frames)
    game.release()
  }
  return { game, won }
}

function attempt(t, back, right) {
  const { game, won } = drop(t, back, right)
  run(game, 480)
  assert.equal(game.phase, 'back')
  assert.equal(game.prizes.length, 71 - won.length)
  return { game, won }
}

test('a collected star stays out until replay drops a fresh pile with a new +5', (t) => {
  const { game, won } = attempt(t, 120, 91)
  assert.equal(won.length, 1)
  assert.equal(won[0].kind, 'star')
  assert.equal(won[0].points, 5)
  assert.equal(game.prizes.filter((p) => p.kind === 'star').length, 0)
  assert.ok(!game.prizes.includes(won[0]))

  const previous = new Set(game.prizes)
  game.reset()
  assert.equal(game.phase, 'fill')
  assert.equal(game.prizes.length, 0)
  game.finishFill()
  assert.equal(game.prizes.length, 71)
  assert.ok(game.prizes.every((prize) => !previous.has(prize)))
  const stars = game.prizes.filter((p) => p.kind === 'star')
  assert.equal(stars.length, 1)
  assert.notEqual(stars[0], won[0])
  assert.equal(stars[0].points, 5)
})

test('the next row forward has its own prize, separate from the back-center gift', (t) => {
  const { game } = drop(t, 62, 91)
  const { prize } = game.aim()
  assert.ok(prize && prize.kind !== 'star')
  assert.ok(Math.abs(prize.body.position.z + 0.72) < 0.4)
})

test('a slightly late release still holds the star', (t) => {
  const { won } = attempt(t, 120, 99)
  assert.equal(won[0]?.kind, 'star')
})

test('a drop between four stacks closes at the pile without grabbing a toy', (t) => {
  const { game, won } = drop(t, 78, 11)
  for (let i = 0; i < 60 && game.phase === 'drop'; i++) game.step()
  assert.equal(game.phase, 'grab')
  assert.ok(game.claw.y > 1.8)
  assert.equal(game.target, null)
  run(game, 480)
  assert.equal(game.phase, 'back')
  assert.equal(won.length, 0)
})

test('releasing a fifth of a second past the star misses it', (t) => {
  const { won } = attempt(t, 120, 103)
  assert.equal(won.length, 0)
})

test('a regular front-row prize earns one point', (t) => {
  const { won } = attempt(t, 0, 69)
  assert.equal(won.length, 1)
  assert.equal(won[0].points, 1)
})

test('the deeper hopper restocks only below 85% and retains every prize type', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const events = []
  const game = readyGame((e) => events.push(e))
  const contents = game.prizes.map((p) => p.kind).sort()
  assert.ok(game.prizes.some((p) => p.body.position.y < 0))
  for (const prize of game.prizes.slice(-10)) game.removePrize(prize)
  game.restock()
  assert.equal(game.prizes.length, 61)
  game.removePrize(game.prizes.at(-1))
  game.restock()
  assert.equal(game.prizes.length, 71)
  assert.deepEqual(game.prizes.map((p) => p.kind).sort(), contents)
  assert.deepEqual(events, ['refill'])
  run(game, 120)
  for (const frames of [120, 91]) {
    game.press()
    run(game, frames)
    game.release()
  }
  assert.equal(game.aim().prize?.kind, 'star')
})

test('every holiday toy kind builds colored geometry and scores its holiday value', () => {
  const game = readyGame()
  for (const kind of ['snowman', 'reindeer', 'gingerbread', 'bell', 'bear', 'penguin', 'ball', 'gift', 'star']) {
    const prizes = game.prizes.filter((p) => p.kind === kind)
    assert.ok(prizes.length > 0, `missing ${kind}`)
    const expected = kind === 'star' ? 5 : kind === 'bell' ? 3 : 1
    assert.ok(prizes.every((p) => p.points === expected))
    const mesh = makePrize(kind, 1, 1.2)
    assert.ok(mesh.geometry.attributes.position.count > 0)
    assert.ok(mesh.geometry.attributes.color.count === mesh.geometry.attributes.position.count)
  }
  const claw = makeClaw()
  assert.equal(typeof claw.userData.setOpen, 'function')
})
