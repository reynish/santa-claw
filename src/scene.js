import * as T from 'three'
import { toon } from './materials.js'
import { makeClaw, makePrize } from './models.js'

export function scene(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: false })
  const w = 336,
    h = 264
  renderer.setSize(w, h, false)
  const world = new T.Scene()
  const camera = new T.OrthographicCamera(-5.06, 5.06, 3.976, -3.976, 0.1, 35)
  const angle = 0.375
  camera.position.set(0, 3.1 + 20 * Math.sin(angle), 20 * Math.cos(angle))
  camera.lookAt(0, 3.1, 0)
  const light = new T.DirectionalLight(0xfff1df, 2.65)
  light.position.set(-4, 9, 5)
  world.add(light, new T.AmbientLight(0xa69eff, 1.85))
  const cube = new T.BoxGeometry()
  function box(x, y, z, dx, dy, dz, color) {
    const mesh = new T.Mesh(cube, toon(color))
    mesh.scale.set(dx, dy, dz)
    mesh.position.set(x, y, z)
    world.add(mesh)
    return mesh
  }
  // Prize bed and raised chute rim
  box(0, -0.1, -1.05, 10.2, 0.2, 3.9, 0x4585a9)
  box(1.1, -0.1, 1.95, 8, 0.2, 2.1, 0x4585a9)
  box(-3.95, -0.42, 1.95, 2.2, 0.2, 2.1, 0x13122a)
  box(-3.95, 0.3, 0.9, 2.2, 0.65, 0.12, 0x252346)
  box(-2.9, 0.3, 1.95, 0.12, 0.65, 2.1, 0x51446a)
  box(-3.95, 0.65, 0.9, 2.22, 0.09, 0.18, 0xffb547)
  box(-2.9, 0.65, 1.95, 0.18, 0.09, 2.1, 0xffb547)
  box(-3.95, 0.21, 2.98, 2.2, 0.42, 0.15, 0xb72b4a)
  box(-3.95, 0.43, 2.98, 2.2, 0.08, 0.16, 0xffab3a)
  const claw = makeClaw()
  world.add(claw)
  const cable = new T.Mesh(new T.CylinderGeometry(0.077, 0.077, 1, 8), toon(0x9ba9c4))
  world.add(cable)
  const cart = box(0, 6.4, 0, 0.86, 0.28, 0.52, 0x7686ae)
  const toys = new Map()
  const shadow = new T.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2)
  const shade = new T.MeshBasicMaterial({ color: 0x29396b })
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3()
  // Keep the aiming guide legible even when another prize hides the target.
  const guide = document.getElementById('guide-ring').getContext('2d')
  function aim(game) {
    const c = game.claw
    guide.clearRect(0, 0, w, h)
    if (game.phase !== 'right' && !game.holding) return
    const level = Math.max(0.66, game.surface(c.anchorX, c.anchorZ))
    const px = Math.round(w / 2 + (c.anchorX * w) / 10.12)
    const py = Math.round(
      h / 2 + (((3.1 - level) * Math.cos(angle) + c.anchorZ * Math.sin(angle)) * w) / 10.12,
    )
    for (const [color, pad] of [
      ['#26143a', 1],
      ['#fff760', 0],
    ]) {
      guide.fillStyle = color
      function dot(x, y, size) {
        guide.fillRect(px + x - pad, py + y - pad, size + pad * 2, size + pad * 2)
      }
      for (let i = -14; i > ((level - 3.45) * Math.cos(angle) * w) / 10.12; i -= 7) dot(0, i, 2)
      for (let i = 0; i < 120; i++) {
        const a = (i * Math.PI) / 60
        if (i % 30 < 4) continue
        dot(Math.round(Math.cos(a) * 20), Math.round(Math.sin(a) * 8), 2)
      }
      dot(-1, -1, 4)
    }
  }

  // Draw a single pixel on the far side of each depth discontinuity.
  const target = new T.WebGLRenderTarget(w, h, {
    depthTexture: new T.DepthTexture(w, h),
    magFilter: T.NearestFilter,
    minFilter: T.NearestFilter,
  })
  const post = new T.Scene()
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { image: { value: target.texture }, depthMap: { value: target.depthTexture } },
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D image,depthMap;
    varying vec2 v;
    void main(){
      vec2 dx=vec2(1./336.,0.),dy=vec2(0.,1./264.);
      float nearD=min(min(texture2D(depthMap,v+dx).x,texture2D(depthMap,v-dx).x),
                      min(texture2D(depthMap,v+dy).x,texture2D(depthMap,v-dy).x));
      vec4 color=texture2D(image,v);
      if(texture2D(depthMap,v).x-nearD>.005) color=vec4(.002,.001,.009,1.);
      gl_FragColor=color;
      #include <colorspace_fragment>
    }`,
    }),
  )
  quad.frustumCulled = false
  post.add(quad)

  return (game) => {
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
      model.position.copy(p.body.position)
      model.quaternion.copy(p.body.quaternion)
      spot.position.set(model.position.x, 0.01, model.position.z)
      spot.scale.setScalar(p.size)
      spot.visible = model.position.y < 1.6 && model.position.y > 0
    }
    const c = game.claw
    claw.position.set(c.x, c.y, c.z)
    claw.userData.setOpen(c.open)
    cart.position.set(c.anchorX, 7.13 + c.anchorZ * Math.tan(angle), c.anchorZ)
    cable.position.set(c.x, c.y + 0.56, c.z)
    dir.subVectors(cart.position, cable.position)
    cable.position.addScaledVector(dir, 0.5)
    cable.scale.y = dir.length()
    cable.quaternion.setFromUnitVectors(up, dir.normalize())
    aim(game)
    const bonus = game.prizes.find((p) => p.kind === 'star')
    const point = toys.get(bonus).model.position.clone().project(camera)
    renderer.setRenderTarget(target)
    renderer.render(world, camera)
    renderer.setRenderTarget(null)
    renderer.render(post, camera)
    return { x: 24 + ((1 + point.x) * w) / 2, y: 72 + ((1 - point.y) * h) / 2 }
  }
}
