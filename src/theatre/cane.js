import * as T from 'three'
import { reeds } from './reeds.js'

// Elliptical sections flatten from the circular tube to the open tip.
function blade() {
  const positions = [],
    colors = [],
    indices = []
  const rings = [
    [0, 0.036, 0.036, 0x935028],
    [0.137, 0.037, 0.037, 0xce8844],
    [0.193, 0.037, 0.035, 0xc07b35],
    [0.23, 0.04, 0.03, 0xe3a74e],
    [0.235, 0.041, 0.028, 0xac6429],
    [0.24, 0.042, 0.025, 0xf5bf6b],
    [0.26, 0.046, 0.021, 0xe7ad56],
    [0.33, 0.055, 0.013, 0xf7d085],
    [0.43, 0.065, 0.008, 0xffe5af],
    [0.5, 0.068, 0.005, 0xffecca],
  ]
  const count = 80
  rings.forEach(([y, rx, rz, tone], i) => {
    for (let j = 0; j < count; j++) {
      const a = (2 * Math.PI * j) / count,
        x = Math.sin(a),
        z = Math.cos(a)
      positions.push(x * rx, y, z * rz)
      const shade = 0.92 + 0.08 * Math.sin(374 * x) + 0.045 * Math.sin(48 * x)
      colors.push(
        ...new T.Color(tone).multiplyScalar(shade * (0.76 + 0.24 * Math.abs(z))).toArray(),
      )
      if (i) {
        const k = i * count + j,
          l = i * count + ((j + 1) % count)
        indices.push(k - count, l - count, k, k, l - count, l)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function reedCase(scene) {
  const cane = blade()
  const copper = new T.MeshPhongMaterial({ color: 0xc78639, specular: 0xffdeb0, shininess: 38 })
  const skin = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, shininess: 8 })
  return reeds.map(({ thread }, i) => {
    const group = new T.Group()
    const silk = new T.MeshPhongMaterial({ color: thread, shininess: 15 })
    scene.add(group)
    group.position.set(-7.36 + 0.36 * i, 1.03, -11.66)
    group.rotation.y = (1 - i) * 0.21
    group.add(new T.Mesh(cane, skin))
    const path = []
    for (let j = 0; j <= 24 * 22; j++) {
      const t = j / (24 * 22),
        a = t * 22 * Math.PI * 2,
        r = 0.041 + 0.009 * Math.sin(t * Math.PI) ** 5
      path.push(new T.Vector3(Math.cos(a) * r, 0.009 + 0.127 * t, Math.sin(a) * r))
    }
    group.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path), 528, 0.004, 6), silk))
    for (const y of [0.145, 0.216]) {
      for (const dy of [0, 0.008]) {
        const band = new T.Mesh(new T.TorusGeometry(0.039, 0.0045, 8, 32), copper)
        band.rotation.x = Math.PI / 2
        band.position.y = y + dy
        group.add(band)
      }
      for (const d of [-1, 1]) {
        const twist = new T.Mesh(new T.CylinderGeometry(0.004, 0.005, 0.032, 8), copper)
        twist.rotation.z = 0.65 * d
        twist.position.set(0, y + 0.011, 0.044)
        group.add(twist)
      }
    }
    return group
  })
}
