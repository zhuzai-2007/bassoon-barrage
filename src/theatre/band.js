import { seats } from './seating.js'
// Original concert-pitch calls and chord voicings. MIDI 60 = middle C.
// Bass, third, fifth and colour tone. Four phrases build from desks to tutti.
const phrases = [
  [
    [50, 57],
    [38, 53, 57, 64],
  ],
  [
    [53, 52],
    [34, 50, 53, 57],
  ],
  [
    [55, 50],
    [31, 46, 50, 57],
  ],
  [
    [52, 50],
    [33, 49, 52, 55],
  ],
  [
    [45, 52],
    [33, 48, 52, 55],
  ],
  [
    [48, 55],
    [36, 52, 55, 62],
  ],
  [
    [53, 57],
    [41, 57, 60, 64],
  ],
  [
    [52, 55],
    [40, 55, 59, 62],
  ],
  [
    [57, 60],
    [33, 48, 52, 59],
  ],
  [
    [59, 55],
    [31, 47, 50, 57],
  ],
  [
    [53, 50],
    [34, 50, 53, 60],
  ],
  [
    [52, 57],
    [33, 49, 52, 55],
  ],
  [
    [62, 57],
    [38, 53, 57, 64],
  ],
  [
    [55, 59],
    [31, 47, 50, 57],
  ],
  [
    [57, 52],
    [33, 49, 52, 55],
  ],
  [
    [50, 62],
    [38, 53, 57, 62],
  ],
]
// Chord tone, register floor, relative dynamic and phrase of first entry.
const desks = {
  piccolo: [[2, 78, 0.18, 2]],
  flute: [
    [1, 69, 0.32, 0],
    [2, 67, 0.26, 1],
  ],
  oboe: [
    [0, 65, 0.31, 0],
    [1, 62, 0.25, 1],
  ],
  bassoon: [
    [0, 0, 0, 0],
    [0, 36, 0.47, 0],
  ],
  clarinet: [
    [3, 64, 0.22, 0],
    [2, 62, 0.2, 0],
    [1, 59, 0.23, 1],
    [0, 58, 0.22, 2],
    [2, 54, 0.22, 1],
  ],
  bassClarinet: [
    [2, 43, 0.32, 1],
    [0, 40, 0.32, 2],
  ],
  altoSax: [
    [1, 55, 0.27, 0],
    [2, 55, 0.24, 1],
    [3, 53, 0.21, 2],
  ],
  tenorSax: [
    [0, 48, 0.26, 1],
    [2, 46, 0.29, 2],
  ],
  baritoneSax: [[0, 36, 0.34, 1]],
  horn: [
    [2, 52, 0.35, 0],
    [1, 49, 0.29, 0],
    [0, 48, 0.3, 1],
    [3, 49, 0.28, 2],
  ],
  trumpet: [
    [0, 63, 0.26, 0],
    [2, 60, 0.21, 1],
    [1, 58, 0.23, 1],
    [2, 55, 0.21, 2],
  ],
  trombone: [
    [1, 48, 0.34, 0],
    [2, 45, 0.31, 1],
    [0, 43, 0.27, 2],
  ],
  bassTrombone: [[0, 40, 0.37, 1]],
  euphonium: [
    [3, 48, 0.31, 1],
    [1, 45, 0.3, 0],
  ],
  tuba: [
    [0, 29, 0.48, 0],
    [2, 32, 0.36, 1],
    [0, 36, 0.31, 2],
  ],
}
export const drumPitch = { bassDrum: 36, snare: 38, cymbal: 49, triangle: 81 }
const patterns = [[0], [0.5, 1.25, 1.5, 1.75], [0], [1]]
function register(m, low) {
  return low + ((m - low + 120) % 12)
}
export function arrange(material = phrases) {
  const notes = []
  material.forEach(([call, chord], bar) => {
    const phase = Math.floor(bar / 4),
      start = bar * 4
    call.forEach((m, j) => notes.push({ voice: 0, m, at: start + j, end: start + j + 1, v: 1 }))
    for (const { voice, name, part, instrument, section } of seats) {
      if (!voice) continue
      const add = (m, offset, duration, v) => {
        const at = start + 2 + offset
        notes.push({
          voice,
          m,
          at,
          detune: section === 4 || voice < 8 ? 0 : ((voice * 13) % 9) - 4,
          end: Math.min(at + duration, start + 3.99),
          section,
          v,
        })
      }
      if (section === 4) {
        if (part === 2 && bar % 4 !== 3 && bar !== 12) continue
        const strokes = part === 1 && phase < 2 ? [0.5, 1.5] : patterns[part]
        strokes.forEach((t, i) =>
          add(
            drumPitch[instrument],
            t,
            part === 1 ? 0.22 : 1.83,
            [0.86, 0.34, 0.4, 0.34][part] * (i % 2 ? 0.77 : 1),
          ),
        )
        continue
      }
      const parts = desks[name]
      const [tone, low, level, entry] = parts[part % parts.length]
      if (phase < entry || (part >= 5 && phase < 2)) continue
      const m = register(chord[tone], low)
      const gain = level * (0.85 + 0.06 * phase)
      const delay = ((voice * 7) % 13) * 0.002
      if (bar === 15 || name.includes('rombone') || name === 'horn' || name === 'tuba') {
        add(m, delay, 1.88, gain)
      } else if (['piccolo', 'flute', 'oboe', 'clarinet', 'trumpet'].includes(name)) {
        const pickup = (part % 3) * 0.25
        add(m, pickup + delay, 0.43, gain)
        add(register(chord[(tone + (bar % 2 ? 3 : 1)) % 4], low), 1 + delay, 0.8, gain * 0.85)
      } else {
        add(m, delay, 0.82, gain)
        add(m, 1.5 + delay, 0.38, gain * 0.82)
      }
    }
  })
  return notes.sort((a, b) => a.at - b.at || a.voice - b.voice)
}
export const tide = {
  title: '潮线 · 46 席',
  bpm: 88,
  beats: 64,
  interactive: true,
  band: true,
  notes: arrange(),
}
