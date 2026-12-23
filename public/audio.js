import { near } from './game.js'
const banks = [
  [41, 46, 50, 53, 60, 63, 65],
  [37, 41, 45, 48, 55, 60, 63, 68, 69],
]
let ctx,
  master,
  load,
  level = 0.68,
  voices = [],
  last = -10,
  hits = 0,
  egg = 0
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
  hits = egg = 0
}
function knock(freq, amount, len) {
  const o = ctx.createOscillator(),
    e = ctx.createGain(),
    t = ctx.currentTime
  o.frequency.value = freq
  o.frequency.exponentialRampToValueAtTime(freq * 0.42, t + len)
  e.gain.value = amount
  e.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(e).connect(master)
  o.start()
  o.stop(t + len)
}
export function perform(s, music) {
  if (!ctx) return
  const t = ctx.currentTime + 0.015
  if (s.beat < 0 && Math.floor(s.beat) > last) {
    last = Math.floor(s.beat)
    knock(last === -1 ? 1380 : 950, 0.18, 0.09)
  }
  if (s.hit > hits) {
    hits = s.hit
    knock(245, 0.35, 0.15)
  }
  if (s.egg > egg) {
    egg = s.egg
    knock(120, 0.24, 0.39)
  }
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
  src.connect(band).connect(master)
  src.start()
}
