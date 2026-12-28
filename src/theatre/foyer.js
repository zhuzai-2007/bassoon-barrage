import { vessel } from './voyage.js'
import { posts, lanterns } from './pier.js'
import { batch, gold, oak, paper, velvet, ink } from './hall.js'
import { hosts } from './requests.js'
export function foyer(scene, software) {
  const { put, line, shadow, freeze } = batch(scene, software)
  const box = (...a) => put('box', ...a)
  const teal = 0x13515c,
    night = 0x122339
  box(night, 0, 0.7, 24, 24, 0.3, 12)
  for (let i = -10; i <= 10; i++)
    for (let j = 0; j < 10; j++)
      box((i + j) % 2 ? 0x36505b : 0x304451, i * 1.2, 0.85, 18.6 + j * 1.2, 1.187, 0.01, 1.187)
  for (const d of [-1, 1]) {
    box(teal, d * 12, 5, 24, 0.25, 10, 12)
    for (let i = 0; i < 6; i++) {
      const z = 19 + i * 2
      box(ink, d * 11.83, 4.5, z, 0.2, 8, 1.8)
      box(oak, d * 11.67, 2, z, 0.17, 2.3, 1.84)
      box(gold, d * 11.58, 3.2, z, 0.09, 0.06, 1.89)
      for (let j = -2; j <= 2; j++)
        box(j % 2 ? gold : paper, d * 11.56, 5, z + j * 0.18, 0.09, 2.4 - Math.abs(j) * 0.65, 0.12)
    }
    box(gold, d * 1.6, 0.865, 24, 0.047, 0.01, 12)
    box(gold, d * 1.47, 0.865, 24, 0.016, 0.01, 12)
  }
  box(ink, 0, 10, 24, 24, 0.4, 12)
  for (const z of [19, 24, 29]) box(oak, 0, 9.6, z, 24, 0.4, 0.46)
  for (const h of hosts) {
    const { x, z, coat } = h
    shadow(x, 0.86, z - 0.6, 5, 3)
    box(oak, x, 1.36, z - 0.73, 3.08, 1, 0.58)
    box(coat, x, 1.36, z - 1.03, 2.96, 0.88, 0.04)
    for (const i of [-1, 1]) box(gold, x + i * 1.34, 1.36, z - 1.06, 0.047, 0.86, 0.06)
    box(gold, x, 1.85, z - 0.73, 3.16, 0.09, 0.66)
    box(ink, x, 1.934, z - 0.73, 3.2, 0.08, 0.72)
    box(paper, x - 0.91, 2, z - 0.76, 0.59, 0.05, 0.37, 0, 0.19)
    put('ball', gold, x + 1.11, 2.04, z - 0.73, 0.14, 0.115, 0.14)
    put('ring', gold, x, 1.38, z - 1.08, 0.34, 0.34, 0.2)
    if (h.id === 'pilot') {
      for (let i = 0; i < 4; i++)
        box(gold, x, 1.38, z - 1.09, 0.84, 0.029, 0.035, 0, 0, (i * Math.PI) / 4)
    } else {
      for (const d of [-1, 1])
        put('ball', paper, x + d * 0.105, 1.34, z - 1.1, 0.094, 0.14, 0.03, 0, 0, d * 0.51)
    }
  }
  // Brass compass rose inlaid in the promenade.
  for (const r of [1.1, 1.29, 2.54, 2.62]) {
    for (let i = 0; i < 48; i++) {
      const a = (i * Math.PI) / 24
      box(gold, r * Math.sin(a), 0.872, 24 + r * Math.cos(a), 0.132 * r, 0.013, 0.033, 0, a)
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    box(
      i % 2 ? paper : gold,
      0,
      0.875,
      24,
      i % 2 ? 0.045 : 0.1,
      0.012,
      i % 2 ? 3.5 : 4.84,
      0,
      a / 2,
    )
  }
  // Curved transoms, piers and a low brass handrail.
  posts(put)
  for (const [x, width] of [
    [-6, 12],
    [8, 8],
  ]) {
    box(night, x, 1.06, 30, width, 0.41, 0.25)
    for (const y of [1.29, 1.91]) box(gold, x, y, 29.94, width, 0.06, 0.11)
  }
  box(gold, 0, 8.82, 29.94, 24, 0.06, 0.11)
  for (let i = -3; i <= 3; i++) {
    const x = i * 4
    box(night, x, 5, 30, 0.26, 10, 0.34)
    box(gold, x, 4.9, 29.8, 0.065, 8, 0.08)
    for (const y of [1.4, 6.65, 6.83]) box(gold, x, y, 29.98, 0.44, 0.095, 0.46)
    if (i === 3) continue
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 16,
        b = a + Math.PI / 16
      line(
        gold,
        [x + 2 + 2 * Math.cos(a), 6.6 + 2 * Math.sin(a), 29.92],
        [x + 2 + 2 * Math.cos(b), 6.6 + 2 * Math.sin(b), 29.92],
        0.04,
      )
    }
    if (i !== 0) for (let j = 1; j < 8; j++) box(gold, x + j / 2, 1.57, 29.96, 0.022, 0.63, 0.023)
  }
  // The far shore sits beyond the window, with parallax as the player walks.
  box(0x101e46, 0, 6, 49, 110, 40, 0.2)
  for (let i = 0; i < 20; i++) box(0x583d67 - i * 0x030101, 0, 0.5 + i * 0.58, 48.7, 110, 0.58, 0.1)
  box(0x19345c, 0, 0, 40, 100, 0.06, 21)
  put('ball', 0xffedbb, 5.8, 7, 47, 1.97, 1.97, 0.26)
  for (let j = 0; j < 96; j++) {
    const x = 31 * Math.sin(j * 73)
    put('ball', paper, x, 4.5 + ((j * 137) % 109) / 10, 48, 0.036, 0.036, 0.036)
    box(
      j % 3 === 0 ? 0x85c6ce : 0x427598,
      x,
      0.05,
      30.2 + ((j * 11) % 79) / 5,
      0.4 + (j % 5) * 0.37,
      0.03,
      0.065,
    )
  }
  for (let j = -26; j <= 26; j++) {
    const x = j * 1.32,
      y = 1.4 + Math.abs(Math.sin(j * 7.75) * 2.4)
    box(night, x, y / 2, 45, 1.33, y, 1.4)
    for (let k = 0; k < 4; k++)
      box(
        k % 2 ? gold : paper,
        x - 0.46 + k * 0.28,
        y - 0.6 - ((j * k) % 4) * 0.17,
        44.25,
        0.104,
        0.22,
        0.045,
      )
  }
  for (let j = 0; j < 18; j++)
    box(
      j % 2 ? paper : gold,
      5.8 + Math.sin(j) * 0.51,
      0.066,
      31 + j * 0.65,
      0.62 + 0.041 * j,
      0.03,
      0.084,
    )
  return freeze()
}

export function waterfront(scene, software) {
  const { begin, put, end } = batch(scene, software)
  return (w) => {
    begin()
    if (w.z > 9) {
      const { x, y, z } = vessel(w)
      lanterns(w, put, x, y, z)
      if (!w.voyage || w.voyage.time < 1.2 || w.voyage.time > 22.8)
        put('box', gold, 2, 0.91, 35.89, 1.49, 0.132, 0.58, 0.19)
      const deck = (color, a, b, c, l, h, d, roll = 0) =>
        put('box', color, x + a, y + b, z + c, l, h, d, 0, 0, roll)
      deck(velvet, 0, 0.38, 0, 6.42, 0.9, 1.95)
      deck(ink, 0, 0.9, 0, 6.94, 0.29, 2.03)
      deck(paper, -0.27, 1.54, 0, 4.42, 1.09, 1.57)
      deck(ink, -0.27, 2.1, 0, 4.68, 0.17, 1.78)
      deck(velvet, 0.88, 2.55, 0, 0.72, 0.85, 0.72, -0.18)
      deck(ink, 0.95, 2.94, 0, 0.79, 0.23, 0.8, -0.18)
      deck(gold, -1.41, 2.76, 0, 0.054, 1.42, 0.054)
      const on = w.tickets.pilot === 'claimed'
      for (let i = 0; i < 8; i++)
        deck(on ? 0xffdf86 : 0x225575, -2.12 + i * 0.53, 1.62, -0.81, 0.38, 0.55, 0.04)
      put('ball', on ? paper : velvet, x - 1.41, y + 3.46, z, 0.14, 0.14, 0.14)
      for (let i = -15; i <= 15; i++) {
        const a = i * 0.69,
          b = 6.4 + 0.006 * i * i
        put('rod', gold, a, (b + 9.56) / 2, 26, 0.014, 9.56 - b, 0.014)
        put(
          'ball',
          w.tickets.usher === 'claimed' ? [0xff9651, 0x8fefda, paper][(15 + i) % 3] : gold,
          a,
          b,
          26,
          0.131,
          0.24,
          0.131,
        )
      }
    }
    end()
  }
}
