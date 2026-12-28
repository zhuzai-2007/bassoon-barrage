// Match phase over a short slice of the steady tone, then crossfade into
// the samples immediately preceding the loop start. Leave the attack intact.
export function sustain(buffer, midi) {
  const rate = buffer.sampleRate
  if (buffer.duration < 3.3) return null
  const wave = buffer.getChannelData(0)
  const start = Math.round(rate * 0.92),
    nominal = Math.round(rate * 2.78)
  const fade = Math.round(rate * 0.048),
    period = Math.ceil(rate / (440 * 2 ** ((midi - 69) / 12)))
  let end = nominal,
    best = Infinity
  for (let n = nominal - period; n <= nominal + period; n++) {
    let error = 0
    for (let i = 1; i <= fade; i += 4) error += (wave[start - i] - wave[n - i]) ** 2
    if (error < best) {
      best = error
      end = n
    }
  }
  for (let j = 0; j < buffer.numberOfChannels; j++) {
    const samples = buffer.getChannelData(j)
    for (let i = 1; i <= fade; i++) {
      const weight = 0.5 + 0.5 * Math.cos((Math.PI * (i - 1)) / (fade - 1))
      samples[end - i] += weight * (samples[start - i] - samples[end - i])
    }
  }
  return { loop: true, loopStart: start / rate, loopEnd: end / rate }
}
