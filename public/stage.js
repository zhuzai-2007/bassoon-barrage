import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  reach,
  center,
  depth,
  clamp,
  preparing,
  drainAngle,
  finale,
  batonTime,
  ensemble,
  hz,
  wetness,
} from './game.js'
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  V = T.Vector3,
  Y = new V(0, 1, 0)
const ink = 0x191831,
  coat = 0x282741,
  ivory = 0xffefda,
  wine = 0x9c203e
const mats = new Map()
function paint(c) {
  if (c?.isMaterial) return c
  if (!mats.has(c)) mats.set(c, new T.MeshPhongMaterial({ color: c, shininess: 19 }))
  return mats.get(c)
}
const metal = (color) =>
  new T.MeshPhongMaterial({ color, specular: 0xffefbb, shininess: 42, emissive: 0x271100 })
const gold = metal(0xf6a92c),
  brass = metal(0xffd563),
  silver = metal(0xadb8c8)
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function group(p, ...xyz) {
  return add(p, new T.Group(), ...xyz)
}
const small = new T.SphereGeometry(1, 9, 7),
  sphere = new T.SphereGeometry(1, 16, 11),
  cube = new T.BoxGeometry(),
  bar = new T.CylinderGeometry(1, 1, 1, 12)
function shape(p, g, c, x, y, z, a = 1, b = 1, d = 1) {
  const o = add(p, new T.Mesh(g, paint(c)), x, y, z)
  o.scale.set(a, b, d)
  return o
}
const ball = (p, c, ...args) => shape(p, args[3] < 0.11 ? small : sphere, c, ...args)
const box = (p, c, ...args) => shape(p, cube, c, ...args)
function line(o, a, b, r) {
  const v = new V(...b).sub(new V(...a))
  o.position.set(...a).addScaledVector(v, 0.5)
  o.scale.set(r, v.length(), r)
  o.quaternion.setFromUnitVectors(Y, v.normalize())
  return o
}
const rod = (p, c, a, b, r) => line(shape(p, bar, c, 0, 0, 0), a, b, r)
function bend(p, c, pts, r) {
  return shape(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((pt) => new V(...pt))), 24, r, 9, false),
    c,
    0,
    0,
    0,
  )
}
function turn(p, c, x, y, z, profile) {
  return shape(
    p,
    new T.LatheGeometry(
      profile.map((q) => new T.Vector2(...q)),
      32,
    ),
    c,
    x,
    y,
    z,
  )
}
function ring(p, c, x, y, z, r, t) {
  return shape(p, new T.TorusGeometry(r, t, 7, 30), c, x, y, z)
}
// Bake fixed scenery by material. Moving groups keep independent pivots.
function bake(p) {
  p.updateWorldMatrix(true, true)
  const inv = p.matrixWorld.clone().invert(),
    batches = new Map()
  p.traverse((o) => {
    if (o.isMesh) {
      const gs = batches.get(o.material) || []
      gs.push(o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)))
      batches.set(o.material, gs)
    }
  })
  p.clear()
  for (const [m, gs] of batches) p.add(new T.Mesh(mergeGeometries(gs), m))
}
function texture(draw) {
  const el =
    typeof document === 'undefined'
      ? new OffscreenCanvas(512, 512)
      : document.createElement('canvas')
  el.width = el.height = 512
  draw(el.getContext('2d'))
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  return map
}
const halo = texture((c) => {
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 255)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.27, '#ffffff68')
  g.addColorStop(1, '#ffffff00')
  c.fillStyle = g
  c.fillRect(0, 0, 512, 512)
})
function spot(p, x, y, z, w, h, color, opacity) {
  const o = shape(
    p,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: halo, color, transparent: true, opacity, depthWrite: false }),
    x,
    y,
    z,
  )
  o.rotation.x = -pi / 2
  return o
}
function hall(scene) {
  const bg = group(scene)
  const wood = texture((c) => {
    for (let j = 0; j < 16; j++) {
      c.fillStyle = ['#b46239', '#c27643', '#bb6738', '#ab5433', '#cc8351'][j % 5]
      c.fillRect(0, j * 32, 512, 31)
      for (let k = 0; k < 85; k++) {
        c.fillStyle = k % 2 ? '#59231b22' : '#ffcd8b23'
        c.fillRect(Math.random() * 512, j * 32 + Math.random() * 31, Math.random() * 114, 0.8)
      }
      c.fillStyle = '#4c192f'
      c.fillRect((j * 107) % 512, j * 32, 1, 32)
    }
  })
  wood.wrapS = wood.wrapT = T.RepeatWrapping
  wood.repeat.set(4, 4)
  box(bg, new T.MeshPhongMaterial({ map: wood }), 0, -0.055, 0, 22, 0.1, 14)
  for (let i = -23; i <= 23; i++) {
    const x = i * 0.3
    ball(bg, i % 2 ? 0x7d122d : 0x921534, x, 2.8, -3.1, 0.195, 6, 0.28)
    if (Math.abs(i) > 11 && Math.abs(i) < 19) {
      ball(bg, 0xac1731, x, 3, -1.7, 0.2, 5, 0.29).rotation.z = -Math.sign(i) * 0.14
    }
  }
  for (const y of [0.09, 0.16, 0.77, 0.89]) box(bg, gold, 0, y, -2.59, 20, 0.032, 0.07)
  box(bg, 0x541d24, 0, 0.42, -2.68, 21, 0.89, 0.16)
  for (let i = -17; i <= 17; i++) box(bg, 0x913924, i * 0.55, 0.44, -2.56, 0.46, 0.47, 0.06)
  const lamp = new T.MeshBasicMaterial({ color: 0xffe89c })
  for (let j = -2; j <= 2; j++) {
    const pts = []
    for (let i = 0; i <= 30; i++) {
      const x = 3.4 * j - 1.7 + (i * 3.4) / 30,
        y = 3.14 + 0.74 * ((i - 15) / 15) ** 2
      pts.push([x, y, -2.68])
      if (i % 3 === 0) ball(bg, lamp, x, y - 0.085, -2.65, 0.032, 0.047, 0.032)
    }
    bend(bg, gold, pts, 0.024)
    bend(
      bg,
      gold,
      pts.map(([x, y, z]) => [x, y + 0.1, z]),
      0.011,
    )
  }
  for (const side of [-1, 1]) {
    const x = side * 3.21
    for (let j = -1; j <= 1; j++) {
      const y = 2.14 - 0.19 * Math.abs(j)
      rod(bg, gold, [x, 1.39, -2], [x + 0.2 * j, y, -2], 0.023)
      ball(bg, lamp, x + 0.2 * j, y, -2, 0.075, 0.18, 0.075)
      ball(bg, gold, x + 0.2 * j, y - 0.15, -2, 0.09, 0.05, 0.09)
    }
    const glow = add(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({
          map: halo,
          color: 0xff8a27,
          transparent: true,
          opacity: 0.6,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
      x,
      2,
      -1.9,
    )
    glow.scale.setScalar(2)
  }
  bake(bg)
  for (const x of [-2, 0.35, 2.55]) {
    spot(scene, x, 0.003, 0, 4.9, 4, 0xffc65f, 0.64)
    spot(scene, x, 0.008, 0.12, 2.7, 1.5, 0x280e27, 0.95)
  }
  const crowd = []
  for (let j = 0; j < 2; j++)
    for (let i = -11; i <= 11; i++) {
      const p = group(scene, i * 0.51 + j * 0.26, 0.19 - j * 0.12, 2.5 + j * 0.59)
      const c = [0x321629, 0x211527, 0x521f29, 0x30162a, 0x1b1326][Math.abs(i + j * 3) % 5]
      ball(p, c, 0, -0.15, 0, 0.34, 0.3, 0.25)
      ball(p, c, 0, 0.19, 0, 0.22, 0.24, 0.22)
      if (i % 3 === 0) ball(p, c, 0.09, 0.39, 0.02, 0.12, 0.1, 0.12)
      if (i % 4 === 1) {
        ball(p, c, 0, 0.35, 0, 0.29, 0.05, 0.28)
        rod(p, c, [0, 0.3, 0], [0, 0.55, 0], 0.18)
      }
      bake(p)
      crowd.push(p)
    }
  return crowd
}
function chair(p) {
  const g = group(p)
  ball(g, wine, 0, 0.76, 0, 0.46, 0.103, 0.42)
  for (const x of [-0.26, 0.26])
    for (const z of [-0.24, 0.24]) rod(g, 0x502739, [x * 1.3, 0, z * 1.3], [x, 0.74, z], 0.037)
  for (const z of [-0.26, 0.26]) rod(g, gold, [-0.34, 0.71, z], [-0.45, 1.34, z], 0.028)
  ball(g, wine, -0.45, 1.25, 0, 0.09, 0.27, 0.4)
  bake(g)
}
function face(p, r) {
  const head = group(p),
    skin = paint([0xe59564, 0xffbb86, 0xffb581][r]).clone()
  const hair = [0x421e27, 0x1d1730, 0xe7d9d5][r]
  const fixed = group(head)
  ball(fixed, skin, 0, 0, 0, 0.429, 0.463, 0.407)
  ball(fixed, skin, 0, -0.141, 0.102, 0.4, 0.303, 0.342)
  for (const d of [-1, 1]) {
    ball(fixed, skin, 0.421 * d, -0.045, 0.018, 0.089, 0.12, 0.084)
    ball(fixed, 0xce6151, 0.439 * d, -0.046, 0.073, 0.046, 0.069, 0.04)
    ball(fixed, 0xe67864, 0.242 * d, -0.123, 0.359, 0.102, 0.045, 0.024).rotation.y = d * 0.63
    if (r === 1) ball(fixed, gold, 0.453 * d, -0.15, 0.074, 0.035, 0.046, 0.033)
  }
  ball(fixed, hair, 0, 0.143, -0.112, 0.475, 0.409, 0.395)
  for (let i = 0; i < 11; i++) {
    const a = (i * pi) / 10
    const o = ball(
      fixed,
      hair,
      0.406 * cos(a),
      0.094 + 0.336 * sin(a),
      0.143,
      0.103,
      0.17 + 0.06 * sin(i * 7),
      0.165,
    )
    o.rotation.z = a - 1.25
  }
  if (r === 1) {
    ball(fixed, hair, -0.157, 0.506, -0.18, 0.28, 0.248, 0.29)
    ring(fixed, gold, -0.18, 0.42, -0.09, 0.21, 0.022).rotation.x = 1.22
    for (let i = 0; i < 4; i++)
      ball(
        fixed,
        hair,
        -0.284 + 0.13 * i,
        0.305 + 0.048 * i,
        0.262,
        0.139,
        0.161,
        0.109,
      ).rotation.z = -0.6
  } else {
    for (let i = 0; i < 4; i++)
      ball(fixed, hair, -0.23 + i * 0.106, 0.35 + i * 0.038, 0.245, 0.148, 0.21, 0.116).rotation.z =
        -0.99
  }
  ball(fixed, skin, 0, -0.067, 0.434, 0.086, r === 2 ? 0.137 : 0.078, 0.117)
  ball(fixed, 0xffdbc0, -0.016, -0.035, 0.533, 0.026, 0.013, 0.014)
  if (r !== 1)
    for (const d of [-1, 1])
      ball(fixed, hair, 0.107 * d, -0.157, 0.448, 0.15, 0.052, 0.05).rotation.z = -0.24 * d
  bake(fixed)
  const eyes = [],
    brows = []
  for (const d of [-1, 1]) {
    const g = group(head, d * 0.165, 0.029, 0.377)
    g.rotation.y = d * 0.31
    ball(g, ivory, 0, 0, 0, 0.113, 0.134, 0.046)
    const pupil = group(g, 0.019, 0, 0.043)
    ball(pupil, 0x23132b, 0, 0, 0, 0.046, 0.072, 0.018)
    ball(pupil, 0xffffff, 0.009, 0.028, 0.019, 0.014, 0.016, 0.008)
    eyes.push({ g, pupil })
    brows.push(ball(head, r === 2 ? 0x70556a : hair, d * 0.177, 0.179, 0.383, 0.124, 0.029, 0.037))
    if (r === 1) ring(head, gold, 0.171 * d, 0.022, 0.426, 0.152, 0.014).rotation.y = d * 0.25
  }
  if (r === 1) rod(head, gold, [-0.04, 0.041, 0.459], [0.04, 0.041, 0.459], 0.012)
  const mouth = ball(head, 0x6d2331, 0, -0.219, 0.449, 0.064, 0.036, 0.036)
  const grin = bend(
    head,
    0x72202c,
    [
      [-0.115, -0.184, 0.439],
      [0, -0.234, 0.462],
      [0.115, -0.184, 0.439],
    ],
    0.016,
  )
  return { head, skin, eyes, brows, mouth, grin, base: skin.color.clone() }
}
function musician(scene, r, x, z, seated = true) {
  const p = group(scene, x, 0, z),
    upper = group(p, 0, 0.78, 0),
    body = group(upper)
  const h = face(upper, r),
    outfit = r === 1 ? 0x183346 : coat
  if (r !== 2 && seated) chair(group(scene, x, 0, z))
  body.rotation.y = r === 2 ? -0.88 : 0.74
  const suit = group(body)
  turn(suit, outfit, 0, 0, 0, [
    [0, -0.076],
    [0.29, -0.065],
    [0.33, 0.07],
    [0.275, 0.34],
    [0.332, 0.63],
    [0.316, 0.74],
    [0.174, 0.82],
    [0, 0.82],
  ])
  ball(suit, ivory, 0, 0.65, 0.262, 0.184, 0.212, 0.073)
  for (const d of [-1, 1]) {
    ball(suit, ink, d * 0.135, 0.555, 0.303, 0.066, 0.264, 0.037).rotation.z = -d * 0.466
    ball(suit, r === 1 ? 0xf09e24 : wine, d * 0.083, 0.779, 0.345, 0.096, 0.061, 0.043).rotation.z =
      d * 0.22
  }
  ball(suit, gold, 0, 0.77, 0.382, 0.038, 0.038, 0.024)
  for (const y of [0.175, 0.307, 0.44]) ball(suit, gold, 0, y, 0.305, 0.024, 0.024, 0.024)
  bake(suit)
  const limbs = [],
    hands = []
  for (const d of [-1, 1]) {
    const sleeve = group(upper)
    const hand = group(upper)
    hands.push(hand)
    ball(hand, h.skin, 0, 0, 0, 0.101, 0.111, 0.089)
    for (let i = 0; i < 3; i++)
      ball(hand, h.skin, 0.044, 0.046 * (i - 1), 0.057, 0.066, 0.028, 0.036)
    ball(hand, h.skin, -0.051, 0.057, 0.049, 0.058, 0.052, 0.054)
    bake(hand)
    const leg = rod(p, ink, [0, 0, 0], [0, 1, 0], 0.13)
    const shin = rod(p, ink, [0, 0, 0], [0, 1, 0], 0.108)
    const knee = ball(p, ink, 0, 0, 0, 0.132, 0.135, 0.132)
    const shoe = ball(p, 0x160f21, 0, 0, 0, 0.206, 0.098, 0.13)
    const a = rod(sleeve, outfit, [0, 0, 0], [0, 1, 0], 0.111),
      b = rod(sleeve, outfit, [0, 0, 0], [0, 1, 0], 0.093)
    const elbow = ball(sleeve, outfit, 0, 0, 0, 0.11, 0.11, 0.11)
    const cuff = rod(sleeve, ivory, [0, 0, 0], [0, 1, 0], 0.092)
    limbs.push((pt, stand, dip = 0, stride = 0, support = null, elbowPosition = null) => {
      const side = r === 2 ? -1 : 1
      const shoulder = [d * 0.22 + 0.42 * dip, 0.661 - 0.38 * dip, -d * 0.23 * side]
      const mid = elbowPosition ?? [
        (pt[0] + shoulder[0]) * 0.46 - 0.1 * side,
        (pt[1] + shoulder[1]) * 0.5 - Math.max(0.04, 0.345 - 0.18 * Math.abs(pt[0])),
        -d * 0.38 * side + 0.29 * pt[2] * dip,
      ]
      line(a, shoulder, mid, 0.112)
      line(b, mid, pt, 0.091)
      line(
        cuff,
        mid.map((u, i) => u * 0.19 + pt[i] * 0.81),
        pt,
        0.092,
      )
      elbow.position.set(...mid)
      hand.position.set(...pt)
      const k = [
        side * (0.48 - 0.39 * stand) + d * 0.1 + d * stride * 0.11,
        0.765 + Math.max(0, d * stride) * 0.08,
        0.13 - d * 0.229,
      ]
      knee.position.set(...k)
      line(leg, [d * 0.11, 0.83 + 0.55 * stand, -d * 0.15], k, 0.129)
      const foot = [k[0] - 0.06 + d * stride * 0.16, 0.126 + Math.max(0, d * stride) * 0.1, k[2]]
      if (support) foot[1] += support(foot[0] + 0.019 * side, foot[2])
      line(shin, k, foot, 0.099)
      shoe.position.set(foot[0] + 0.019 * side, foot[1] - 0.033, k[2])
    })
  }
  return { p, upper, body, ...h, limbs, hands }
}
function trombone(p) {
  const g = group(p),
    fixed = group(g),
    slide = group(g)
  const mouth = turn(fixed, silver, 0, 0, 0, [
    [0, 0],
    [0.049, 0],
    [0.05, 0.026],
    [0.021, 0.075],
    [0.017, 0.16],
  ])
  mouth.rotation.z = -pi / 2
  for (const y of [0, -0.116]) {
    rod(fixed, silver, [0.112, y, 0], [1.178, y, 0], 0.015)
    rod(slide, gold, [0.109, y, 0], [1.15, y, 0], 0.022)
    for (const x of [0.113, 0.176, 1.123]) rod(slide, brass, [x, y, 0], [x + 0.021, y, 0], 0.027)
  }
  rod(slide, brass, [0.144, 0, 0], [0.144, -0.116, 0], 0.017)
  bend(
    slide,
    gold,
    [
      [1.15, 0, 0],
      [1.196, -0.02, 0],
      [1.21, -0.058, 0],
      [1.196, -0.096, 0],
      [1.15, -0.116, 0],
    ],
    0.022,
  )
  rod(slide, silver, [1.144, -0.133, 0], [1.19, -0.161, 0], 0.011)
  bend(
    fixed,
    gold,
    [
      [0.126, -0.116, 0],
      [-0.12, -0.128, -0.16],
      [-0.82, -0.12, -0.29],
      [-0.968, 0.011, -0.3],
      [-0.834, 0.154, -0.31],
      [0.28, 0.154, -0.31],
    ],
    0.029,
  )
  rod(fixed, gold, [0.197, -0.115, 0], [0.197, 0.154, -0.31], 0.021)
  rod(fixed, brass, [-0.72, -0.12, -0.29], [-0.72, 0.154, -0.31], 0.016)
  ball(fixed, gold, -0.72, 0.02, -0.299, 0.07, 0.07, 0.043)
  const bell = turn(fixed, gold, 0, 0.154, -0.31, [
    [0.03, 0],
    [0.036, 0.31],
    [0.051, 0.513],
    [0.072, 0.63],
    [0.116, 0.72],
    [0.178, 0.765],
    [0.224, 0.78],
    [0.212, 0.794],
    [0.156, 0.78],
    [0.098, 0.717],
    [0.051, 0.61],
    [0.02, 0.47],
  ])
  bell.rotation.z = -pi / 2
  ring(fixed, brass, 0.784, 0.154, -0.31, 0.221, 0.011).rotation.y = pi / 2
  bake(fixed)
  // A pull linkage on the outer slide lets the player operate the spit valve at any position.
  rod(slide, silver, [0.151, -0.087, 0.026], [1, -0.154, 0.026], 0.007)
  rod(slide, brass, [0.151, -0.087, 0.026], [0.206, -0.05, 0.026], 0.014)
  bake(slide)
  const lever = group(slide, 1.14, -0.15, 0.022)
  rod(lever, silver, [-0.143, -0.008, 0], [0.05, 0, 0], 0.013)
  ball(lever, brass, -0.143, -0.01, 0, 0.045, 0.016, 0.028)
  ball(lever, ink, 0.046, 0.013, 0, 0.023, 0.02, 0.018)
  return { g, slide, lever }
}
function bassoon(p, articulated = false) {
  const g = group(p),
    body = group(g)
  const red = 0x912f1a
  turn(body, red, 0, 0, 0, [
    [0, -1.51],
    [0.082, -1.48],
    [0.075, -0.805],
    [0.056, 0.248],
    [0.069, 0.703],
    [0.103, 0.933],
    [0.104, 0.988],
    [0, 0.988],
  ])
  rod(body, red, [-0.126, -1.45, 0], [-0.126, 0.018, 0], 0.051)
  ball(body, silver, -0.055, -1.466, 0, 0.144, 0.074, 0.083)
  for (const y of [-1.39, -0.89, -0.82, 0.21, 0.716, 0.941])
    rod(body, silver, [0, y, 0], [0, y + 0.036, 0], y > 0.8 ? 0.105 : 0.08)
  rod(body, ivory, [0, 0.961, 0], [0, 1, 0], 0.108)
  rod(body, ink, [0, 1, 0], [0, 1.003, 0], 0.081)
  for (const x of [-0.164, -0.056, 0.035]) {
    rod(body, silver, [x, -1.29, 0.069], [x, 0.18, 0.069], 0.009)
    for (let i = 0; i < 8; i++) {
      const y = -1.27 + i * 0.178 + x * 0.4
      if (articulated && y > -1.06 && y < -0.21) continue
      ball(body, silver, x, y, 0.07, 0.017, 0.023, 0.017)
      rod(body, silver, [x, y, 0.075], [x + 0.052, y + 0.045, 0.075], 0.009)
      ball(body, silver, x + 0.05, y + 0.045, 0.08, 0.031, 0.027, 0.014)
    }
  }
  bend(
    body,
    silver,
    [
      [-0.125, 0.01, 0],
      [-0.174, 0.21, 0],
      [-0.31, 0.233, 0],
      [-0.447, 0.101, 0],
      [-0.563, 0.06, 0],
    ],
    0.015,
  )
  rod(body, wine, [-0.511, 0.08, 0], [-0.556, 0.062, 0], 0.019)
  rod(body, 0xf8cd82, [-0.554, 0.06, 0], [-0.648, 0.039, 0], 0.018)
  bake(body)
  return g
}
export function stage(canvas) {
  const probe = canvas.getContext('webgl2', { antialias: true, alpha: false })
  const ext = probe?.getExtension('WEBGL_debug_renderer_info')
  const software =
    ext && /swiftshader|llvmpipe/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL))

  const renderer = new T.WebGLRenderer({ canvas, context: probe, alpha: false })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 2, -2, 0.1, 45)
  scene.background = new T.Color(0x400f20)
  scene.add(new T.HemisphereLight(0xffeacd, 0xed87a5, 1.38))
  const key = add(scene, new T.DirectionalLight(0xffecbe, 2.09), 3, 6, 4)
  add(scene, new T.DirectionalLight(0xff9d50, 2.78), -3, 4, -3)
  // Render the architecture once per camera framing. Keep the public and musicians live.
  const hallScene = new T.Scene()
  hallScene.background = scene.background
  scene.children.forEach((light) => hallScene.add(light.clone()))
  const crowd = hall(hallScene)
  crowd.forEach((p) => scene.add(p))
  const backdrop = new T.WebGLRenderTarget(1, 1, { samples: software ? 0 : 4 })
  const gl = renderer.getContext()
  let fence
  const tx = -2.33,
    bx = tx + 0.4 + center
  const t = musician(scene, 0, tx, 0),
    b = musician(scene, 1, bx, 0.07),
    c = musician(scene, 2, 2.72, 0.09)
  const horn = trombone(t.upper),
    bass = bassoon(b.upper)
  const stick = group(c.upper)
  rod(stick, ivory, [0, 0, 0], [-0.66, 0.32, 0], 0.012)
  const flying = group(scene)
  rod(flying, ivory, [-0.37, 0, 0], [0.37, 0, 0], 0.022)
  rod(flying, gold, [0.22, 0, 0], [0.37, 0, 0], 0.038)
  const trail = Array.from({ length: 10 }, () => ball(scene, brass, 0, 0, 0, 0.02, 0.02, 0.02))
  const dust = Array.from({ length: 17 }, (_, i) =>
    ball(scene, i % 3 ? ivory : 0xffcf99, 0, 0, 0, 0.4, 0.4, 0.4),
  )
  const hands = crowd.map((p) =>
    [-1, 1].map((d) => ({
      palm: ball(p, 0x502438, d * 0.2, 0.32, 0, 0.058, 0.097, 0.055),
      arm: rod(p, 0x34172a, [0, 0, 0], [0, 1, 0], 0.045),
    })),
  )
  const stand = group(scene, 2.09, 0, 0.48)
  rod(stand, ink, [0, 0, 0], [0, 1.23, 0], 0.026)
  for (const d of [-1, 1]) rod(stand, ink, [0, 0.22, 0], [d * 0.23, 0.015, 0], 0.022)
  const desk = box(stand, 0x341c2a, 0, 1.269, 0, 0.48, 0.06, 0.63)
  desk.rotation.z = -0.45
  for (let i = 0; i < 2; i++)
    box(stand, ivory, 0.015, 1.32, i * 0.29 - 0.145, 0.42, 0.035, 0.284).rotation.z = -0.45
  const cup = group(scene, bx + 1.11, 1.11, 0.84)
  rod(cup, 0x75deed, [0, -0.05, 0], [0, 0.004, 0], 0.094)
  ball(cup, ink, 0, -0.195, 0, 0.137, 0.027, 0.137)
  rod(cup, brass, [0, -1, 0], [0, -0.179, 0], 0.022)
  for (let i = 0; i < 3; i++)
    rod(
      cup,
      ink,
      [0, -0.946, 0],
      [0.206 * cos((i * 2 * pi) / 3), -1.091, 0.206 * sin((i * 2 * pi) / 3)],
      0.019,
    )
  const water = Array.from({ length: 5 }, () => ball(scene, 0x93faff, 0, 0, 0, 0.031, 0.054, 0.031))
  const stars = Array.from({ length: 4 }, () => {
    const star = new T.Shape()
    for (let i = 0; i <= 10; i++) {
      const angle = (i * pi) / 5 + pi / 2,
        rad = i % 2 ? 0.048 : 0.109
      if (i) star.lineTo(rad * cos(angle), rad * sin(angle))
      else star.moveTo(0, rad)
    }
    return shape(
      b.upper,
      new T.ShapeGeometry(star),
      new T.MeshBasicMaterial({ color: 0xffdd40, side: T.DoubleSide }),
      0,
      0,
      0,
    )
  })
  rod(cup, 0x46aab5, [0, -0.18, 0], [0, 0, 0], 0.106)
  ring(cup, ivory, 0, 0, 0, 0.107, 0.014).rotation.x = pi / 2

  const broken = group(scene, bx, 0.024, 1.45)
  ball(broken, ivory, 0, 0, 0, 0.245, 0.018, 0.16)
  ball(broken, 0xffb526, 0.056, 0.02, 0, 0.113, 0.034, 0.09)
  const yolk = group(b.head, -0.21, 0.185, 0.378)
  ball(yolk, 0xffcf3e, 0, 0, 0, 0.114, 0.081, 0.056)
  for (let i = 0; i < 6; i++)
    ball(yolk, ivory, 0.105 * cos(i), 0.079 * sin(i), -0.018, 0.061, 0.059, 0.027)
  ball(yolk, ivory, -0.068, -0.094, 0.032, 0.019, 0.085, 0.018)
  const egg = ball(scene, ivory, 0, 0, 0, 0.068, 0.097, 0.067)
  const smoke = Array.from({ length: 8 }, () => ball(b.upper, ivory, 0, 0, 0, 0.07, 0.07, 0.07))
  const drops = Array.from({ length: 5 }, () =>
    ball(b.upper, 0x7fe6ef, 0, 0, 0, 0.035, 0.035, 0.035),
  )
  const sparks = Array.from({ length: 7 }, () => ball(b.upper, brass, 0, 0, 0, 0.02, 0.1, 0.02))
  let w = 0,
    h = 0,
    oldMode = ''
  return (s, mode, time, bow = 0, innerWidth, innerHeight, devicePixelRatio) => {
    const playing = mode === 'play',
      menu = mode === 'home'
    if (w !== innerWidth || h !== innerHeight || oldMode !== mode) {
      w = innerWidth
      h = innerHeight
      oldMode = mode
      renderer.setPixelRatio(
        Math.min(devicePixelRatio, (software ? (playing ? 810 : 1200) : 1600) / w, 1.6),
      )
      renderer.setSize(w, h, false)
      const span = Math.max(7.78, (w / h) * (playing ? 4.4 : 5.06)),
        height = (span * h) / w
      camera.left = -span / 2
      camera.right = span / 2
      camera.top = height / 2
      camera.bottom = -height / 2
      const y = menu ? 1.67 : playing ? 1.42 : 1.47
      camera.position.set(2.4, 4 + y, 14)
      camera.lookAt(0, y, 0)
      camera.updateProjectionMatrix()
      backdrop.setSize(canvas.width, canvas.height)
      renderer.setRenderTarget(backdrop)
      renderer.render(hallScene, camera)
      renderer.setRenderTarget(null)
      scene.background = backdrop.texture
    }
    if (fence) {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(fence)
      fence = null
    }
    const beat = playing ? s.beat : time * 1.13,
      phase = beat * pi * 2
    const { seat, solo, duet, ending, laughing, grand } = finale(s, bow)
    const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
    const rise = ease((solo - 0.16) / 0.48) * ease((2.4 - solo) / 0.52)
    const salute = ease((duet - 0.5) * 2.3),
      friends = ending === 'friends',
      snub = ending === 'snub'
    const brawl = ending === 'fight' ? ease((duet - 0.65) * 2.4) * ease((3.26 - duet) * 2.6) : 0
    const furious = Math.max(brawl, snub ? salute : 0, laughing && seat === 0 ? rise : 0)
    const standUp = ease(bow * 2.5),
      both = ease(duet * 1.9)
    const tUp = seat === 0 ? rise : both,
      bUp = seat === 1 ? rise : both
    const nod = sin(pi * clamp((solo - 0.67) / 1.13)) * (grand ? 1.4 : 1)
    const air = batonTime(s),
      surprise = air < 0 ? 0 : ease(air * 6) * ease((1.95 - air) * 3)
    const inhale = playing && s.breath ? sin(pi * clamp((s.beat + 4) / 3.5)) : 0
    const invite = seat >= 0 ? ease(solo * 3) * ease((2.4 - solo) * 2) : 0
    const turn = ease(bow * 1.6) * (1 - Math.max(invite, both))
    const shake = friends ? 0.068 * sin(duet * 14) * salute : 0
    const drain = s.tilt * (1 - standUp),
      dizzy = clamp(s.dizzy * 3) * (1 - standUp),
      duck = depth(s) * (1 - standUp),
      shock = (s.shock / 0.47) * (1 - standUp),
      kick = sin(pi * shock),
      anger = s.anger * (1 - standUp) + brawl * 0.87
    const slide = (reach(s.pos) - 1.21) * (1 - standUp)
    const offered = salute
    const rumble = 0.12 * brawl * sin(duet * 24)
    t.p.position.set(tx + 0.34 * offered + 0.63 * brawl + rumble, 0, 0.72 * tUp)
    b.p.position.set(
      bx + (snub ? 0.12 : -0.34) * offered - 0.63 * brawl + rumble,
      0,
      0.07 + 0.72 * bUp,
    )
    dust.forEach((o, i) => {
      const a = i * 2.4 + duet * 5
      o.visible = brawl > 0
      o.position.set(-0.86 + 0.96 * cos(a) + rumble, 1.44 + 0.68 * sin(a), 1.35 + 0.24 * cos(i * 7))
      o.scale.setScalar(brawl * (0.39 + 0.13 * sin(i + duet * 16)))
    })
    const stare = clamp(s.glare * 8) * clamp((0.5 - s.glare) * 9) * (1 - duck)
    const scolding =
      (1 - standUp) * (1 - surprise) * clamp((s.scold - 1.78) * 4) * clamp((2.65 - s.scold) * 7)
    stars.forEach((o, i) => {
      const a = time * 6 + (i * pi) / 2
      o.visible = dizzy > 0 || brawl > 0
      o.position.set(0.52 * cos(a), 1.94 + 0.076 * sin(2 * a), 0.39 * sin(a))
      o.rotation.z = -time * 4
      o.scale.setScalar(dizzy + brawl * 1.4)
      if (brawl) o.position.set(-0.5 + 1.45 * cos(a), 0.61 + 1.48 * sin(a), 1.43)
    })
    const recoil = sin((pi * s.bump) / 0.42) * (1 - standUp)
    const shift = (s.aside + 0.064 * recoil) * (1 - standUp)
    b.upper.position.z = -0.7 * shift
    const brace = sin(pi * preparing(s)) * (1 - standUp)
    const ty = 1.288 + sin(phase) * 0.012,
      by = 1.086 + sin(phase + 0.25) * 0.021 - 0.68 * duck + 0.12 * kick
    const lean = sin(phase * 0.5) * 0.022
    for (const [i, m] of [t, b, c].entries()) {
      const master = i === 2
      const up = i ? bUp : tUp
      const mood = master
        ? anger
        : i
          ? Math.max(furious, s.heat * (1 - standUp))
          : brawl || (s.flooded ? 0.75 * (1 - standUp) : slide * 0.31)
      const x = i === 1 ? 0.55 * duck + 0.18 * kick + shift : master ? 0.064 * sin(phase) : 0
      const y = master ? 1.128 + 0.064 * cos(phase) * (1 + anger) : i ? by : ty
      m.upper.position.y = 0.78 + (master ? 0.41 + 0.075 * inhale : 0.53 * up)
      m.upper.rotation.z = master
        ? lean - anger * 0.15 - 0.17 * surprise
        : (seat === i ? -nod * 0.43 : 0) + rumble + (i ? dizzy * 0.08 * sin(time * 10) : 0)
      m.body.rotation.y = master
        ? -0.88 + turn
        : i
          ? 0.74 - 0.56 * duck + (snub ? 0.94 : -1.33) * offered
          : 0.74
      m.body.rotation.z =
        lean - (i === 1 ? duck * 1.05 + shift * 0.86 : master ? 0 : slide * 0.164 - brace * 0.13)
      m.head.position.set(x, y, i === 1 ? 0.24 * duck : 0)
      m.head.rotation.set(
        i === 1 ? duck * 0.6 - kick * 0.32 : lean,
        master
          ? -1.09 +
              0.73 * inhale +
              1.26 * turn -
              0.4 * surprise +
              anger * 0.42 +
              scolding * 0.36 * sin(time * 17)
          : i
            ? 1 - (s.hit === 1 ? 1.57 : 1.96) * stare + (snub ? 1.17 : -1.97) * offered
            : 1.08 - 0.32 * drain + brace * 0.22,
        lean - (i === 1 ? duck * 0.34 : 0),
      )
      if (seat === i) m.head.rotation.y -= rise * 0.86
      if (i === 1 && seat === 0) m.head.rotation.y -= rise * 1.94
      if (master) m.head.rotation.x += surprise * (air - 0.5) - inhale * 0.19
      m.skin.color.copy(m.base).lerp(new T.Color(0xff3025), mood * 0.9)
      const proud =
        (seat === i && rise > 0.5) ||
        (!master && !bow && (i ? s.smug > 0 : !!s.proud || s.pos > 6.9))
      m.grin.visible = proud || (friends && salute > 0.1 && !master)
      m.mouth.visible = !m.grin.visible
      m.eyes.forEach(({ g, pupil }, j) => {
        g.scale.y =
          (time + i * 0.71) % 3.28 < 0.108 ? 0.07 : i === 1 && shock > 0.45 ? 1.34 : 1 - mood * 0.19
        pupil.position.x = master ? -0.042 : i === 1 ? -0.057 * mood : 0.038
        if (proud) g.scale.y *= 0.55
        if (i === 1 && shift > 0) {
          g.scale.y *= 1 - 0.78 * recoil
          pupil.position.x = -0.064
        }
        if (master && scolding) g.scale.y += 0.45 * scolding
        if (i === 1 && dizzy) pupil.position.x = 0.044 * cos(time * 15 + j * pi)
        pupil.position.y = i === 1 ? 0.043 * dizzy * sin(time * 15 + j * pi) : 0
        m.brows[j].rotation.z = (j ? 1 : -1) * (0.055 + mood * 0.61)
        m.brows[j].position.y =
          0.19 +
          (i === 1 && j && s.hit === 1 ? 0.085 * stare : 0) -
          mood * 0.054 +
          (i === 1 ? 0.091 * kick : 0)
      })
      m.mouth.scale.y =
        0.035 + (master ? anger * 0.075 + inhale * 0.079 + surprise * 0.085 : i ? 0.108 * kick : 0)
    }
    // Move hand anchors with the rails, water key and bell, including the bow.
    horn.g.position.set(0.398, ty - 0.219 - 0.17 * standUp, 0.215 - 0.39 * standUp)
    horn.g.rotation.set(
      0,
      0.52 * standUp + 0.85 * brawl,
      -drainAngle(s.pos) * drain - 0.86 * standUp,
    )
    horn.slide.position.x = slide
    const opening = clamp((drain - 0.68) / 0.32)
    horn.lever.rotation.z = -0.48 * opening
    const onHorn = (x, y, z) =>
      new V(x, y, z).applyQuaternion(horn.g.quaternion).add(horn.g.position)
    const hold = onHorn(0.197, 0.018, -0.16)
    t.limbs[1](hold.toArray(), tUp)
    const grab = onHorn(0.144 + slide + 0.038 * opening, -0.058 - 0.028 * opening, 0.043)
    grab.lerp(new V(1.14 - brawl * 0.63, 0.51 + shake + rumble * 2, 0.43), offered)
    t.limbs[0](grab.toArray(), tUp)
    water.forEach((drop, i) => {
      const event = bow ? null : s.spray[i]
      drop.visible = false
      if (!event) {
        if (i === 4 && !drain && wetness(s) > 0 && s.pitch[0] && !standUp) {
          const size = 0.035 * wetness(s) * (0.85 + 0.15 * sin(time * 8))
          drop.visible = true
          drop.scale.set(size, 1.5 * size, size)
          drop.position.set(tx + 0.398 + 1.18 + slide, ty + 0.78 - 0.405, 0.24)
        }
        return
      }
      const u = (s.tick - event.tick) / hz / 0.3
      if (u >= 1) return
      drop.visible = true
      const angle = drainAngle(event.pos),
        tip = reach(event.pos) - 0.029
      const x = tx + 0.398 + tip * cos(angle) - 0.164 * sin(angle)
      drop.position.set(
        x + 0.065 * u,
        Math.max(0.046, (1.85 - tip * sin(angle) - 0.164 * cos(angle)) * (1 - u * u)),
        0.24,
      )
      drop.scale.set(0.028, 0.052, 0.028)
      if (u > 0.93) drop.scale.set(0.081, 0.014, 0.07)
    })
    // The crook stays at the lips in play. Tilt the bell to the player's left,
    // with the boot outside the right knee. Dip the reed towards its own tripod.
    const reedX = 0.382 + 0.728 * duck + shift,
      reedY = by - 0.218 + 0.1 * duck - 0.15 * bUp
    bass.rotation.set(
      -0.5 * (1 - duck),
      1.46 * duck,
      -0.31 + 1.2 * duck + (seat === 1 ? 0.18 * nod : 0),
    )
    bass.position
      .set(reedX, reedY, 0.238 + 0.532 * duck)
      .sub(new V(-0.648, 0.039, 0).applyQuaternion(bass.quaternion))
    for (let j = 0; j < 2; j++) {
      const grip = new V(j ? -0.08 : -0.122, j ? -0.79 : -0.321, j ? 0.112 : -0.055)
        .applyQuaternion(bass.quaternion)
        .add(bass.position)
      grip.y += 0.011 * sin(phase * 2 + j)
      if (j && !snub)
        grip.lerp(new V(-1.13 + brawl * 0.63, 0.51 + shake - rumble * 2, 0.36), offered)
      if (j && snub) grip.lerp(new V(0.18, 0.55, 0.3), offered)
      b.limbs[1 - j](grip.toArray(), bUp, duck + shift * 0.85)
    }
    const amp = 0.187 + 0.189 * anger
    stick.position.set(-0.62 + 0.109 * sin(phase), 0.85 - amp * cos(phase), 0.29)
    stick.position.lerp(new V(-0.53, 0.75, 0.26), scolding)
    stick.rotation.z = 0.21 + 0.48 * cos(phase) * (1 - scolding)
    stick.position.x -= 0.24 * inhale
    stick.position.y += 0.34 * inhale
    stick.rotation.z -= 0.38 * inhale
    stick.rotation.z = stick.rotation.z * (1 - invite) - 0.41 * invite
    stick.position.lerp(new V(-0.62, 1.29, 0.45), surprise)
    stick.position.lerp(new V(-0.38, 0.48, 0.51), turn)
    stick.position.lerp(new V(seat === 0 ? -0.99 : -0.72, 1.13, 0.45), invite)
    stick.position.lerp(new V(-0.75, 1.3 + 0.24 * sin(time * 18), 0.34), brawl)
    stick.visible = air < 0
    flying.visible = air >= 0
    const arc = (obj, u) => {
      obj.position.set(1.81 - 2.38 * u, 2.14 - 2.1 * u + 7 * u * (1 - u), 0.38 + 1.31 * u)
    }
    arc(flying, clamp(air / 1.25))
    flying.rotation.z = -0.25 * (1 - clamp(air / 1.25)) + clamp(air / 1.25) * pi * 5
    if (air > 1.25) flying.position.y += 0.15 * sin(pi * clamp((air - 1.25) / 0.19))
    trail.forEach((o, i) => {
      const u = (air - i * 0.026) / 1.25
      o.visible = u > 0 && u < 1
      arc(o, u)
      o.scale.setScalar(0.038 - i * 0.003)
    })
    c.limbs[1](stick.position.toArray(), 0.88)
    c.limbs[0](
      new V(-0.424, 0.85 + 0.208 * sin(phase * 0.5) + anger * 0.25, -0.32)
        .lerp(new V(-0.28, 1.35, 0.37), scolding)
        .lerp(new V(0.52, 1.13, 0.21), turn)
        .lerp(new V(-0.46, 1.52 + 0.18 * cos(time * 18), -0.35), Math.max(brawl, surprise))
        .toArray(),
      0.88,
    )
    const applause = bow ? (seat >= 0 ? (grand ? 1 : 0.8) : ensemble(s) * 0.78) : 0
    crowd.forEach((p, i) => {
      p.rotation.z = (0.079 + 0.34 * s.crowd) * sin(phase * (s.crowd > 0.4 ? 1 : 0.25) + i * 0.82)
      p.position.y = (i < 23 ? 0.19 : 0.07) + 0.11 * s.crowd * sin(time * 8 + i)
      if (bow) {
        p.rotation.z = (0.08 + 0.24 * furious) * sin(time * 9 + i * 0.82)
        p.position.y =
          (i < 23 ? 0.19 : 0.07) + (0.06 * applause + 0.068 * furious) * sin(time * 12 + i)
      }
      hands[i].forEach(({ palm: hand, arm }, j) => {
        arm.visible = hand.visible = applause > (i % 11) / 13
        hand.position.set(
          (j ? 1 : -1) * (0.06 + 0.19 * Math.abs(sin(time * 12 + i))),
          0.48 + 0.07 * cos(i),
          -0.15,
        )
        if (hand.visible)
          line(arm, [(j ? 1 : -1) * 0.24, 0.02, -0.06], hand.position.toArray(), 0.048)
      })
    })
    const f = clamp((1.8 - s.flight) / 0.73)
    const fall = s.miss ? clamp((1.07 - s.flight) / 0.28) : 0
    broken.visible = !bow && s.flight > 0 && fall === 1
    broken.scale.setScalar(clamp(s.flight * 3))
    yolk.visible = !bow && !s.miss && s.flight > 0 && f >= 1
    yolk.scale.setScalar(clamp(s.flight * 3))
    egg.visible = !bow && (f < 1 || (s.miss && fall < 1))
    egg.position.set(
      (s.egg % 2 ? 3 : -3) * (1 - f) + bx * f,
      0.52 + 1.29 * f + 1.65 * sin(pi * f) - 1.76 * fall,
      2.5 - 2.23 * f + 1.18 * fall,
    )
    egg.rotation.z = f * 12
    smoke.forEach((o, i) => {
      const u = (time * 1.36 + i / 8) % 1
      o.position.set(0.32 * sin(i * 4 + u), by + 0.56 + u * 0.47, 0)
      o.scale.setScalar(
        clamp((Math.max(furious, s.heat * (1 - standUp)) - 0.56) * 2.5) * 0.16 * (1 - u),
      )
    })
    drops.forEach((o, i) => {
      o.position.set(
        1.11 + 0.19 * cos(i * 9) * duck,
        0.34 + sin(duck * pi) * (0.11 + 0.055 * i),
        0.79,
      )
      o.visible = duck > 0 && duck < 1
    })
    sparks.forEach((o, i) => {
      const u = 2 + i * 0.416
      o.position.set(0.59 * cos(u), by + 0.63 * sin(u), 0.41)
      o.rotation.z = u - pi / 2
      o.visible = shock > 0.41 || brawl > 0.6
    })
    renderer.render(scene, camera)
    if (software) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  }
}

export { musician, bassoon, trombone, halo }
