// Backstage corridor. Keep all fixed fittings within the existing wall trim.
export function wings(put) {
  const box = (...args) => put('box', ...args)
  const brass = 0xd19b55,
    trim = 0x7f5033,
    lamp = 0xffdfa6,
    night = 0x152433,
    wood = 0x401d25
  for (let i = 0; i < 8; i++)
    box([0x683c30, 0x754334, 0x714030][i % 3], 0, 0.002, -13.56 + 0.875 * i, 24, 0.004, 0.868)
  box(0x163846, 0, 0.007, -10.16, 24, 0.008, 2.04)
  for (const d of [-1, 1]) {
    for (const dz of [0.875, 0.96]) box(brass, 0, 0.013, -10.16 + d * dz, 24, 0.004, 0.022)
    for (let i = -11; i <= 11; i++)
      box(trim, i, 0.014, -10.16 + d * 0.76, 0.105, 0.005, 0.105, 0, Math.PI / 4)
    // Stage access at either end, marked by paired floor chevrons.
    for (let j = 0; j < 2; j++)
      for (const k of [-1, 1])
        box(lamp, d * 10.4 + 0.15 * k, 0.018, -8.22 - j * 0.45, 0.38, 0.009, 0.065, 0, 0.62 * k)
  }
  for (const side of [-1, 1]) {
    const back = side < 0 ? -14 : -7.5
    const z = (d) => back - side * d
    for (const y of [0.18, 1.16, 3.52, 3.68]) {
      box(wood, 0, y, z(0.028), 19.16, 0.122, 0.055)
      box(brass, 0, y + 0.05, z(0.06), 19.16, 0.014, 0.016)
    }
    for (let j = -4; j <= 4; j++) {
      const x = 2.08 * j
      if (side < 0 && j < -2) continue
      box(j % 2 ? 0x16303a : 0x203642, x, 2.36, z(0.016), 2.026, 2.17, 0.027)
      for (const d of [-1, 1]) {
        box(trim, x + d * 0.96, 2.34, z(0.045), 0.024, 2.13, 0.02)
        box(brass, x + d * 0.96, 2.41, z(0.064), 0.011, 1.6, 0.012)
      }
      if (j % 2 === 0) {
        box(wood, x, 2.27, z(0.051), 1.14, 1.61, 0.06)
        box(brass, x, 2.27, z(0.09), 1.05, 1.52, 0.02)
        box(j === 2 ? 0x872e32 : night, x, 2.27, z(0.103), 0.99, 1.46, 0.013)
        for (let k = -3; k <= 3; k++) {
          const h = 1.06 - Math.abs(k) * 0.18
          box(k === 0 ? lamp : brass, x + k * 0.104, 2.16, z(0.117), 0.045, h, 0.013)
        }
        box(lamp, x, 2.95, z(0.12), 0.112, 0.112, 0.016, 0, 0, Math.PI / 4)
      } else {
        box(trim, x, 2.62, z(0.08), 0.37, 0.91, 0.094)
        for (let k = -1; k <= 1; k++)
          put('rod', lamp, x + k * 0.105, 2.65, z(0.164), 0.044, 0.81 - 0.19 * Math.abs(k), 0.044)
        for (const d of [-1, 1]) box(brass, x, 2.65 + d * 0.32, z(0.193), 0.355, 0.037, 0.058)
      }
    }
  }
  for (const d of [-1, 1]) {
    const x = (v) => d * (12 - v)
    box(night, x(0.03), 1.88, -10.6, 0.052, 3.76, 5.94)
    for (let j = -3; j <= 3; j++) {
      const z = -10.6 + 0.76 * j
      box(wood, x(0.092), 1.62, z, 0.084, 3.17, 0.695)
      box(trim, x(0.144), 2.57, z, 0.042, 0.61, 0.54)
      for (let k = -1; k <= 1; k++) box(night, x(0.171), 2.57 + k * 0.109, z, 0.02, 0.052, 0.42)
      box(brass, x(0.163), 1.49, z + 0.196, 0.073, 0.36, 0.043)
      box(lamp, x(0.162), 1.91, z, 0.04, 0.114, 0.27)
    }
  }
}
