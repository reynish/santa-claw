import {
  Body,
  Box,
  ContactMaterial,
  Material,
  PointToPointConstraint,
  Quaternion,
  Sphere,
  Vec3,
  World,
} from 'cannon-es'

const STEP = 1 / 60
const HOME_X = -3.95,
  HOME_Z = 1.95
export const TOP = 4.65
const SPEED = 2.6
const BACK_Z = -2.16
export const FLOOR = -1
export const REFILL_BELOW = 0.85
const REACH = 0.36 // as a fraction of toy size
const GRIP_HEIGHT = 0.65
const CLAW_CLEARANCE = 0.55
export const FILL_HEIGHT = 9
const FILL_DURATION = 2.5
const XZ = (body, x, z) => Math.hypot(body.position.x - x, body.position.z - z)
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
const random = (min, max) => min + Math.random() * (max - min)

// Two rigid segments rotate together about a hinge on the claw head.
function makeArm(material, angle) {
  const arm = new Body({ type: Body.KINEMATIC, allowSleep: false, material })
  const yaw = new Quaternion().setFromEuler(0, angle, 0)
  function segment(ax, ay, bx, by) {
    const length = Math.hypot(bx - ax, by - ay)
    arm.addShape(
      new Box(new Vec3(length / 2, 0.055, 0.065)),
      new Vec3((ax + bx) / 2, (ay + by) / 2, 0),
      new Quaternion().setFromEuler(0, 0, Math.atan2(by - ay, bx - ax)),
    )
  }
  // Leave clearance around the hub for the plushies' heads.
  segment(0.25, -0.3, 0.5, -0.6)
  segment(0.5, -0.6, 0.17, -1.1)
  const offset = yaw.vmult(new Vec3(0.19, 0, 0))
  const swing = new Quaternion()
  return {
    arm,
    pose(head, open) {
      head.position.vadd(offset, arm.position)
      arm.velocity.copy(head.velocity)
      yaw.mult(swing.setFromEuler(0, 0, 0.55 * open), arm.quaternion)
      arm.aabbNeedsUpdate = true
    },
  }
}

export class Game {
  constructor(onEvent = () => {}) {
    this.onEvent = onEvent
    this.nextId = 0
    this.reset()
  }

  reset() {
    const world = (this.world = new World({ gravity: new Vec3(0, -16, 0), allowSleep: true }))
    world.defaultContactMaterial.friction = 0.5
    world.defaultContactMaterial.restitution = 0.1
    this.toy = new Material()
    const metal = new Material()
    // Soft contacts prevent motor-driven arms from ejecting pinned toys.
    world.addContactMaterial(
      new ContactMaterial(this.toy, metal, {
        friction: 0.12,
        contactEquationStiffness: 100,
        contactEquationRelaxation: 3,
      }),
    )
    const wall = (x, y, z, w, h, d) =>
      world.addBody(
        new Body({
          position: new Vec3(x, y, z),
          shape: new Box(new Vec3(w / 2, h / 2, d / 2)),
        }),
      )
    // Leave a cutout in the floor, with a low lip on the two inside edges.
    wall(0, FLOOR - 0.5, -1.05, 10, 1, 3.9)
    wall(1.05, FLOOR - 0.5, 1.95, 7.9, 1, 2.1)
    wall(-3.95, (FLOOR + 0.65) / 2, 0.9, 2.1, 0.65 - FLOOR, 0.1)
    wall(-2.9, (FLOOR + 0.65) / 2, 1.95, 0.1, 0.65 - FLOOR, 2.1)
    for (const sign of [-1, 1]) {
      wall(5.25 * sign, 2.5, 0, 0.5, 8, 7)
      wall(0, 2.5, 3.25 * sign, 10, 8, 0.5)
    }
    this.claw = { x: HOME_X, y: TOP, z: HOME_Z, anchorX: HOME_X, anchorZ: HOME_Z, open: 1 }
    // A sleeping kinematic body ignores motor velocity until a constraint wakes it.
    this.head = new Body({
      type: Body.KINEMATIC,
      allowSleep: false,
      position: new Vec3(HOME_X, TOP, HOME_Z),
    })
    world.addBody(this.head)
    this.arms = [0, 1, 2].map((i) => makeArm(metal, (i * 2 * Math.PI) / 3 - Math.PI / 6))
    for (const { arm, pose } of this.arms) {
      pose(this.head, 1)
      world.addBody(arm)
    }
    this.prizes = []
    this.slots = []
    for (let row = 0; row < 4; row++) {
      const count = row < 2 ? 7 : 6
      const left = row < 2 ? -4.21 : -2.15
      for (let col = 0; col < count; col++) {
        const x = left + ((4.23 - left) * col) / (count - 1)
        this.slots.push({ x, z: BACK_Z + row * 1.44 })
      }
    }
    // Keep tumbling toys out of the delivery chute until the pile settles.
    this.chuteGuard = new Body({
      position: new Vec3(HOME_X, 2.65, HOME_Z),
      shape: new Box(new Vec3(1.05, 2, 1.05)),
    })
    world.addBody(this.chuteGuard)
    this.fill = this.planFill()
    this.capacity = this.fill.length
    this.removed = []
    this.remaining = this.vx = this.vz = 0
    this.grip = this.target = this.aimed = null
    this.holding = false
    this.transition('fill')
  }

  planFill() {
    const drops = []
    const tops = [
      ...Array(5).fill('gift'),
      ...Array(2).fill('bell'),
      ...Array(4).fill('ball'),
      ...Array(3).fill('bear'),
      ...Array(3).fill('penguin'),
      ...Array(3).fill('snowman'),
      ...Array(3).fill('reindeer'),
      ...Array(2).fill('gingerbread'),
    ]
    // Stagger neighboring drops and leave enough time between toys in the
    // same column for the preceding one to clear the opening.
    const queue = (x, z, kind, at) => drops.push({ x, z, kind, at })
    const slots = this.slots.filter(({ x, z }) => z !== BACK_Z || Math.abs(x) > 0.1)
    while (slots.length) {
      const [slot] = slots.splice(Math.floor(Math.random() * slots.length), 1)
      const [kind] = tops.splice(Math.floor(Math.random() * tops.length), 1)
      const layers = slots.length < 8 ? 2 : 3
      const start = random(0, 0.42)
      for (let i = 0; i < layers; i++) {
        const offset = i === layers - 1 ? 0.13 : 0.05
        const x = slot.x + random(-offset, offset)
        const z = slot.z + random(-offset, offset)
        queue(x, z, i === layers - 1 ? kind : 'gift', start + i * 0.36)
      }
    }
    // Flat boxes support the bonus directly under the back stop.
    for (let i = 0; i < 3; i++) queue(0, BACK_Z, 'gift', i * 0.36)
    queue(0, BACK_Z, 'star', 1.22)
    return drops.sort((a, b) => b.at - a.at)
  }

  finishFill() {
    while (this.phase === 'fill') this.step()
  }

  spawn(x, y, z, kind) {
    const size = kind === 'star' ? 1.34 : random(1.14, 1.33)
    const body = new Body({
      mass: 1,
      material: this.toy,
      position: new Vec3(x, y, z),
      sleepTimeLimit: 0.5,
      sleepSpeedLimit: 0.18,
      angularDamping: 0.65,
      linearDamping: 0.25,
    })
    body.quaternion.setFromEuler(0, random(-0.24, 0.24), 0)
    if (kind === 'ball') body.addShape(new Sphere(0.46 * size))
    else if (kind === 'gift' || kind === 'star')
      body.addShape(new Box(new Vec3(0.46, 0.37, 0.46).scale(size)))
    else {
      body.addShape(new Box(new Vec3(0.35, 0.275, 0.31).scale(size)), new Vec3(0, -0.26 * size, 0))
      body.addShape(new Sphere(0.355 * size), new Vec3(0, 0.18 * size, 0))
    }
    if (this.phase === 'fill') {
      body.velocity.y = -2.6
      // Guide the four back-center boxes straight down during loading.
      if (x === 0 && z === BACK_Z) {
        body.linearFactor.set(0, 1, 0)
        body.angularFactor.setZero()
      }
    }
    this.world.addBody(body)
    const points = kind === 'star' ? 5 : kind === 'bell' ? 3 : 1
    this.prizes.push({ id: this.nextId++, kind, size, body, points })
  }

  // Allow for the width of the claw. Even between four toys the open
  // fingers meet the pile long before the hub can reach the floor.
  surface(x, z) {
    let height = FLOOR
    for (const { body, size } of this.prizes) {
      if (XZ(body, x, z) < size * 0.46 + CLAW_CLEARANCE) {
        height = Math.max(height, body.position.y)
      }
    }
    return height
  }

  removePrize(prize) {
    this.world.removeBody(prize.body)
    this.prizes = this.prizes.filter((p) => p !== prize)
    this.removed.push(prize.kind)
  }

  restock() {
    if (this.prizes.length >= this.capacity * REFILL_BELOW) return
    // Rank the spaces once so the batch falls into separate gaps.
    const spaces = this.slots
      .map(({ x, z }) => {
        const top = this.prizes.reduce(
          (height, p) => (XZ(p.body, x, z) < 1.2 ? Math.max(height, p.body.position.y) : height),
          FLOOR,
        )
        return { x, z, top }
      })
      .sort((a, b) => a.top - b.top)
    // Reserve the same full-depth drop for the bonus on subsequent fills.
    const bonus = this.removed.indexOf('star')
    if (bonus !== -1) {
      const slot = spaces.findIndex(({ x, z }) => z === BACK_Z && Math.abs(x) < 0.1)
      const [center] = spaces.splice(slot, 1)
      this.removed.splice(bonus, 1)
      this.spawn(0, Math.max(3.2, center.top + 1.5), BACK_Z, 'star')
    }
    for (const space of spaces) {
      if (!this.removed.length) break
      this.spawn(space.x, Math.max(3.2, space.top + 1.5), space.z, this.removed.pop())
    }
    this.onEvent('refill')
  }

  park() {
    this.holding = false
    if (this.grip) this.detach()
    this.target = this.aimed = null
    this.vx = this.vz = 0
    Object.assign(this.claw, { x: HOME_X, y: TOP, z: HOME_Z, anchorX: HOME_X, anchorZ: HOME_Z, open: 1 })
    this.head.position.set(HOME_X, TOP, HOME_Z)
    this.head.velocity.setZero()
    this.transition('back')
  }

  transition(phase) {
    this.phase = phase
    this.elapsed = 0
  }

  press() {
    if (this.holding || !['back', 'right'].includes(this.phase)) return
    this.holding = true
    this.onEvent('move')
  }

  release() {
    if (!this.holding) return
    this.holding = false
    this.onEvent('stop')
    if (this.phase === 'back') this.transition('right')
    else {
      this.aimed = this.aim().prize
      this.transition('drop')
      this.onEvent('drop')
    }
  }

  // Guide the head straight down the selected column. Let the cable
  // swing again during the trip back to the chute.
  swing() {
    const c = this.claw
    if (['return', 'open', 'result'].includes(this.phase)) {
      const stiffness = 72 / (6.4 - c.y)
      this.vx += ((c.anchorX - c.x) * stiffness - this.vx * 7) * STEP
      this.vz += ((c.anchorZ - c.z) * stiffness - this.vz * 7) * STEP
      c.x += this.vx * STEP
      c.z += this.vz * STEP
    } else {
      this.vx = this.vz = 0
      c.x = c.anchorX
      c.z = c.anchorZ
    }
    const head = this.head
    head.velocity.set(
      (c.x - head.position.x) / STEP,
      (c.y - head.position.y) / STEP,
      (c.z - head.position.z) / STEP,
    )
    for (const { arm, pose } of this.arms) {
      // The pile stops the descent. Apply finger pressure as they close
      // so the downward motor can't knock the preview out of the grip.
      arm.collisionResponse = this.phase === 'grab'
      pose(head, c.open)
    }
  }

  // The guide and grip use the same point in the hopper. The open
  // fingers can hit a stack even when no toy is within gripping range.
  aim() {
    const { x, z } = this.claw
    const y = Math.max(FLOOR + 1.1 - GRIP_HEIGHT, this.surface(x, z))
    let prize = null
    let distance = Infinity
    for (const p of this.prizes) {
      const d = XZ(p.body, x, z)
      if (d < distance && d < p.size * REACH && Math.abs(y - p.body.position.y) < 0.35) {
        prize = p
        distance = d
      }
    }
    if (this.phase === 'drop' && prize !== this.aimed) prize = null
    return { x, y, z, prize, distance }
  }

  close({ prize, distance }) {
    if (!prize) return
    this.target = prize
    // Pin a point above the center of mass to allow dangling and tumbling.
    // A glancing grip exerts less force than the toy's weight and slips.
    const { body, size } = this.target
    const offset = 0.22
    const pivot = body.vectorToLocalFrame(new Vec3(0, offset, 0))
    const hook = new Vec3(0, offset - GRIP_HEIGHT, 0)
    const force = clamp(18 + (0.29 * size - distance) * 180, 3, 80)
    body.wakeUp()
    this.grip = new PointToPointConstraint(this.head, hook, body, pivot, force)
    this.world.addConstraint(this.grip)
  }

  detach() {
    this.world.removeConstraint(this.grip)
    this.target.body.wakeUp()
    this.grip = null
  }

  step() {
    const c = this.claw
    this.elapsed += STEP
    switch (this.phase) {
      case 'fill':
        while (this.fill.length && this.fill.at(-1).at <= this.elapsed) {
          const { x, z, kind } = this.fill.pop()
          this.spawn(x, FILL_HEIGHT, z, kind)
        }
        if (this.elapsed >= FILL_DURATION) {
          this.world.removeBody(this.chuteGuard)
          this.chuteGuard = null
          for (const { body } of this.prizes) {
            body.linearFactor.set(1, 1, 1)
            body.angularFactor.set(1, 1, 1)
          }
          this.transition('back')
        }
        break
      case 'back':
        if (this.holding) c.anchorZ = Math.max(BACK_Z, c.anchorZ - SPEED * STEP)
        break
      case 'right':
        if (this.holding) c.anchorX = Math.min(4.2, c.anchorX + SPEED * STEP)
        break
      case 'drop': {
        const aim = this.aim()
        const stop = aim.y + GRIP_HEIGHT
        c.y = Math.max(stop, c.y - 6.2 * STEP)
        if (c.y <= stop) {
          this.transition('grab')
          this.close(aim)
          this.aimed = null
          this.onEvent('grab')
        }
        break
      }
      case 'grab':
        c.open = Math.max(0, 1 - this.elapsed / 0.4)
        if (this.elapsed >= 0.5) this.transition('lift')
        break
      case 'lift':
        c.y = Math.min(TOP, c.y + 5.4 * STEP)
        if (c.y === TOP) this.transition('return')
        break
      case 'return': {
        const dx = HOME_X - c.anchorX,
          dz = HOME_Z - c.anchorZ
        const distance = Math.hypot(dx, dz)
        const travel = Math.min(6, distance * 9) * STEP
        if (distance > 0.01) {
          c.anchorX += (travel * dx) / distance
          c.anchorZ += (travel * dz) / distance
        } else {
          c.anchorX = HOME_X
          c.anchorZ = HOME_Z
          this.transition('open')
        }
        break
      }
      case 'open':
        c.open = Math.min(1, this.elapsed / 0.38)
        if (this.grip && c.open > 0.85) this.detach()
        if (this.elapsed > 1.5 || (!this.target && c.open === 1)) {
          this.transition('result')
          this.onEvent('fail')
        }
        break
      case 'result':
        c.open = 1
        if (this.elapsed > 0.85) {
          this.target = null
          this.transition('back')
          this.restock()
          this.onEvent('ready')
        }
        break
    }
    this.swing()
    this.world.step(STEP)
    if (this.grip && c.y - this.target.body.position.y > 1.4) {
      this.detach()
      this.target = null
    }
    for (const prize of this.prizes) {
      if (
        prize.body.position.y < -0.25 &&
        prize.body.position.x < -2.9 &&
        prize.body.position.z > 0.9 &&
        prize === this.target &&
        this.phase === 'open'
      ) {
        this.transition('result')
        this.onEvent('win', prize)
      }
      if (prize.body.position.y < FLOOR - 1) this.removePrize(prize)
    }
  }

  update(dt) {
    this.remaining += Math.min(dt, 0.2)
    while (this.remaining >= STEP) {
      this.remaining -= STEP
      this.step()
    }
  }
}
