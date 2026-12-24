import { brush } from './pixel.js'

const ink = '#100b26',
  red = '#e93143',
  wine = '#811436',
  blush = '#ff6b60',
  gold = '#ffa832',
  cream = '#fff6c4'
const letters = {
  S: [62, 127, 99, 96, 62, 3, 99, 127, 62],
  A: [28, 62, 119, 99, 99, 127, 127, 99, 99],
  N: [99, 115, 115, 123, 123, 111, 103, 103, 99],
  T: [255, 255, 60, 60, 60, 60, 60, 60, 60],
  C: [62, 127, 99, 96, 96, 96, 99, 127, 62],
  L: [96, 96, 96, 96, 96, 96, 96, 127, 127],
  W: [387, 387, 387, 387, 411, 447, 511, 495, 198],
}
const holly = [
  '..gg...gg..',
  '.gggg.gggg.',
  'gggggrggggg',
  '.gggrrrggg.',
  '....r.r....',
]
const hollyPalette = { g: '#1dc978', r: '#ff334b' }
const bulbColors = [
  ['#ff3856', '#ffd9e0', '#a81b39'],
  ['#22de86', '#d9fff0', '#127d52'],
  ['#ffb830', '#fff8c8', '#b06a17'],
  ['#4ec9ff', '#e3f9ff', '#216fa8'],
]

export function marquee(canvas, phase = 0) {
  const { rect, panel, sprite, spark, ctx } = brush(canvas)
  const w = canvas.width
  ctx.clearRect(0, 0, w, 72)
  panel(1, 7, w - 2, 68, ink, 5)
  panel(4, 9, w - 8, 63, wine, 4)
  panel(4, 9, w - 8, 59, red, 4)
  panel(10, 12, w - 20, 52, '#ffaf40', 4)
  panel(12, 14, w - 24, 48, ink, 3)
  panel(14, 16, w - 28, 44, '#681338', 3)
  panel(15, 17, w - 30, 40, '#a51e3c', 3)
  for (let i = 0; 19 + i * 16 < w - 22; i++) {
    rect(19 + i * 16, 18, 8, 38, '#ac213d')
  }
  const points = []
  let x = 0
  for (const ch of 'SANTA CLAW') {
    if (ch === ' ') {
      x += 14
      continue
    }
    const width = letters[ch][0].toString(2).length + (ch === 'A' ? 2 : ch === 'C' || ch === 'S' ? 1 : 0)
    letters[ch].forEach((row, j) => {
      for (let i = 0; i < width; i++)
        if (row & (1 << i)) points.push([x + (width - i - 1) * 3, j * 3, ch])
    })
    x += width * 3 + 5
  }
  const left = Math.round((w - x + 5) / 2)
  for (const [dy, pad, c] of [
    [4, 2, ink],
    [0, 2, ink],
    [3, 0, '#cf4829'],
    [0, 0, null],
  ]) {
    for (const [x, y] of points) {
      const color =
        x < 135
          ? y < 14
            ? '#ffffef'
            : y < 23
              ? '#ffefbc'
              : '#ffda81'
          : y < 4
            ? '#fff399'
            : y < 15
              ? '#ffdc43'
              : '#ffa527'
      rect(left + x - pad, 23 + y + dy - pad, 3 + pad * 2, 3 + pad * 2, c || color)
    }
  }
  const star = [
    '.....k.....',
    '....kyk....',
    '....kyk....',
    'kkkkywykkkk',
    'kywwwwyyyyk',
    '.kyyyyyyyk.',
    '..kyyyyyk..',
    '..kyygygk..',
    '.kyygkgyyk.',
    '.kgkk.kkgk.',
    '.kk.....kk.',
  ]
  for (const x of [left - 31, w - left + 31]) {
    sprite(x - 11, 27, star, { k: '#4c1331', y: '#ffdb2d', w: cream, g: gold }, 2)
    sprite(x - 11, 18, holly, hollyPalette, 2)
    spark(x - 10, 24, cream)
    spark(x + 10, 51, cream)
  }
  for (let i = 0; 22 + i * 17 < w - 15; i++) {
    const x = 22 + i * 17
    const [lit, core, dim] = bulbColors[i % bulbColors.length]
    const bright = (i + phase) % 2 === 0
    panel(x - 3, 62, 7, 7, wine)
    panel(x - 2, 62, 5, 5, bright ? lit : dim, 1)
    if (bright) rect(x - 1, 62, 3, 4, core)
  }
  // Snow cap
  panel(3, 2, w - 6, 12, ink, 4)
  panel(6, 3, w - 12, 10, '#87bcea', 3)
  panel(7, 3, w - 14, 7, '#fffaff', 2)
  for (const [x, w, h] of [
    [7, 17, 9],
    [21, 17, 6],
    [34, 8, 12],
    [41, 22, 4],
    [64, 6, 7],
    [113, 17, 5],
    [171, 10, 5],
    [254, 21, 6],
    [272, 8, 10],
    [281, 7, 5],
    [321, 32, 5],
    [350, 9, 10],
    [358, 17, 6],
  ]) {
    panel(x < 192 ? x : x + canvas.width - 384, 7, w, h + 1, '#86b6e4')
    panel(x < 192 ? x : x + canvas.width - 384, 5, w, h, '#fffbff')
  }
}

export function cabinet(canvas) {
  const b = brush(canvas),
    { rect, panel, disk, sprite } = b
  const w = canvas.width
  b.ctx.setTransform(1, 0, 0, 1, 0, -331)
  b.ctx.clearRect(0, 331, w, 82)
  // Enamel control deck
  panel(0, 333, w, 74, ink, 5)
  panel(3, 336, w - 6, 68, wine, 4)
  panel(3, 336, w - 6, 60, red, 4)
  rect(5, 339, w - 10, 4, blush)
  rect(6, 337, w - 12, 2, '#ffb783')
  rect(5, 394, w - 10, 2, '#ff5552')
  rect(6, 400, w - 12, 2, '#501133')
  for (const x of [11, w - 14])
    for (const y of [349, 385]) {
      panel(x - 2, y - 2, 6, 6, wine, 1)
      rect(x - 1, y - 2, 4, 3, '#ff8571')
      rect(x, y, 3, 1, wine)
    }
  // Settled snow puffs and holly on the control deck shoulders
  for (const [x, sw] of [
    [6, 26],
    [28, 14],
    [w - 32, 26],
    [w - 42, 14],
  ]) {
    panel(x, 335, sw, 7, '#86b6e4', 2)
    panel(x, 333, sw, 6, '#fffbff', 2)
  }
  sprite(16, 336, holly, hollyPalette, 1)
  sprite(w - 27, 336, holly, hollyPalette, 1)
  b.ctx.translate(Math.round((w - 384) * 0.21), 0)
  // Collection door
  panel(22, 348, 75, 42, '#ff7960', 4)
  panel(22, 346, 75, 42, ink, 4)
  panel(25, 349, 69, 36, '#53203f', 3)
  panel(28, 352, 63, 31, '#201333')
  rect(29, 370, 61, 12, ink)
  rect(29, 354, 61, 2, '#382242')
  for (let i = 0; i < 3; i++)
    sprite(41 + i * 14, 361, ['y...y', 'yy.yy', '.yyy.', '..y..'], { y: gold }, 2)
  b.ctx.setTransform(1, 0, 0, 1, Math.round((w - 384) / 2), -331)
  // Speakers
  for (const x of [109, 114, 119, 333, 338, 343, 348, 353])
    for (let y = 355; y < 383; y += 5) {
      rect(x, y, 3, 4, blush)
      rect(x, y, 3, 3, wine)
    }
  panel(190, 348, 132, 43, blush, 4)
  panel(190, 346, 132, 43, ink, 4)
  panel(193, 349, 126, 37, '#6d3453', 3)
  panel(194, 350, 124, 35, '#201335', 2)
  for (let y = 352; y < 384; y += 3) rect(196, y, 120, 1, '#291939')
  // Joystick socket
  panel(129, 371, 56, 21, wine, 6)
  panel(129, 368, 56, 21, ink, 6)
  panel(132, 370, 50, 15, '#4c466b', 5)
  panel(134, 369, 46, 13, '#abb5da', 4)
  panel(137, 370, 40, 11, ink, 4)
  panel(141, 371, 32, 8, '#393055', 3)
  disk(157, 375, 5, ink)
}

export function stick(canvas, direction) {
  const { ctx, disk, rect } = brush(canvas)
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, 82)
  ctx.translate(Math.round((canvas.width - 384) / 2), -331)
  const x = 157 + (direction === 'right' ? 12 : 0),
    y = 351 - (direction === 'back' ? 9 : 0)
  for (let j = 375; j > y; j--) {
    const k = Math.round(157 + ((x - 157) * (375 - j)) / (375 - y))
    const redStripe = (j + k + 400) % 8 < 4
    rect(k - 6, j, 13, 1, ink)
    rect(k - 4, j, 9, 1, redStripe ? '#d9213c' : '#d8e4f8')
    rect(k - 2, j, 4, 1, redStripe ? '#ff747a' : '#fffdf5')
  }
  disk(x, y, 18, ink)
  disk(x, y, 15, '#941538')
  disk(x - 1, y - 2, 13, '#eb1737')
  disk(x - 2, y - 4, 10, '#ff4846')
  disk(x - 5, y - 7, 5, '#ff9c7b')
  rect(x - 7, y - 10, 5, 5, '#fffdd7')
  rect(x - 9, y - 8, 2, 3, '#fffdd7')
}
