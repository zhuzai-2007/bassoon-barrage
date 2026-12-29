import { byVoice } from './seating.js'

// Relative levels from our sampler mix. No claim of calibrated SPL or a
// physical room simulation. The moving soloist is evaluated at the actual ear.
export const attenuation = (d2, house) => 1 / (1 + (house ? 0.009 : 0.025) * d2)
export function seatGain(i, run) {
  if (!i) return 1
  return (run?.reply ?? 1) * (run?.score.band ? 0.45 : run?.score.interactive ? 0.62 : 1)
}

// One accumulator per ticket, kept outside world snapshots sent to the renderer.
const levels = new WeakMap()
function account(p) {
  const gain = new Float64Array(byVoice.length)
  for (const s of byVoice) {
    gain[s.voice] = attenuation((p.x - s.x) ** 2 + (p.z - s.z) ** 2 + (p.y - s.y) ** 2, true) ** 2
  }
  return { gain, energy: new Float64Array(byVoice.length) }
}
export function hearBand(w, run, positions, dt) {
  for (let i = 1; i < w.voices.length; i++) {
    const n = w.voices[i]
    if (!n) continue
    const increment = ((n.v ?? 1) * seatGain(i, run)) ** 2 * dt
    for (let j = 0; j < w.people.length; j++) {
      const a = w.people[j]
      let record = levels.get(a)
      if (!record) {
        record = account(positions[j])
        levels.set(a, record)
      }
      if (a.best == null) record.energy.fill(0)
      const e = (record.energy[i] += increment * record.gain[i])
      if (a.best == null || e > record.energy[a.best]) a.best = i
    }
  }
}
