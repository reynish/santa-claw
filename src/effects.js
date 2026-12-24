import { brush, random } from './pixel.js'

const colors = ['#ff3b5c', '#29ef92', '#ffd638', '#fffef0', '#6fe3ff', '#ff7597']
const rand = random(248)
const streamers = Array.from({ length: 144 }, (_, i) => ({
  fromLeft: i % 2 === 0,
  speed: 30 + rand() * 200,
  rise: 260 + rand() * 340,
  delay: rand() * 0.48,
  color: colors[Math.floor(rand() * colors.length)],
}))
const snowBursts = Array.from({ length: 32 }, (_, i) => ({
  fromLeft: i % 2 === 0,
  speed: 36 + rand() * 165,
  rise: 240 + rand() * 280,
  delay: rand() * 0.55,
  size: 1 + (i % 2),
}))

function drawFrostCorners(b, w) {
  for (const [row, span] of [
    [0, 18],
    [1, 13],
    [2, 9],
    [3, 7],
    [4, 5],
    [5, 3],
    [6, 2],
  ]) {
    const shade = row < 3 ? '#eaf8ff' : '#8ec6f2'
    b.rect(0, row, span, 1, shade)
    b.rect(w - span, row, span, 1, shade)
  }
  for (const x of [4, 11, w - 5, w - 12]) {
    const len = x === 4 || x === w - 5 ? 10 : 7
    for (let y = 3; y < len; y++) b.rect(x, y, 1, 1, y < 6 ? '#eaf8ff' : '#79b5e8')
  }
}

function burst(b, x, y, time, color) {
  if (time < 0 || time > 1) return
  for (let i = 0; i < 18; i++) {
    const angle = (i * Math.PI) / 9
    for (let j = 0; j < 4; j++) {
      const age = time - j * 0.04
      if (age < 0) continue
      const radius = (1 - (1 - age) ** 3) * (i % 2 ? 38 : 52)
      const px = x + Math.cos(angle) * radius
      const py = y + Math.sin(angle) * radius + age * age * 17
      if (j === 0 && time < 0.8) b.spark(px, py, '#fff6b3', time < 0.45 ? 2 : 1)
      else if (j > 0 && time < 1 - j * 0.06) b.rect(px, py, 2, 2, color)
    }
  }
}

// A record gets a separate, screen-wide finale above the scoreboard.
export function finale(dialog) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const layer = document.createElement('canvas')
  layer.className = 'finale'
  layer.setAttribute('aria-hidden', 'true')
  dialog.append(layer)
  const b = brush(layer)
  const start = performance.now()
  function draw(now) {
    const t = (now - start) / 1000
    if (!dialog.open || t > 5) {
      layer.remove()
      return
    }
    const scale = Math.max(1, Math.round(innerHeight / 400))
    const w = Math.ceil(innerWidth / scale),
      h = Math.ceil(innerHeight / scale)
    if (layer.width !== w || layer.height !== h) {
      layer.width = w
      layer.height = h
    }
    b.ctx.clearRect(0, 0, w, h)
    for (let i = 0; i < 12; i++) {
      const x = (i % 2 === 0 ? 0.11 : 0.89) * w
      burst(b, x, h * (0.14 + ((i * 7) % 11) * 0.055), t - i * 0.33, colors[i % colors.length])
    }
    for (const p of streamers) {
      const s = (t - p.delay * 4) / 3
      if (s < 0 || s > 1) continue
      b.rect(
        ((p.speed - 30) / 200) * w + Math.sin(10 * s) * 10,
        s * h,
        Math.round(2 * Math.cos(s * 23)),
        3,
        p.color,
      )
    }
    for (const f of snowBursts) {
      const s = (t - f.delay * 4) / 3.2
      if (s < 0 || s > 1) continue
      b.spark(
        ((f.speed - 36) / 165) * w + Math.sin(8 * s + f.speed) * 14,
        s * h,
        '#fffef5',
        f.size + 1,
      )
    }
    requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
}

export function effects(canvas, reduce = matchMedia('(prefers-reduced-motion: reduce)')) {
  const b = brush(canvas)
  return (t, bonus, game, result, points) => {
    const { width: w, height: h } = canvas
    b.ctx.clearRect(0, 0, w, h)
    drawFrostCorners(b, w)
    const win = result === 'win'
    const tick = reduce.matches ? 0 : Math.floor(t * 6)
    if (!result && bonus?.bells) {
      for (const [k, bell] of bonus.bells.entries()) {
        if (bell.y >= h - 16) continue
        for (let i = 0; i < 2; i++) {
          const angle = i * Math.PI + 0.8 + k
          b.spark(
            bell.x + Math.cos(angle) * 19,
            bell.y + Math.sin(angle) * 17,
            (tick + i + k) % 2 ? '#ffe45e' : '#fffdf0',
            1 + ((tick + i + k) % 2),
          )
        }
      }
    }
    if (!result && bonus?.x !== undefined && bonus.y < h - 16) {
      const { x, y } = bonus
      for (let i = 0; i < 4; i++) {
        const angle = i * 1.57 + 0.6
        b.spark(
          x + Math.cos(angle) * 26,
          y + Math.sin(angle) * 24,
          i % 2 ? '#ffef54' : '#fffdea',
          1 + ((tick + i) % 3),
        )
      }
      if (game.phase === 'back' && !game.holding) {
        const top = y - 34 + (reduce.matches ? 0 : Math.round(Math.sin(t * 4) * 2))
        b.panel(x - 12, top - 1, 24, 13, '#281532')
        b.panel(x - 11, top, 22, 11, '#ffdf50')
        b.sprite(
          x - 7,
          top + 1,
          ['....yyy', '.y..y..', 'yyy.yyy', '.y....y', '....yyy'],
          { y: '#461837' },
          2,
        )
      }
    }
    if (!win || reduce.matches) return
    const age = game.elapsed
    burst(b, w * 0.24, h * 0.28, age, '#ff3b5c')
    burst(b, w * 0.76, h * 0.33, age - 0.25, '#29ef92')
    if (points === 3) {
      burst(b, w * 0.5, h * 0.24, age - 0.55, '#ffdc46')
    }
    if (points === 5) {
      burst(b, w * 0.31, h * 0.21, age - 0.8, '#ffdc46')
      burst(b, w * 0.83, h * 0.22, age - 1, '#ffdc46')
    }
    for (const f of snowBursts) {
      const s = age - f.delay
      if (s < 0) continue
      const x = (f.speed * s * w) / 384
      const y = h * (1 + (-f.rise * s + 250 * s * s) / 330)
      if (y > h) continue
      b.spark(f.fromLeft ? x : w - x, y, f.size > 1 ? '#fffef4' : '#9beeff', f.size + 1)
    }
    for (const p of streamers) {
      const s = age - p.delay
      if (s < 0) continue
      const x = (p.speed * s * w) / 384
      const y = h * (1 + (-p.rise * s + 310 * s * s) / 330)
      if (y > h) continue
      const stripWidth = Math.round(2 * Math.cos(16 * s))
      b.rect(p.fromLeft ? x : w - x, y, stripWidth, 4, p.color)
    }
  }
}
