import { volleyInterval } from './voyage.js'
const brass = 0xe4b15f,
  ink = 0x162231,
  wood = 0x69352d,
  lamp = 0xffdf99
export const colours = [0xff8866, 0xffce65, 0xf5f3b2, 0x4de6bb, 0x58cfff, 0x8997ff, 0xed8ed9]
export function boardwalk(put, line) {
  const box = (...a) => put('box', ...a)
  const timber = [0x954e35, 0x9a583f, 0x834934, 0x784031]
  for (let i = 0; i < 12; i++) box(timber[i % 4], 2, 0.74, 30.14 + i * 0.27, 3.54, 0.22, 0.262)
  for (let i = 0; i < 56; i++) box(timber[i % 4], (i - 27.5) * 0.29, 0.74, 34.45, 0.282, 0.22, 2.54)
  for (const x of [1.05, 2.95]) box(brass, x, 0.854, 32.7, 0.031, 0.015, 5.45)
  for (let j = 0; j < 3; j++)
    for (const side of [-1, 1])
      box(lamp, 2 + 0.21 * side, 0.86, 34.45 + j * 0.35, 0.5, 0.018, 0.065, 0, 0.55 * side)
  function post(x, z, tall) {
    put('rod', wood, x, 0.89, z, 0.124, 2.08, 0.124)
    for (const y of [1.1, 1.79]) put('rod', brass, x, y, z, 0.138, 0.084, 0.138)
    if (!tall) return
    put('rod', ink, x, 2.72, z, 0.071, 1.96, 0.071)
    put('rod', lamp, x, 3.8, z, 0.172, 0.52, 0.172)
    for (const y of [3.51, 4.09]) put('rod', brass, x, y, z, 0.214, 0.07, 0.214)
    put('ball', ink, x, 4.16, z, 0.24, 0.127, 0.24)
  }
  for (const side of [-1, 1]) {
    const x = 2 + side * 1.71
    for (const z of [30.2, 31.69, 33.19]) post(x, z, z === 33.19)
    for (const h of [1.31, 1.78]) line(brass, [x, h, 30], [x, h, 33.19], 0.035)
    for (const z of [33.24, 35.66]) {
      const end = side < 0 ? -8 : 8
      for (let i = 1; i <= 5; i++) post(x + ((end - x) * i) / 5, z, i === 5)
      line(ink, [x, 1.78, z], [end, 1.78, z], 0.038)
    }
    const edge = 8 * side
    line(brass, [edge, 1.78, 33.24], [edge, 1.78, 35.66], 0.044)
  }
}
export function posts(put) {
  const box = (...a) => put('box', ...a)
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * -2.45
    box(wood, x, 1.32, 43.21, 0.19, 2.64, 0.19)
    for (const y of [2.63, 3.42]) box(brass, x, y, 43.21, 0.71, 0.083, 0.71)
    box(ink, x, 3.57, 43.21, 0.46, 0.35, 0.46, 0, 0, Math.PI / 4)
  }
}
export function lanterns(w, put, x, y, z) {
  const lit = w.lamps
  for (let i = 0; i < 7; i++) {
    const col = colours[i],
      on = lit & (1 << i),
      px = (i - 3) * -2.45
    put('rod', on ? col : 0x263858, px, 3.04, 43.21, 0.295, 0.74, 0.295)
    if (on) {
      for (let j = 0; j < 9; j++)
        put(
          'box',
          col,
          px + 0.18 * Math.sin(w.time * 1.7 + j * 9),
          0.105,
          42.7 - j * 0.54,
          0.24 + j * 0.049,
          0.023,
          0.062,
        )
      if (!w.voyage || w.voyage.played & (1 << i))
        put('ball', col, x - 1.85 + i * 0.53, y + 2.34, z - 0.71, 0.102, 0.114, 0.102)
    }
  }
  if (w.festival > 0) {
    for (let i = 0; i < 7; i++) {
      const age = w.time - w.festival - i * volleyInterval
      if (age < 0 || age > 2.2) continue
      for (let j = 0; j < 28; j++) {
        const a = (Math.PI * j) / 14,
          spread = 2.55 * (1 - Math.exp(-2.1 * age)),
          r = 0.076 * (1 - age / 2.2)
        put(
          'ball',
          j % 3 ? colours[i] : lamp,
          (i - 3) * -2.45 + spread * Math.cos(a),
          5.2 + (i % 3) + age * (2.73 - 1.78 * age) + spread * Math.sin(a),
          43.5 + Math.sin(a * 3) * 0.38,
          r,
          r * 1.65,
          r,
        )
      }
    }
  }
  for (let i = 0; i < 26; i++) {
    const t = (i / 26 + w.time * 0.29) % 1
    const side = i % 2 ? 1 : -1
    put(
      'box',
      0x6fabc5,
      x + ((i % 13) - 6) * 0.55,
      0.092,
      z + side * (1.11 + t * 0.54),
      0.46 * (1 - t),
      0.023,
      0.049,
    )
  }
}
