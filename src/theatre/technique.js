// Simplified animation targets for the six main fingers, two little fingers
// and two thumb keys. They never set pitch and are not a fingering chart.
const patterns = {
  36: '1111111111',
  38: '1111111101',
  40: '1111111100',
  41: '1111110100',
  43: '1111110000',
  45: '1111100000',
  46: '1111000001',
  47: '1110100000',
  48: '1110000000',
  50: '1100000000',
  52: '1000000000',
  53: '0000000000',
  55: '2111110000',
  57: '1111100010',
  59: '1110100010',
  60: '1110000010',
  62: '1100000010',
  64: '1000000010',
  65: '0000000010',
  67: '2111110010',
  69: '1111101010',
  71: '1110101010',
}
export const fingering = (pitch) => patterns[pitch] || '0000000000'
export const dynamics = ['p', 'mf', 'f']
export function technique() {
  return { air: 1, empty: false, inhale: 0, flow: 0, volume: 1, keys: Array(10).fill(0), breaks: 0 }
}
export function phrase(s, voice, input, dt) {
  const active = !!input.breath
  const dynamic = input.dynamic ?? 1
  const target = [0.48, 1, 1.42][dynamic]
  s.volume += Math.max(-dt * 2.4, Math.min(dt * 2.4, target - s.volume))
  if (!active) {
    s.air = 1
    s.empty = false
  } else if (!input.pitch) {
    s.air = Math.min(1, s.air + dt * 1.32)
    if (s.air >= 0.17) s.empty = false
  } else if (voice && !s.empty) {
    s.air = Math.max(0, s.air - dt * (0.036 + 0.098 * s.volume) * (voice.m < 48 ? 1.19 : 1))
    if (!s.air) {
      s.empty = true
      s.breaks++
    }
  }
  if (s.empty) voice = null
  const intake = active && !input.pitch && s.air < 0.999
  s.inhale += ((intake ? 1 : 0) - s.inhale) * dt * 11
  s.flow += ((voice ? s.volume : 0) - s.flow) * dt * 18
  moveKeys(s.keys, voice ? input.pitch : 0, dt)
  if (voice) {
    voice.v = s.volume * (s.air < 0.1 ? 0.5 + 5 * s.air : 1)
    if (s.air < 0.1) {
      const sag = Math.round((0.1 - s.air) * 480)
      voice.cents -= sag
      voice.m -= sag / 100
    }
  }
  return voice
}

export function moveKeys(keys, pitch, dt) {
  const shape = fingering(pitch)
  for (let i = 0; i < keys.length; i++) {
    const to = shape[i] === '2' ? 0.5 : +shape[i]
    keys[i] += Math.max(-dt * 14, Math.min(dt * 17, to - keys[i]))
  }
}
