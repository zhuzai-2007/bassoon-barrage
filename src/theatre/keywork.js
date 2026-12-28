import { batch, ink } from './hall.js'
export const palms = [
  [0.137, -0.32, 0.012],
  [-0.249, -0.79, 0.074],
]
// Build the hands in the wooden joint's frame so each pad stays under its
// own fingertip while the instrument tilts, including during an elbow dodge.
export function keywork(instrument, software) {
  const { begin, put, line, end } = batch(instrument, software)
  const silver = 0xced6de
  return (keys, skin) => {
    begin()
    for (let j = 0; j < 2; j++) {
      const [x, y, z] = palms[j],
        side = j ? -1 : 1
      const joint = (a, b, r) => {
        line(skin, a, b, r)
        put('ball', skin, ...b, r, r, r)
      }
      put('ball', skin, x, y, z, 0.058, 0.122, 0.088, 0, side * 0.36)
      for (let i = 0; i < 4; i++) {
        const row = y + (0.99 - i) * 0.056
        const index = i === 3 ? 6 + j : 3 * j + i,
          press = keys[index]
        const px = (j ? -0.127 : -0.022) + (i === 3 ? 0.048 * side : 0)
        const height = 0.112 - 0.018 * press
        const contact = height + 0.021 + 0.049 * (1 - press)
        const mid = [x - 0.04 * side, row + 0.012, contact + 0.037]
        const tip = [px, row, contact]
        line(silver, [-0.038, row - 0.014, 0.066], [px, row, height], 0.007)
        put('ball', silver, px, row, height, 0.025, 0.025, 0.009)
        put('ball', ink, px, row, height + 0.007, 0.016, 0.016, 0.004)
        const base = [x + 0.009 * side, row, 0.105]
        joint([x, row, z], base, 0.023)
        joint(base, mid, 0.022)
        joint(mid, tip, 0.019)
      }
      const thumb = keys[8 + j]
      const target = [j ? -0.15 : -0.012, y + 0.036, -(0.157 - 0.048 * thumb)]
      const bend = [x, y + 0.061, -0.101]
      joint([x, y + 0.025, z], [x + 0.019 * side, y + 0.066, -0.04], 0.034)
      joint([x + 0.019 * side, y + 0.066, -0.04], bend, 0.032)
      joint(bend, target, 0.03)
      put('ball', silver, target[0], y + 0.036, -(0.102 - 0.018 * thumb), 0.037, 0.032, 0.011)
    }
    end()
  }
}
