import { risers, rise, back } from './seating.js'
import { uprightBows, brassFlare } from './brass.js'
import { wings } from './wings.js'
import { staticScene } from './visibility.js'
import * as T from 'three'
import { seats, audience, deskX, stool } from './world.js'
import { halo } from '../../public/stage.js'
const unit = new T.Vector3(0, 1, 0),
  v = new T.Vector3(),
  o = new T.Object3D(),
  color = new T.Color()
const shapes = {
  bows: uprightBows(),
  flare: brassFlare(),
  box: new T.BoxGeometry(),
  ball: new T.SphereGeometry(1, 9, 7),
  rod: new T.CylinderGeometry(1, 1, 1, 9),
  ring: new T.TorusGeometry(1, 0.085, 5, 18),
  bell: new T.CylinderGeometry(1, 0.25, 1, 14, 1, true),
  shade: new T.PlaneGeometry(),
}
const polished = new T.MeshPhongMaterial({ shininess: 62, specular: 0xffde99, side: T.DoubleSide })
const cloth = new T.MeshPhongMaterial({ shininess: 14, side: T.DoubleSide }),
  shade = new T.MeshBasicMaterial({ map: halo, transparent: true, depthWrite: false })
const simple = new T.MeshLambertMaterial({ side: T.DoubleSide })
const coarse = new T.SphereGeometry(1, 7, 5)
export function batch(scene, software = false) {
  const pool = new Map()
  function begin() {
    for (const m of pool.values()) m.count = 0
  }
  function put(k, c, x, y, z, a, b, d, rx = 0, ry = 0, rz = 0) {
    let m = pool.get(k)
    if (!m) {
      m = new T.InstancedMesh(
        software && k === 'ball' ? coarse : shapes[k],
        k === 'shade'
          ? shade
          : k === 'bows' || k === 'flare'
            ? polished
            : software
              ? simple
              : cloth,
        k === 'ball' ? 4800 : k === 'rod' || k === 'box' ? 2100 : 400,
      )
      m.frustumCulled = false
      m.count = 0
      scene.add(m)
      pool.set(k, m)
    }
    if (m.count >= m.instanceMatrix.count) throw Error('instance capacity ' + k)
    o.position.set(x, y, z)
    o.scale.set(a, b, d)
    if (rx === null) o.quaternion.setFromUnitVectors(unit, v.normalize())
    else o.rotation.set(rx, ry, rz, 'YXZ')
    o.updateMatrix()
    m.setColorAt(m.count, color.setHex(c))
    m.setMatrixAt(m.count++, o.matrix)
  }
  function line(c, a, b, r) {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    put('rod', c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r, v.length(), r, null)
  }
  function end() {
    for (const m of pool.values()) {
      if (!m.count) continue
      m.instanceMatrix.clearUpdateRanges()
      m.instanceColor.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0, m.count * 16)
      m.instanceColor.addUpdateRange(0, m.count * 3)
      m.instanceMatrix.needsUpdate = true
      m.instanceColor.needsUpdate = true
    }
  }
  const shadow = (x, y, z, w, h) => put('shade', 0x241320, x, y + 0.011, z, w, h, 1, -Math.PI / 2)
  const freeze = () => staticScene(pool, end)
  return { begin, put, line, shadow, end, freeze }
}
export const gold = 0xe3ac59,
  oak = 0x653326,
  velvet = 0x8a1c32,
  paper = 0xffebbd,
  ink = 0x211926
export function hall(scene, software) {
  const { put, line, shadow, end, freeze } = batch(scene, software)
  const box = (...args) => put('box', ...args),
    ball = (...args) => put('ball', ...args)
  for (let i = 0; i < 96; i++)
    box([0xb06b43, 0xb7774a, 0xa65e3b, 0xaf6940][i % 4], i * 0.25 - 11.875, -0.1, 0, 0.248, 0.2, 14)
  box(oak, 0, -0.14, -10.5, 24, 0.28, 7)
  wings(put)
  box(0x492636, 0, 5, -14.1, 24, 10, 0.2)
  box(0x68332e, 0, 5, -7.25, 19.2, 10, 0.5)
  box(0x321c2a, 0, 10, 2, 24, 0.3, 32)
  for (const x of [-8, -4, 0, 4, 8]) {
    box(0x123746, x, 4, -6.98, 3.76, 7, 0.05)
    for (let i = -6; i <= 6; i++) {
      const h = 3.1 + 2.35 * Math.cos(i * 0.53)
      put('rod', i % 2 ? 0xb58257 : 0xd0a473, x + i * 0.254, 1.7 + h / 2, -6.76, 0.108, h, 0.108)
      put('rod', gold, x + i * 0.254, 1.7 + h, -6.76, 0.119, 0.049, 0.119)
      box(paper, x + i * 0.254 - 0.046, 1.7 + h / 2, -6.656, 0.02, h, 0.019)
      box(ink, x + i * 0.254, 2.09, -6.647, 0.14, 0.12, 0.03)
    }
    for (const d of [-1, 1]) box(gold, x + d * 1.84, 4, -6.85, 0.05, 7, 0.11)
    box(0xffdf92, x, 1.62, -6.49, 3.4, 0.095, 0.08)
    box(oak, x, 1.34, -6.66, 3.58, 0.35, 0.32)
    // Each rank has a faceted crown and two vertical banks of amber lamps.
    for (const d of [-1, 1]) {
      const post = x + 1.74 * d
      for (let j = -1; j <= 1; j++)
        put(
          'rod',
          j === 0 ? 0xffe6aa : 0xc6894c,
          post + j * 0.072,
          4.31,
          -6.62,
          0.029,
          3.65 - 0.67 * Math.abs(j),
          0.029,
        )
      for (const h of [2.48, 4.31, 6.14])
        box(gold, post, h, -6.55, 0.21, 0.21, 0.1, 0, 0, Math.PI / 4)
      for (const rise of [0, 0.15])
        line(gold, [x, 7.55 + rise, -6.59], [post, 6.25 + rise, -6.59], 0.035)
      for (let j = 0; j < 6; j++) {
        const a = 0.25 + j * 0.2
        line(
          j % 2 ? gold : paper,
          [post - d * 0.15, 4.31, -6.64],
          [post - d * 1.32 * Math.sin(a), 4.31 + 1.64 * Math.cos(a), -6.64],
          0.017,
        )
      }
    }
    for (const y of [1.61, 2.32]) box(gold, x, y, -6.598, 3.39, 0.032, 0.04)
    put('ring', gold, x, 7.44, -6.45, 0.31, 0.31, 0.44)
    ball(paper, x, 7.44, -6.43, 0.174, 0.174, 0.17)
    box(gold, x, 7.44, -6.52, 0.57, 0.57, 0.04, 0, 0, Math.PI / 4)
  }
  for (const x of [-10.4, 10.4]) {
    for (const d of [-1, 1]) box(gold, x + d * 0.79, 1.55, -7, 0.05, 3.1, 0.1)
    box(oak, x, 6.55, -7.25, 1.6, 6.9, 0.5)
    box(oak, Math.sign(x) * 11.6, 5, -7.25, 0.8, 10, 0.5)
  }
  box(oak, -7, 0.82, -11.7, 3.2, 0.16, 0.9)
  for (const x of [-8.35, -5.65]) for (const z of [-12, -11.4]) box(oak, x, 0.4, z, 0.12, 0.8, 0.12)
  // Open velvet-lined case, colour-coded winding, two brass wires and cane blades.
  box(ink, -7, 0.96, -11.7, 1.28, 0.12, 0.56)
  box(0x15514c, -7, 1.02, -11.7, 1.23, 0.02, 0.52)
  box(oak, -7, 1.27, -11.97, 1.28, 0.62, 0.06)
  box(velvet, -7, 1.28, -11.93, 1.18, 0.5, 0.03)
  shadow(-7, 0.901, -11.67, 2.02, 0.87)
  shadow(-6, 0.9, -11.59, 0.66, 0.61)
  for (const d of [-1, 1]) {
    box(gold, -7, 1.28 + d * 0.257, -11.925, 1.2, 0.012, 0.012)
    box(gold, -7 + d * 0.596, 1.28, -11.925, 0.012, 0.52, 0.012)
    box(gold, -7 + d * 0.54, 0.958, -11.414, 0.092, 0.094, 0.014)
    box(ink, -7 + d * 0.54, 0.96, -11.403, 0.055, 0.052, 0.01)
    box(gold, -7 + d * 0.18, 1.04, -11.675, 0.007, 0.022, 0.45)
  }
  box(gold, -7, 0.934, -11.417, 1.27, 0.007, 0.006)
  box(gold, -7, 1.002, -11.417, 1.27, 0.007, 0.006)
  for (const x of [-7.36, -7, -6.64]) {
    shadow(x, 1.028, -11.66, 0.34, 0.37)
    put('rod', gold, x, 1.044, -11.66, 0.083, 0.024, 0.083)
    put('rod', ink, x, 1.057, -11.66, 0.068, 0.008, 0.068)
    put('rod', oak, x, 1.085, -11.66, 0.028, 0.074, 0.028)
  }
  for (let i = 0; i < 65; i++) {
    const z = -12.14 + i * 0.0137
    box(
      i % 2 ? 0x814328 : 0x502519,
      -7 + 0.3 * Math.sin(17 * i),
      0.903,
      z,
      1.92 + 0.58 * Math.sin(6.8 * i),
      0.001,
      0.0015 + 0.001 * Math.cos(i),
    )
  }
  for (let i = 0; i < 30; i++) {
    box(i % 2 ? 0x421e29 : 0x341723, -7.5 + i * 0.19, 1.25, -13.98, 0.184, 2.5, 0.035)
  }
  box(oak, -7.5, 2.5, -13.9, 9, 0.1, 0.2)
  put('rod', paper, -6, 1.05, -11.59, 0.18, 0.3, 0.18)
  put('rod', 0x6dabad, -6, 1.205, -11.59, 0.155, 0.012, 0.155)
  put('rod', gold, -8.14, 0.94, -11.83, 0.24, 0.08, 0.24)
  line(gold, [-8.14, 0.98, -11.83], [-8.14, 1.85, -11.83], 0.036)
  line(gold, [-8.14, 1.85, -11.83], [-7.77, 1.97, -11.83], 0.036)
  ball(0x137c65, -7.77, 1.89, -11.83, 0.31, 0.18, 0.2)
  ball(paper, -7.77, 1.8, -11.83, 0.26, 0.11, 0.17)
  for (let i = 0; i < 3; i++) {
    box(oak, 7, 0.45 + i * 0.67, -13.58, 4.6, 0.1, 0.68)
    for (let j = 0; j < 5; j++) box(ink, 5.24 + j * 0.88, 0.69 + i * 0.67, -13.59, 0.76, 0.36, 0.52)
  }
  for (const side of [-1, 1]) {
    box(0x603531, 12.12 * side, 5, 2, 0.24, 10, 32)
    for (let i = 0; i < 10; i++)
      put('rod', i % 2 ? velvet : 0x681229, side * (8.94 + i * 0.32), 4.5, 6.72, 0.24, 9, 0.24)
    for (let j = 0; j < 7; j++) {
      const z = -4.5 + j * 3.4
      box(0x411f2a, 11.92 * side, 4.5, z, 0.14, 8, 3.2)
      for (const d of [-1, 1]) box(gold, 11.79 * side, 4.5, z + d * 1.5, 0.07, 7.9, 0.042)
      for (let i = -2; i <= 2; i++)
        put('rod', paper, side * 11.67, 4, z + i * 0.11, 0.046, 1.3 - Math.abs(i) * 0.2, 0.046)
    }
    for (let i = 0; i < 6; i++) {
      const z = -4.5 + i * 1.92
      for (const k of [-1, 1]) {
        const edge = z + k * 0.9
        put('rod', gold, side * 9.97, 5.16, edge, 0.036, 0.7, 0.036)
        ball(paper, side * 9.97, 5.54, edge, 0.065, 0.085, 0.065)
        box(gold, side * 9.871, 4.32, edge, 0.048, 0.87, 0.036)
      }
      box(gold, side * 9.87, 3.94, z, 0.061, 0.036, 1.91)
      box(gold, side * 9.97, 5.45, z, 0.068, 0.048, 1.92)
      put('ring', gold, side * 9.88, 4.36, z, 0.33, 0.33, 0.27, 0, Math.PI / 2)
      box(0xf4c489, side * 9.87, 4.36, z, 0.054, 0.325, 0.325, Math.PI / 4)
      if (i) box(oak, side * 10.96, 3.8, z, 2, 0.3, 1.92)
      if (i === 0 || i === 5)
        box(gold, side * 10.96, 4.87, z + (i ? 0.943 : -0.943), 2, 0.073, 0.073)
      box(velvet, side * 9.98, 4.32, -4.5 + i * 1.92, 0.14, 0.91, 1.91)
      box(gold, side * 9.98, 4.81, -4.5 + i * 1.92, 0.2, 0.07, 1.93)
    }
  }
  for (let j = -30; j <= 30; j++) {
    const x = j * 0.3,
      y = 8.2 + 0.83 * Math.cos(j * 0.068)
    ball(velvet, x, y, 6.85, 0.32, 1.28, 0.32)
    ball(gold, x, y - 1.22, 6.86, 0.17, 0.09, 0.17)
  }
  box(velvet, 0, -0.1, 7.7625, 24, 0.2, 1.525)
  for (let i = 0; i < 6; i++) {
    const z = 9 + i * 0.95,
      y = 0.17 * i
    box(0x681c31, 0, y - 0.15, z, 24, 0.3, 0.95)
    for (const x of [-7.2, -0.47, 0.47, 7.2]) box(gold, x, y + 0.005, z, 0.025, 0.01, 0.95)
    for (const x of [-8.8, 0, 8.8]) box(paper, x, y - 0.025, z - 0.476, x ? 4 : 1, 0.04, 0.025)
  }
  box(0x681c31, 0, 0.7, 16.1125, 24, 0.3, 3.775)
  // Marquetry follows the edge of the apron, with a clear conductor entrance.
  for (const side of [-1, 1]) {
    for (const z of [6.48, 6.78]) box(gold, side * 4.87, 0.008, z, 7.56, 0.01, 0.028)
    for (let i = 0; i < 12; i++) {
      const x = side * (1.4 + i * 0.63)
      box(0x673228, x, 0.008, 6.63, 0.2, 0.009, 0.2, 0, Math.PI / 4)
      box(paper, x, 0.016, 6.63, 0.09, 0.01, 0.09, 0, Math.PI / 4)
    }
    for (let i = 0; i < 6; i++) {
      const x = side * (1.6 + i * 1.27)
      box(ink, x, 0.044, 6.935, 0.48, 0.085, 0.128)
      box(0xffdf98, x, 0.095, 6.924, 0.42, 0.041, 0.095)
    }
  }
  box(oak, 0, 0.12, 6.15, 2.1, 0.24, 1.5)
  box(gold, 0, 0.25, 6.88, 2.1, 0.036, 0.05)
  for (const { x, y, z } of audience) {
    shadow(x, y, z - 0.06, 1.34, 1)
    box(oak, x, y + 0.25, z, 0.48, 0.48, 0.45)
    ball(velvet, x, y + 0.48, z, 0.34, 0.1, 0.31)
    ball(velvet, x, y + 0.91, z + 0.25, 0.33, 0.51, 0.11)
    for (const d of [-1, 1]) box(oak, x + d * 0.32, y + 0.62, z, 0.065, 0.11, 0.62)
  }
  const top = 0.49 - stool.drop
  shadow(stool.x, 0, stool.z, 1.2, 1.2)
  put('rod', gold, stool.x, top - 0.055, stool.z, 0.287, 0.04, 0.287)
  put('rod', 0x287d71, stool.x, top, stool.z, 0.29, 0.09, 0.29)
  for (const d of [-1, 1])
    for (const k of [-1, 1])
      line(
        ink,
        [stool.x + 0.18 * d, 0, stool.z + 0.18 * k],
        [stool.x - 0.13 * d, top, stool.z + 0.15 * k],
        0.026,
      )
  risers.forEach(({ half, front }, tier) => {
    const y = (tier + 1) * rise,
      z = (front + back) / 2
    box(0x522c26, 0, y - rise / 2, z, 2 * half, rise, front - back)
    for (let i = 0; i < 12; i++) {
      const x = half * ((i + 0.5) / 6 - 1)
      box(i % 2 ? 0x9d573b : 0xb57246, x, y - 0.019, z, half / 6 - 0.006, 0.0385, front - back)
      box(0xcd9049, x, y - 0.105, front + 0.002, half / 6 - 0.03, 0.012, 0.007)
    }
    box(gold, 0, y - 0.035, front + 0.007, 2 * half, 0.013, 0.013)
    for (const d of [-1, 1]) {
      box(gold, d * half, y - 0.035, z, 0.013, 0.013, front - back)
      box(paper, d * (half - 0.19), y - 0.107, front + 0.01, 0.22, 0.042, 0.012)
    }
  })
  for (const seat of seats) {
    const { x, y, z, name } = seat
    shadow(x, y, z, 1.85, 1.8)
    if (name === 'percussion') continue
    box(oak, x, y + 0.49, z, 0.55, 0.11, 0.53)
    ball(velvet, x, y + 0.91, z - 0.24, 0.27, 0.34, 0.075)
    for (const d of [-1, 1])
      for (const k of [-1, 1]) box(oak, x + d * 0.2, y + 0.24, z + k * 0.19, 0.05, 0.48, 0.05)
  }
  end()
  return freeze()
}
export function stands(scene, software) {
  const { put, freeze } = batch(scene, software)
  const box = (...args) => put('box', ...args)
  for (const seat of seats) {
    if (seat.name === 'percussion') continue
    const z = seat.z
    put('rod', ink, deskX(seat), seat.y + 0.54, z + 0.66, 0.022, 1.08, 0.022)
    box(ink, deskX(seat), seat.y + 1.12, z + 0.66, 0.59, 0.38, 0.04, -0.25)
    box(paper, deskX(seat), seat.y + 1.13, z + 0.63, 0.52, 0.32, 0.012, -0.25)
  }
  return freeze()
}
export function partition(scene, software) {
  const { put, line, freeze } = batch(scene, software)
  const box = (...args) => put('box', ...args),
    ball = (...args) => put('ball', ...args),
    teal = 0x13515c
  for (const d of [-1, 1]) box(0x361d29, d * 6.875, 5, 18.1, 10.25, 10, 0.2)
  box(0x361d29, 0, 6.98, 18.1, 3.5, 6.04, 0.2)
  for (let i = -2; i <= 2; i++) {
    const x = i * 4.6
    for (const d of [-1, 1]) {
      if (i) box(i % 2 ? oak : velvet, x + d * 0.88, 2.4, 17.9, 1.72, 3.1, 0.13)
      if (i) box(gold, x + d * 0.13, 2.15, 17.78, 0.04, 0.5, 0.08)
      box(gold, x + d * 1.79, 2.4, 17.8, 0.05, 3.1, 0.07)
    }
    for (let j = 0; j <= 16; j++) {
      const a = (Math.PI * j) / 16
      line(
        gold,
        [x, 3.96, 17.81],
        [x + 1.82 * Math.cos(a), 3.96 + 1.82 * Math.sin(a), 17.81],
        0.024,
      )
    }
    ball(paper, x, 3.96, 17.73, 0.23, 0.23, 0.16)
  }
  for (const d of [-1, 1]) {
    box(gold, d * 1.76, 2.4, 18.25, 0.08, 3.12, 0.1)
    for (let i = 0; i < 5; i++) {
      const x = d * (2.9 + i * 2)
      box(oak, x, 3.8, 18.23, 1.86, 5.7, 0.08)
      box(teal, x, 4.2, 18.3, 1.57, 4.34, 0.08)
      box(gold, x, 4.2, 18.36, 0.036, 4.2, 0.04)
      put('ring', gold, x, 4.2, 18.4, 0.48, 0.9, 0.14)
    }
  }
  box(gold, 0, 4, 18.3, 3.6, 0.1, 0.12)
  return freeze()
}
