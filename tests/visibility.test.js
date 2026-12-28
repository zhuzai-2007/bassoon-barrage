import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { staticScene } from '../src/theatre/visibility.js'
test('static geometry keeps its original transform and colour after turning away and back', () => {
  const m = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 3)
  for (let i = 0; i < 3; i++) {
    m.setMatrixAt(i, new T.Matrix4().makeTranslation(0, 0, 5 * (i - 1)))
    m.setColorAt(i, new T.Color([0x007711, 0xffff00, 0x8800ff][i]))
  }
  let uploads = 0
  const draw = staticScene([m], () => uploads++)
  const c = new T.PerspectiveCamera(60, 1, 1, 10)
  const f = new T.Frustum()
  function look(z) {
    c.lookAt(0, 0, z)
    c.updateMatrixWorld()
    f.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
    )
    draw(f)
    assert.equal(m.count, 1)
    const color = new T.Color()
    m.getColorAt(0, color)
    assert.equal(color.getHex(), z > 0 ? 0x8800ff : 0x007711)
    const matrix = new T.Matrix4()
    m.getMatrixAt(0, matrix)
    assert.equal(matrix.elements[14], z)
  }
  look(-5)
  look(5)
  look(5)
  look(-5)
  assert.equal(uploads, 3)
})
