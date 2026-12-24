import * as T from 'three'
import { toon } from './materials.js'
import { brush, random } from './pixel.js'

// A second orthographic scene drives the LED matrix. The face, hat and beard
// share one pivot, so features on the far side disappear as Santa turns.
function makeSanta() {
  const head = new T.Group()
  const red = 0xf42e48,
    white = 0xfff9e8,
    shade = 0xc1dbff,
    skin = 0xffad74,
    dark = 0x33162f
  const sphere = new T.SphereGeometry(1, 20, 14)
  function part(color, x, y, z, w, h, d, tilt = 0) {
    const m = new T.Mesh(sphere, toon(color))
    m.scale.set(w, h, d)
    m.position.set(x, y, z)
    m.rotation.z = tilt
    head.add(m)
    return m
  }
  part(shade, 0, -0.08, -0.16, 0.82, 0.75, 0.69)
  part(skin, 0, 0.01, 0.05, 0.72, 0.69, 0.68)
  part(white, 0, -0.48, 0.06, 0.74, 0.63, 0.68)
  const eyes = [],
    brows = []
  for (const sign of [-1, 1]) {
    part(skin, sign * 0.76, -0.04, 0, 0.14, 0.19, 0.14)
    part(white, sign * 0.65, 0.11, 0.19, 0.15, 0.35, 0.27)
    part(white, sign * 0.61, -0.34, 0.25, 0.22, 0.32, 0.32)
    part(white, sign * 0.45, -0.69, 0.25, 0.25, 0.3, 0.31)
    part(white, sign * 0.2, -0.91, 0.2, 0.25, 0.23, 0.26)
    part(0xff6860, sign * 0.42, -0.14, 0.582, 0.14, 0.095, 0.05)
    const eye = part(dark, sign * 0.251, 0.036, 0.69, 0.075, 0.107, 0.066)
    eyes.push(eye)
    const glint = part(white, sign * 0.251 - 0.01, 0.076, 0.751, 0.026, 0.026, 0.019)
    eye.attach(glint)
    brows.push(part(white, sign * 0.27, 0.228, 0.669, 0.164, 0.067, 0.061, -sign * 0.18))
    part(shade, sign * 0.245, -0.327, 0.737, 0.304, 0.121, 0.13, -sign * 0.29)
    part(white, sign * 0.245, -0.291, 0.764, 0.292, 0.119, 0.135, -sign * 0.29)
  }
  part(0xff5e52, 0, -0.161, 0.795, 0.18, 0.14, 0.15)
  part(0xffb17b, -0.046, -0.113, 0.923, 0.064, 0.033, 0.026)
  const mouth = part(dark, 0, -0.455, 0.721, 0.18, 0.108, 0.045)
  const tongue = part(0xf24a5e, 0, -0.506, 0.757, 0.1, 0.047, 0.026)
  part(red, 0, 0.52, 0, 0.77, 0.637, 0.692)
  part(red, 0.43, 0.902, -0.04, 0.52, 0.24, 0.32, -0.38)
  part(red, 0.879, 0.63, -0.04, 0.18, 0.38, 0.19, 0.38)
  part(white, 1.035, 0.316, 0.025, 0.198, 0.208, 0.2)
  part(white, 0, 0.444, 0, 0.86, 0.158, 0.793)
  return { head, eyes, brows, mouth, tongue }
}

export function gaze(claw) {
  // Depth changes the angle even when the carriage is parked on the left.
  const depth = 4.15 + claw.z
  return {
    yaw: Math.atan2(claw.x, depth) * 0.88,
    pitch: Math.atan2(4.53 - claw.y, Math.hypot(claw.x, depth)) * 0.7 + claw.z * 0.047,
  }
}

const sleighSprite = [
  '............rr...........',
  '...........rrr...a...a...',
  '..y.......yyyy..aaa.aaa..',
  '.yyy.rr..yyyyyy..dd.ddm..',
  'rrrrryyy.yyyyhhddddhdddd.',
  '.rrrrrrrrrrrr...d.d..d.d.',
  '..k....k..k..............',
  '.kkkkkkkkkkk.............',
]
const sleighPalette = {
  r: '#e03253',
  y: '#ffd966',
  k: '#9fd0fa',
  d: '#b5724a',
  a: '#ffe08a',
  h: '#84b7eb',
  m: '#ff2e4c',
}

function buildSkyLayers(w, h) {
  const backdrop = document.createElement('canvas')
  const hills = document.createElement('canvas')
  backdrop.width = hills.width = w
  backdrop.height = hills.height = h
  const bg = brush(backdrop)
  const fg = brush(hills)
  const rng = random(120)
  const hues = ['#14123e', '#19194f', '#1e215f', '#292d78', '#393886', '#43449c', '#5a53ae', '#6e67b9']
  hues.forEach((color, i) => bg.rect(0, h * 0.09 * i, w, h, color))
  const mx = Math.round(w * 0.82),
    my = Math.round(h * 0.22)
  bg.disk(mx, my, 8, '#fff7c7')
  bg.disk(mx - 3, my - 2, 7, '#1e215f')
  for (let i = 0; i < (w * h) / 90; i++) {
    const x = rng() * w,
      y = rng() * h * 0.74
    if (Math.hypot(x - mx, y - my) < 12) continue
    if (i % 15 === 0) bg.spark(x, y, i % 2 ? '#ffdf7b' : '#8cecff', 1 + Math.round(rng() * 2))
    else bg.rect(x, y, 1, 1, i % 2 ? '#9d9fe8' : '#675db0')
  }
  function tree(x, y, size, near) {
    for (let k = 0; k < 4; k++) {
      const top = y - size + k * size * 0.176
      const len = Math.ceil(size * (0.33 + k * 0.048))
      for (let j = 0; j < len; j++) {
        const r = Math.floor(j * 0.5)
        fg.rect(x - r, top + j, 2 * r + 1, 1, near ? '#10416a' : '#302e74')
        if (j < len * 0.62) fg.rect(x - r, top + j, 2 * r + 1, 1, near ? '#67bad5' : '#59599f')
      }
      if (near)
        for (let i = 0; i <= k + 1; i++) {
          const dx = (i / (k + 1) - 0.5) * len * 0.64
          fg.rect(
            x + dx,
            top + len * 0.8 - Math.abs(dx) * 0.27,
            2,
            2,
            ['#ff5370', '#ffdb52', '#44faae'][i % 3],
          )
        }
    }
    if (near) fg.spark(x, y - size, '#ffe673', 3)
  }
  for (let x = 0; x < w; x++) {
    const horizon = h * (0.7 + 0.04 * Math.cos(x / 21) + 0.04 * Math.sin(x / 9))
    fg.rect(x, horizon, 1, h, '#4b559d')
    fg.rect(x, horizon, 1, 2, '#a7b6ef')
    fg.rect(x, h * (0.83 + Math.sin(x / 18) * 0.04), 1, h, '#2f316f')
    fg.rect(x, h * (0.91 + Math.cos(x / 30) * 0.05), 1, h, '#1c1e51')
  }
  for (let x = 0; x < w; x += 7) tree(x, h * 0.76, 10 + rng() * h * 0.34, false)
  for (const cx of [Math.round(w * 0.24), Math.round(w * 0.76)]) {
    const cy = Math.round(h * 0.77)
    fg.rect(cx - 7, cy - 6, 14, 7, '#51284e')
    fg.rect(cx + 3, cy - 11, 3, 5, '#6d3154')
    for (let r = 0; r < 5; r++) {
      fg.rect(cx - 9 + r, cy - 6 - r, 18 - r * 2, 1, r < 2 ? '#e8f7ff' : '#96c4ec')
    }
    fg.rect(cx - 4, cy - 4, 3, 3, '#ffe26a')
    fg.rect(cx + 1, cy - 4, 3, 3, '#ffe26a')
  }
  for (const side of [-1, 1]) {
    const edge = side === 1 ? w : 0
    tree(edge - side * w * 0.07, h * 0.79, h * 0.49, true)
    tree(edge - side * w * 0.17, h * 0.82, h * 0.4, true)
  }
  return { backdrop, hills }
}

function paintSky(canvas, layers, tick) {
  const { width: w, height: h } = canvas
  const { ctx, rect, sprite, spark } = brush(canvas)
  ctx.drawImage(layers.backdrop, 0, 0)
  const phase = tick * 0.24
  for (let x = 0; x < w; x += 2) {
    const wave = Math.sin(x * 0.055 + phase) * 5 + Math.cos(x * 0.028 - phase * 0.7) * 4
    const top = Math.round(h * 0.19 + wave)
    const len = Math.round(8 + 6 * Math.sin(x * 0.09 - phase * 0.8) ** 2)
    if ((x + tick) % 6 < 4) {
      rect(x, top, 2, Math.max(2, Math.round(len * 0.45)), '#3c5ec2')
      rect(x, top + Math.round(len * 0.35), 2, Math.round(len * 0.5), '#25b89a')
      if ((x + tick) % 4 === 0) rect(x, top + Math.round(len * 0.72), 2, 3, '#4ef5b0')
    }
  }
  const cycle = 110
  const progress = tick === 0 ? 0.56 : (tick % cycle) / cycle
  if (progress < 0.78) {
    const sx = Math.round(-28 + (w + 48) * (progress / 0.78))
    const sy = Math.round(h * 0.21 + Math.sin(progress * 11) * 3)
    sprite(sx, sy, sleighSprite, sleighPalette, 1)
    spark(sx + 22, sy + 3, '#ff4d6a', 1)
  }
  ctx.drawImage(layers.hills, 0, 0)
  for (const cx of [Math.round(w * 0.24), Math.round(w * 0.76)]) {
    const puff = tick % 6
    rect(cx + 4 + Math.floor(puff / 3), Math.round(h * 0.77) - 13 - Math.floor(puff / 2), 2, 1, '#b7c9f2')
  }
  const span = w / Math.max(2, Math.round(w / 56))
  const bulbs = ['#ff4259', '#fee159', '#2bffa8', '#70b8ff']
  for (let x = 0; x < w; x++) {
    const y = Math.round(4 + 8 * Math.sin((x * Math.PI) / span) ** 2)
    rect(x, y, 1, 1, '#269e73')
    if (x % 8 === 4) {
      const idx = Math.floor(x / 8)
      const bright = (idx + tick) % 2 === 0
      const hue = bulbs[idx % 4]
      rect(x, y, 1, 3, '#0e122e')
      rect(x - 1, y + 2, 3, 3, hue)
      if (bright) {
        rect(x, y + 2, 1, 2, '#fffef0')
        spark(x, y + 3, hue, 2)
      }
    }
  }
}

// Render a low resolution image behind the glass. Each texel is one LED.
export function display() {
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20)
  camera.position.z = 8
  const model = makeSanta()
  const rng = random(414)
  const flakes = Array.from({ length: 64 }, () => ({ x: rng(), y: rng(), speed: 0.04 + rng() * 0.1 }))
  const positions = new T.BufferAttribute(new Float32Array(flakes.length * 3), 3)
  const snow = new T.Points(
    new T.BufferGeometry().setAttribute('position', positions),
    new T.PointsMaterial({ color: 0xabcff4, size: 1, sizeAttenuation: false }),
  )
  snow.frustumCulled = false
  scene.add(snow)
  const light = new T.DirectionalLight(0xfff6e8, 2.5)
  light.position.set(-3, 6, 7)
  scene.add(model.head, light, new T.AmbientLight(0xd5cbff, 1.95))
  const sky = document.createElement('canvas')
  const texture = new T.CanvasTexture(sky)
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = texture.minFilter = T.NearestFilter
  scene.background = texture
  const target = new T.WebGLRenderTarget(1, 1, {
    magFilter: T.NearestFilter,
    minFilter: T.NearestFilter,
  })
  const reduce =
    typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }
  let previous = 0,
    skyLayers = null,
    skyTick = -1
  function resize(w, h) {
    texture.dispose()
    sky.width = Math.ceil(w / 2)
    sky.height = Math.ceil(h / 2)
    skyLayers = buildSkyLayers(sky.width, sky.height)
    skyTick = -1
    paintSky(sky, skyLayers, 0)
    texture.needsUpdate = true
    target.setSize(sky.width, sky.height)
    const size = Math.min(w * 0.72, h - 169)
    const unit = size / 2.48
    camera.left = -w / (2 * unit)
    camera.right = -camera.left
    camera.top = ((h - 169) / 2 + 8) / unit
    camera.bottom = camera.top - h / unit
    camera.updateProjectionMatrix()
  }
  function render(renderer, claw, t, result) {
    const tick = reduce.matches ? 0 : Math.floor(t * 5)
    if (skyLayers && tick !== skyTick) {
      skyTick = tick
      paintSky(sky, skyLayers, tick)
      texture.needsUpdate = true
    }
    const { head, eyes, brows, mouth, tongue } = model
    const { yaw, pitch } = gaze(claw)
    const follow = 1 - Math.exp(-12 * Math.max(0, t - previous))
    previous = t
    head.rotation.order = 'YXZ'
    head.rotation.y += ((result ? 0 : yaw) - head.rotation.y) * follow
    head.rotation.x += ((result ? 0 : pitch) - head.rotation.x) * follow
    const happy = result === 'win',
      sad = result === 'fail'
    head.position.y = happy ? Math.sin(t * 14) * 0.048 : 0
    for (const eye of eyes) eye.scale.y = t % 4 < 0.16 || happy ? 0.025 : 0.107
    for (const brow of brows) brow.rotation.z = Math.sign(brow.position.x) * (sad ? 0.48 : -0.18)
    mouth.scale.y = happy ? 0.16 : sad ? 0.033 : 0.108
    tongue.visible = !sad
    flakes.forEach(({ x, y, speed }, i) => {
      const px = camera.left + (camera.right - camera.left) * x
      const py = camera.top - (camera.top - camera.bottom) * ((y + t * speed) % 1)
      positions.setXYZ(i, px, py, -2)
    })
    positions.needsUpdate = true
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
  }
  return { texture: target.texture, resize, render }
}
