import { logSignals, finalSolo } from './return.js'
import { followExchange } from './exchange.js'
import { keyMotion, newKeys } from './woodwind.js'
import { faceStage, ride, atLift, onDeck, travelLift, deckHeight } from './gallery.js'
import { observeWishes } from './dedications.js'
import { overWater, sail, beacons } from './voyage.js'
import { inviteSoloist, followTempo } from './conducting.js'
import { lights, cueLights } from './lighting.js'
import { hearBand } from './balance.js'
import {
  stations,
  clearance,
  answer,
  distance,
  practiceTones,
  tuningInput,
  measure,
} from './tuning.js'
import { phrase, technique, moveKeys } from './technique.js'
import { hosts, observe, restoreTickets } from './requests.js'
import { listener, feedback, curtain, notice } from './listeners.js'
import { voiceFor } from './reeds.js'
import { perform } from './music.js'
const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
import { seats, byVoice, newValves, strokeValves, stageHeight } from './seating.js'
export { seats }
export const solo = seats.find((s) => s.voice === 0),
  brass = seats.find((s) => s.voice === 6)
export const second = seats.find((s) => s.name === 'bassoon' && s.part)
// Pull-up stool in the gap between the trumpet and trombone desks.
export const stool = { x: brass.x - 0.68, z: brass.z + 0.71, drop: 0.17 }
export const atStool = (w) =>
  Math.hypot(w.x - stool.x, w.z - stool.z) < 0.96 && w.z > stool.z - 0.12
export const deskX = (s) => s.x - (s === solo ? 0.52 : 0)
export const audience = Array.from({ length: 96 }, (_, i) => ({
  x: ((i % 16) - 7.5) * 0.75 + (i % 16 < 8 ? -0.5 : 0.5),
  y: Math.floor(i / 16) * 0.17,
  z: 9 + Math.floor(i / 16) * 0.95,
}))
export const floor = (z, x = 0) =>
  z < 0 ? stageHeight(x, z) : clamp(Math.floor((z - 8.525) / 0.95), 0, 5) * 0.17
const walls = [
  [-12, -1.75, 17.8, 18.2],
  [1.75, 12, 17.8, 18.2],
  ...hosts.flatMap(({ x, z }) => [
    [x - 1.54, x + 1.54, z - 1.02, z - 0.44],
    [x - 0.39, x + 0.39, z - 0.39, z + 0.39],
  ]),
  [-9.6, 9.6, -7.5, -7],
  [-8.6, -5.4, -12.15, -11.25],
  [4.7, 9.4, -14, -13.2],
  [-1.05, 1.05, 5.4, 6.9],
  [-12, -8.7, 6.3, 7.4],
  [8.7, 12, 6.3, 7.4],
  [-6.5, -0.52, 8.57, 14.11],
  [0.52, 6.5, 8.57, 14.11],
]
function open(x, z, home, sharing, tuning) {
  if (tuning && stations.some((s) => distance({ x, z }, s) < clearance)) return false
  if (!sharing && Math.hypot(x - stool.x, z - stool.z) < 0.43) return false
  if (Math.abs(x) > 11 || z < -13.2 || overWater(x, z)) return false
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
  const door = (18 - p.z) / (q.z - p.z)
  if (door > 0 && door < 1 && Math.abs(p.x + door * (q.x - p.x)) > 1.75) return true
  const t = (-7.25 - p.z) / (q.z - p.z)
  return t > 0 && t < 1 && Math.abs(p.x + t * (q.x - p.x)) < 9.6
}
export const dt = 1 / 120
export function theatre() {
  return {
    lights: lights(),
    gallery: 0,
    lookout: false,
    elevator: null,
    voyage: null,
    lamps: 0,
    motif: [],
    premiere: null,
    absorb: false,
    drape: 0,
    festival: -10,
    finale: null,
    tuning: null,
    listen: null,
    scope: false,
    secondKeys: Array(10).fill(0),
    breath: technique(),
    tickets: restoreTickets(null),
    time: 0,
    x: solo.x,
    z: solo.z,
    y: 0,
    home: true,
    sit: false,
    sharing: false,
    partner: false,
    tuck: 0,
    warn: false,
    unsafeRise: false,
    stand: 0,
    yaw: 0,
    duck: 0,
    stride: 0,
    walk: false,
    slide: 0,
    slides: Array(seats.length).fill(0),
    strikes: Array(seats.length).fill(-1),
    pickup: Array(seats.length).fill(Infinity),
    strikeSide: Array(seats.length).fill(0),
    rest: 0,
    shock: 0,
    hits: 0,
    elbows: 0,
    touch: [false, false],
    careful: 0,
    beat: 0,
    signal: 0,
    cueAngle: 0,
    invite: 0,
    leadYaw: 0,
    leadPitch: 0,
    gesture: 1,
    applause: 0,
    voices: [],
    woodKeys: byVoice.map(newKeys),
    valves: byVoice.map(newValves),
    lifts: Array(seats.length).fill(0),
    wait: Array(seats.length).fill(0),
    signatures: 0,
    people: audience.map((_, i) => listener(i)),
    message: '',
    until: 0,
  }
}
function say(w, s) {
  w.message = s
  w.until = w.time + 4
}
export function interact(w) {
  if (w.elevator || ride(w)) return
  if (w.gallery) return say(w, '按 W 沿栏杆返回绿灯处，F 下楼。')
  if (atLift(w) && w.tuning) return say(w, '先按 9 结束校音。')
  if (w.z > 15) return say(w, '前厅 · 排练结束后，靠近柜台按 F 交谈。')
  if (w.z < 7.5) {
    if (Math.hypot(brass.x - w.x, brass.z - w.z) > 2.4 || blocked(w, brass))
      return say(w, '靠近长号手，再商量留出空间。')
    w.careful = w.time + 25
    return say(
      w,
      w.elbows
        ? '长号手　「对不起，第七把位没给你留座。我把肘收回来。」'
        : '长号手　「我把右肘收好。咱俩先合一段。」',
    )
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
  say(w, 1 + Math.floor(closest / 16) + ' 排 ' + (1 + (closest % 16)) + ' 座　' + feedback(a))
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
export function elbowLocal(slide, tuck = 0) {
  const x = 0.542 + 1.134 * slide
  return [
    (x - 0.22) * 0.46 - 0.1,
    (1.011 + 0.661) / 2 - Math.max(0.04, 0.345 - 0.18 * x) - 0.055 * tuck,
    0.38 - 0.145 * tuck,
  ]
}
export function arm(slide, tuck = 0) {
  const [x, y, z] = elbowLocal(slide, tuck)
  return [brass.x - z, 0.78 + y, brass.z + x]
}
export function contactPoints(w, slide = w.slide) {
  const h = head(w)
  return [
    h,
    [brass.x - 0.215, 1.791, clamp(h[2], brass.z + 0.507, brass.z + 1.608 + 1.134 * slide)],
    arm(slide, w.tuck),
  ]
}
export function distances(w, slide = w.slide) {
  const [h, rail, elbow] = contactPoints(w, slide)
  const gap = (p) => Math.hypot(h[0] - p[0], h[1] - p[1], h[2] - p[2])
  return [gap(rail) - 0.38, gap(elbow) - 0.45]
}
const approach = (v, t, rate) => v + clamp(t - v, -rate * dt, rate * dt)
export function step(w, input, r = null) {
  const before = distances(w)
  w.time += dt
  w.drape = approach(w.drape, w.absorb ? 1 : 0, 0.56)
  let { x = 0, z = 0 } = input
  if (w.voyage || w.elevator) x = z = 0
  if (input.sit && Math.hypot(w.x - solo.x, w.z - solo.z) < 1.05) w.sit = true
  if (input.sit && atStool(w)) {
    w.sharing = true
    w.sit = true
  }
  if (x || z) {
    w.sit = false
    w.stand = approach(w.stand, 1, 2.4)
  }
  if (w.sit) {
    const seat = w.sharing ? stool : solo
    w.home = !w.sharing
    x = seat.x - w.x
    z = seat.z - w.z
    if (Math.hypot(x, z) < 0.025) {
      w.x = seat.x
      w.z = seat.z
      x = z = 0
      w.yaw = w.sharing ? -1.22 : 0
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
    if (w.gallery ? onDeck(w.x + dx, w.z) : open(w.x + dx, w.z, w.home, w.sharing, w.tuning)) {
      w.x += dx
      w.walk = !!dx
    }
    if (w.gallery ? onDeck(w.x, w.z + dz) : open(w.x, w.z + dz, w.home, w.sharing, w.tuning)) {
      w.z += dz
      w.walk ||= !!dz
    }
    if (w.walk) w.stride += dt * 9.6
    if (Math.hypot(w.x - solo.x, w.z - solo.z) > 1) w.home = false
    if (!w.sit && w.sharing && Math.hypot(w.x - stool.x, w.z - stool.z) > 0.47) w.sharing = false
    if (!w.gallery) w.y = approach(w.y, floor(w.z, w.x), 1.4)
  }
  if (w.elevator) travelLift(w, dt)
  else if (w.gallery) w.y = deckHeight
  else w.y = approach(w.y, floor(w.z, w.x) - (w.sharing ? stool.drop * (1 - w.stand) : 0), 0.8)
  if (w.elevator || (w.gallery && !w.walk)) faceStage(w, dt)
  sail(w, dt)
  w.tuck = approach(w.tuck, (w.partner && w.sharing) || w.time < w.careful ? 1 : 0, 4)
  w.duck = approach(w.duck, input.duck ? 1 : 0, input.duck ? 7 : 5)
  const near =
    Math.abs(w.x - brass.x + 0.215) < (w.careful > w.time ? 1.55 : 0.49) &&
    w.z > brass.z &&
    w.z < brass.z + 3.2
  const testSlide = !r && !w.tuning && input.test?.voice === 6 ? input.test.slide : undefined
  const target =
    testSlide ??
    (r
      ? (r.voices[6]?.slide ?? r.prepare[6]?.slide ?? (r.beat < 0 ? 0 : w.slide))
      : near
        ? 0
        : 0.46 + 0.44 * Math.sin(w.time * 1.6))
  const previous = w.slide
  w.slide = approach(w.slide, target, r || testSlide != null ? 1.7 : 0.8)
  w.shock = Math.max(0, w.shock - dt)
  const after = distances(w)
  // Extrapolate current motion only. Never inspect a future note for a warning.
  const speed = (w.slide - previous) / dt
  w.warn =
    speed > 0 &&
    !w.touch[1] &&
    distances(w.duck ? { ...w, duck: 0 } : w, Math.min(1, w.slide + 0.28 * speed))[1] <= 0
  w.unsafeRise = w.duck > 0 && w.sharing && distances({ ...w, duck: 0 })[1] <= 0
  for (let i = 0; i < 2; i++) {
    if (after[i] <= 0 && !w.touch[i]) {
      const impact = (before[i] - after[i]) / dt > 0.6
      if (i) w.elbows++
      else w.hits++
      if (impact) w.shock = 0.45
      say(
        w,
        (i ? '右肘' : '滑管') +
          (impact ? '撞到了巴松手，吹奏中断。' : '轻轻擦过。') +
          '　按 ` 回看',
      )
      audience.forEach((p, j) => {
        if (p.z > w.z && Math.abs(p.x - w.x) < 5 * (p.z - w.z) && !blocked(w, p)) {
          w.people[j].hit = i ? 'elbow' : 'rail'
          w.people[j].reconciled = false
          w.people[j].witnessed = w.time + 0.09 + 0.035 * (j % 6) + 0.012 * (p.z - w.z)
          w.people[j].reaction = 0
        }
      })
    }
    w.touch[i] = after[i] <= 0
  }
  if (r) w.tuning = null
  tuningInput(w, input, dt)
  const voice = phrase(
    w.breath,
    w.duck < 0.1 && !w.shock ? voiceFor(input.pitch, input.id, input.setup) : null,
    input,
    dt,
  )
  if (voice && w.tuning) {
    voice.note = input.pitch
    voice.m += w.tuning.trim / 100
    voice.cents += w.tuning.trim
  }
  const pitch = voice?.m || 0
  if (r && !r.listening) {
    r.listening = true
    w.applause = 0
    for (const a of w.people)
      Object.assign(a, {
        callBar: -1,
        lastReply: -1,
        replies: a.signed ? 2 : 0,
        quality: 0,
        heard: 0,
        best: null,
        exposure: 0,
        clap: -1,
        rise: 0,
        stood: false,
        applauded: false,
      })
  }
  const visible = !!r && !blocked(w, { x: 0, z: 6.2 })
  inviteSoloist(w, r, visible, dt)
  if (r) {
    followTempo(r, input, visible, dt)
    const beat = r.beat
    perform(r, dt, pitch, visible, voice?.v)
    logSignals(r, pitch, dt)
    if (r.trade) {
      const line = followExchange(w, r, pitch, dt, beat)
      if (line) say(w, line)
    }
  }
  if (r && !r.score.practice && r.beat >= r.score.beats && r.right > 0) w.applause = w.time + 3.4
  if (r && r.beat < 0) w.applause = 0
  w.beat = r ? r.beat + 4 : w.beat + dt * 1.6
  w.signal = r?.sections || 0
  w.cueAngle = r?.cueAngle || 0
  w.gesture = approach(w.gesture, r?.answer ? r.reply : 1, 2.5)
  const oldVoices = w.voices
  w.voices = r ? [...r.voices] : []
  if (r || w.tuning || w.voyage) w.finale = null
  else finalSolo(w, second.voice)
  practiceTones(w)
  if (!r && !w.tuning && input.test) w.voices[input.test.voice] = input.test
  w.voices[0] = voice
  beacons(w, dt)
  answer(w, dt)
  for (let i = 1; i < seats.length; i++) {
    const n = w.voices[i]
    if (w.valves[i]) strokeValves(w.valves[i], byVoice[i].instrument, n?.m ?? r?.prepare[i]?.m, dt)
    if (w.woodKeys[i]) keyMotion(w.woodKeys[i], byVoice[i].instrument, n?.m ?? r?.prepare[i]?.m, dt)
    const target = n?.slide ?? r?.prepare[i]?.slide
    if (i === 6) w.slides[i] = w.slide
    else if (target != null) w.slides[i] = approach(w.slides[i], target, 1.7)
    if (n?.slide != null) w.voices[i] = { ...n, m: n.m + 6 * (n.slide - w.slides[i]) }
    if (byVoice[i].section === 4) {
      w.pickup[i] = r?.prepare[i]
        ? Math.max(0, ((r.prepare[i].at - r.beat) * 60) / r.tempo)
        : Infinity
      if (n && n.at !== oldVoices[i]?.at) {
        w.strikes[i] = w.time
        w.strikeSide[i] = 1 - w.strikeSide[i]
      }
      w.lifts[i] = approach(w.lifts[i], r?.prepare[i] ? 1 : 0, 6)
      continue
    }
    if (w.voices[i] || r?.prepare[i]) w.wait[i] = w.time + 0.4
    w.lifts[i] = approach(w.lifts[i], w.time < w.wait[i] ? 1 : 0, 4)
    if (i !== 6 && w.lifts[i] < 0.99) w.voices[i] = null
  }
  notice(w, audience, byVoice, dt)
  cueLights(w, r, dt)
  moveKeys(w.secondKeys, w.voices[second.voice]?.m, dt)
  if (r) {
    hearBand(w, r, audience, dt)
    observe(w, r)
    observeWishes(w, r, dt)
  } else measure(w, dt)
  if (r?.target)
    audience.forEach((p, i) => {
      const distance = Math.hypot(w.x - p.x, w.z - p.z, w.gallery || w.elevator ? w.y : 0),
        a = w.people[i]
      if (distance < 19 + (i % 9) && !blocked(w, p)) {
        a.exposure += dt
        if (!pitch) return
        a.heard += dt
        if (Math.abs(pitch - r.target.m) <= 0.35) {
          a.quality += dt
          a.reaction = w.time + 1.2
        }
      }
    })
  if (w.applause) {
    curtain(w.people, w.time - w.applause + 3.4, dt)
    if (w.time >= w.applause) w.applause = 0
  }
}
