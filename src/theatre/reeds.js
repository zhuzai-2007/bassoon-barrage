// Gameplay response curves, not measurements or reed-making instructions.
export const reeds = [
  {
    name: '本色',
    thread: 0x43968b,
    note: '常用的排练哨。跨音区时，音高变化最小。',
    bias: 0,
    slope: 0,
    attack: 15,
    cutoff: 18000,
  },
  {
    name: '雨燕',
    thread: 0xd85639,
    note: '轻快明亮，适合短吐。上行到高音区容易偏高。',
    bias: 12,
    slope: 18,
    attack: 5,
    cutoff: 8500,
  },
  {
    name: '暮潮',
    thread: 0x5368be,
    note: '深沉柔和，起音从容。低音区要留心偏低。',
    bias: -12,
    slope: 16,
    attack: 46,
    cutoff: 1450,
  },
]
export const standard = { index: 0, trim: 0 }
export function restore(raw) {
  try {
    const { index, trim } = JSON.parse(raw)
    if (Number.isInteger(index) && reeds[index] && Number.isInteger(trim) && Math.abs(trim) <= 30)
      return { index, trim }
  } catch {}
  return { ...standard }
}
export function voiceFor(pitch, id, setup = standard) {
  if (!pitch) return null
  const reed = reeds[setup.index]
  const cents = Math.round(reed.bias + (reed.slope * (pitch - 54)) / 12 + setup.trim)
  return { m: pitch + cents / 100, id, cents, attack: reed.attack, cutoff: reed.cutoff }
}
export const atBench = ({ x, z }) => Math.hypot(x + 7, z + 11.7) < 2.1
