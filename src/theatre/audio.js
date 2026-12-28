import { acoustics } from './acoustics.js'
import { attenuation, seatGain } from './balance.js'
import { ear } from './house.js'
import { localPlayer } from './tuning.js'
import { sustain } from './sustain.js'
import { byVoice } from './seating.js'
import { blocked } from './world.js'
import { bankFor, banks, root } from './music.js'
export async function sampler(ctx, output = ctx.destination, embedded = null) {
  const room = acoustics(ctx, output)
  const buffers = new Map(),
    active = new Map(),
    loops = new Map()
  await Promise.all(
    Object.keys(banks).flatMap((name) =>
      banks[name].slice(1).map(async (m) => {
        const { file } = root(bankFor.indexOf(name), m),
          res = await fetch(embedded ? embedded[file] : file)
        if (!res.ok) throw Error(file)
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer())
        if (name === 'bassoon') loops.set(file, sustain(buffer, m))
        buffers.set(file, buffer)
      }),
    ),
  )
  function stop(i) {
    const a = active.get(i)
    if (!a) return
    if (a.ended) {
      active.delete(i)
      return
    }
    const t = ctx.currentTime
    a.g.gain.cancelScheduledValues(t)
    a.g.gain.setTargetAtTime(0, t, 0.009)
    a.src.stop(t + 0.06)
    active.delete(i)
  }
  function play(i, n, level = 1, pan = 0, wall = false) {
    if (!n) {
      stop(i)
      return
    }
    const t = ctx.currentTime,
      id = n.id ?? n.at
    let a = active.get(i)
    if (!a || id !== a.id || Math.abs(n.m - a.pitch) > 6) {
      stop(i)
      const sample = root(i, n.m),
        src = ctx.createBufferSource(),
        g = ctx.createGain(),
        p = ctx.createStereoPanner(),
        f = ctx.createBiquadFilter()
      src.buffer = buffers.get(sample.file)
      if (i === 0) Object.assign(src, loops.get(sample.file))
      src.detune.value = n.detune ?? 0
      src.playbackRate.value = 2 ** ((n.m - sample.m) / 12)
      g.gain.value = 0
      p.pan.value = pan
      if (n.cutoff && n.cutoff < 18000) f.Q.value = -4
      f.frequency.value = wall ? 1800 : (n.cutoff ?? 18000)
      src.connect(g).connect(f).connect(p).connect(room.input)
      src.onended = () => {
        // Leave the note ID latched until release so a short sample never retriggers.
        if (active.get(i)?.src === src) a.ended = true
        src.disconnect()
        g.disconnect()
        f.disconnect()
        p.disconnect()
      }
      const lead = { S: 0.027, Y: 0.056, A: 0.034 }
      src.start(0, lead[banks[bankFor[i]][0]] || 0)
      a = { src, g, p, f, base: sample.m, id, pitch: n.m }
      active.set(i, a)
    }
    if (a.ended) return
    if (a.pitch !== n.m) {
      a.src.playbackRate.setTargetAtTime(2 ** ((n.m - a.base) / 12), t, 0.012)
      a.pitch = n.m
    }
    const gain = (n.v ?? 1) * level * (wall ? 0.35 : 1)
    if (a.level !== gain) {
      a.g.gain.setTargetAtTime(gain, t, (n.attack ?? (byVoice[i].section === 4 ? 2 : 15)) / 1000)
      a.level = gain
    }
    if (a.pan !== pan) {
      a.p.pan.setTargetAtTime(pan, t, 0.035)
      a.pan = pan
    }
    if (a.wall !== wall) {
      a.f.frequency.setTargetAtTime(wall ? 1800 : (n.cutoff ?? 18000), t, 0.04)
      a.wall = wall
    }
  }
  return {
    move: room.move,
    play,
    stop,
    silence(keepTail = false) {
      if (!keepTail) room.quiet()
      for (const i of active.keys()) stop(i)
    },
  }
}

export function mix(audio, world, run, yaw) {
  const seat = ear(world),
    listener = seat || world
  audio.move?.(listener.z, world.drape ?? 0)
  if (seat) yaw = seat.yaw
  for (let i = 0; i < byVoice.length; i++) {
    if (!world.voices[i]) {
      audio.stop(i)
      continue
    }
    const s = i === 0 ? world : (localPlayer(world, i) ?? byVoice[i]),
      dx = s.x - listener.x,
      dz = s.z - listener.z,
      d = Math.hypot(dx, dz),
      gain = seatGain(i, run)
    audio.play(
      i,
      world.voices[i],
      gain *
        attenuation(
          d * d +
            (world.gallery || world.elevator
              ? (i === 0 && seat) || (i !== 0 && !seat)
                ? world.y ** 2
                : 0
              : 0),
          seat,
        ),
      (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d || 1),
      blocked(listener, s),
    )
  }
}
