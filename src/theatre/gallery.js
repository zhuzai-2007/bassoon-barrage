export const deckHeight = 3.95
const travel = 3.2
export const atLift = (w) => Math.abs(Math.abs(w.x) - 10.96) < 0.68 && Math.abs(w.z + 4.5) < 0.68
export function ride(w) {
  if (!atLift(w) || w.elevator || w.tuning || w.voyage) return false
  w.lookout = false
  w.elevator = { side: Math.sign(w.x), up: !w.gallery, t: 0, x: w.x, z: w.z }
  w.until = 0
  return true
}
export function onDeck(x, z) {
  return Math.abs(x) > 10.37 && Math.abs(x) < 11.38 && z > -5.02 && z < 5.58
}
export function travelLift(w, dt) {
  const lift = w.elevator
  if (!lift) return
  lift.t = Math.min(1, lift.t + dt / travel)
  const u = Math.min(1, lift.t * 5)
  const f = u * u * (3 - 2 * u)
  w.x = lift.x + (10.83 * lift.side - lift.x) * f
  w.z = lift.z + (-4.22 - lift.z) * f
  w.walk = u < 1 && Math.hypot(w.x - lift.x, w.z - lift.z) > 0.02
  if (w.walk) w.stride += dt * 8.7
  w.y = platform(w, lift.side)
  if (lift.t === 1) {
    w.gallery = lift.up ? lift.side : 0
    w.elevator = null
    w.message = w.gallery
      ? '楼座 · 沿金栏按 S，隔空给指挥起句。'
      : '已到舞台 · 长号手提醒您注意头顶。'
    w.until = w.time + 3
  }
}
export function faceStage(w, dt) {
  const side = w.elevator?.side || w.gallery
  const delta = (-side * Math.PI) / 2 - 1 - w.yaw
  w.yaw += Math.max(-dt * 4, Math.min(dt * 4, Math.atan2(Math.sin(delta), Math.cos(delta))))
}
export function platform(w, side) {
  const lift = w.elevator
  if (lift?.side !== side) return w.gallery === side ? deckHeight : 0
  const u = lift.t * lift.t * (3 - 2 * lift.t)
  return deckHeight * (lift.up ? u : 1 - u)
}
export function liftModels(w, put) {
  for (const side of [-1, 1]) {
    const x = side * 10.96,
      y = platform(w, side)
    const box = (col, x, y, z, a, b, d) => put('box', col, x, y, z, a, b, d)
    const brass = 0xc1954b,
      light = w.elevator?.side === side ? 0xffb551 : 0x88e1cb
    box(0x39222a, x, y - 0.137, -4.5, 1.99, 0.29, 1.91)
    box(0x285555, x, y + 0.012, -4.5, 1.85, 0.012, 1.78)
    for (const d of [-1, 1]) {
      box(brass, x + 0.89 * d, y + 0.025, -4.5, 0.035, 0.012, 1.77)
      box(brass, x, y + 0.025, -4.5 + 0.862 * d, 1.81, 0.012, 0.035)
      put('rod', brass, side * 11.83, 2.81, -4.5 + 0.77 * d, 0.047, 5.62, 0.047)
      put('rod', light, side * 11.83, y + 1.19, -4.5 + 0.77 * d, 0.072, 0.43, 0.072)
    }
    for (let j = 0; j < 2; j++)
      for (const d of [-1, 1])
        put(
          'box',
          light,
          x + d * 0.2,
          y + 0.026,
          -4.66 + j * 0.32,
          0.496,
          0.012,
          0.058,
          0,
          d * (w.gallery === side ? -0.52 : 0.52),
        )
    if (y > 0.04) box(0x3f2833, x, y * 0.5 - 0.12, -4.5, 1.18, y, 1.55)
  }
}
