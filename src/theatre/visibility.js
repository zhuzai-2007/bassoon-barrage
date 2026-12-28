import * as T from 'three'
// Keep the original matrices immutable so rotating back restores every instance.
export function staticScene(pool, end) {
  const matrix = new T.Matrix4()
  const groups = Array.from(pool.values(), (m) => {
    const matrices = m.instanceMatrix.array.slice(0, m.count * 16)
    const colors = m.instanceColor.array.slice(0, m.count * 3)
    m.geometry.computeBoundingSphere()
    const bounds = Array.from({ length: m.count }, (_, i) => {
      m.getMatrixAt(i, matrix)
      return m.geometry.boundingSphere.clone().applyMatrix4(matrix)
    })
    return { m, matrices, colors, bounds }
  })
  const previous = new T.Frustum()
  let valid = false
  return (frustum) => {
    if (valid && previous.planes.every((plane, i) => plane.equals(frustum.planes[i]))) return
    previous.copy(frustum)
    valid = true
    for (const { m, matrices, colors, bounds } of groups) {
      m.count = 0
      for (let i = 0; i < bounds.length; i++) {
        if (!frustum.intersectsSphere(bounds[i])) continue
        m.instanceMatrix.array.set(matrices.subarray(i * 16, i * 16 + 16), m.count * 16)
        m.instanceColor.array.set(colors.subarray(i * 3, i * 3 + 3), m.count * 3)
        m.count++
      }
    }
    end()
  }
}
