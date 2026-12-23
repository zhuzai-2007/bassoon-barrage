import { zones, harmonics, positions, lane } from './score.js'
export const hz = 120,
  dt = 1 / hz
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
export const near = (arr, x) => arr.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))
export const depth = (s) => Math.max(0, s.duck)
export const duckDown = 3,
  duckUp = 4,
  drainKey = 7,
  drainUp = 8
// Tone loss is separate from pitch. Only a flooded instrument cuts the note.
export const warningLevel = 0.7,
  recoveryLevel = 0.64,
  capacitySeconds = 26,
  drainRate = 2.65
export const dodgeWindow = 0.48
export const preparation = 52 // shoulder draws back before the fast outward stroke
export const preparing = (s) => s.windup / preparation
export const dodgeNow = (s) => s.eta > 0 && s.eta <= dodgeWindow
export const clearToRise = (s) =>
  !s.eta && (blocked(s) || reach(s.pos) < center - radius || s.drain)

export const wetness = (s) =>
  s.water < warningLevel ? 0 : 0.45 + 0.55 * clamp((s.water - warningLevel) / (1 - warningLevel))
export const waterPenalty = (s) =>
  s.total[0] ? Math.min(0.04, (s.wetSeconds * 0.15) / s.total[0]) : 0
export const ensemble = (s) => clamp((accuracy(s, 0) + accuracy(s, 1)) / 2 - waterPenalty(s))
export const drainAngle = (pos) => Math.asin(0.64 / reach(pos))
export const blocked = (s) =>
  !s.tilt && !s.drain && s.speed === 0 && center - reach(s.pos) <= radius
export const canReach = (m) => positions(m).some((p) => reach(p) >= center - radius)
function condensation(s, blowing) {
  s.tilt = clamp(s.tilt + (s.drain ? dt / 0.07 : -dt / 0.09))
  if (!s.tilt) s.flow = false
  if (s.spray.length) s.spray = s.spray.filter((drop) => s.tick - drop.tick < hz * 0.33)
  if (blowing && !s.flooded) {
    s.water = clamp(s.water + dt / capacitySeconds)
    if (s.water >= 1 - 1e-9) {
      s.water = 1
      s.flooded = true
      s.floods++
    }
    s.wetSeconds += dt * wetness(s)
  }
  if (!s.drain || s.tilt < 1 || s.water <= 0) return
  if (!s.flow) {
    s.flow = true
    s.drains++
    if (s.beat >= 0) s.onstageDrains++
    s.nextDrop = s.tick
  }
  if (s.tick >= s.nextDrop) {
    s.spray.push({ tick: s.tick, pos: s.pos })
    s.nextDrop = s.tick + 9
    s.drops++
  }
  s.water = clamp(s.water - dt * drainRate)
  if (s.flooded && s.water <= recoveryLevel) {
    s.flooded = false
    s.restored = 1.25
  }
}
// Forward-integrate only the current stroke. Never look at future notes or NPC decisions.
function impactTime(s) {
  if (!s.armed || s.speed <= 0 || s.drain || s.tilt || reach(s.pos) >= center - radius) return 0

  const probe = { pos: s.pos, speed: s.speed, launch: s.launch, armed: true, windup: s.windup }
  for (let i = 1; i <= hz; i++) {
    advanceSlide(probe, s.aim)
    if (probe.speed <= 0) return 0
    if (reach(probe.pos) >= center - radius) return probe.speed > 1 ? i * dt : 0
  }
  return 0
}
export const threat = (s) => s.eta
export function curtain(s) {
  if (s.hit >= 6 || (s.hit >= 3 && (s.stuns || s.peak >= 0.95))) return 'fight'
  return s.hit >= 2 ? 'snub' : 'friends'
}
// One draw per event, made by the owner of the simulation before the count-in.
export function opening(s, m, random = Math.random) {
  s.breath = random() < 0.5
  if (random() < 0.1)
    s.throwTick = Math.round(((s.lead + 4 * Math.floor(m.beats / 8)) * 60 * hz) / m.bpm)
}
export const batonTime = (s) => (s.throwTick ? (s.tick - s.throwTick) / hz : -1)
export function finale(s, seconds = 0) {
  const seats = [0, 1].filter((r) => accuracy(s, r) >= 0.9)
  const start = 1.6 + seats.length * 2.45
  const index = Math.floor((seconds - 1.6) / 2.45)
  const seat = seats[index] ?? -1
  const laughing = seats.includes(0) && s.hit >= 3
  const ending = curtain(s)
  return {
    seat,
    grand: seat >= 0 && accuracy(s, seat) >= 0.95,
    laughing,
    ending,
    solo: seat < 0 ? 0 : seconds - 1.6 - index * 2.45,
    duet: Math.max(0, seconds - start),
    duration: start + (ending === 'fight' ? 3.3 : 2.65),
  }
}
const unit = 0.189
export const reach = (p) => 1.21 + unit * (p - 1)
export const center = 2.55,
  radius = 0.45
const contactPosition = 1 + (center - radius - reach(1)) / unit
export function initial(adv = false, lead = 4, manual = false) {
  return {
    breath: false,
    throwTick: 0,
    attacks: 0,
    dips: 0,
    scolds: 0,
    maxWater: 0,
    hotRun: 0,
    hotBest: 0,
    lastBreath: 0,
    floods: 0,
    resumed: false,
    soloRun: 0,
    soloBest: 0,
    failRun: 0,
    failBest: 0,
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
    held: false,
    drain: false,
    tilt: 0,
    water: 0,
    flooded: false,
    restored: 0,
    windup: 0,
    eta: 0,
    evaded: 0,
    allClear: 0,
    wetSeconds: 0,
    spray: [],
    nextDrop: 0,
    drops: 0,
    flow: false,
    drains: 0,
    aim: 1,
    launch: 1,
    recent: [],
    aside: 0,
    touching: false,
    bump: 0,
    bumps: 0,
    brushed: false,
    duckTime: 0,
    dodgeActions: 0,
    peakAnger: 0,
    onstageDrains: 0,
    closeCalls: 0,
    duckStart: -Infinity,
    dizzy: 0,
    stuns: 0,
    proud: 0,
    smug: 0,
    glare: 0,
    scold: 0,

    dodged: 0,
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
    miss: false,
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
  if (r && (k === duckDown || k === duckUp)) {
    s.held = k === duckDown
    return
  }
  if (!r && (k === drainKey || k === drainUp)) {
    s.drain = k === drainKey
    if (s.drain) {
      s.speed = 0
      if (s.pos > 5) s.armed = false
      s.pending = s.stroke = false
    }
    return
  }
  s.keys[r] = clamp(k, 0, r ? 2 : s.adv ? 6 : 3)
  if (r) s.tongueAt = s.tick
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
  // A small outward movement as the player draws back their shoulder.
  if (s.windup > 0) {
    s.windup--
    s.speed = 0.18
    s.pos += dt * s.speed
    return
  }
  const delta = p - s.pos
  const acceleration = p <= 5 ? 165 : 115
  s.speed += clamp(delta * 100, -acceleration * dt, acceleration * dt) // capped below by braking distance
  // Keep the musical mid-range agile. The right arm slows near full extension.
  const cap =
    s.armed && p >= 6 && s.pos >= 4
      ? clamp(
          (contactPosition - Math.max(4, s.launch)) /
            (s.launch < 2 ? 0.218 : s.launch > 4 ? 0.256 : 0.235),
          2.6,
          13,
        )
      : p <= 5
        ? 19
        : 16
  const limit = Math.min(cap, Math.sqrt(2 * acceleration * Math.abs(delta)))
  s.speed = clamp(s.speed, -limit, limit)
  if (Math.abs(delta) <= Math.abs(s.speed * dt) && delta * s.speed >= 0) {
    s.pos = p
    s.speed = 0
  } else s.pos = clamp(s.pos + s.speed * dt, 1, 7)
}
function finishDuck(s) {
  if (s.duck >= 0 && s.dodged && s.dry) {
    s.perfect += s.dodged
    s.smug = 1.25
  }
  s.duck = -1
  s.dodged = 0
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
  const rearmed = !s.armed && !s.drain && s.pos <= 4.1 && s.shock <= 0
  if (rearmed) s.armed = true
  if (s.pos > 5.12 && s.speed <= 0) s.armed = false
  const m = notes[0]?.m || 0,
    b = notes[1]?.m || 0,
    selected = target(s, m),
    p = s.drain || (s.tilt && selected >= 6) ? s.pos : selected
  if (p < 6 || !s.armed || s.drain || s.tilt) s.windup = 0
  else if ((s.aim < 6 || rearmed) && s.pos <= 5.12) {
    s.launch = s.pos
    s.windup = preparation
  }
  s.aim = p
  if (m) s.partial = near(harmonics, m + (s.windup ? s.pos : p) - 1)
  condensation(s, !!m && !s.drain)
  for (const k of [
    'restored',
    'evaded',
    'allClear',
    'bump',
    'proud',
    'smug',
    'glare',
    'scold',
    'dizzy',
  ])
    s[k] = Math.max(0, s[k] - dt)
  const oldDepth = depth(s)
  if (s.held && s.shock < 0.28) {
    if (s.duck < 0) {
      if (s.beat >= 0) s.dips++
      s.duckStart = s.tick
      s.duck = 0
      s.dry = true
    }
    s.duck = clamp(s.duck + dt / 0.105)
  } else if (s.duck >= 0) {
    s.duck -= dt / 0.16
    if (s.duck <= 1e-8) {
      s.duck = 0
      finishDuck(s)
    }
  }
  s.shock = Math.max(0, s.shock - dt)
  s.heat = Math.max(0, s.heat - 0.048 * dt)

  if (!s.stroke && s.armed && p > s.pos) {
    s.launch = s.pos
    s.stroke = true
    s.clean = true
  }
  advanceSlide(s, p)
  // A moving bow crosses the upright silhouette. A lowered head clears the lower rail.
  const dx = center - reach(s.pos),
    dy = Math.max(0, depth(s) * 0.68 - 0.12)
  if (s.beat >= 0 && depth(s) > 0.8) s.duckTime += dt
  // Crossing during the count-in consumes the stroke without banking a hit.
  if (s.beat < 0 && dx <= radius) s.armed = false
  const prior = s.eta
  s.eta = impactTime(s)
  if ((s.beat * 60) / music.bpm + s.eta < 0) s.eta = 0
  if (prior && !s.eta && dx > radius) s.allClear = 0.85
  const contact = s.armed && s.speed > 1 && dx <= radius && s.beat >= 0
  if (contact) {
    // Count only a live outward stroke reaching the upright head plane.
    s.attacks++
    s.armed = false
    if (dx * dx + dy * dy > radius * radius && depth(s) > 0.68) {
      if (s.tick - s.duckStart <= hz * 0.12) s.closeCalls++
      if (!s.dodged) s.dodgeActions++
      s.avoid++
      s.evaded = 1.15
      s.dodged++
    } else {
      s.hit++
      s.pending = true
      s.proud = 1.15
      s.glare = 0.5
      s.recent = s.recent.filter((t) => s.tick - t < hz * 4.2)
      s.recent.push(s.tick)
      if (s.recent.length >= 3 && !s.dizzy) {
        s.stuns++
        s.dizzy = 2.15
        s.recent = []
      }
      s.shock = 0.47
      s.heat = clamp(s.heat + 0.42)
      s.peak = Math.max(s.peak, s.heat)
    }
  }
  // A stationary slide occupies space but has no impact energy. Follow its
  // tip just far enough to clear the head. Reset only after it leaves.
  const parked = s.beat >= 0 && blocked(s)
  if (dx > radius || s.drain) s.brushed = false
  const clearance = Math.sqrt(Math.max(0, radius * radius - dy * dy)) - dx
  s.touching = parked && clearance >= 0 && s.aside <= clearance + 0.001
  if (s.touching && oldDepth > depth(s) && !s.brushed && !s.shock) {
    s.bumps++
    s.bump = 0.42
    s.brushed = true
  }
  const offset = parked ? Math.max(0, clearance + 0.035) : 0
  s.aside += clamp(offset - s.aside, -dt * 2, dt * 1.35)
  if (s.touching) s.heat = Math.min(1, s.heat + 0.19 * dt)
  s.peak = Math.max(s.peak, s.heat)
  const t = m && !s.drain && !s.flooded ? s.partial - s.pos + 1 : 0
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
      if (!r) {
        s.clean = false
        if (s.anger > 0.27 && !s.scold && (batonTime(s) < 0 || batonTime(s) > 1.8)) {
          s.scold = 2.65
          s.scolds++
        }
      }
      if (r && s.duck >= 0) s.dry = false
      if (r && s.shock) s.loss += dt
    }
  }
  // Count only sounding, in-tune ticks. Rests break sustained passages.
  const accurateT = m && Math.abs(t - m) <= 0.35
  s.maxWater = Math.max(s.maxWater, s.water)
  s.hotRun = accurateT && s.water >= warningLevel ? s.hotRun + 1 : 0
  s.hotBest = Math.max(s.hotBest, s.hotRun)
  if (accurateT && s.water >= 0.95) s.lastBreath++
  if (s.floods && t) s.resumed = true
  const exposed = s.flooded && b
  const accurateB = exposed && Math.abs(s.pitch[1] - b) <= 0.35
  s.soloRun = accurateB ? s.soloRun + 1 : 0
  s.failRun = exposed && !accurateB ? s.failRun + 1 : 0
  s.soloBest = Math.max(s.soloBest, s.soloRun)
  s.failBest = Math.max(s.failBest, s.failRun)
  if (s.speed <= 0) {
    if (s.pending && s.clean && s.speed === 0) s.safe++
    s.pending = false
    s.stroke = false
  }
  s.anger += (errors / 2 - s.anger) * dt * 1.65
  s.peakAnger = Math.max(s.peakAnger, s.anger)
  s.crowd += (s.anger - s.crowd) * dt * 0.68
  if (s.flight > 1.07 && s.flight - dt <= 1.07) s.miss = depth(s) > 0.55
  s.flight = Math.max(0, s.flight - dt)
  if (s.crowd > 0.49 && !s.flight) {
    s.egg++
    s.miss = false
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
    release = 0,
    react = 0,
    seen = false
  return (s, music) => {
    const part = music.parts[r],
      now = s.tick * dt
    let i = Math.max(0, s.notes[r])
    const ahead = ((r ? 0.07 : 0.48) * music.bpm) / 60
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
        const farTime = Math.abs(s.pos - long) / 16 + (s.armed ? preparation * dt : 0)
        const backTime = next.length ? Math.abs(long - near(next, long)) / 16 : 0
        const available = ((n.end - n.at) * 60) / music.bpm
        const bias =
          [0.04, 0.56, 0.93][style] +
          (!n.m ? 0.19 : 0) +
          (s.armed ? 0.07 : style === 2 && next.some((p) => p >= 6) ? -0.82 : -0.1)
        const risk = Math.max(0, farTime + backTime - available * 0.68)
        const prank =
          long >= 6 && random() < clamp(bias - risk * (style === 2 ? 0.2 : 0.72), 0.035, 0.97)
        const pos = prank ? long : opts[0] || 1
        key = lane(pos, s.adv)
        if (n.m && part[i - 1]?.m)
          action -=
            pos >= 6 && s.armed ? preparation * dt : Math.min(0.16, Math.abs(s.pos - pos) * 0.032)
      }
    }
    if (now >= action && (s.keys[r] !== key || (r && s.manual && n.tongue))) {
      input(s, r, key)
      action = Infinity
    }
    if (!r) {
      const current = part[s.notes[0]]
      const restLeft = current && !current.m ? ((current.end - s.beat) * 60) / music.bpm : 0
      if (!s.drain && (s.flooded || s.water > 0.91 || (s.water > 0.24 && restLeft > 0.14)))
        input(s, 0, drainKey)
      if (s.drain && (!s.water || (restLeft < 0.04 && s.water < 0.54))) input(s, 0, drainUp)
      return
    }
    if (release && now >= release) {
      input(s, 1, duckUp)
      release = 0
    }
    if (!s.eta) {
      seen = false
      react = 0
    }
    if (!seen && dodgeNow(s)) {
      seen = true
      const rest = !part[i]?.m
      react = rest || random() < 0.56 ? now + 0.14 + random() * 0.21 : 0
    }
    if (react && now >= react && threat(s)) {
      input(s, 1, duckDown)
      release = now + s.eta + 0.09
      react = 0
    }
  }
}
