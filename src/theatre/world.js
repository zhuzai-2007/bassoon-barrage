import { voiceFor } from './reeds.js'
import { perform, names } from './music.js'
const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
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
const seen = new Set()
export const seats = rows.flatMap((row, j) =>
  row
    .flatMap(([name, n]) => Array(n).fill(name))
    .map((name, i, a) => {
      const voice = seen.has(name) ? -1 : names.indexOf(name)
      seen.add(name)
      return { x: (i - (a.length - 1) / 2) * 1.45, z: [3.2, 1.1, -1.1, -3.3, -5.5][j], name, voice }
    }),
)
export const solo = seats.find((s) => s.voice === 0),
  brass = seats.find((s) => s.voice === 6)
export const deskX = (s) => s.x - (s === solo ? 0.52 : 0)
export const audience = Array.from({ length: 96 }, (_, i) => ({
  x: ((i % 16) - 7.5) * 0.75 + (i % 16 < 8 ? -0.5 : 0.5),
  y: Math.floor(i / 16) * 0.17,
  z: 9 + Math.floor(i / 16) * 0.95,
}))
export const floor = (z) => clamp(Math.floor((z - 8.525) / 0.95), 0, 5) * 0.17
const walls = [
  [-9.6, 9.6, -7.5, -7],
  [-8.6, -5.4, -12.15, -11.25],
  [4.7, 9.4, -14, -13.2],
  [-1.05, 1.05, 5.4, 6.9],
  [-12, -8.7, 6.3, 7.4],
  [8.7, 12, 6.3, 7.4],
  [-6.5, -0.52, 8.57, 14.11],
  [0.52, 6.5, 8.57, 14.11],
]
function open(x, z, home) {
  if (Math.abs(x) > 11 || z < -13.2 || z > 17.15) return false
  for (const [l, r, b, f] of walls)
    if (x > l - 0.27 && x < r + 0.27 && z > b - 0.27 && z < f + 0.27) return false
  for (const s of seats) {
    if (
      !(s === solo && home) &&
      Math.hypot(x - s.x, z - s.z) < (s.name === 'percussion' ? 0.69 : 0.59)
    )
      return false
    if (s.name !== 'percussion' && Math.hypot(x - deskX(s), z - s.z - 0.66) < 0.39) return false
  }
  return true
}
export function blocked(p, q) {
  const t = (-7.25 - p.z) / (q.z - p.z)
  return t > 0 && t < 1 && Math.abs(p.x + t * (q.x - p.x)) < 9.6
}
export const dt = 1 / 120
export function theatre() {
  return {
    time: 0,
    x: solo.x,
    z: solo.z,
    y: 0,
    home: true,
    sit: false,
    stand: 0,
    yaw: 0,
    duck: 0,
    stride: 0,
    walk: false,
    slide: 0,
    rest: 0,
    shock: 0,
    hits: 0,
    elbows: 0,
    touch: [false, false],
    careful: 0,
    beat: 0,
    signal: 0,
    voices: [],
    lifts: Array(8).fill(0),
    wait: Array(8).fill(0),
    people: audience.map(() => ({ hit: '', quality: 0, heard: 0, attention: 0, reaction: 0 })),
    message: '',
    until: 0,
  }
}
function say(w, s) {
  w.message = s
  w.until = w.time + 4
}
export function interact(w) {
  if (w.z < 7.5) {
    if (Math.hypot(brass.x - w.x, brass.z - w.z) > 2.4 || blocked(w, brass))
      return say(w, '靠近长号手，再商量留出空间。')
    w.careful = w.time + 25
    return say(w, '长号手　「我会收着点。你也看着我的右肘。」')
  }
  let closest = -1,
    d = 1.36
  audience.forEach((p, i) => {
    const r = Math.hypot(w.x - p.x, w.z - p.z)
    if (r < d && w.z < p.z + 0.35) {
      closest = i
      d = r
    }
  })
  if (closest < 0) return say(w, '靠近观众的前方或侧面。')
  const a = w.people[closest]
  a.attention = w.time + 3
  const line =
    a.hit === 'elbow'
      ? '长号手的右肘也有独奏？'
      : a.hit
        ? '刚才那一下，我跟着你一起低头了。'
        : a.heard > 0.2
          ? a.quality / a.heard > 0.65
            ? '巴松的音高很稳，我听得很清楚。'
            : '巴松有几个音还可以再对一遍。'
          : [
              '您给巴松也买了一张票吗？',
              '我想听听木管怎么接您的下一句。',
              '这里能看清指挥的左手。',
            ][closest % 3]
  say(w, 1 + Math.floor(closest / 16) + ' 排 ' + (1 + (closest % 16)) + ' 座　「' + line + '」')
}
export function head(w) {
  const a = w.duck,
    c = Math.cos(w.yaw),
    s = Math.sin(w.yaw)
  return [
    w.x + (0.55 * c + 0.24 * s) * a,
    w.y + 1.866 + 0.53 * w.stand - 0.68 * a,
    w.z + (0.24 * c - 0.55 * s) * a,
  ]
}
export function arm(slide) {
  const x = 0.542 + 1.134 * slide
  return [
    brass.x - 0.38,
    0.78 + (1.011 + 0.661) / 2 - Math.max(0.04, 0.345 - 0.18 * x),
    brass.z + (x - 0.22) * 0.46 - 0.1,
  ]
}
function distances(w) {
  const [x, y, z] = head(w),
    e = arm(w.slide)
  return [
    Math.hypot(
      x - brass.x + 0.215,
      y - 1.791,
      z - clamp(z, brass.z + 0.507, brass.z + 1.608 + 1.134 * w.slide),
    ) - 0.38,
    Math.hypot(x - e[0], y - e[1], z - e[2]) - 0.45,
  ]
}
const approach = (v, t, rate) => v + clamp(t - v, -rate * dt, rate * dt)
export function step(w, input, r = null) {
  const before = distances(w)
  w.time += dt
  let { x = 0, z = 0 } = input
  if (input.sit && Math.hypot(w.x - solo.x, w.z - solo.z) < 1.05) w.sit = true
  if (x || z) {
    w.sit = false
    w.stand = approach(w.stand, 1, 2.4)
  }
  if (w.sit) {
    w.home = true
    x = solo.x - w.x
    z = solo.z - w.z
    if (Math.hypot(x, z) < 0.025) {
      w.x = solo.x
      w.z = solo.z
      x = z = 0
      w.yaw = 0
      w.stand = approach(w.stand, 0, 2.4)
    }
  }
  const len = Math.hypot(x, z)
  w.walk = false
  if (len && w.stand > 0.9) {
    const delta = Math.atan2(x, z) - 1 - w.yaw
    w.yaw += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.067, 0.067)
    const dx = (x / len) * dt * 2.4,
      dz = (z / len) * dt * 2.4
    if (open(w.x + dx, w.z, w.home)) {
      w.x += dx
      w.walk = !!dx
    }
    if (open(w.x, w.z + dz, w.home)) {
      w.z += dz
      w.walk ||= !!dz
    }
    if (w.walk) w.stride += dt * 9.6
    if (Math.hypot(w.x - solo.x, w.z - solo.z) > 1) w.home = false
    w.y = approach(w.y, floor(w.z), 1.4)
  }
  w.y = approach(w.y, floor(w.z), 0.8)
  w.duck = approach(w.duck, input.duck ? 1 : 0, input.duck ? 7 : 5)
  const near =
    Math.abs(w.x - brass.x + 0.215) < (w.careful > w.time ? 1.55 : 0.49) &&
    w.z > brass.z &&
    w.z < brass.z + 3.2
  const target = r
    ? (r.voices[6]?.slide ?? r.prepare[6]?.slide ?? (r.beat < 0 ? 0 : w.slide))
    : near
      ? 0
      : 0.46 + 0.44 * Math.sin(w.time * 1.6)
  w.slide = approach(w.slide, target, 0.8)
  w.shock = Math.max(0, w.shock - dt)
  const after = distances(w)
  for (let i = 0; i < 2; i++) {
    if (after[i] <= 0 && !w.touch[i]) {
      const impact = (before[i] - after[i]) / dt > 0.6
      if (i) w.elbows++
      else w.hits++
      if (impact) w.shock = 0.45
      say(w, (i ? '右肘' : '滑管') + (impact ? '撞到了巴松手，吹奏中断。' : '轻轻擦过。'))
      audience.forEach((p, j) => {
        if (p.z > w.z && Math.abs(p.x - w.x) < 5 * (p.z - w.z) && !blocked(w, p)) {
          w.people[j].hit = i ? 'elbow' : 'rail'
          w.people[j].reaction = w.time + 1.4
        }
      })
    }
    w.touch[i] = after[i] <= 0
  }
  const voice = w.duck < 0.1 && !w.shock ? voiceFor(input.pitch, input.id, input.setup) : null
  const pitch = voice?.m || 0
  if (r) perform(r, dt, pitch, !blocked(w, { x: 0, z: 6.2 }))
  w.beat = r ? r.beat + 4 : w.beat + dt * 1.6
  w.signal = r?.answer || 0
  w.voices = r ? [...r.voices] : []
  if (!r && input.test) w.voices[input.test.voice] = input.test
  w.voices[0] = voice
  if (w.voices[6]?.slide != null) {
    const n = w.voices[6]
    w.voices[6] = { ...n, m: n.m + 6 * (n.slide - w.slide) }
  }
  for (let i = 1; i < 8; i++) {
    if (w.voices[i] || r?.prepare[i]) w.wait[i] = w.time + 0.4
    w.lifts[i] = approach(w.lifts[i], w.time < w.wait[i] ? 1 : 0, 4)
    if (i !== 6 && w.lifts[i] < 0.99) w.voices[i] = null
  }
  if (pitch && r?.target)
    audience.forEach((p, i) => {
      const distance = Math.hypot(w.x - p.x, w.z - p.z),
        a = w.people[i]
      if (distance < 19 + (i % 9) && !blocked(w, p)) {
        a.heard += dt
        if (Math.abs(pitch - r.target.m) <= 0.35) {
          a.quality += dt
          a.reaction = w.time + 1.2
        }
      }
    })
}
