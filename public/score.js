const names = 'C C# D D# E F F# G G# A A# B'.split(' ')
export const label = (m) => (m ? names[m % 12] + (Math.floor(m / 12) - 1) : '休止')
export const zones = [[1], [2, 3], [4, 5], [6, 7]]
// Bb1 partials 2–6, 8, 9. Seventh partial deliberately excluded.
export const harmonics = [46, 53, 58, 62, 65, 70, 72]
export const positions = (m) => harmonics.map((h) => h - m + 1).filter((p) => p >= 1 && p <= 7)
export const lane = (p, adv) => (adv ? p - 1 : zones.findIndex((z) => z.includes(p)))
export const tracks = (m, role, adv) =>
  !m ? [] : role ? [Math.floor(m / 12) - 3] : [...new Set(positions(m).map((p) => lane(p, adv)))]
// Space separated notes, duration in quarter beats, optional dynamics after /.
export function song(title, bpm, t, b, id = title, difficulty = '自由') {
  const parts = [t, b].map((str, r) => {
    let at = 0,
      partRest = false
    return str
      .trim()
      .split(/\s+/)
      .map((token, i) => {
        const [name, length = '1', v] = token.split('/')
        const m = name === '-' ? 0 : 12 * (+name.slice(-1) + 1) + names.indexOf(name.slice(0, -1))
        if (m && ((!r && !positions(m).length) || (r && (m < 36 || m > 71)))) throw Error(token)
        const n = {
          i,
          m,
          at,
          tongue: !!(r && m && (at % 8 === 0 || partRest)),
          end: at + Number(length),
          v: Number(v || (at % 4 === 0 ? 1 : at % 2 === 0 ? 0.9 : 0.8)),
        }
        partRest = !m
        at = n.end
        return n
      })
  })
  const beats = parts[0].at(-1).end
  if (beats !== parts[1].at(-1).end) throw Error(title)
  return { title, bpm, parts, beats, id, difficulty }
}
const star = 'C4 C4 G4 G4 A4 A4 G4/2 F4 F4 E4 E4 D4 D4 C4/2'
const bridge = 'G3 G3/0.65 -/0.35 F3 F3 E3 E3 D3/2'
const ground = 'C3/1.65 -/1.35 A2 C3/2 G2/2'
export const songs = [
  song(
    '小星星',
    88,
    'E3/2 G3/1.4 -/0.6 F3/2 E3/2 D3/2 C4/2 G3/2 E3/2 ' +
      bridge +
      ' ' +
      bridge +
      ' C4 C4 G4 G4 A4 A4 G4/1.55 -/0.45 F4 F4 E4 E4 D4 D4 C4/2',
    star + ' ' + ground + ' C3/1.65 -/1.35 A2 C3/2 G2/2 E3/2 - G2 F2/2 E3/2 D3/2 C3/2 G2/2 C3/2',
    'star',
    '入门',
  ),
  song(
    '欢乐颂',
    102,
    'C4/2 G3/2 A3/2 G3/2 F3/2 E3/2 D3/2 G3/1.4 -/0.6 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/0.5 C4/1.25 -/0.75 G3/2 E3/2 G3/2 E3/2 G3/2 F3/2 E3/2 D3/1.4 -/0.6 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4/1.5 C4/0.5 C4/2',
    'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4/1.5 D4/0.5 D4/2 C3/2 - G2 E3/2 C3 G2 E3/2 G2 C3 G2/2 C3/2 D4 D4 E4 C4 D4 E4/0.5 F4/0.5 E4 C4 D4 E4/0.5 F4/0.5 E4 D4 C4 D4 G3/2 C3/2 - G2 E3/2 C3 G2 E3/2 G2 C3 G2/2 C3/2',
    'joy',
    '进阶',
  ),
  song(
    '两只老虎',
    108,
    'E3/2 G3/2 C4 D4 E4 C4 C4/2 E3/2 E3 F3 G3/1.5 -/0.5 A3/2 G3/2 G3/0.5 A3/0.5 G3/0.5 F3/0.5 E3 C4 E3 G3 C4/2 C4 G3 C4/2',
    'C4 D4 E4 C4 E3 G2 - E3 E4 F4 G4/2 C3/2 - G2 G4/0.5 A4/0.5 G4/0.5 F4/0.5 E4 C4 E3 F3 C3/2 C4 G3 C4/2 E3 G2 C3/2',
    'tigers',
    '挑战',
  ),
]
export const lesson = song(
  '后台试音',
  72,
  'F3/2 E3/2 D3/2 G3/2 - F3/3',
  'C3/2 C3/2 D2/2 G4/2 -/2 C4/2',
)
