import test from 'node:test'
import assert from 'node:assert/strict'
import { gaze } from '../src/display.js'
import { effects } from '../src/effects.js'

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
