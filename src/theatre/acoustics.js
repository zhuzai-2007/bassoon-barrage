// Synthetic stereo room responses. Decay times are design targets, not measured IRs.
export function impulse(rate, rt, side) {
  const data = new Float32Array(Math.ceil(rate * rt))
  let seed = side ? 84764 : 33494,
    low = 0,
    energy = 0
  // Direct sound has a separate path. Diffusion builds up after the early reflections.
  for (let i = Math.ceil(rate * 0.035); i < data.length; i++) {
    const t = i / rate - 0.035
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    low += Math.min(0.95, 16500 / rate) * (seed / 2147483648 - 1 - low)
    const v = low * Math.min(1, t / 0.041) * Math.exp((-6.908 * t) / rt)
    data[i] = v
    energy += v * v
  }
  const norm = 0.37 / Math.sqrt(energy)
  for (let i = 0; i < data.length; i++) data[i] *= norm
  for (const [distance, level] of [
    [6, 0.16],
    [11, -0.105],
    [16, 0.086],
    [23, 0.066],
  ]) {
    data[Math.round((rate * (distance + (side ? 0.7 : 0))) / 343)] += level
  }
  return data
}
export function sends(z, drop) {
  const hall = z >= -7.25 && z < 18
  if (hall) {
    const rear = Math.min(1, Math.max(0, (z - 6) / 9))
    return [(0.54 + 0.31 * rear) * (1 - drop), (0.37 + 0.18 * rear) * drop]
  }
  return [0, z > 29.35 ? 0 : z < -7.25 ? 0.24 : 0.58]
}
export function acoustics(ctx, output) {
  const input = ctx.createGain()
  input.connect(output)
  const tracks = [1.9, 0.72].map((rt) => {
    const ir = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * rt), ctx.sampleRate)
    for (let side = 0; side < 2; side++) ir.copyToChannel(impulse(ctx.sampleRate, rt, side), side)
    const convolver = ctx.createConvolver(),
      send = ctx.createGain()
    convolver.normalize = false
    convolver.buffer = ir
    send.gain.value = 0
    input.connect(convolver).connect(send).connect(output)
    return send.gain
  })
  let last = [0, 0]
  function move(z, drop) {
    const next = sends(z, drop)
    tracks.forEach((param, i) => {
      if ((Math.abs(last[i] - next[i]) < 0.001 && next[i] !== 0) || last[i] === next[i]) return
      param.setTargetAtTime(next[i], ctx.currentTime, 0.046)
      last[i] = next[i]
    })
  }
  return {
    input,
    move,
    quiet() {
      tracks.forEach((param) => param.setTargetAtTime(0, ctx.currentTime, 0.007))
      last = [0, 0]
    },
  }
}
