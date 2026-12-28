// Six main fingers only, bit 0 is the left index. Thumb, trill, palm and
// little-finger keys are outside this rig. Use written pitches for transposers.
const transposition = {
  flute: 0,
  piccolo: -12,
  oboe: 0,
  clarinet: 2,
  bassClarinet: 14,
  altoSax: 9,
  tenorSax: 14,
  baritoneSax: 21,
}
const common = [2, 0, 63, 63, 31, 15, 39, 7, 7, 3, 1, 1]
const transverse = [1, 0, 63, 63, 31, 15, 39, 7, 7, 3, 9, 1]
const clarion = [7, 7, 3, 3, 1, 0, 1, 0, 0, 0, 0, 15]
export function sixKeys(name, concert) {
  if (!concert || !(name in transposition)) return 0
  const written = Math.round(concert) + transposition[name]
  const pc = written % 12
  if (name === 'clarinet' || name === 'bassClarinet') {
    const low = written >= 71 ? written - 19 : written
    if (low <= 55) return 63
    if (low === 56) return 39
    if (low === 57 || low === 58) return 31
    return clarion[low % 12]
  }
  if (name === 'flute' || name === 'piccolo') {
    if (written <= 61) return 63
    if (written === 74 || written === 75) return 62
    return transverse[pc]
  }
  if (written <= 61) return 63
  return common[pc]
}
export function keyMotion(values, name, pitch, dt) {
  const mask = sixKeys(name, pitch)
  for (let j = 0; j < 6; j++) {
    const target = (mask >> j) & 1
    values[j] += Math.max(-dt * 21, Math.min(dt * 26, target - values[j]))
  }
}
export function newKeys(s) {
  return s.instrument in transposition ? Array(6).fill(0) : null
}
