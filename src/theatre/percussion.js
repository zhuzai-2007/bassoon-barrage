// Local axes are the player's: +Z forward, -X right. Keep a constant
// hand-to-tip length as each wrist turns through an attack and recovery.
export function strokePose(part, hand, lastHand, age, until) {
  const active = part !== 1 || lastHand === hand
  const prepared = part !== 1 || lastHand !== hand
  const delay = prepared ? until : Infinity
  const t = active ? age : Infinity
  const bounce = 1 - Math.exp(-t * 15)
  const relax = 0.52 + 0.48 * Math.exp(-t * 4)
  const wind =
    delay < 0.35
      ? Math.min(1, delay / 0.105) * (0.52 + 0.48 * Math.sin((Math.PI * delay) / 0.35))
      : 0.52
  const lift = Math.min(bounce * relax, wind < 0.52 ? wind : 1) + (wind > 0.52 ? wind - 0.52 : 0)
  const side = hand ? 1 : -1
  let handAt, offset
  if (part === 0) {
    // Near head faces the player. Felt strikes a little off centre.
    handAt = [-0.38, 1.25 + lift * 0.14, 0.3 - lift * 0.14]
    offset = [0.29, -0.145, 0.11]
  } else if (part === 3) {
    handAt = [-0.24, 1.19 + lift * 0.035, 0.36]
    offset = [0.26, 0.095, 0.2]
  } else {
    handAt = [side * (part === 1 ? 0.23 : 0.34), (part === 1 ? 1.32 : 1.5) + 0.09 * lift, 0.28]
    offset = part === 1 ? [-side * 0.15, -0.115, 0.28] : [0.05, -0.145, 0.28]
  }
  const a = lift * (part === 0 ? 1.04 : part === 3 ? -0.89 : 1.23)
  const [x, y, z] = offset
  const tip = [
    handAt[0] + x,
    handAt[1] + y * Math.cos(a) + z * Math.sin(a),
    handAt[2] + z * Math.cos(a) - y * Math.sin(a),
  ]
  return { handAt, tip }
}
