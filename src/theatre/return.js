import { scale } from './music.js'
import { colours } from './pier.js'

// Each degree must have been led by the player AND answered by the ensemble.
// Repeated subjects provide another chance to recover missed colours.
export function logSignals(r, pitch, dt) {
  if (!r.score.personal || r.score.practice || r.bar < 0) return
  if (r.signalBar !== r.bar) {
    r.signalBar = r.bar
    r.signalHold = Array(7).fill(0)
    r.pending = 0
  }
  if (r.target && pitch && Math.abs(r.target.m - pitch) <= 0.35) {
    const index = scale.indexOf(r.target.m % 12)
    r.signalHold[index] += dt
    if (r.signalHold[index] + 1e-8 >= 0.25) r.pending |= 1 << index
  }
  if (r.answered) r.signals |= r.pending
}

export function closingTheme(r) {
  if (!r.score.personal || r.score.practice || r.beat < r.score.beats || r.signals !== 127)
    return null
  return r.score.notes
    .filter((n) => !n.voice)
    .slice(0, 7)
    .map((n) => n.m)
}
const lead = 0.62,
  beat = 0.75
export function sendLights(w, notes) {
  w.finale = { notes, start: w.time + Math.max(0, w.applause - w.time) + lead }
}
export function finalSolo(w, voice) {
  if (!w.finale) return
  const { notes, start } = w.finale
  const t = (w.time - start) / beat
  const i = Math.floor(t)
  if (t >= 10) {
    w.finale = null
    return
  }
  if (t > -0.35 / beat && t < 7) w.wait[voice] = w.time + 0.4
  if (i >= 0 && i < 7 && t - i < 0.79) {
    w.voices[voice] = { voice, m: notes[i], at: start + i * beat, v: 0.86 }
  }
}
export function lantern(w, i) {
  if (!w.finale) return null
  const { notes, start } = w.finale
  const group = Math.floor(((15 - (i % 16)) * 7) / 16)
  const delay = Math.floor(i / 16) * 0.073
  const t = w.time - start - delay - group * beat
  const lift = Math.min(1, t / 0.33, (start + 9.35 * beat + delay - w.time) / 0.56)
  if (lift <= 0) return null
  const note = notes[group]
  const high = Math.floor(note / 12) - 4
  return {
    lift,
    colour: colours[scale.indexOf(note % 12)],
    px: 0.245 + 0.083 * Math.sin(w.time * 2.45 + i),
    py: 0.18 + lift * (1.14 + 0.084 * high),
    radius: 0.194 * lift,
  }
}
// Packed xyz and energy, indexed by seat. The renderer can evaluate the closest
// sconce without traversing a list of 96 lights for every pixel.
export function glowPoints(w, points) {
  if (!w.finale) return 0
  for (let i = 0; i < 96; i++) {
    const lamp = lantern(w, i),
      col = i % 16,
      row = Math.floor(i / 16)
    points[4 * i + 3] = lamp?.lift ?? 0
    if (!lamp) continue
    points[4 * i] = (col - 7.5) * 0.75 + (col < 8 ? -0.5 : 0.5) - 0.8 * lamp.px
    points[4 * i + 1] = row * 0.17 + 0.8 * (0.72 + lamp.py + 1.53 * lamp.radius)
    points[4 * i + 2] = 9 + row * 0.95 - 0.256
  }
  const time = w.time - w.finale.start
  return Math.min(1, Math.max(0, (time + 0.62) * 1.8), Math.max(0, 7.5 - time))
}
