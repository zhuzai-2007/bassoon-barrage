import { volleyInterval } from './voyage.js'
import { ear } from './house.js'
import { audience } from './world.js'
// Short noise transients and filtered surf. No sound files or score events.
export function soundscape(ctx, output = ctx.destination) {
  const rate = ctx.sampleRate,
    bus = ctx.createGain(),
    sea = ctx.createGain()
  bus.connect(output)
  sea.gain.value = 0
  sea.connect(bus)
  let seed = 725
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1
  function buffer(seconds, fn) {
    const b = ctx.createBuffer(1, Math.ceil(rate * seconds), rate)
    const data = b.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = fn(i / rate)
    return b
  }
  function burst(decay, frequency, hardness) {
    let low = 0
    return buffer(decay * 7, (t) => {
      const n = noise()
      low += Math.min(1, (6.28 * frequency) / rate) * (n - low)
      return (low + hardness * (n - low)) * Math.exp(-t / decay)
    })
  }
  const palms = Array.from({ length: 8 }, (_, i) => burst(0.012 + i * 0.0014, 960 + i * 116, 0.23))
  const floors = [
    burst(0.035, 188, 0.022),
    burst(0.024, 115, 0.008),
    burst(0.032, 360, 0.084),
    burst(0.057, 510, 0.031),
  ]
  const pop = burst(0.175, 235, 0.065)
  const exhaust = burst(0.048, 122, 0.002)
  let lastStroke = -1,
    lastVolley = -1
  const waves = buffer(2.71, noise)
  for (const d of [-1, 1]) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner()
    src.buffer = waves
    src.loop = true
    src.playbackRate.value = d === 1 ? 0.86 : 1.17
    pan.pan.value = d * 0.72
    filter.frequency.value = d === 1 ? 560 : 380
    src.connect(filter).connect(pan).connect(sea)
    src.start()
  }
  function play(b, level, pan) {
    const src = ctx.createBufferSource(),
      g = ctx.createGain(),
      p = ctx.createStereoPanner()
    src.buffer = b
    g.gain.value = level
    p.pan.value = pan
    src.connect(g).connect(p).connect(bus)
    src.onended = () => {
      src.disconnect()
      g.disconnect()
      p.disconnect()
    }
    src.start()
  }
  const contacts = audience.map(() => -1)
  let foot = 0,
    wet = 0,
    quiet = false
  return {
    quiet() {
      quiet = true
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.008)
      sea.gain.setTargetAtTime(0, ctx.currentTime, 0.008)
      wet = 0
    },
    update(w, yaw, playing) {
      if (quiet) {
        bus.gain.setTargetAtTime(1, ctx.currentTime, 0.02)
        quiet = false
      }
      const seat = ear(w),
        listener = seat || w
      if (seat) yaw = seat.yaw
      const level =
        Math.max(0, Math.min(1, (listener.z - 16) / 12)) *
        (0.038 + 0.012 * Math.sin(w.time * 1.3) + 0.009 * Math.cos(w.time * 0.84))
      if (Math.abs(wet - level) > 0.0006 || (!level && wet)) {
        sea.gain.setTargetAtTime(level, ctx.currentTime, 0.12)
        wet = level
      }
      const trip = w.voyage
      const stroke = trip ? Math.floor(trip.time * 5.2) : -1
      if (trip && !seat && !w.walk && stroke !== lastStroke)
        play(exhaust, (playing ? 0.025 : 0.058) * (stroke % 2 ? 1 : 1.35), 0.35)
      lastStroke = stroke
      if (w.festival > 0) {
        const age = w.time - w.festival - 0.09
        const i = Math.floor(age / volleyInterval)
        if (i >= 0 && i < 7 && lastVolley !== w.festival + i && age % volleyInterval < 0.18) {
          const dx = (3 - i) * 2.45 - listener.x
          const distance = Math.hypot(dx, 43.5 - listener.z)
          play(pop, (playing ? 0.075 : 0.155) / (1 + distance * 0.082), -dx / distance)
          lastVolley = w.festival + i
        }
      }
      const step = Math.floor(w.stride / Math.PI)
      if (step !== foot && w.walk) {
        const surface = w.z < 7 ? 0 : w.z < 18 ? 1 : w.z < 30 ? 2 : 3
        play(floors[surface], playing ? 0.045 : 0.136, step % 2 ? 0.16 : -0.16)
      }
      foot = step
      w.people.forEach((a, i) => {
        const clap = Math.floor(a.clap)
        if (clap >= 0 && contacts[i] !== clap) {
          const dx = audience[i].x - listener.x,
            dz = audience[i].z - listener.z,
            d = Math.hypot(dx, dz)
          play(
            palms[(i + clap) % 8],
            0.083 / (1 + 0.08 * d),
            (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d || 1),
          )
        }
        contacts[i] = clap
      })
    },
  }
}
