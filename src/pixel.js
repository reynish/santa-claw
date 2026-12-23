export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function brush(canvas) {
  const ctx = canvas.getContext('2d')
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function panel(x, y, w, h, c, r = 2) {
    rect(x + r, y, w - 2 * r, h, c)
    rect(x, y + r, w, h - 2 * r, c)
    if (r >= 3) rect(x + 1, y + 1, w - 2, h - 2, c)
  }
  function disk(x, y, r, c) {
    for (let i = -r; i <= r; i++) {
      const d = Math.floor(Math.sqrt(r * r - i * i))
      rect(x - d, y + i, 2 * d + 1, 1, c)
    }
  }
  function sprite(x, y, rows, palette, s = 1) {
    rows.forEach((row, j) =>
      [...row].forEach((key, i) => {
        if (palette[key]) rect(x + i * s, y + j * s, s, s, palette[key])
      }),
    )
  }
  function spark(x, y, c, r = 2) {
    rect(x, y - r, 1, 2 * r + 1, c)
    rect(x - r, y, 2 * r + 1, 1, c)
    if (r > 2) rect(x - 1, y - 1, 3, 3, c)
  }
  return { ctx, rect, panel, disk, sprite, spark }
}

// A stepped horizon with three layers of firs and a small village.
export function winter(canvas) {
  const scale = Math.max(1, Math.round(innerHeight / 420))
  const w = (canvas.width = Math.ceil(innerWidth / scale))
  const h = (canvas.height = Math.ceil(innerHeight / scale))
  const { disk, spark, rect } = brush(canvas)
  const rand = random(42)
  const sky = [
    '#100e34',
    '#161344',
    '#201952',
    '#291f63',
    '#382678',
    '#49318a',
    '#66429c',
    '#8856ab',
    '#b66dae',
  ]
  sky.forEach((c, i) => rect(0, h * i * 0.078, w, h, c))
  const moonX = Math.round(w * 0.134),
    moonY = Math.round(h * (h > w * 1.8 ? 0.155 : 0.225))
  for (let i = 0; i < 360; i++) {
    const x = rand() * w,
      y = rand() * h * 0.66
    if (Math.hypot(x - moonX, y - moonY) < 27) continue
    if (i % 19 === 0) spark(x, y, '#ffdf94', (i % 2) + 1)
    else rect(x, y, 1, 1, ['#7565be', '#aca6fc', '#463d91', '#edeeff'][i % 4])
  }
  if (w > h * 1.25 || h > w * 1.8) {
    disk(moonX, moonY, 20, '#514080')
    disk(moonX, moonY, 17, '#9574a2')
    disk(moonX, moonY, 15, '#ffe39d')
    disk(moonX - 1, moonY - 1, 13, '#fffad4')
    disk(moonX + 6, moonY - 5, 13, h > w * 1.8 ? '#161344' : '#201952')
    spark(moonX + 9, moonY - 5, '#ffebb1')
  }
  function hill(x, layer) {
    return Math.round(
      h *
        (0.65 + 0.096 * layer + 0.033 * Math.sin(x / 70 + layer * 7) + 0.02 * Math.cos(x / 114 + layer)),
    )
  }
  function fir(x, y, size, shade, snow) {
    const height = Math.round(size)
    for (let j = 0; j < 4; j++) {
      const len = Math.floor(height * (0.36 + 0.035 * j))
      for (let i = 0; i < len; i++) {
        const width = Math.floor(i * 0.5) + 1
        const yy = y - height + Math.round(j * height * 0.18) + i
        rect(x - width, yy, width * 2 + 1, 2, shade)
        if (i < len * 0.72 && snow) rect(x - width, yy, width * 2 + 1, 2, snow)
      }
    }
  }
  for (let x = 0; x < w; x++) {
    const y = hill(x, 0)
    rect(x, y, 1, h, '#7357a5')
    if (rand() < 0.13) fir(x, y + 4, 10 + rand() * 36, '#7357a5')
  }
  for (let x = 0; x < w; x++) {
    const y = hill(x, 1)
    rect(x, y, 1, h, '#393075')
    if (rand() < 0.09) fir(x, y, 14 + rand() * 53, '#393075', '#574b95')
  }
  for (let x = -4; x < w; x += Math.floor(30 + rand() * 40)) {
    const y = hill(x, 1) + Math.floor(rand() * 20)
    rect(x - 14, y - 17, 29, 19, '#291d53')
    rect(x + 6, y - 32, 5, 14, '#241951')
    rect(x + 5, y - 32, 7, 2, '#b292db')
    for (let j = 0; j < 17; j++) {
      rect(x - j, y - 35 + j, 2 * j + 1, 6, '#241951')
      rect(x - j, y - 35 + j, 2 * j + 1, 3, '#bda6ef')
    }
    for (let j = -10; j < 11; j += 8) {
      rect(x + j, y - 10, 5, 7, '#f79572')
      rect(x + j, y - 10, 5, 4, '#ffe394')
      rect(x + j + 2, y - 10, 1, 7, '#864160')
    }
    rect(x - 2, y - 23, 5, 4, '#ffbd6d')
  }
  for (let x = 0; x < w; x++) {
    const y = hill(x, 2)
    rect(x, y, 1, h, '#100f34')
    if (rand() < 0.04) fir(x, y, 28 + rand() * 88, '#12123b', '#232260')
  }
  for (let x = 0; x < w; x++) {
    const y = hill(x, 3)
    rect(x, y, 1, h, '#37376c')
    rect(x, y, 1, 3, '#555690')
  }
  const flakes = Array.from({ length: Math.ceil((w * h) / 2900) }, () => [
    rand() * w,
    rand() * h,
    8 + rand() * 16,
  ])
  return (snow, time) => {
    if (snow.width !== w || snow.height !== h) {
      snow.width = w
      snow.height = h
    }
    const s = brush(snow)
    s.ctx.clearRect(0, 0, w, h)
    flakes.forEach(([x, y, v], i) =>
      s.rect(
        (x + 5 * Math.sin(time + i) + w) % w,
        (y + time * v) % h,
        v > 21 ? 2 : 1,
        v > 21 ? 2 : 1,
        v > 18 ? '#fff6ff' : '#b9bbeb',
      ),
    )
  }
}
