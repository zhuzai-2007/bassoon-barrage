export const walkIn = async (p, ...route) =>
  p.evaluate(async (route) => {
    const d = document.querySelector('canvas').dataset
    for (const [axis, to] of route) {
      const sign = Math.sign(to - d[axis])
      const code = 'Key' + (axis === 'x' ? (sign > 0 ? 'D' : 'A') : sign > 0 ? 'S' : 'W')
      const start = performance.now()
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      while (sign * (to - d[axis]) > 0) {
        if (performance.now() - start > 13000) throw Error(code + ' stuck at ' + d.x + ',' + d.z)
        await new Promise((r) => setTimeout(r, 12))
      }
      window.dispatchEvent(new KeyboardEvent('keyup', { code }))
    }
  }, route)
