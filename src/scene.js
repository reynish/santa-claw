import { FILL_HEIGHT, FLOOR, TOP } from './game.js'
import * as T from 'three'
import { display } from './display.js'
import { toon } from './materials.js'
import { makeClaw, makePrize } from './models.js'

const HALF_WIDTH = 5.12

// Keep the camera level so the top and bottom of the glass have the
// same width. Shift the lens down to see into the hopper.
export function frameCabinet(camera, w, h) {
  const scale = Math.min(w / (2 * HALF_WIDTH), h / 10.6)
  const distance = 22 + Math.max(0, h - 360) / 30
  const depth = 6
  const rearScale = (scale * distance) / (distance + depth)
  // Reserve a visible front-to-back run for the rails, measured in pixels.
  const railDrop = Math.min(45, h * 0.135)
  const railY = FLOOR + (h - 12 - railDrop) / scale
  const eyeY = railY + railDrop / (scale - rearScale)
  camera.position.set(0, eyeY, distance + 3)
  camera.updateMatrixWorld()
  camera.near = 4
  camera.far = distance + depth + 2
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * distance * scale)))
  camera.setViewOffset(w, h, 0, (eyeY - FLOOR) * scale - h / 2 + 4, w, h)
  return { railY, headY: railY - 1.4, sideWidth: w / (2 * scale) - HALF_WIDTH }
}

export function scene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false })

  const wall = display()
  let w = 336,
    h = 264,
    extension = 0
  const world = new T.Scene()
  const camera = new T.PerspectiveCamera()
  function resize(width, height) {
    w = width
    h = height
    renderer.setSize(w, h, false)
    target.setSize(w, h)
    clawTarget.setSize(w, h)
    wall.resize(w, h)
    const layout = frameCabinet(camera, w, h)
    extension = layout.headY - TOP
    tracks.position.y = rail.position.y = layout.railY
    for (const panel of panels) {
      panel.visible = layout.sideWidth > 0
      panel.scale.x = layout.sideWidth
    }
    quad.material.uniforms.clip.value.set(camera.near, camera.far)
  }
  const light = new T.DirectionalLight(0xfff1df, 2.65)
  light.position.set(-4, 9, 5)
  const ambient = new T.AmbientLight(0xa69eff, 1.85)
  world.add(light, ambient)
  const cube = new T.BoxGeometry()
  function box(x, y, z, dx, dy, dz, color, parent = world) {
    const mesh = new T.Mesh(cube, toon(color))
    mesh.scale.set(dx, dy, dz)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  // The crossbar rolls along two fixed tracks. Only the trolley moves
  // across the bar, so depth and sideways motion stay distinct.
  const tracks = new T.Group()
  const rail = new T.Group()
  world.add(tracks, rail)
  const trackX = HALF_WIDTH - 0.1
  box(0, 0, 0, 2 * trackX, 0.1, 0.14, 0x9093b8, rail)
  for (const side of [-1, 1]) {
    const x = side * trackX
    box(x, 0, 0, 0.2, 0.16, 6, 0x939fc2, tracks)
    for (const z of [-3, 3]) box(x, 0, z, 0.26, 0.23, 0.13, 0x53587d, tracks)
    box(x, 0, 0, 0.32, 0.28, 0.45, 0xffb547, rail)
    box(x, 0, 0.23, 0.16, 0.12, 0.04, 0xffefbe, rail)
  }
  // On wide screens, carry the rail mounts and the prize bed all the
  // way to the casing without stretching the toys or the playable area.
  const panels = []
  for (const side of [-1, 1]) {
    for (const parent of [world, tracks]) {
      const panel = new T.Group()
      panel.position.x = side * HALF_WIDTH
      parent.add(panel)
      panels.push(panel)
      if (parent === tracks) {
        box(side / 2, 0, 2.95, 1, 0.18, 0.16, 0x53587d, panel)
        box(side / 2, 0.1, 2.95, 1, 0.04, 0.16, 0xb3badd, panel)
      } else {
        box(side / 2, -0.37, 2.92, 1, 1.58, 0.16, 0x2c2554, panel)
        box(side / 2, 0.38, 2.96, 1, 0.09, 0.14, 0xffb547, panel)
        box(side / 2, 0.45, 2.96, 1, 0.05, 0.14, 0xffefbe, panel)
      }
    }
  }
  // Prize bed and raised chute rim
  for (const side of [-1, 1]) {
    box(HALF_WIDTH * side, 0.19 + FLOOR / 2, 0, 0.15, 0.44 - FLOOR, 6, 0x474071)
    box(HALF_WIDTH * side, 0.43, 0, 0.17, 0.08, 6, 0xffb547)
    box(HALF_WIDTH * side, 0.49, 0, 0.13, 0.06, 6, 0xffefbe)
  }
  box(0, FLOOR - 0.1, -1.05, 10.2, 0.2, 3.9, 0x4585a9)
  box(1.1, FLOOR - 0.1, 1.95, 8, 0.2, 2.1, 0x4585a9)
  box(-3.95, FLOOR - 0.42, 1.95, 2.2, 0.2, 2.1, 0x13122a)
  box(-3.95, 0.3 + FLOOR / 2, 0.9, 2.2, 0.65 - FLOOR, 0.12, 0x252346)
  box(-2.9, 0.3 + FLOOR / 2, 1.95, 0.12, 0.65 - FLOOR, 2.1, 0x51446a)
  box(-3.95, 0.65, 0.9, 2.22, 0.09, 0.18, 0xffb547)
  box(-2.9, 0.65, 1.95, 0.18, 0.09, 2.1, 0xffb547)
  box(-3.95, 0.21 + FLOOR / 2, 2.98, 2.2, 0.42 - FLOOR, 0.15, 0xb72b4a)
  box(-3.95, 0.43, 2.98, 2.2, 0.08, 0.16, 0xffab3a)
  const claw = makeClaw()
  world.add(claw)
  const cable = new T.Mesh(new T.CylinderGeometry(0.077, 0.077, 1, 8), toon(0x9ba9c4))
  world.add(cable)
  // Keep the claw and cable visible behind tall stacks, with the same lighting.
  const clawLayer = 1
  claw.traverse((part) => part.layers.set(clawLayer))
  cable.layers.set(clawLayer)
  light.layers.enable(clawLayer)
  ambient.layers.enable(clawLayer)
  const cart = new T.Group()
  world.add(cart)
  box(0, 0.04, 0, 0.86, 0.32, 0.52, 0x7686ae, cart)
  box(0, -0.14, 0, 0.66, 0.08, 0.46, 0x455078, cart)
  box(0, 0.04, 0.27, 0.36, 0.1, 0.04, 0xffbc38, cart)
  const toys = new Map()
  const shadow = new T.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2)
  const shade = new T.MeshBasicMaterial({ color: 0x29396b })
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  // Keep the aiming guide legible even when another prize hides the target.
  const guide = document.getElementById('guide-ring').getContext('2d')
  const projected = new T.Vector3()
  function project(x, y, z) {
    projected.set(x, y, z).project(camera)
    projected.x = Math.round(((1 + projected.x) * w) / 2)
    projected.y = Math.round(((1 - projected.y) * h) / 2)
    return projected
  }
  function aim(point, headY) {
    guide.clearRect(0, 0, w, h)
    if (!point) return
    const { x, y, z } = point
    const { x: px, y: py } = project(x, y, z)
    const tipY = project(x, headY - 1.2, z).y
    for (const [color, pad] of [
      ['#26143a', 1],
      [point.prize ? '#fff760' : '#ffffff', 0],
    ]) {
      guide.fillStyle = color
      function dot(x, y, size) {
        guide.fillRect(x - pad, y - pad, size + pad * 2, size + pad * 2)
      }
      for (let i = py - 14; i > tipY; i -= 7) dot(px, i, 2)
      for (let i = 0; i < 120; i++) {
        if (i % 30 < 4) continue
        const a = (i * Math.PI) / 60
        const edge = project(x + Math.cos(a) * 0.48, y, z + Math.sin(a) * 0.48)
        dot(edge.x, edge.y, 2)
      }
      dot(px - 1, py - 1, 2)
    }
  }

  function layerTarget() {
    return new T.WebGLRenderTarget(w, h, {
      depthTexture: new T.DepthTexture(w, h),
      magFilter: T.NearestFilter,
      minFilter: T.NearestFilter,
    })
  }
  const target = layerTarget()
  const clawTarget = layerTarget()
  const post = new T.Scene()
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        led: { value: wall.texture },
        clip: { value: new T.Vector2() },
        image: { value: target.texture },
        depthMap: { value: target.depthTexture },
        clawImage: { value: clawTarget.texture },
        clawDepth: { value: clawTarget.depthTexture },
      },
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D image,depthMap,clawImage,clawDepth,led;
    varying vec2 v;
    uniform vec2 clip;
    float distanceToCamera(float depth){
      return clip.x*clip.y / mix(clip.y,clip.x,depth);
    }
    // Draw a single pixel on the far side of each depth discontinuity.
    vec4 outlined(sampler2D img, sampler2D depths, float depth){
      vec2 pixel=1./vec2(textureSize(img,0));
      vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
      float nearD=min(min(texture2D(depths,v+dx).x,texture2D(depths,v-dx).x),
                      min(texture2D(depths,v+dy).x,texture2D(depths,v-dy).x));
      if(distanceToCamera(depth)-distanceToCamera(nearD)>.22) return vec4(.002,.001,.009,1.);
      return texture2D(img,v);
    }
    void main(){
      float sceneZ=texture2D(depthMap,v).x;
      float clawZ=texture2D(clawDepth,v).x;
      vec4 color=outlined(image,depthMap,sceneZ);
      vec4 clawColor=outlined(clawImage,clawDepth,clawZ);
      if(clawColor.a>.5){
        // Show the obstructed parts translucently so the pile still reads in front.
        float opacity=clawZ>sceneZ && clawZ<1. ? .74 : 1.;
        color=mix(color,clawColor,opacity);
      }
      if(color.a<.5) {
        vec2 cell=mod(floor(gl_FragCoord.xy),2.);
        vec3 back=texture2D(led,v).rgb;
        float mask=cell.x+cell.y==0.?1.12:(cell.x+cell.y==1.?.57:.09);
        color=vec4(back*mask+vec3(.003,.001,.012),1.);
      }
      gl_FragColor=color;
      #include <colorspace_fragment>
    }`,
    }),
  )
  quad.frustumCulled = false
  post.add(quad)

  function render(game, t, result) {
    const c = game.claw
    const aiming = game.holding || game.phase === 'right' || game.phase === 'drop'
    const point = aiming ? game.aim() : null
    const lift = extension * T.MathUtils.smoothstep(c.y, 3.32, TOP)
    for (const [p, { model, spot }] of toys) {
      if (!game.prizes.includes(p)) {
        world.remove(model, spot)
        toys.delete(p)
      }
    }
    for (const p of game.prizes) {
      if (!toys.has(p)) {
        const model = makePrize(p.kind, p.id, p.size)
        const spot = new T.Mesh(shadow, shade)
        world.add(model, spot)
        toys.set(p, { model, spot })
      }
      const { model, spot } = toys.get(p)
      // Reveal the actual candidate behind foreground toys from aim through pickup.
      const highlighted = p === point?.prize || (p === game.target && game.grip)
      model.layers.set(highlighted ? clawLayer : 0)
      model.position.copy(p.body.position)
      // Enter through the top of the glass even on tall phone screens.
      if (game.phase === 'fill') {
        model.position.y += extension * T.MathUtils.smoothstep(model.position.y, 3.32, FILL_HEIGHT)
      }
      // The held toy follows the extra cable travel, then falls into the chute.
      if (p === game.target) {
        const released = !game.grip
        model.position.y += lift * (released ? T.MathUtils.smoothstep(model.position.y, 1, 3.85) : 1)
      }
      model.quaternion.copy(p.body.quaternion)
      spot.position.set(model.position.x, FLOOR + 0.01, model.position.z)
      spot.scale.setScalar(p.size)
      spot.visible = model.position.y < 1.6 && model.position.y > FLOOR
    }
    // Pay out the extra cable above the pile, leaving contact heights unchanged.
    const headY = c.y + lift
    claw.position.set(c.x, headY, c.z)
    claw.userData.setOpen(c.open)
    rail.position.z = c.anchorZ
    cart.position.set(c.anchorX, rail.position.y - 0.1, c.anchorZ)
    cable.position.set(c.x, headY + 0.56, c.z)
    dir.subVectors(cart.position, cable.position)
    cable.position.addScaledVector(dir, 0.5)
    cable.scale.y = dir.length()
    cable.quaternion.setFromUnitVectors(up, dir.normalize())
    aim(point, headY)
    const bonus = game.phase !== 'fill' && game.prizes.find((p) => p.kind === 'star')
    const sparkle = toys.get(bonus)?.model.position.clone().project(camera)
    wall.render(renderer, c, t, result)
    renderer.setRenderTarget(target)
    renderer.render(world, camera)
    camera.layers.set(clawLayer)
    renderer.setRenderTarget(clawTarget)
    renderer.render(world, camera)
    camera.layers.set(0)
    renderer.setRenderTarget(null)
    renderer.render(post, camera)
    return sparkle && { x: ((1 + sparkle.x) * w) / 2, y: ((1 - sparkle.y) * h) / 2 }
  }
  return { resize, render }
}
