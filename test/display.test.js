import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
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
    const back = project(-3.95, headY, -2.16)
    // In camera coordinates the top is +1. The fingertips start above
    // the back stack, and the trolley gets smaller as it moves away.
    assert.ok(project(-4.7, headY - 1.05, 2.5).y > project(-4, 2.16, -2.6).y)
    assert.ok(back.y > front.y && Math.abs(back.x) < Math.abs(front.x))
    assert.ok(project(5.05, railY, 2.57).x < 1)
    assert.ok(project(0, railY + 0.2, -2.5).y < 1)
    assert.ok(project(0, -1, 3).y > -1)
  }
})

test('the rail mounts and hopper meet both casing edges after resizing', () => {
  const camera = new PerspectiveCamera()
  for (const [width, height] of [[336, 356], [480, 276], [336, 616]]) {
    const { railY, sideWidth } = frameCabinet(camera, width, height)
    if (height >= 356) assert.ok(Math.abs(sideWidth) < 1e-6)
    for (const side of [-1, 1]) {
      for (const y of [railY, -1]) {
        const edge = new Vector3(side * (5.12 + sideWidth), y, 3).project(camera)
        assert.ok(Math.abs(edge.x - side) < 1e-6)
      }
    }
    const high = new Vector3(4.2, railY - 1.4, -2.16).project(camera)
    const low = new Vector3(4.2, 1.3, -2.16).project(camera)
    assert.ok(Math.abs(high.x - low.x) < 1e-6)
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

test('social share metadata references a valid 1200x630 PNG thumbnail and 180x180 touch icon', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  for (const snippet of [
    'name="description"',
    'rel="canonical" href="https://reynish.github.io/santa-claw/"',
    'rel="apple-touch-icon" href="./apple-touch-icon.png"',
    'property="og:title" content="Santa Claw"',
    'property="og:description"',
    'property="og:url" content="https://reynish.github.io/santa-claw/"',
    'property="og:image" content="https://reynish.github.io/santa-claw/thumbnail.png"',
    'property="og:image:width" content="1200"',
    'property="og:image:height" content="630"',
    'name="twitter:card" content="summary_large_image"',
    'name="twitter:image" content="https://reynish.github.io/santa-claw/thumbnail.png"',
  ]) {
    assert.ok(html.includes(snippet), `missing ${snippet}`)
  }
  for (const [file, width, height] of [
    ['../public/thumbnail.png', 1200, 630],
    ['../public/apple-touch-icon.png', 180, 180],
  ]) {
    const png = readFileSync(new URL(file, import.meta.url))
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
    assert.equal(png.readUInt32BE(16), width)
    assert.equal(png.readUInt32BE(20), height)
  }
})
