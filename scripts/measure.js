// Repeatable aiming benchmark. Each hold has independent triangular timing
// error of up to 200ms (roughly 82ms standard deviation).
import { Game } from '../src/game.js'
import { random } from '../src/pixel.js'

function measure(layoutSeed, playerSeed) {
  const aim = random(playerSeed)
  const previous = Math.random
  Math.random = random(layoutSeed)
  let catches = 0
  try {
    const game = new Game((event) => {
      if (event === 'win') catches++
    })
    game.finishFill()
    for (let i = 0; i < 50; i++) {
      const exposed = game.prizes.filter(({ body }) => {
        const { x, y, z } = body.position
        return Math.abs(x) < 4.35 && Math.abs(z) < 2.25 && Math.abs(game.surface(x, z) - y) < 0.01
      })
      const { x, z } = exposed[Math.floor(aim() * exposed.length)].body.position
      for (const distance of [1.95 - z, 3.95 + x]) {
        game.press()
        const error = (aim() + aim() - 1) * 0.2
        let frames = Math.round((distance / 2.6 + error) * 60)
        while (frames-- > 0) game.step()
        game.release()
      }
      let frames = 600
      while (game.phase !== 'back' && frames-- > 0) game.step()
      if (game.phase !== 'back') throw new Error('Claw did not return home')
    }
  } finally {
    Math.random = previous
  }
  return catches
}

console.log(measure(12345, 54321) + measure(74832, 42315), 'catches in 100 aimed drops')
