import { zones, harmonics, positions, lane } from './score.js'
export const hz = 120,
  dt = 1 / hz
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export const near = (arr, x) => arr.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))
export const depth = (s) => (s.duck < 0 ? 0 : Math.min(1, s.duck / 0.16, (0.63 - s.duck) / 0.2))
export const reach = (p) => 1.21 + 0.189 * (p - 1)
export const center = 2.55,
  radius = 0.45
export function initial(adv = false, lead = 4, manual = false) {
  return {
    manual,
    tongueAt: -Infinity,
    waiting: false,
    tick: 0,
    beat: -lead,
    lead,
    adv,
    keys: [0, 1],
    pos: 1,
    speed: 0,
    pending: false,
    armed: false,
    stroke: false,
    clean: true,
    duck: -1,
    dodged: false,
    dry: true,
    shock: 0,
    heat: 0,
    peak: 0,
    anger: 0,
    crowd: 0,
    hit: 0,
    avoid: 0,
    safe: 0,
    perfect: 0,
    loss: 0,
    egg: 0,
    flight: 0,
    notes: [-1, -1],
    pitch: [0, 0],
    partial: 53,
    total: [0, 0],
    bad: [0, 0],
    cut: [0, 0],
    done: false,
  }
}
export function input(s, r, k) {
  if (s.done || !Number.isInteger(k)) return
  if (r && k === 3) {
    if (s.duck < 0 && s.shock <= 0) {
      s.duck = 0
      s.dry = true
      s.dodged = false
    }
  } else {
    s.keys[r] = clamp(k, 0, r ? 2 : s.adv ? 6 : 3)
    if (r) s.tongueAt = s.tick
  }
}
export function target(s, m) {
  if (s.adv) return s.keys[0] + 1
  const z = zones[s.keys[0]],
    valid = positions(m).filter((p) => z.includes(p))
  if (valid.length) return near(valid, s.pos)
  if (!m) return z[0]
  const error = (p) => Math.abs(near(harmonics, m + p - 1) - p + 1 - m)
  return z.reduce((a, b) => (error(b) < error(a) ? b : a))
}
function advanceSlide(s, p) {
  const delta = p - s.pos
  s.speed += clamp(delta * 100, -115 * dt, 115 * dt) // capped below by braking distance
  const limit = Math.min(16, Math.sqrt(230 * Math.abs(delta)))
  s.speed = clamp(s.speed, -limit, limit)
  if (Math.abs(delta) <= Math.abs(s.speed * dt) && delta * s.speed >= 0) {
    s.pos = p
    s.speed = 0
  } else s.pos = clamp(s.pos + s.speed * dt, 1, 7)
}
function finishDuck(s) {
  if (s.duck >= 0 && s.dodged && s.dry) s.perfect++
  s.duck = -1
  s.dodged = false
}
export function step(s, music) {
  if (s.done) return
  s.beat = (s.tick++ * music.bpm) / (60 * hz) - s.lead
  if (s.beat >= music.beats) {
    finishDuck(s)
    s.done = true
    s.pitch = [0, 0]
    return
  }
  const notes = music.parts.map((part, r) => {
    while (part[s.notes[r] + 1]?.at <= s.beat) s.notes[r]++
    return part[s.notes[r]]
  })
  const m = notes[0]?.m || 0,
    b = notes[1]?.m || 0,
    p = target(s, m)
  if (m) s.partial = near(harmonics, m + p - 1)
  if (s.duck >= 0 && (s.duck += dt) >= 0.63) finishDuck(s)
  s.shock = Math.max(0, s.shock - dt)
  s.heat = Math.max(0, s.heat - 0.048 * dt)
  if (s.pos <= 4.1 && s.shock <= 0) {
    s.armed = true
  }
  if (!s.stroke && s.armed && p > s.pos) {
    s.stroke = true
    s.clean = true
  }
  advanceSlide(s, p)
  // A moving bow crosses the upright silhouette. A lowered head clears the lower rail.
  const dx = center - reach(s.pos),
    dy = Math.max(0, depth(s) * 0.68 - 0.12)
  const contact = s.armed && s.speed > 1 && dx <= radius && s.beat >= 0
  if (contact) {
    s.armed = false
    if (dx * dx + dy * dy > radius * radius && depth(s) > 0.4) {
      s.avoid++
      s.dodged = true
    } else {
      s.hit++
      s.shock = 0.47
      s.heat = clamp(s.heat + 0.42)
      s.peak = Math.max(s.peak, s.heat)
    }
  }
  const t = m ? s.partial - s.pos + 1 : 0
  const bass = b ? (b % 12) + 36 + 12 * s.keys[1] : 0
  // Phrase accents can be prepared 230 ms early. Missing one mutes that note
  // until the performer articulates again, never the rest of the phrase.
  s.waiting =
    s.manual &&
    notes[1]?.tongue &&
    s.tongueAt / hz < ((notes[1].at + s.lead) * 60) / music.bpm - 0.23
  s.pitch = [
    t,
    !b || s.waiting
      ? 0
      : s.shock > 0.37
        ? bass + 7 + 4 * (s.shock - 0.37)
        : s.shock || s.duck >= 0
          ? 0
          : bass,
  ]
  let errors = 0
  for (let r = 0; r < 2; r++) {
    const n = notes[r]
    if (!n?.m) continue
    s.total[r] += dt
    if (Math.abs(s.pitch[r] - n.m) > 0.35) {
      errors++
      if (!s.pitch[r]) s.cut[r] += dt
      else s.bad[r] += dt
      if (!r) s.clean = false
      if (r && s.duck >= 0) s.dry = false
      if (r && s.shock) s.loss += dt
    }
  }
  if (contact && !s.dodged) s.pending = true
  if (s.speed <= 0) {
    if (s.pending && s.clean && s.speed === 0) s.safe++
    s.pending = false
    s.stroke = false
  }
  s.anger += (errors / 2 - s.anger) * dt * 1.65
  s.crowd += (s.anger - s.crowd) * dt * 0.68
  s.flight = Math.max(0, s.flight - dt)
  if (s.crowd > 0.49 && !s.flight) {
    s.egg++
    s.flight = 1.8
  }
}
export function accuracy(s, r) {
  return s.total[r] ? clamp(1 - (s.bad[r] + s.cut[r]) / s.total[r]) : 1
}
export function player(r, style = 1, random = Math.random) {
  let planned = -1,
    action = 0,
    key = 0,
    react = 0,
    seen = false
  return (s, music) => {
    const part = music.parts[r],
      now = s.tick * dt
    let i = Math.max(0, s.notes[r])
    const ahead = ((r ? 0.07 : 0.16) * music.bpm) / 60
    if (part[i + 1]?.at <= s.beat + ahead) i++
    const n = part[i]
    if (i !== planned) {
      planned = i
      action = ((n.at + s.lead) * 60) / music.bpm + (r ? -0.02 : 0.0) + random() * 0.075
      if (r) key = n.m ? Math.floor(n.m / 12) - 3 : s.keys[1]
      else {
        let aim = n.m ? n : part[i + 1]
        const opts = positions(aim?.m)
        const next = positions(part[i + 1]?.m)
        const long = opts.at(-1)
        const prank =
          style &&
          long >= 6 &&
          (opts.length === 1 || !n.m || random() < (next[0] <= 2 ? 0.28 : 0.58))
        const pos = prank ? long : opts[0] || 1
        key = lane(pos, s.adv)
        if (n.m && part[i - 1]?.m) action -= Math.min(0.16, Math.abs(s.pos - pos) * 0.032)
      }
    }
    if (now >= action && (s.keys[r] !== key || (r && s.manual && n.tongue))) {
      input(s, r, key)
      action = Infinity
    }
    if (!r) return
    if (s.pos <= 4.1 && s.speed <= 0) {
      seen = false
      react = 0
    }
    if (!seen && s.speed > 0 && s.keys[0] >= (s.adv ? 5 : 3)) {
      seen = true
      const rest = !part[i]?.m
      react = rest || random() < 0.56 ? now + 0.055 + random() * 0.09 : 0
    }
    if (react && now >= react && s.armed) {
      input(s, 1, 3)
      react = 0
    }
  }
}
