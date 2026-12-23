import * as T from 'three'

const bands = new T.DataTexture(
  new Uint8Array([0, 0, 0, 0, 0, 105, 105, 255, 255, 255]),
  10,
  1,
  T.RedFormat,
)
bands.needsUpdate = true
const palette = new Map()
export function toon(color) {
  if (!palette.has(color)) palette.set(color, new T.MeshToonMaterial({ color, gradientMap: bands }))
  return palette.get(color)
}
