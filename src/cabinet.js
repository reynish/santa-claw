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
function marquee({ rect, panel, sprite, spark }) {
  panel(1, 7, 382, 68, ink, 5)
  panel(4, 9, 376, 63, wine, 4)
  panel(4, 9, 376, 59, red, 4)
  panel(10, 12, 364, 52, '#ffaf40', 4)
  panel(12, 14, 360, 48, ink, 3)
  panel(14, 16, 356, 44, '#681338', 3)
  panel(15, 17, 354, 40, '#a51e3c', 3)
  for (let i = 0; i < 22; i++) {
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
  const left = Math.round((384 - x + 5) / 2)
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
  for (const x of [33, 350]) {
    sprite(x - 11, 27, star, { k: '#4c1331', y: '#ffdb2d', w: cream, g: gold }, 2)
    spark(x - 10, 24, cream)
    spark(x + 10, 51, cream)
  }
  for (let i = 0; i <= 20; i++) {
    const x = 22 + i * 17
    panel(x - 3, 62, 7, 7, wine)
    panel(x - 2, 62, 5, 5, gold, 1)
    rect(x - 1, 62, 3, 4, cream)
  }
  // Snow cap
  panel(3, 2, 378, 12, ink, 4)
  panel(6, 3, 372, 10, '#87bcea', 3)
  panel(7, 3, 370, 7, '#fffaff', 2)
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
    panel(x, 7, w, h + 1, '#86b6e4')
    panel(x, 5, w, h, '#fffbff')
  }
}

export function cabinet(canvas) {
  const b = brush(canvas),
    { rect, panel, disk, sprite } = b
  for (const offset of [0, 1]) {
    const bar = (x, y, w, h, c) => rect(offset ? 384 - x - w : x, y, w, h, c)
    bar(5, 60, 20, 286, ink)
    bar(8, 70, 14, 268, wine)
    bar(8, 73, 11, 262, red)
    bar(9, 76, 3, 256, blush)
    bar(21, 77, 2, 255, '#fe945b')
    bar(11, 87, 8, 230, wine)
    for (let y = 89; y < 315; y += 15) {
      bar(12, y, 6, 12, ink)
      bar(13, y, 4, 10, '#ffb347')
      bar(14, y, 2, 9, '#fff9c3')
    }
    bar(4, 73, 20, 5, '#561535')
    bar(3, 78, 21, 4, ink)
    bar(5, 78, 17, 2, '#ffad4b')
    bar(4, 323, 20, 8, ink)
    bar(5, 325, 17, 3, '#ffab45')
    bar(4, 401, 28, 12, ink)
    bar(6, 403, 24, 7, '#37203b')
  }
  marquee(b)
  // Enamel control deck
  panel(0, 333, 384, 74, ink, 5)
  panel(3, 336, 378, 68, wine, 4)
  panel(3, 336, 378, 60, red, 4)
  rect(5, 339, 374, 4, blush)
  rect(6, 337, 372, 2, '#ffb783')
  rect(5, 394, 374, 2, '#ff5552')
  rect(6, 400, 372, 2, '#501133')
  for (const x of [11, 370])
    for (const y of [349, 385]) {
      panel(x - 2, y - 2, 6, 6, wine, 1)
      rect(x - 1, y - 2, 4, 3, '#ff8571')
      rect(x, y, 3, 1, wine)
    }
  // Collection door
  panel(22, 348, 75, 42, '#ff7960', 4)
  panel(22, 346, 75, 42, ink, 4)
  panel(25, 349, 69, 36, '#53203f', 3)
  panel(28, 352, 63, 31, '#201333')
  rect(29, 370, 61, 12, ink)
  rect(29, 354, 61, 2, '#382242')
  for (let i = 0; i < 3; i++)
    sprite(41 + i * 14, 361, ['y...y', 'yy.yy', '.yyy.', '..y..'], { y: gold }, 2)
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
  ctx.clearRect(0, 0, 384, 414)
  const x = 157 + (direction === 'right' ? 12 : 0),
    y = 351 - (direction === 'back' ? 9 : 0)
  for (let j = 375; j > y; j--) {
    const k = Math.round(157 + ((x - 157) * (375 - j)) / (375 - y))
    rect(k - 6, j, 13, 1, ink)
    rect(k - 4, j, 9, 1, '#8386b0')
    rect(k - 2, j, 4, 1, '#faf6ff')
  }
  disk(x, y, 18, ink)
  disk(x, y, 15, '#941538')
  disk(x - 1, y - 2, 13, '#eb1737')
  disk(x - 2, y - 4, 10, '#ff4846')
  disk(x - 5, y - 7, 5, '#ff9c7b')
  rect(x - 7, y - 10, 5, 5, '#fffdd7')
  rect(x - 9, y - 8, 2, 3, '#fffdd7')
}
