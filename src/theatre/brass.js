import { CatmullRomCurve3, TubeGeometry, LatheGeometry, Vector2, Vector3 } from 'three'

// A continuous conical bore from the valve block, through the return bows,
// to the throat. One shared mesh for the upright low brass, in bell offsets.
export function uprightBows() {
  const path = new CatmullRomCurve3(
    [
      [-0.15, 0.35, 0.31],
      [-0.2, -0.38, 0.31],
      [-0.03, -0.59, 0.31],
      [0.28, -0.46, 0.31],
      [0.3, 0.19, 0.28],
      [0.05, 0.43, 0.16],
      [-0.35, 0.4, 0.13],
      [-0.47, 0.1, 0.13],
      [-0.48, -0.4, 0.16],
      [-0.14, -0.8, 0.16],
      [0.5, -0.71, 0.16],
      [0.56, -0.11, 0.1],
      [0.5, 0.57, 0.06],
      [0.12, 0.76, 0],
      [-0.62, 0.64, 0],
      [-0.82, 0.13, 0],
      [-0.79, -0.68, 0],
      [-0.36, -1.03, 0],
      [0.55, -0.99, 0],
      [0.94, -0.63, 0],
      [1, 0.05, 0],
      [1, 0.62, 0],
    ].map((p) => new Vector3(...p)),
  )
  const segments = 64,
    sides = 8
  const shape = new TubeGeometry(path, segments, 1, sides, false)
  const { position, normal } = shape.attributes
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      center = path.getPointAt(t),
      radius = 0.053 + 0.094 * t * t
    for (let k = 0; k <= sides; k++) {
      const j = i * (sides + 1) + k
      position.setXYZ(
        j,
        center.x + radius * normal.getX(j),
        center.y + radius * normal.getY(j),
        center.z + radius * normal.getZ(j),
      )
    }
  }
  return shape
}
export function brassFlare() {
  return new LatheGeometry(
    [
      [0.233, -0.5],
      [0.26, -0.19],
      [0.32, 0.07],
      [0.45, 0.27],
      [0.65, 0.39],
      [0.98, 0.465],
      [1.012, 0.49],
      [0.98, 0.51],
      [0.86, 0.49],
      [0.6, 0.425],
      [0.4, 0.29],
      [0.28, 0.08],
      [0.22, -0.2],
      [0.202, -0.5],
    ].map((p) => new Vector2(...p)),
    20,
  )
}
