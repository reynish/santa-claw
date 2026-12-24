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
