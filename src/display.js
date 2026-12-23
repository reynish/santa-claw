import { brush, random } from './pixel.js'
const black = '#0f0e29'
export function interior(canvas) {
  const { rect, panel, spark, disk } = brush(canvas)
  const rand = random(721)
  ;['#171438', '#1c1a4c', '#21235e', '#242b71', '#2d3b84', '#375097', '#4164a9', '#4b83bb'].forEach(
    (c, i) => rect(0, i * 25, 336, 25, c),
  )
  for (let i = 0; i < 136; i++) {
    const x = rand() * 336,
      y = rand() * 190
    if (i % 12 === 0) spark(x, y, '#99bdea', 2)
    else rect(x, y, 1, 1, '#779ada')
  }
  for (let i = 0; i < 19; i++) {
    const x = rand() * 336,
      h = 18 + rand() * 80
    for (let j = 0; j < h; j++) {
      const w = Math.floor(j * 0.26) + Math.floor((j % 16) * 0.33)
      rect(x - w, 197 - h + j, w * 2 + 1, 1, i % 2 ? '#2e498b' : '#28397c')
      if (j % 16 < 6) rect(x - w, 197 - h + j, w * 2, 1, '#5277b3')
    }
  }
  // The outer edges of the back glass and the overhead gantry.
  for (const x of [0, 328]) {
    rect(x, 0, 8, 199, '#141338')
    rect(x + 3, 0, 2, 199, '#4570a1')
  }
  rect(0, 0, 336, 14, black)
  rect(0, 1, 336, 7, '#44507c')
  rect(0, 2, 336, 2, '#96b9d4')
  rect(0, 9, 336, 2, '#393051')
  for (let x = 0; x < 336; x++) {
    const y = 12 + Math.round(24 * Math.sin((x / 112) * Math.PI) ** 2)
    rect(x, y, 1, 3, black)
    if (x % 14 === 7) {
      rect(x - 2, y, 5, 6, black)
      panel(x - 4, y + 4, 9, 11, black)
      panel(x - 3, y + 5, 7, 8, ['#ff5773', '#ffd83f', '#43ffce', '#69b6ff'][Math.floor(x / 14) % 4])
      rect(x - 1, y + 6, 2, 4, '#fff8ba')
    }
  }
  panel(110, 24, 116, 103, black, 4)
  panel(112, 26, 112, 99, '#62528f', 4)
  panel(114, 28, 108, 95, black, 3)
  for (let j = 0; j < 30; j++)
    for (let i = 0; i < 34; i++) rect(117 + 3 * i, 31 + 3 * j, 2, 2, '#1f193a')
  for (const x of [0, 328]) rect(x, 192, 8, 5, '#799cca')
}

const face = [
  '..........rrrrrr.........',
  '........rrrrrrrrrr.......',
  '......rrrrrrrrrrrrr......',
  '.....rrrrrrrrrrrrrrr.....',
  '....rrrrrrrrrrr..rrrr....',
  '...rrrrrrrrrrrrr..rrr....',
  '...rrrrrrrrrrrrrr..www...',
  '..wwwwwwwwwwwwwwww.wwww..',
  '..wwwwwwwwwwwwwwww.wwww..',
  '...bbbbbbbbbbbbbb...ww...',
  '...wwppppppppppww........',
  '...wpppwwppwwpppw........',
  '..wwppppppppppppww.......',
  '..wwpppkppppkpppww.......',
  '.wwwpppkppppkpppwww......',
  '.wwwssppprrpppsswww......',
  '.wwwwppwwrrwwppwwww......',
  '.wwwwwwwwwwwwwwwwww......',
  '.bwwwwwkkkkkkwwwwwb......',
  '..bwwwwwkrrkwwwwwb.......',
  '...bwwwwwwwwwwwwb........',
  '....bwwwwwwwwwwb.........',
  '......bwwwwwwb...........',
  '........bbbb.............',
]
export function santa(canvas, t, result) {
  const { ctx, rect, spark } = brush(canvas)
  ctx.clearRect(0, 0, 336, 264)
  const palette = { r: '#ff314d', b: '#85baf8', p: '#ffb475', s: '#ff565d', w: '#fffbdb' }
  const blink = t % 4 > 0.0 && t % 4 < 0.16
  const y = 40 + (result === 'win' ? Math.round(4 * Math.sin(t * 14)) : 0)
  face.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (key === 'k' && j === 13 && (blink || result === 'win')) key = 'p'
      if (result === 'fail' && j === 19 && i > 7 && i < 12) key = 'w'
      if (result === 'fail' && j === 18 && (i === 7 || i === 12)) key = 'w'
      if (palette[key]) {
        rect(138 + i * 3, y + j * 3, 3, 3, key === 'r' ? '#761330' : '#583853')
        rect(138 + i * 3, y + j * 3, 2, 2, palette[key])
      }
    }),
  )
  for (const [x, y] of [
    [128, 52],
    [204, 92],
    [129, 103],
    [193, 39],
  ]) {
    spark(x, y, result === 'fail' ? '#5eceff' : '#ffce47', Math.round(2 + 1.5 * Math.sin(t * 3 + x)))
  }
}
