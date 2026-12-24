import { FLOOR } from './game.js'
import * as T from 'three'
import { display } from './display.js'
import { toon } from './materials.js'
import { makeClaw, makePrize } from './models.js'

export function scene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false })

  const wall = display()
  let w = 336,
    h = 264,
    extension = 0
  const scale = 30.5
  const world = new T.Scene()
  const camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 35)
  // Separate rows in the camera view even when the next stack is taller.
  const angle = 0.9
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  const railHeight = 10
  function resize(width, height) {
    w = width
    h = height
    renderer.setSize(w, h, false)
    target.setSize(w, h)
    clawTarget.setSize(w, h)
    wall.resize(w, h)
    extension = (h - 276) / (scale * cos)
    camera.left = -w / (2 * scale)
    camera.right = -camera.left
    camera.bottom = FLOOR * cos - 3.15 * sin
    camera.top = h / scale + camera.bottom
    camera.position.set(0, 20 * sin, 20 * cos)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    rail.scale.x = w / scale
    rail.position.y = (camera.top - 4 / scale) / cos
  }
  const light = new T.DirectionalLight(0xfff1df, 2.65)
  light.position.set(-4, 9, 5)
  const ambient = new T.AmbientLight(0xa69eff, 1.85)
  world.add(light, ambient)
  const cube = new T.BoxGeometry()
  function box(x, y, z, dx, dy, dz, color) {
    const mesh = new T.Mesh(cube, toon(color))
    mesh.scale.set(dx, dy, dz)
    mesh.position.set(x, y, z)
    world.add(mesh)
    return mesh
  }
  // Prize bed and raised chute rim
  const rail = box(0, 0, 0, 1, 0.12, 0.15, 0x9093b8)
  for (const side of [-1, 1]) {
    box(5.12 * side, 0.19 + FLOOR / 2, 0, 0.15, 0.44 - FLOOR, 6, 0x474071)
    box(5.12 * side, 0.43, 0, 0.17, 0.08, 6, 0xffb547)
    box(5.12 * side, 0.49, 0, 0.13, 0.06, 6, 0xffefbe)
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
  const cart = box(0, 6.4, 0, 0.86, 0.28, 0.52, 0x7686ae)
  cart.layers.set(clawLayer)
  const toys = new Map()
  const shadow = new T.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2)
  const shade = new T.MeshBasicMaterial({ color: 0x29396b })
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  // Keep the aiming guide legible even when another prize hides the target.
  const guide = document.getElementById('guide-ring').getContext('2d')
  const projected = new T.Vector3()
  function aim(point, headY) {
    guide.clearRect(0, 0, w, h)
    if (!point) return
    projected.copy(point).project(camera)
    const px = Math.round(((1 + projected.x) * w) / 2)
    const py = Math.round(((1 - projected.y) * h) / 2)
    for (const [color, pad] of [
      ['#26143a', 1],
      [point.prize ? '#fff760' : '#ffffff', 0],
    ]) {
      guide.fillStyle = color
      function dot(x, y, size) {
        guide.fillRect(px + x - pad, py + y - pad, size + pad * 2, size + pad * 2)
      }
      for (let i = -14; i > (point.y - headY + 1.2) * cos * scale; i -= 7) dot(0, i, 2)
      for (let i = 0; i < 120; i++) {
        const a = (i * Math.PI) / 60
        if (i % 30 < 4) continue
        dot(Math.round(Math.cos(a) * 14), Math.round(Math.sin(a) * 14 * sin), 2)
      }
      dot(-1, -1, 2)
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
        image: { value: target.texture },
        depthMap: { value: target.depthTexture },
        clawImage: { value: clawTarget.texture },
        clawDepth: { value: clawTarget.depthTexture },
      },
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D image,depthMap,clawImage,clawDepth,led;
    varying vec2 v;
    // Draw a single pixel on the far side of each depth discontinuity.
    vec4 outlined(sampler2D img, sampler2D depths, float depth){
      vec2 pixel=1./vec2(textureSize(img,0));
      vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
      float nearD=min(min(texture2D(depths,v+dx).x,texture2D(depths,v-dx).x),
                      min(texture2D(depths,v+dy).x,texture2D(depths,v-dy).x));
      if(depth-nearD>.005) return vec4(.002,.001,.009,1.);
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
    const lift = extension * T.MathUtils.smoothstep(c.y, 3.32, 4.65) * 0.75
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
    // In portrait the longer cable pays out extra slack before the grab.
    const headY = c.y + lift
    claw.position.set(c.x, headY, c.z)
    claw.userData.setOpen(c.open)
    cart.position.set(c.anchorX, (camera.top - railHeight / scale + c.anchorZ * sin) / cos, c.anchorZ)
    cable.position.set(c.x, headY + 0.56, c.z)
    dir.subVectors(cart.position, cable.position)
    cable.position.addScaledVector(dir, 0.5)
    cable.scale.y = dir.length()
    cable.quaternion.setFromUnitVectors(up, dir.normalize())
    aim(point, headY)
    const bonus = game.prizes.find((p) => p.kind === 'star')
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
