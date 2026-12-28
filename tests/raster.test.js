import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { rasterizer } from '../src/theatre/raster.js'

// Memory-only image target for pixel checks. Rendering uses the production Three scene path.
function fixture() {
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: (im) => (ctx.image = im),
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.07, 65)
  const engine = rasterizer({ getContext: () => ctx })
  engine.setSize(64, 64)
  function paint() {
    camera.updateMatrixWorld()
    engine.render(scene, camera)
    return ctx.image.data.slice()
  }
  return { scene, camera, paint, engine }
}
function plane(color, z) {
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color }))
  m.position.z = z
  return m
}
const centre = 4 * (32 * 64 + 32)
test('cached architecture retains depth, exposes a cleared pixel after movement, and resizes', () => {
  const { scene, camera, paint, engine } = fixture()
  const wall = plane(0xff0000, -2),
    actor = plane(0x00ff00, -3)
  wall.userData.architecture = true
  scene.add(wall, actor)
  const start = paint()
  assert.ok(start[centre] > 240)
  assert.deepEqual(paint(), start)
  actor.position.z = -1
  assert.ok(paint()[centre + 1] > 230)
  actor.position.x = 5
  assert.deepEqual(paint(), start)
  camera.position.x = 2
  assert.ok(paint()[centre] < 60)
  camera.position.x = 0
  assert.deepEqual(paint(), start)
  engine.setSize(80, 80)
  const resized = paint()
  assert.equal(resized.length, 80 * 80 * 4)
  assert.ok(resized[4 * (40 * 80 + 40)] > 240)
})
test('a triangle crossing the near plane is clipped while a triangle behind the eye disappears', () => {
  const { scene, paint } = fixture()
  const shape = new T.BufferGeometry()
  shape.setAttribute(
    'position',
    new T.Float32BufferAttribute([-0.23, -0.25, -1, 0.23, -0.25, -1, 0, 0.3, 0.2], 3),
  )
  shape.computeVertexNormals()
  const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({ color: 0x00ff00, side: T.DoubleSide }))
  scene.add(mesh)
  const clipped = paint()
  assert.ok(clipped[centre + 1] > 220)
  assert.ok(clipped[1] < 60)
  mesh.position.z = 2
  assert.ok(paint()[centre + 1] < 60)
})
test('a shadow softens towards its edge and leaves the foreground untouched', () => {
  const { scene, paint } = fixture()
  const wall = plane(0xffffff, -1.5),
    shadow = plane(0xffffff, -1)
  shadow.material.transparent = true
  scene.add(wall, shadow)
  const shaded = paint()
  assert.ok(shaded[centre] < shaded[centre + 4 * 12])
  const front = plane(0xff0000, -0.75)
  scene.add(front)
  assert.ok(paint()[centre] > 240)
})

test('the follow spot relights cached stage pixels without accumulating brightness', () => {
  const { scene, paint } = fixture()
  const stage = plane(0x998855, -1.5)
  stage.userData.architecture = true
  scene.add(stage)
  const open = paint()
  const w = { x: 0, z: -1.5, lights: { fade: 1, lead: 1, answer: 0, x: 10, z: 10 } }
  scene.userData.performance = w
  const focused = paint()
  w.x = 8
  const dim = paint()
  assert.ok(focused[centre] > open[centre] && open[centre] > dim[centre])
  assert.deepEqual(paint(), dim)
  w.lights.fade = 0
  assert.deepEqual(paint(), open)
})
