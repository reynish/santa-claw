import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { frameCabinet } from '../src/scene.js'
import { gaze } from '../src/display.js'
import { effects } from '../src/effects.js'

test('the raised claw clears the pile and recedes along the tracks on wide and tall screens', () => {
  const camera = new PerspectiveCamera()
  for (const [width, height] of [[480, 276], [336, 276], [336, 616]]) {
    const { railY, headY } = frameCabinet(camera, width, height)
    const project = (x, y, z) => new Vector3(x, y, z).project(camera)
    const front = project(-3.95, headY, 1.95)
    const back = project(-3.95, headY, -2.19)
    // In camera coordinates the top is +1. The fingertips start above
    // the back stack, and the trolley gets smaller as it moves away.
    assert.ok(project(-4.7, headY - 1.05, 2.5).y > project(-4, 2.16, -2.6).y)
    assert.ok(back.y > front.y && Math.abs(back.x) < Math.abs(front.x))
    assert.ok(project(5.05, railY, 2.57).x < 1)
    assert.ok(project(0, railY + 0.2, -2.5).y < 1)
    assert.ok(project(0, -1, 3).y > -1)
  }
})

test('Santa turns across the wall, tracking depth and the drop', () => {
  const pose = (x, z, y = 4.65) => gaze({ x, y, z })
  const left = pose(-4, -2)
  assert.ok(left.yaw < pose(-4, 2).yaw)
  assert.ok(left.yaw < 0)
  assert.equal(pose(0, -2).yaw, 0)
  assert.equal(pose(4, -2).yaw, -left.yaw)
  assert.ok(pose(0, 0, 1.4).pitch > pose(0, 0).pitch)
})

test('confetti renders across both sides of a resized playfield', () => {
  const reducedMotion = { matches: false }
  const streamers = []
  const ctx = {
    clearRect() {},
    fillRect(x, y, w, h) {
      if (h === 4) streamers.push(x)
    },
  }
  const canvas = { width: 336, height: 540, getContext: () => ctx }
  const draw = effects(canvas, reducedMotion)
  for (const width of [336, 710]) {
    canvas.width = width
    streamers.length = 0
    draw(10, null, { elapsed: 0.55 }, 'win', 5)
    assert.ok(streamers.some((x) => x < width / 4))
    assert.ok(streamers.some((x) => x > width * 0.75))
  }
})
