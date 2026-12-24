import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toon } from './materials.js'

const snow = 0xfff9ec,
  ink = 0x231734,
  gold = 0xffbf25,
  red = 0xf42e46
const steel = 0xabc5e2,
  chrome = 0xe2f7ff,
  slate = 0x465077
const sides = [-1, 1]
const paint = toon(0xffffff).clone()
paint.vertexColors = true

// Bake a toy's little parts into one mesh, including their colors.
class Parts {
  pieces = []

  add(shape, color, x, y, z, rx = 0, ry = 0, rz = 0) {
    const geometry = shape.index ? shape.toNonIndexed() : shape
    geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    const rgb = new THREE.Color(color)
    const colors = new Float32Array(geometry.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i)
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    this.pieces.push(geometry)
  }

  oval(color, x, y, z, w, h, d, tilt = 0) {
    const oval = new THREE.SphereGeometry(0.5, 12, 8).scale(w, h, d)
    this.add(oval, color, x, y, z, 0, 0, tilt)
  }

  box(color, x, y, z, w, h, d, tilt = 0) {
    this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, 0, 0, tilt)
  }

  drum(color, y, height, bottom, top = bottom) {
    this.add(new THREE.CylinderGeometry(top, bottom, height, 16), color, 0, y, 0)
  }

  geometry() {
    return mergeGeometries(this.pieces)
  }
}

function plate(points, thickness) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
  return new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }).translate(
    0,
    0,
    -thickness / 2,
  )
}

const wrapping = [
  [red, gold],
  [0x18c999, snow],
  [0xaa72fc, gold],
  [0x24c9fb, red],
  [gold, red],
  [0xff62ab, snow],
  [0x1fb77b, red],
]

function gift(p, variant) {
  const [paper, ribbon] = wrapping[variant]
  p.box(paper, 0, -0.085, 0, 0.86, 0.57, 0.86)
  p.box(new THREE.Color(paper).multiplyScalar(0.45), 0, 0.174, 0, 0.866, 0.056, 0.866)
  p.box(paper, 0, 0.285, 0, 0.92, 0.17, 0.92)
  for (const [y, h, width] of [
    [-0.085, 0.58, 0.87],
    [0.285, 0.18, 0.93],
  ]) {
    p.box(ribbon, 0, y, 0, 0.16, h, width)
    p.box(ribbon, 0, y, 0, width, h + 0.004, 0.16)
  }
  for (const side of sides) {
    const loop = new THREE.TorusGeometry(0.122, 0.045, 6, 10).scale(1.12, 0.67, 1.65)
    p.add(loop, ribbon, side * 0.16, 0.468, 0, 0, 0, side * 0.43)
  }
  p.oval(ribbon, 0, 0.46, 0, 0.18, 0.18, 0.2)
}

function ball(p, variant) {
  p.add(new THREE.SphereGeometry(0.46, 20, 12), wrapping[variant][0], 0, 0, 0)
  p.drum(gold, 0.478, 0.11, 0.124, 0.1)
  p.add(new THREE.TorusGeometry(0.085, 0.024, 5, 10), gold, 0, 0.59, 0)
  for (const side of sides) p.drum(gold, side * 0.126, 0.037, 0.455)
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5
    const diamond = new THREE.BoxGeometry(0.11, 0.11, 0.04).rotateZ(Math.PI / 4)
    p.add(diamond, snow, 0.443 * Math.sin(a), 0, 0.443 * Math.cos(a), 0, a)
  }
  p.oval(snow, -0.21, 0.265, 0.31, 0.1, 0.16, 0.05, -0.6)
}

function eyes(p, y, z) {
  for (const side of sides) {
    p.oval(ink, side * 0.144, y, z, 0.09, 0.112, 0.063)
    p.oval(snow, side * 0.144 - 0.012, y + 0.023, z + 0.027, 0.034, 0.037, 0.022)
  }
}

function bear(p, variant) {
  const [fur, scarf] = [
    [0xe89044, red],
    [0xff95ac, 0x8b44de],
    [0xb46741, 0x14d7ab],
    [0xffbd66, 0x09a890],
    [0xfde6c2, red],
  ][variant % 5]
  const cream = 0xffecc1
  p.oval(fur, 0, -0.257, 0, 0.61, 0.53, 0.54)
  p.oval(cream, 0, -0.245, 0.18, 0.41, 0.39, 0.21)
  for (const s of sides) {
    p.oval(fur, s * 0.274, 0.39, -0.02, 0.275, 0.28, 0.22)
    p.oval(0xff9282, s * 0.274, 0.397, 0.048, 0.166, 0.17, 0.115)
    p.oval(fur, s * 0.322, -0.218, 0.055, 0.23, 0.37, 0.245, s * 0.57)
    p.oval(fur, s * 0.19, -0.398, 0.16, 0.27, 0.274, 0.32)
    p.oval(cream, s * 0.19, -0.39, 0.279, 0.173, 0.17, 0.115)
  }
  p.oval(scarf, 0, -0.103, 0, 0.65, 0.17, 0.6)
  p.box(scarf, 0.145, -0.185, 0.261, 0.117, 0.245, 0.085, 0.26)
  p.oval(fur, 0, 0.177, 0, 0.791, 0.606, 0.675)
  eyes(p, 0.202, 0.311)
  p.oval(cream, 0, 0.119, 0.316, 0.312, 0.207, 0.152)
  p.oval(ink, 0, 0.161, 0.389, 0.125, 0.079, 0.063)
}

function penguin(p, variant) {
  const coat = 0x263465,
    beak = 0xff9a23
  const hat = [red, 0x13c190, 0xff4488][variant % 3]
  p.oval(coat, 0, -0.076, 0, 0.791, 0.893, 0.727)
  p.oval(snow, 0, -0.179, 0.165, 0.6, 0.61, 0.463)
  for (const s of sides) {
    p.oval(coat, s * 0.37, -0.166, 0.024, 0.166, 0.408, 0.244, s * 0.422)
    p.oval(beak, s * 0.166, -0.46, 0.142, 0.285, 0.15, 0.37)
    p.oval(snow, s * 0.116, 0.066, 0.241, 0.39, 0.398, 0.268)
    p.oval(0xff8191, s * 0.213, 0.02, 0.354, 0.084, 0.043, 0.032)
  }
  eyes(p, 0.102, 0.367)
  p.oval(beak, 0, 0.01, 0.393, 0.178, 0.098, 0.13)
  p.oval(hat, 0.022, 0.278, 0, 0.661, 0.46, 0.636, -0.14)
  p.oval(snow, 0.009, 0.246, 0, 0.78, 0.177, 0.75, -0.14)
  p.oval(snow, 0.128, 0.488, 0, 0.19, 0.19, 0.19)
}

function snowman(p, variant) {
  const [scarf, band] = [
    [red, 0x16c172],
    [0x16c172, red],
    [0x24c9fb, gold],
  ][variant % 3]
  const hat = 0x352954
  p.oval(snow, 0, -0.255, 0, 0.74, 0.56, 0.7)
  p.oval(ink, 0, -0.19, 0.34, 0.085, 0.085, 0.05)
  p.oval(ink, 0, -0.33, 0.33, 0.085, 0.085, 0.05)
  p.oval(scarf, 0, -0.02, 0, 0.62, 0.16, 0.58)
  p.box(scarf, 0.14, -0.14, 0.27, 0.12, 0.24, 0.08, 0.22)
  p.oval(snow, 0, 0.17, 0, 0.62, 0.49, 0.58)
  for (const s of sides) p.oval(0xff8292, s * 0.2, 0.12, 0.25, 0.09, 0.055, 0.04)
  eyes(p, 0.19, 0.265)
  p.add(new THREE.ConeGeometry(0.068, 0.24, 8), 0xff7f1e, 0, 0.135, 0.35, Math.PI / 2)
  p.drum(hat, 0.37, 0.055, 0.31)
  p.drum(band, 0.415, 0.055, 0.222)
  p.drum(hat, 0.5, 0.14, 0.215, 0.23)
}

function reindeer(p, variant) {
  const [fur, collar] = [
    [0xb86838, red],
    [0x9e5330, 0x16c172],
    [0xd17e45, red],
  ][variant % 3]
  const tan = 0xf7d7a8,
    antler = 0xf2bf6d
  p.oval(fur, 0, -0.26, 0, 0.62, 0.53, 0.55)
  p.oval(tan, 0, -0.25, 0.18, 0.4, 0.38, 0.22)
  for (const s of sides) {
    p.oval(fur, s * 0.31, -0.22, 0.05, 0.21, 0.35, 0.23, s * 0.52)
    p.oval(fur, s * 0.19, -0.4, 0.15, 0.25, 0.26, 0.3)
    p.oval(0x4b2628, s * 0.19, -0.41, 0.27, 0.17, 0.16, 0.12)
    p.oval(fur, s * 0.38, 0.28, -0.02, 0.24, 0.14, 0.12, s * 0.35)
    p.oval(tan, s * 0.37, 0.28, 0.02, 0.15, 0.08, 0.07, s * 0.35)
    p.box(antler, s * 0.19, 0.49, -0.03, 0.075, 0.24, 0.075, -s * 0.26)
    p.box(antler, s * 0.29, 0.52, -0.03, 0.068, 0.13, 0.068, -s * 0.85)
    p.box(antler, s * 0.13, 0.55, -0.03, 0.062, 0.11, 0.062, s * 0.35)
  }
  p.oval(collar, 0, -0.09, 0, 0.58, 0.14, 0.54)
  p.oval(gold, 0, -0.11, 0.29, 0.14, 0.14, 0.14)
  p.oval(fur, 0, 0.17, 0, 0.74, 0.57, 0.64)
  eyes(p, 0.2, 0.295)
  p.oval(tan, 0, 0.11, 0.3, 0.32, 0.21, 0.17)
  p.oval(0xff2038, 0, 0.15, 0.39, 0.16, 0.14, 0.14)
  p.oval(snow, -0.03, 0.18, 0.45, 0.05, 0.04, 0.03)
}

function gingerbread(p, variant) {
  const dough = 0xc96e2c
  const [gum1, gum2] = [
    [red, 0x16c172],
    [0x16c172, red],
    [0xff569c, 0x24c9fb],
  ][variant % 3]
  p.oval(dough, 0, -0.22, 0, 0.62, 0.52, 0.44)
  for (const s of sides) {
    p.oval(dough, s * 0.34, -0.15, 0.03, 0.22, 0.34, 0.22, s * 0.68)
    p.oval(snow, s * 0.39, -0.19, 0.04, 0.11, 0.21, 0.23, s * 0.68)
    p.oval(dough, s * 0.18, -0.41, 0.08, 0.24, 0.25, 0.28)
    p.oval(snow, s * 0.18, -0.37, 0.09, 0.25, 0.08, 0.29)
    p.box(gum1, s * 0.09, -0.02, 0.22, 0.13, 0.09, 0.07, -s * 0.25)
    p.oval(snow, s * 0.16, 0.42, 0.06, 0.18, 0.1, 0.2, -s * 0.35)
    p.oval(0xff798c, s * 0.21, 0.16, 0.22, 0.09, 0.055, 0.04)
  }
  p.oval(gum1, 0, -0.16, 0.22, 0.11, 0.11, 0.07)
  p.oval(gum2, 0, -0.3, 0.21, 0.11, 0.11, 0.07)
  p.oval(snow, 0, -0.02, 0.24, 0.08, 0.08, 0.07)
  p.oval(dough, 0, 0.21, 0, 0.72, 0.58, 0.5)
  p.oval(snow, 0, 0.45, 0.06, 0.34, 0.11, 0.24)
  eyes(p, 0.24, 0.235)
  p.oval(snow, 0, 0.13, 0.245, 0.2, 0.065, 0.04)
}

function bell(p) {
  p.oval(0xd97b16, 0, -0.45, 0, 0.22, 0.22, 0.22)
  p.drum(0xffcf36, -0.34, 0.11, 0.46, 0.4)
  p.drum(ink, -0.392, 0.02, 0.4, 0.4)
  p.drum(red, -0.25, 0.07, 0.395, 0.37)
  p.drum(gold, -0.05, 0.34, 0.37, 0.29)
  p.oval(gold, 0, 0.12, 0, 0.58, 0.34, 0.58)
  p.oval(0xfff7b8, -0.15, 0.1, 0.25, 0.1, 0.18, 0.05, -0.35)
  p.add(new THREE.TorusGeometry(0.11, 0.035, 6, 12), 0xffdf5e, 0, 0.44, 0)
  for (const s of sides) {
    p.oval(0x16c172, s * 0.19, 0.31, 0.14, 0.26, 0.12, 0.11, -s * 0.35)
    const loop = new THREE.TorusGeometry(0.11, 0.042, 6, 10).scale(1.1, 0.72, 1.3)
    p.add(loop, red, s * 0.14, 0.36, 0.18, 0, 0, s * 0.38)
    p.oval(0xff4d5e, s * 0.06, 0.29, 0.22, 0.09, 0.09, 0.09)
  }
  p.oval(red, 0, 0.35, 0.22, 0.13, 0.13, 0.14)
}

function starPlate(radius) {
  return plate(
    Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? radius * 0.46 : radius
      return [Math.sin((i * Math.PI) / 5) * r, Math.cos((i * Math.PI) / 5) * r]
    }),
    0.054,
  )
}

function star(p) {
  gift(p, 4)
  p.add(starPlate(0.31), ink, 0, -0.042, 0.46)
  p.add(starPlate(0.25), 0xfff675, 0, -0.042, 0.48)
}

const builders = { bear, penguin, snowman, reindeer, gingerbread, bell, ball, gift, star }
const toys = new Map()

export function makePrize(kind, id, size) {
  const variant = (id + Math.floor(id / 7) * 3) % wrapping.length
  const key = kind + variant
  if (!toys.has(key)) {
    const p = new Parts()
    builders[kind](p, variant)
    toys.set(key, p.geometry())
  }
  const toy = new THREE.Mesh(toys.get(key), paint)
  toy.scale.setScalar(size)
  return toy
}

function housing() {
  const p = new Parts()
  p.drum(slate, 0.045, 0.143, 0.255, 0.32)
  p.drum(chrome, 0.125, 0.099, 0.341)
  p.drum(snow, 0.196, 0.072, 0.378)
  p.drum(red, 0.323, 0.225, 0.363, 0.324)
  p.drum(red, 0.478, 0.083, 0.324, 0.235)
  p.drum(gold, 0.53, 0.044, 0.237)
  p.drum(slate, 0.582, 0.065, 0.149)
  p.drum(steel, 0.637, 0.047, 0.126)
  p.add(starPlate(0.134), 0xffeb72, 0, 0.341, 0.343, -0.16)
  for (const side of sides) {
    p.oval(0x16c172, side * 0.12, 0.5, 0.25, 0.19, 0.085, 0.08, -side * 0.35)
    p.oval(gold, side * 0.233, 0.325, 0.246, 0.079, 0.079, 0.079)
  }
  p.oval(red, 0, 0.51, 0.28, 0.085, 0.085, 0.085)
  return new THREE.Mesh(p.geometry(), paint)
}

// Local coordinates relative to a hinge. The elbow and fingertip match the
// endpoints in the physics simulation throughout the whole closing motion.
function finger() {
  const p = new Parts()
  const profile = [
    [-0.063, -0.071],
    [0.07, 0.065],
    [0.545, -0.478],
    [0.604, -0.622],
    [0.308, -1.074],
    [0.15, -1.128],
    [0.407, -0.594],
  ]
  p.add(plate(profile, 0.159), steel, 0, 0, 0)
  for (const side of sides) {
    p.box(chrome, 0.258, -0.286, side * 0.082, 0.086, 0.558, 0.014, 0.72)
    for (const [x, y, r] of [
      [0, 0, 0.137],
      [0.5, -0.597, 0.114],
    ]) {
      p.add(new THREE.CylinderGeometry(r, r, 0.057, 10), slate, x, y, side * 0.09, Math.PI / 2)
      p.add(
        new THREE.CylinderGeometry(r * 0.607, r * 0.607, 0.04, 8),
        gold,
        x,
        y,
        side * 0.123,
        Math.PI / 2,
      )
    }
  }
  p.add(
    plate(
      [
        [0.246, -0.938],
        [0.336, -1.055],
        [0.135, -1.154],
      ],
      0.187,
    ),
    chrome,
    0,
    0,
    0,
  )
  return new THREE.Mesh(p.geometry(), paint)
}

export function makeClaw() {
  const claw = new THREE.Group()
  claw.add(housing())
  const arm = finger()
  const fingers = []
  for (let i = 0; i < 3; i++) {
    const pivot = new THREE.Group()
    pivot.rotation.y = -Math.PI / 6 + (i * Math.PI * 2) / 3
    const mesh = arm.clone()
    mesh.position.x = 0.19
    pivot.add(mesh)
    fingers.push(mesh)
    claw.add(pivot)
  }
  claw.userData.setOpen = (fraction) => {
    for (const mesh of fingers) mesh.rotation.z = fraction * 0.55
  }
  claw.userData.setOpen(1)
  return claw
}
