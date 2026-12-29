import { scherzo } from './scherzo.js'
import { plans } from './desks.js'
import { byVoice } from './seating.js'
import { tide, arrange } from './band.js'
import { songs, positions, label } from '../../public/score.js'
export const banks = {
  bassoon: ['B', 37, 41, 45, 48, 55, 60, 63, 68, 69],
  flute: ['F', 69, 81, 93],
  oboe: ['O', 58, 70, 82],
  clarinet: ['C', 58, 70, 82],
  horn: ['H', 46, 57, 60],
  trumpet: ['P', 57, 70, 81],
  trombone: ['T', 41, 46, 50, 53, 60, 63, 65],
  tuba: ['U', 34, 46, 58],
  piccolo: ['I', 84],
  bassDrum: ['D', 36],
  snare: ['S', 38],
  cymbal: ['Y', 49],
  triangle: ['A', 81],
  // Isolated synthetic notes from scripts/synth-winds.py.
  bassClarinet: ['LC', 43, 48, 53],
  altoSax: ['SA', 55, 60, 65],
  tenorSax: ['ST', 48, 53, 58],
  baritoneSax: ['SB', 36, 41, 46],
  bassTrombone: ['BT', 40, 45, 50],
  euphonium: ['EU', 45, 50, 55, 59],
}
export const bankFor = byVoice.map((s) => s.instrument)
export const titles = ['巴松', '长笛', '双簧管', '单簧管', '圆号', '小号', '长号', '大号']
export const groups = ['独奏', '木管', '铜管', '全体']
export const scale = [0, 2, 4, 5, 7, 9, 11]
export function trialNote(voice, m) {
  const slide = bankFor[voice].toLowerCase().includes('trombone')
    ? (positions(m)[0] - 1) / 6
    : undefined
  // Keep blowing through a slide change within a single harmonic.
  return { voice, m, at: 0, slide, id: 'test' + (m + 6 * (slide ?? 0)) }
}
export function keyPitch(key, shift) {
  const i = 'ZXCVBNM'.indexOf(key.slice(3))
  if (/^Key[ZXCVBNM]$/.test(key)) return 36 + scale[i]
  if (/^Digit[1-7]$/.test(key)) return (shift ? 60 : 48) + scale[+key[5] - 1]
  return { KeyJ: 48, KeyK: 55, KeyL: 60 }[key] || 0
}
export function keyName(m) {
  if (!m) return '休'
  const i = scale.indexOf(m % 12)
  return m < 48 ? 'ZXCVBNM'[i] : (m >= 60 ? '⇧' : '') + (i + 1)
}
export { label }
// Original concert-pitch score. Each bar starts with the player's two-beat call.
const rows = [
  [[50, 57], [76, 74], [69, 65], [62, 64], [57], [65, 64], [53], [38, 45]],
  [[53, 52], [72, 76], [65, 67], [60, 62], [53], [69, 67], [53], [41]],
  [[48, 55], [79, 76], [72, 71], [64, 67], [55], [64, 62], [52], [36, 43]],
  [[45, 52], [76, 73], [69, 67], [61, 64], [57], [67, 64], [52], [33]],
  [[50, 53], [77, 81], [74, 69], [65, 64], [57], [62, 65], [53], [38, 45]],
  [[43, 50], [82, 79], [74, 70], [62, 65], [58], [67, 65], [53], [31]],
  [[45, 55], [76, 79], [73, 69], [67, 64], [57], [64, 61], [52], [33, 40]],
  [[50, 62], [77], [69], [62], [57], [65], [53], [38]],
]
export const ferry = {
  title: '末班渡船',
  bpm: 84,
  beats: 32,
  octet: true,
  interactive: true,
  band: false,
  notes: rows.flatMap((row, bar) =>
    row.flatMap((part, voice) =>
      part.map((m, i) => {
        const at = bar * 4 + (voice ? 2 : 0) + i
        return {
          at,
          end: at + (voice === 0 ? 1 : part.length === 1 ? 1.85 : i ? 0.93 : 0.78),
          m,
          voice,
          v: [1, 0.57, 0.53, 0.66, 0.65, 0.44, 0.55, 0.69][voice],
        }
      }),
    ),
  ),
}
export const repertoire = [
  ferry,
  ...songs.map((song) => ({
    ...song,
    octet: false,
    interactive: false,
    band: false,
    notes: song.parts.flatMap((part, i) =>
      part.filter((n) => n.m).map((n) => ({ ...n, voice: i ? 0 : 6 })),
    ),
  })),
  tide,
  scherzo,
]
for (const score of repertoire) markSlides(score)
export function markSlides(score) {
  const previous = new Map()
  for (const note of score.notes)
    if (byVoice[note.voice].name.toLowerCase().includes('trombone')) {
      const old = previous.get(note.voice) ?? 1
      const last = positions(note.m).reduce((a, b) =>
        Math.abs(b - old) < Math.abs(a - old) ? b : a,
      )
      previous.set(note.voice, last)
      note.slide = (last - 1) / 6
    }
}
// Each set of seven lit beacons becomes a four-bar subject. The replies
// reharmonize its second notes, preserving the player's actual octave choices.
export function nocturne(notes) {
  if (
    !Array.isArray(notes) ||
    notes.length !== 7 ||
    !notes.every((m) => Number.isInteger(m) && m >= 36 && m <= 71) ||
    !scale.every((pc) => notes.some((m) => m % 12 === pc))
  )
    return null
  const subject = [...notes, notes[0]]
  const reverse = subject.slice().reverse()
  const voices = [
    subject,
    reverse,
    subject.map((m) => (m < 48 ? m + 12 : m >= 60 ? m - 12 : m)),
    subject,
  ]
  const material = voices.flatMap((line, pass) =>
    [0, 2, 4, 6].map((i) => {
      const call = line.slice(i, i + 2)
      const degree = scale.indexOf(call[1] % 12)
      // Treat the call ending as the root, third or fifth. Finish on C add9.
      const root = (degree + [0, 5, 3, 0][pass]) % 7
      const chord =
        pass === 3 && i === 6 ? [0, 4, 7, 2] : [0, 2, 4, 6].map((n) => scale[(root + n) % 7])
      return [call, chord]
    }),
  )
  const score = {
    ...tide,
    title: '七盏航灯 · 你的夜曲',
    personal: true,
    bpm: 80,
    notes: arrange(material),
  }
  markSlides(score)
  return score
}
export function indexBars(score) {
  return Array.from({ length: Math.ceil(score.beats / 4) }, (_, i) =>
    score.notes.filter((n) => n.at < 4 * i + 4.6 && n.end > 4 * i),
  )
}
export function rehearsal(score, lineups = plans()) {
  return {
    score,
    lineups,
    plan: 0,
    nextPlan: 0,
    drumSounded: false,
    barsOfMusic: indexBars(score),
    beat: -4,
    tempo: score.bpm,
    bar: -1,
    choice: 3,
    answer: 0,
    sections: 0,
    cueAngle: 0,
    responders: [],
    held: 0,
    energy: 0,
    reply: 1,
    locked: false,
    answered: false,
    entries: 0,
    signals: 0,
    drumEntries: 0,
    drums: false,
    trade: null,
    duets: 0,
    bestDuet: 0,
    partners: false,
    right: 0,
    miss: 0,
    wrong: 0,
    over: 0,
    bars: [],
    voices: [],
    prepare: [],
    target: null,
  }
}
export function choose(r, choice) {
  r.choice = choice
  if (!choice) {
    r.answer = 0
    r.sections = 0
    r.cueAngle = 0
    r.responders = []
    r.drums = false
  }
}
export function perform(r, dt, pitch, visible = true, intensity = 1) {
  const { score, beat } = r,
    bar = Math.floor(beat / 4)
  if (bar !== r.bar) {
    Object.assign(r, {
      bar,
      answer: 0,
      sections: 0,
      cueAngle: 0,
      responders: [],
      held: 0,
      energy: 0,
      reply: 1,
      locked: false,
      answered: false,
      drums: false,
      drumSounded: false,
    })
  }
  const notes = r.barsOfMusic[Math.max(0, bar)] || []
  const target = notes.find((n) => !n.voice && n.at <= beat && beat < n.end)
  r.target = target
  if (beat >= 0) {
    const outcome = target
      ? !pitch
        ? 'miss'
        : Math.abs(target.m - pitch) <= 0.35
          ? 'right'
          : 'wrong'
      : pitch
        ? 'over'
        : null
    if (outcome) {
      r[outcome] += dt
      if (outcome !== 'right') r.bars[bar] = (r.bars[bar] || 0) + dt
    }
    if (score.interactive && !r.locked) {
      if (beat - bar * 4 >= 1.5) {
        r.locked = true
        r.plan = r.nextPlan
        r.answer = r.held >= 0.18 ? r.choice : 0
        if (r.answer) r.reply = Math.sqrt(r.energy / r.held)
        if (r.answer) {
          // One vote per desk, regardless of how many notes it plays. The
          // conductor looks towards the average bearing of responding players.
          let horizontal = 0,
            forward = 0
          for (const n of notes) {
            if (!n.voice || n.at >= 4 * (bar + 1) || r.responders[n.voice]) continue
            if (score.band && !r.lineups[r.plan][n.voice]) continue
            const { section, x, z } = byVoice[n.voice]
            if (section === 4 ? r.answer !== 3 || r.held < 0.8 : !(section & r.answer)) continue
            r.responders[n.voice] = true
            r.sections |= section
            const distance = Math.hypot(x, 6.2 - z)
            horizontal -= x / distance
            forward += (6.2 - z) / distance
          }
          r.cueAngle = Math.atan2(horizontal, forward)
          r.drums = !!(r.sections & 4)
          if (!r.sections) r.answer = 0
        }
      } else if (visible && outcome === 'right') {
        r.held += dt
        r.energy += intensity * intensity * dt
      }
    }
  }
  r.voices = []
  r.prepare = []
  for (const n of notes) {
    if (!n.voice || n.end <= beat || n.at - beat > (0.35 * r.tempo) / 60) continue
    if (score.interactive && !r.responders[n.voice]) continue
    if (n.at <= beat) r.voices[n.voice] = n
    else r.prepare[n.voice] = n
  }
  if (score.interactive && !r.answered && r.voices.some(Boolean)) {
    r.answered = true
    r.entries++
  }
  if (r.drums && !r.drumSounded && r.voices.some((n, i) => n && byVoice[i].section === 4)) {
    r.drumSounded = true
    r.drumEntries++
  }
  r.beat += (dt * r.tempo) / 60
}
export function root(voice, pitch) {
  const [prefix, ...roots] = banks[bankFor[voice]]
  const m = roots.reduce((a, b) => (Math.abs(a - pitch) <= Math.abs(b - pitch) ? a : b))
  if (Math.abs(m - pitch) > 6) throw Error('超出采样音域')
  return { file: './snd/' + prefix + m + '.mp3', m }
}
