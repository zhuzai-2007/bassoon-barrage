import { names, banks, root } from './music.js'
export async function sampler(ctx, output = ctx.destination, embedded = null) {
  const buffers = new Map(),
    active = new Map()
  await Promise.all(
    names.flatMap((name, i) =>
      banks[name].slice(1).map(async (m) => {
        const { file } = root(i, m),
          res = await fetch(embedded ? embedded[file] : file)
        if (!res.ok) throw Error(file)
        buffers.set(file, await ctx.decodeAudioData(await res.arrayBuffer()))
      }),
    ),
  )
  function stop(i) {
    const a = active.get(i)
    if (!a) return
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
    if (!a || id !== a.id || Math.abs(n.m - a.base) > 6) {
      stop(i)
      const sample = root(i, n.m),
        src = ctx.createBufferSource(),
        g = ctx.createGain(),
        p = ctx.createStereoPanner(),
        f = ctx.createBiquadFilter()
      src.buffer = buffers.get(sample.file)
      src.playbackRate.value = 2 ** ((n.m - sample.m) / 12)
      g.gain.value = 0
      p.pan.value = pan
      if (n.cutoff && n.cutoff < 18000) f.Q.value = -4
      f.frequency.value = wall ? 1800 : (n.cutoff ?? 18000)
      src.connect(g).connect(f).connect(p).connect(output)
      src.onended = () => {
        if (active.get(i)?.src === src) active.delete(i)
        src.disconnect()
        g.disconnect()
        f.disconnect()
        p.disconnect()
      }
      src.start()
      a = { src, g, p, f, base: sample.m, id, pitch: n.m }
      active.set(i, a)
    }
    if (a.pitch !== n.m) {
      a.src.playbackRate.setTargetAtTime(2 ** ((n.m - a.base) / 12), t, 0.012)
      a.pitch = n.m
    }
    const gain = (n.v ?? 1) * level * (wall ? 0.35 : 1)
    if (a.level !== gain) {
      a.g.gain.setTargetAtTime(gain, t, (n.attack ?? 15) / 1000)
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
    play,
    stop,
    silence() {
      for (const i of active.keys()) stop(i)
    },
  }
}
