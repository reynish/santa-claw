import { brush, random } from './pixel.js'

const colors = ['#ff5073', '#ffcf38', '#65ffde', '#fff39e', '#72c5ff', '#f68bff']
const rand = random(248)
const streamers = Array.from({ length: 144 }, (_, i) => ({
  fromLeft: i % 2 === 0,
  speed: 30 + rand() * 200,
  rise: 260 + rand() * 340,
  delay: rand() * 0.48,
  color: colors[Math.floor(rand() * colors.length)],
}))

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

export function effects(canvas) {
  const b = brush(canvas)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  return (t, bonus, game, result, points) => {
    b.ctx.clearRect(0, 0, 384, 414)
    const win = result === 'win'
    const tick = reduce.matches ? 0 : Math.floor(t * (win ? 9 : 6))
    for (let i = 0; i < 16; i++) {
      const shade = colors[(tick * 2 + i) % colors.length]
      if (win || (i + tick) % 6 === 0) for (const x of [13, 367]) b.rect(x, 89 + i * 15, 4, 10, shade)
    }
    if (!result && bonus && bonus.y < 311) {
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
    burst(b, 80, 147, age, '#ff638e')
    burst(b, 293, 160, age - 0.25, '#5efde4')
    if (points === 5) {
      burst(b, 105, 132, age - 0.8, '#ffdc46')
      burst(b, 315, 126, age - 1, '#ffdc46')
    }
    for (const p of streamers) {
      const s = age - p.delay
      if (s < 0) continue
      const x = p.speed * s
      const y = 351 - p.rise * s + 310 * s * s
      if (y > 350) continue
      const w = Math.round(2 * Math.cos(16 * s))
      b.rect(p.fromLeft ? x : 384 - x, y, w, 4, p.color)
    }
  }
}
