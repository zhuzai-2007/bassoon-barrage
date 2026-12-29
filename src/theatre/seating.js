/** @type {[string, number][][]} */
const rows = [
  [
    ['piccolo', 1],
    ['flute', 2],
    ['oboe', 2],
    ['bassoon', 2],
    ['clarinet', 4],
  ],
  [
    ['clarinet', 6],
    ['bassClarinet', 2],
    ['altoSax', 3],
    ['tenorSax', 2],
    ['baritoneSax', 1],
  ],
  [
    ['horn', 4],
    ['trumpet', 4],
    ['trombone', 3],
  ],
  [
    ['bassTrombone', 1],
    ['euphonium', 2],
    ['tuba', 3],
  ],
  [['percussion', 4]],
]

const principals = ['bassoon', 'flute', 'oboe', 'clarinet', 'horn', 'trumpet', 'trombone', 'tuba']
const drums = ['bassDrum', 'snare', 'cymbal', 'triangle']
// The two rear decks share a back edge. Leave a full aisle to either lift.
export const risers = [
  { front: -2.2, half: 6.16 },
  { front: -4.36, half: 4.32 },
]
export const rise = 0.21
export const back = -6.94
export function stageHeight(x, z) {
  if (z < back || z > risers[0].front || Math.abs(x) > risers[0].half) return 0
  return z <= risers[1].front && Math.abs(x) <= risers[1].half ? 2 * rise : rise
}
const counts = new Map()
let next = principals.length
export const seats = rows.flatMap((row, j) =>
  row
    .flatMap(([name, n]) => Array(n).fill(name))
    .map((name, i, a) => {
      const part = counts.get(name) || 0
      counts.set(name, part + 1)
      const first = principals.indexOf(name)
      const voice = !part && first >= 0 ? first : next++
      const instrument = name === 'percussion' ? drums[part] : name
      const x = (i - (a.length - 1) / 2) * 1.45,
        z = [3.2, 1.1, -1.1, -3.3, -5.5][j]
      return {
        x,
        z,
        y: stageHeight(x, z),
        // Point the rails between the two staggered chairs ahead.
        bearing: name.toLowerCase().includes('trombone') ? 0 : Math.atan2(-x, 6.2 - z),
        name,
        voice,
        part,
        instrument,
        section: j < 2 ? 1 : j < 4 ? 2 : 4,
      }
    }),
)
export const byVoice = seats.slice().sort((a, b) => a.voice - b.voice)

// Concert pitch. An asterisk identifies a neighbouring timbre in this sample set.
const tests = {
  bassoon: ['巴松', 48],
  flute: ['长笛', 69],
  oboe: ['双簧管', 70],
  clarinet: ['单簧管', 70],
  horn: ['圆号', 57],
  trumpet: ['小号', 70],
  trombone: ['长号', 53],
  tuba: ['大号', 46],
  piccolo: ['短笛', 84],
  bassClarinet: ['低音单簧管 *', 46],
  altoSax: ['中音萨克斯 *', 60],
  tenorSax: ['次中音萨克斯 *', 55],
  baritoneSax: ['上低音萨克斯 *', 41],
  bassTrombone: ['低音长号 *', 41],
  euphonium: ['上低音号 *', 50],
  bassDrum: ['大鼓', 36],
  snare: ['小鼓', 38],
  cymbal: ['吊镲', 49],
  triangle: ['三角铁', 81],
}
export const auditions = new Map()
for (const s of byVoice) {
  if (!s.voice || (s.part && s.name !== 'percussion')) continue
  const [name, pitch] = tests[s.instrument]
  auditions.set(s.voice, { name, pitch })
}
// Three-bit valve masks for Bb trumpet, indexed by written pitch from F#3.
const valves = [
  7, 5, 6, 3, 1, 2, 0, 7, 5, 6, 3, 1, 2, 0, 6, 3, 1, 2, 0, 3, 1, 2, 0, 1, 2, 0, 6, 3, 1, 2, 0,
]
export const trumpetValves = (m) => valves[m + 2 - 54] ?? 0

export function deskName(s) {
  const name = tests[s.instrument][0].replace(' *', '')
  if (s.name === 'percussion') return name
  return name + (seats.some((p) => p.name === s.name && p.part) ? ' ' + (s.part + 1) : '')
}

// One playable F-side fingering per concert pitch. Skip the flat seventh
// partial. For each distance below the next open harmonic use a valve mask.
const openHorn = [41, 48, 53, 57, 60, 65, 67, 69, 72, 74, 76, 77]
const hornDrop = [0, 2, 1, 3, 6, 5, 7]
export function hornValves(m) {
  const pitch = Math.round(m)
  const open = openHorn.find((n) => n >= pitch)
  return hornDrop[open - pitch] ?? 0
}

// Concert pitches for a three-piston BBb tuba and Bb euphonium. As for
// horn, the seventh partial is deliberately avoided. No trigger or fourth valve.
const openLow = [34, 41, 46, 50, 53, 58, 60, 62, 65]
export function valveMask(instrument, m) {
  if (!m) return 0
  if (instrument === 'horn') return hornValves(m)
  if (instrument === 'trumpet') return trumpetValves(Math.round(m))
  if (instrument !== 'tuba' && instrument !== 'euphonium') return 0
  const pitch = Math.round(m) - (instrument === 'euphonium' ? 12 : 0)
  return hornDrop[openLow.find((n) => n >= pitch) - pitch] ?? 0
}
export function newValves(s) {
  return ['trumpet', 'horn', 'tuba', 'euphonium'].includes(s.instrument) ? [0, 0, 0] : null
}
export function strokeValves(keys, instrument, pitch, dt) {
  const mask = valveMask(instrument, pitch)
  for (let j = 0; j < 3; j++) {
    const target = (mask >> j) & 1
    keys[j] += Math.max(-dt * 19, Math.min(dt * 24, target - keys[j]))
  }
}
