import { near, wetness, dodgeNow, batonTime } from './game.js'
const banks = [
  [41, 46, 50, 53, 60, 63, 65],
  [37, 41, 45, 48, 55, 60, 63, 68, 69],
]
let ctx,
  master,
  load,
  level = 0.68,
  voices = [],
  last = -10
const samples = {}
export function volume(v) {
  level = v
  if (master) master.gain.setTargetAtTime(v, ctx.currentTime, 0.02)
}
export async function unlock() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.gain.value = level
    const limit = ctx.createDynamicsCompressor()
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const air = noise.getChannelData(0)
    for (let i = 0; i < air.length; i++) air[i] = Math.random() * 2 - 1
    effects = ctx.createGain()
    effects.gain.value = fxLevel
    effects.connect(limit)
    master.connect(limit).connect(ctx.destination)
    const room = ctx.createConvolver(),
      buf = ctx.createBuffer(2, ctx.sampleRate * 1.45, ctx.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const arr = buf.getChannelData(ch)
      for (let i = 0; i < arr.length; i++)
        arr[i] = (Math.random() * 2 - 1) * (1 - i / arr.length) ** 4
    }
    room.buffer = buf
    const wet = ctx.createGain()
    wet.gain.value = 0.22
    master.connect(room).connect(wet).connect(limit)
  }
  await ctx.resume()
  if (!load)
    load = Promise.all(
      banks.flatMap((bank, r) =>
        bank.map(async (m) => {
          const id = 'TB'[r] + m
          const path = './snd/' + id + '.mp3'
          const response = await fetch(
            typeof offlineSounds === 'undefined' ? path : offlineSounds[path],
          )
          samples[id] = await ctx.decodeAudioData(await response.arrayBuffer())
        }),
      ),
    ).catch((e) => {
      load = null
      throw e
    })
  await load
}
function stop(r, time) {
  const v = voices[r]
  if (!v) return
  v.env.gain.cancelScheduledValues(time)
  v.env.gain.setTargetAtTime(0, time, 0.014)
  v.src.stop(time + 0.09)
  voices[r] = null
}
export function silence() {
  if (ctx) for (let r = 0; r < 2; r++) stop(r, ctx.currentTime)
  last = -10
  for (const source of active) source.stop()
  active.clear()
}
let effects,
  noise,
  fxLevel = 0.58,
  previous = {},
  nextCrowd = 0,
  nextBubble = 0
const active = new Set()
export function fxVolume(v) {
  fxLevel = v
  if (effects) effects.gain.setTargetAtTime(v, ctx.currentTime, 0.02)
}
// Short descending or rising chirps. Filtered air shares a single noise buffer.
function cue(from, to, len, level, delay = 0, type = 'sine', priority = false) {
  if (active.size >= (priority ? 12 : 10)) return
  const t = ctx.currentTime + delay,
    env = ctx.createGain()
  let src, pitch
  if (type === 'air') {
    src = ctx.createBufferSource()
    src.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.85
    pitch = band.frequency
    src.connect(band).connect(env)
  } else {
    src = ctx.createOscillator()
    src.type = type
    pitch = src.frequency
    src.connect(env)
  }
  pitch.setValueAtTime(from, t)
  pitch.exponentialRampToValueAtTime(to, t + len)
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(level, t + Math.min(0.015, len * 0.09))
  env.gain.exponentialRampToValueAtTime(0.0001, t + len)
  env.connect(effects)
  active.add(src)
  src.onended = () => active.delete(src)
  src.start(t)
  src.stop(t + len)
}
export function stageSound(id) {
  if (!ctx) return
  if (id === 'laugh') {
    for (let i = 0; i < 5; i++) {
      cue(330 - i * 17, 180, 0.16, 0.069, i * 0.18, 'triangle')
      cue(1550, 720, 0.16, 0.16, i * 0.18, 'air')
    }
  } else if (id === 'fight') {
    for (let i = 0; i < 5; i++) {
      cue(i % 2 ? 460 : 180, 53, 0.21, 0.24, i * 0.32)
      cue(3300, 430, 0.16, 0.2, i * 0.32, 'air')
    }
  } else if (id === 'snub') cue(304, 76, 0.57, 0.12, 0, 'triangle')
  else if (id === 'friends') cue(1650, 490, 0.12, 0.16, 0, 'air')
}
function reactions(s, listen) {
  if (s.tick < previous.tick) {
    previous = {}
    nextCrowd = nextBubble = 0
  }
  const flightAge = batonTime(s)
  if (s.breath && !previous.breath && s.beat < -0.6) cue(470, 3200, 0.98, 0.23, 0, 'air')
  if (flightAge >= 0 && !(previous.flightAge >= 0)) cue(2800, 760, 0.64, 0.18, 0, 'air')
  if (flightAge >= 1.25 && !(previous.flightAge >= 1.25)) {
    cue(1660, 620, 0.13, 0.23, 0, 'triangle', true)
    cue(3600, 750, 0.09, 0.21, 0, 'air', true)
    cue(1140, 540, 0.1, 0.15, 0.19, 'triangle', true)
  }
  if (listen && dodgeNow(s) && !previous.urgent && !s.held) {
    cue(910, 1210, 0.07, 0.15, 0, 'sine', true)
    cue(1290, 1680, 0.095, 0.14, 0.078, 'sine', true)
  }
  if (s.flooded && !previous.flooded) cue(280, 48, 0.44, 0.26, 0, 'triangle')
  if (s.restored && !previous.restored) cue(490, 790, 0.14, 0.085)
  if (s.bumps > (previous.bumps || 0)) cue(520, 270, 0.13, 0.08)
  if (s.hit > (previous.hit || 0)) {
    cue(280, 64, 0.18, 0.29)
    cue(2850, 850, 0.115, 0.24, 0, 'air')
    cue(165, 108, 0.31, 0.084, 0.12, 'triangle')
  }
  if (s.stuns > (previous.stuns || 0))
    for (let j = 0; j < 4; j++) cue(790 + j * 135, 1080 - j * 120, 0.19, 0.059, 0.15 + j * 0.095)
  if (s.drains > (previous.drains || 0)) cue(1560, 450, 0.07, 0.08)
  if (s.drops > (previous.drops || 0)) {
    cue(2350, 510, 0.14, 0.085, 0, 'air')
    cue(370 + (s.drops % 4) * 61, 1100, 0.13, 0.075, 0.29)
  }
  if (s.pitch[0] && wetness(s) > 0 && ctx.currentTime >= nextBubble) {
    const wet = wetness(s)
    nextBubble = ctx.currentTime + 0.86 - 0.43 * wet
    cue(98, 185, 0.16, 0.19 * wet)
    cue(150, 92, 0.19, 0.17 * wet, 0.08)
    cue(460, 210, 0.28, 0.21 * wet, 0, 'air')
  }
  if (s.perfect > (previous.perfect || 0)) cue(620, 1180, 0.21, 0.046)
  if (s.heat > 0.72 && !(previous.heat > 0.72)) cue(6400, 2800, 0.65, 0.117, 0.18, 'air')
  if (s.scold > previous.scold) {
    cue(1530, 740, 0.085, 0.16)
    cue(240, 94, 0.46, 0.068, 0.09, 'triangle')
    cue(710, 315, 0.41, 0.13, 0.1, 'air')
  }
  if (s.crowd > 0.39 && ctx.currentTime >= nextCrowd) {
    nextCrowd = ctx.currentTime + 4.5
    cue(920, 400, 0.81, 0.2, 0, 'air')
    cue(224, 169, 0.82, 0.05, 0.08, 'triangle')
    cue(180, 130, 0.68, 0.035, 0.14)
  }
  const impact = s.miss ? 0.79 : 1.07
  if (previous.flight > impact && s.flight <= impact) {
    cue(4300, 750, 0.22, 0.25, 0, 'air')
    cue(163, 45, 0.24, 0.175, 0.028)
  }
  const { hit, stuns, drains, perfect, heat, scold, flight, tick } = s
  previous = {
    flightAge,
    breath: s.breath,
    urgent: dodgeNow(s),
    flooded: s.flooded,
    restored: s.restored,
    drops: s.drops,
    bumps: s.bumps,
    hit,
    stuns,
    drains,
    perfect,
    heat,
    scold,
    flight,
    tick,
  }
}
export function perform(s, music, listen = true) {
  if (!ctx) return
  const t = ctx.currentTime + 0.015
  if (s.beat < 0 && Math.floor(s.beat) > last) {
    last = Math.floor(s.beat)
    const f = last === -1 ? 1380 : 950
    cue(f, f * 0.42, 0.09, 0.18)
  }
  reactions(s, listen)
  for (let r = 0; r < 2; r++) {
    const n = music.parts[r][s.notes[r]],
      pitch = s.pitch[r]
    if (!pitch || !n) {
      stop(r, t)
      continue
    }
    let v = voices[r]
    if (!v || v.i !== n.i || Math.abs(pitch - v.pitch) > 5) {
      stop(r, t)
      const base = near(banks[r], pitch),
        src = ctx.createBufferSource(),
        env = ctx.createGain(),
        pan = ctx.createStereoPanner()
      src.buffer = samples['TB'[r] + base]
      pan.pan.value = r ? 0.19 : -0.23
      src.playbackRate.value = 2 ** ((pitch - base) / 12)
      env.gain.value = 0
      env.gain.linearRampToValueAtTime(n.v * (r ? 1 : 0.87), t + 0.032)
      if (!r && wetness(s)) {
        env.gain.linearRampToValueAtTime(n.v * (0.87 - 0.52 * wetness(s)), t + 0.056)
        env.gain.linearRampToValueAtTime(n.v * 0.87, t + 0.102)
      }
      const end = t + ((n.end - s.beat) * 60) / music.bpm
      env.gain.setTargetAtTime(0.001, Math.max(t + 0.033, end - 0.063), 0.024)
      src.connect(env).connect(pan).connect(master)
      src.start(t)
      voices[r] = { i: n.i, env, src, pitch, base }
    } else if (v.pitch !== pitch) {
      v.src.playbackRate.setTargetAtTime(2 ** ((pitch - v.base) / 12), t, 0.023)
      v.pitch = pitch
    }
  }
}
// A small audience of irregular handclaps, with density tied to the review.
export function applause(quality) {
  if (!ctx) return
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2.3, ctx.sampleRate),
    arr = buf.getChannelData(0)
  for (let i = 0; i < 16 + quality ** 3 * 220; i++) {
    const start = Math.floor(Math.random() * ctx.sampleRate * 1.88),
      decay = 170 + Math.random() * 310
    const amp = 0.12 * (1 - start / arr.length)
    for (let k = 0; k < decay * 6; k++)
      arr[start + k] += (Math.random() * 2 - 1) * amp * Math.exp(-k / decay)
  }
  const src = ctx.createBufferSource(),
    band = ctx.createBiquadFilter()
  src.buffer = buf
  band.type = 'bandpass'
  band.frequency.value = 1250
  band.Q.value = 0.64
  active.add(src)
  src.onended = () => active.delete(src)
  src.connect(band).connect(effects)
  src.start()
}
