import * as T from 'three'
import { guardian, olympus, type Part, type Shape } from '@myaiworld/assets/council'
import { createPlanet } from './planet'
import { GlobeTurn, Rebound } from './motion'

// Batch rigid parts by primitive. Character joints stay editable without a draw call per detail.
function workshop(scene: T.Scene) {
  const triangle = new T.Shape()
  triangle.moveTo(-0.5, 0)
  triangle.lineTo(0.5, 0)
  triangle.lineTo(0, 1)
  const fluted = new T.CylinderGeometry(0.413, 0.5, 1, 32)
  const shaft = fluted.getAttribute('position')
  for (let i = 0; i < 66; i++) {
    if ((i % 33) % 2 === 0) continue
    shaft.setX(i, shaft.getX(i) * 0.9)
    shaft.setZ(i, shaft.getZ(i) * 0.9)
  }
  fluted.computeVertexNormals()
  const shapes = {
    fluted,
    silk: new T.SphereGeometry(0.5, 20, 16),
    box: new T.BoxGeometry(),
    ball: new T.SphereGeometry(0.5, 12, 9),
    rock: new T.DodecahedronGeometry(0.5),
    column: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    cone: new T.ConeGeometry(0.5, 1, 7),
    skirt: new T.CylinderGeometry(0.31, 0.5, 1, 12),
    roof: new T.ExtrudeGeometry(triangle, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5),
  }
  const rig = new T.Group()
  const lists = new Map<Shape, { node: T.Object3D; color: number }[]>()
  const part: Part = (parent, shape, x, y, z, w = 1, h = 1, d = 1, color = 0xffffff) => {
    const node = new T.Object3D()
    node.position.set(x, y, z)
    node.scale.set(w, h, d)
    ;(parent as T.Object3D).add(node)
    if (shape) {
      if (!lists.has(shape)) lists.set(shape, [])
      lists.get(shape)!.push({ node, color })
    }
    return node
  }
  function batch() {
    const stone = new T.MeshStandardMaterial({ flatShading: true, roughness: 0.72 })
    const porcelain = new T.MeshStandardMaterial({ roughness: 0.64 })
    const updates = Array.from(lists, ([shape, list]) => {
      const mesh = new T.InstancedMesh(
        shapes[shape],
        shape === 'silk' ? porcelain : stone,
        list.length,
      )
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      list.forEach(({ color }, i) => mesh.setColorAt(i, new T.Color(color)))
      scene.add(mesh)
      return () => {
        list.forEach(({ node }, i) => mesh.setMatrixAt(i, node.matrixWorld))
        mesh.instanceMatrix.needsUpdate = true
      }
    })
    return () => {
      rig.updateMatrixWorld()
      for (const update of updates) update()
    }
  }
  return { rig, part, batch }
}

function firmament() {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { clock: { value: 0 }, offset: { value: 0 }, approach: { value: 0 } },
      vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `varying vec2 v;
      uniform float clock, offset, approach;
      void main(){
        vec2 p=v-vec2(.5+offset,.87-.21*approach);
        float a=atan(p.y,p.x);
        float beam=pow(.5+.5*sin(27.*a+sin(clock*.38)+2.*sin(9.*a-clock*.24)),6.);
        float sun=exp(-6.*length(p*vec2(1.55,1.)));
        vec3 sky=mix(vec3(.24,.66,.79),vec3(.039,.058,.215),smoothstep(.53,1.,v.y));
        sky+=vec3(.29,.066,.035)*exp(-17.*abs(p.y+.146));
        sky+=(1.+approach*.43)*sun*vec3(1.75,1.01,.32)+beam*sun*vec3(.87,.56,.22);
        vec2 star=v*vec2(310.,190.);
        float sparkle=fract(sin(dot(floor(star),vec2(12.99,78.23)))*4192.);
        sky+=step(.987,sparkle)*exp(-9.*length(fract(star)-.5))*(.77+.23*sin(clock*1.8+sparkle*607.));
        gl_FragColor=vec4(sky,1.);
      }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -100
  return sky
}

export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'low-power',
  })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(31.42, 1, 0.1, 70)
  scene.fog = new T.FogExp2(0x849edc, 0.013)
  const sky = firmament()
  scene.add(sky, new T.HemisphereLight(0xfff8ed, 0x6788dc, 1.12))
  const sun = new T.DirectionalLight(0xffdfac, 1.94)
  sun.position.set(4, 8, 6)
  const rim = new T.DirectionalLight(0xffecb6, 4.5)
  rim.position.set(-2, 5, -6)
  const glow = new T.PointLight(0xffdbb0, 23, 9)
  glow.position.set(0, 1, 2)
  scene.add(sun, rim, glow)
  const { rig, part, batch } = workshop(scene)
  const mountains = part(rig, null, 0, 3.81, -8)
  const moveMount = olympus(part, mountains)
  const gods = Array.from({ length: 6 }, (_, i) => {
    const root = part(rig, null, 0, 0, 0)
    return { root, move: guardian(part, root, i) }
  })
  const { planet, uniforms, field } = createPlanet()
  scene.add(planet)
  const clouds = Array.from({ length: 65 }, (_, i) => {
    const node = part(rig, null, 0, 0, 0)
    for (let j = 0; j < 7; j++) {
      part(
        node,
        'silk',
        Math.sin(j * 7.6) * 1.1,
        0.33 * Math.cos(i + j),
        Math.cos(j * 3),
        2.15,
        1.09 + 0.51 * Math.sin(i + j * 4),
        1.6,
        i % 3 ? 0xbdebf4 : 0xffefd4,
      )
    }
    return node
  })
  // Near banks give a stronger parallax cue than zooming the distant mountains alone.
  const banks = part(rig, null, 0, 0, 0)
  for (let i = 0; i < 72; i++) {
    const side = i % 2 ? -1 : 1
    const layer = i % 3
    part(
      banks,
      'ball',
      side * (4.1 + 0.72 * (i % 12) + 1.5 * Math.sin(i * 1.84)),
      -2.7 + 1.05 * Math.sin(i * 2.72) + 0.21 * (i % 11),
      19 + 3.1 * layer + 0.75 * Math.cos(i * 2.6),
      4.6, 1.9 + 0.7 * Math.cos(i), 3.8,
      i % 5 ? 0xbad9fa : 0xffe4bd,
    )
  }
  const update = batch()
  const sparks = new Float32Array(440 * 3)
  const dots = new T.BufferGeometry()
  dots.setAttribute('position', new T.BufferAttribute(sparks, 3))
  const dust = new T.Points(
    dots,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { seconds: { value: 0 } },
      vertexShader: `uniform float seconds;
      varying float intensity;
      void main(){
        intensity=.57+.42*sin(float(gl_VertexID)*13.48+seconds*2.3);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp((70.+145.*intensity)/gl_Position.w,1.,16.);
      }`,
      fragmentShader: `varying float intensity;
      void main(){
        vec2 d=abs(gl_PointCoord-.5)*2.;
        float star=pow(max(0.,1.-length(d)),5.)+pow(max(0.,1.-min(d.x,d.y)),30.)*max(0.,1.-length(d));
        gl_FragColor=vec4(1.,.84,.41,star*intensity);
      }`,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  const drops = new Float32Array(190 * 6)
  const shower = new T.BufferGeometry()
  shower.setAttribute('position', new T.BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    shower,
    new T.LineBasicMaterial({ color: 0xcfffff, transparent: true, depthWrite: false }),
  )
  rain.frustumCulled = false
  scene.add(rain)
  const aim = new T.Vector2(),
    cursor = new T.Vector2()
  const turn = new GlobeTurn()
  const rebound = new Rebound()
  let t = 0,
    radius = 1.83
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height) return
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio, 1680 / width))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    radius = Math.min(1.87, 0.6 + 0.81 * camera.aspect, camera.aspect * 2.04)
  }
  function render(dt: number, progress = 1) {
    t += dt
    cursor.lerp(aim, 1 - Math.exp(-4 * dt))
    const { x, y } = cursor
    turn.advance(dt)
    rebound.advance(dt)
    const approach = 1 - T.MathUtils.smootherstep(progress, 0, 1)
    const surge = Math.sin(Math.PI * progress) ** 2
    const bounce = rebound.offset
    const aspect = camera.aspect
    // Recompose by depth in portrait so the foreground pair frames the planet.
    const tight = T.MathUtils.clamp((1.66 - aspect) / 0.66, 0, 1)
    const portrait = T.MathUtils.clamp((1 - aspect) / 0.56, 0, 1)
    const sway = 1 - portrait * 0.76
    const narrow = Math.min(1, aspect)
    const spread = Math.max(1, aspect / (16 / 9))
    camera.position.set(
      sway * (0.42 * Math.sin(t * 0.216) + x * 0.86 - 4.6 * approach),
      sway * (0.24 * Math.sin(t * 0.328) + y * 0.55) + 2.7 * approach,
      16 + 0.24 * Math.sin(t * 0.148) + 22 * approach + 1.13 * bounce,
    )
    camera.lookAt(0, 0.52 * bounce - 0.36 * approach, 0)
    camera.rotateZ(-0.065 * approach + 0.024 * surge)
    banks.position.y = -1.15 * (1 - approach)
    sky.material.uniforms.approach!.value = approach
    sky.material.uniforms.clock!.value = t
    sky.material.uniforms.offset!.value = x * 0.023 + 0.014 * Math.sin(t * 0.134)
    sun.position.x = 2.8 * Math.cos(t * 0.24) + 1.6 * Math.sin(t * 0.41)
    glow.intensity = (22 + 4 * Math.sin(t * 1.35)) * (1 - 0.74 * portrait)
    moveMount(t)
    mountains.scale.x = mountains.scale.y = mountains.scale.z = 1 - portrait * 0.33
    mountains.position.y -= portrait * 0.32
    const center = 1 + 0.072 * Math.sin(t * 0.86) - portrait * 0.23
    gods.forEach(({ root, move }, i) => {
      const j = Math.floor(i / 2),
        side = i % 2 ? 1 : -1
      const size = (1.02 + j * 0.228) * (1 - 0.32 * tight) * (1 - (0.21 + j * 0.075) * portrait)
      root.scale.x = root.scale.y = root.scale.z = size
      root.position.x =
        side *
        (1 + ((spread - 1) * j) / 2) *
        ([2.68, 4.22, 5.68][j]! * (1 - tight) +
          ([1.92, 2.78, 3.19][j]! + portrait * [0.5, 0.49, -0.58][j]!) * tight * narrow)
      root.position.y =
        1.92 -
        j * (0.51 + 0.27 * portrait) +
        [0.19, 0.05, -0.87][j]! * tight +
        0.072 * Math.sin(t * (0.8 + 0.06 * i) + i)
      root.position.z = -1.92 + j * 1.97
      root.rotation.y = -side * (0.69 + j * 0.122)
      move(t, x, y)
    })
    clouds.forEach((cloud, i) => {
      const far = i < 32
      cloud.position.x = ((i * 17.73 + t * (0.09 + (i % 6) * 0.019)) % 34) - 17
      cloud.position.y =
        (far ? 1.76 : -2.45) + Math.sin(i * 1.34) * 0.54 + 0.26 * Math.cos(t * 0.47 + i)
      cloud.position.z = (far ? -11 : 2) + 3.2 * Math.sin(i * 21.57)
    })
    planet.scale.setScalar(radius)
    planet.position.y = center
    uniforms.time.value = t
    uniforms.longitude.value = turn.longitude
    uniforms.globeToLocal.value.makeRotationFromQuaternion(turn.orientation).transpose()
    update()
    for (let i = 0; i < sparks.length; i += 3) {
      const a = i * 2.399 + t * (0.17 + 0.02 * (i % 11))
      const distance =
        radius * (1.27 + 1.56 * (1 + Math.sin(i * 72.13))) * (1 - 0.18 * cursor.length())
      sparks[i] = Math.cos(a) * distance + x * 0.54
      sparks[i + 1] = center + Math.sin(a * 0.97 + i) * distance * 0.72 + y * 0.47
      // Fly through the outer particles. The near ones move fastest past the lens.
      sparks[i + 2] = 2.5 * Math.sin(i + 2 * a) + surge * ((i * 7) % 28)
    }
    dust.material.uniforms.seconds!.value = t
    dots.attributes.position!.needsUpdate = true
    const snow = 0.5 - 0.5 * Math.cos(t * 0.15707963 + 0.24 * Math.sin(t * 0.31) - 1.57)
    rain.material.opacity =
      0.46 * Math.max(0, Math.sin(t * 0.62 + 0.5 * Math.sin(t * 0.247)) + 0.36)
    for (let i = 0; i < drops.length; i += 6) {
      const v = (i * 0.1377 + t * (0.75 - 0.48 * snow)) % 1
      const u = (i * 0.7411) % 1
      const a = u * 6.28
      const r = radius * Math.sqrt((i * 0.8171) % 1) * 0.69
      drops[i] = r * Math.sin(a) + 0.053 * Math.cos(i + t * 3)
      drops[i + 1] = r * Math.cos(a) + radius * (0.27 - v * 0.54)
      drops[i + 2] = radius + 0.1
      drops[i + 3] = drops[i]! + 0.024
      drops[i + 4] = drops[i + 1]! + 0.108 * (1 - snow)
      drops[i + 5] = drops[i + 2]!
    }
    rain.position.y = center
    rain.quaternion.copy(turn.orientation)
    shower.attributes.position!.needsUpdate = true
    renderer.render(scene, camera)
  }
  resize()
  return {
    aim,
    resize,
    prepare: () => renderer.compileAsync(scene, camera),
    render,
    hitRadius(x: number, y: number) {
      const center = planet.position.clone().project(camera)
      const edge = planet.position.clone().addScaledVector(camera.up, radius).project(camera)
      const size = Math.abs(edge.y - center.y) * 0.5
      return Math.hypot((x - center.x * 0.5) * camera.aspect, y + center.y * 0.5) <= size ? size : 0
    },
    turn,
    rebound,
    dispose() {
      field.dispose()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh || obj instanceof T.Points || obj instanceof T.LineSegments) {
          obj.geometry.dispose()
          obj.material.dispose()
          if (obj instanceof T.InstancedMesh) obj.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
