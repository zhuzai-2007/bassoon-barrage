import { test } from 'node:test'
import assert from 'node:assert/strict'
import { theatre, step } from '../src/theatre/world.js'
function walk(w, axis, to) {
  const input = { [axis]: Math.sign(to - w[axis]) }
  for (let i = 0; i < 1800 && Math.abs(to - w[axis]) > 0.011; i++) step(w, input)
  assert.ok(Math.abs(to - w[axis]) < 0.02, JSON.stringify([axis, to, w.x, w.z]))
}
import { embark, docked, vessel, overWater, duration } from '../src/theatre/voyage.js'
import { scale } from '../src/theatre/music.js'
function walkToPier() {
  const w = theatre()
  assert.ok(!embark(w))
  walk(w, 'z', 4.85)
  walk(w, 'x', 7.42)
  walk(w, 'z', 15.5)
  walk(w, 'x', 0)
  walk(w, 'z', 24)
  walk(w, 'x', 2)
  walk(w, 'z', 34.86)
  assert.ok(docked(w))
  return w
}
test('walk the pier, stop at railings, board, cross and return on the actual deck', () => {
  const w = walkToPier()
  walk(w, 'x', -7.64)
  for (let i = 0; i < 200; i++) step(w, { x: -1, z: 1 })
  assert.ok(!overWater(w.x, w.z) && w.x >= -7.65 && w.z <= 35.41)
  assert.equal(embark(w), false)
  walk(w, 'x', 2)
  const dock = w.z
  assert.ok(embark(w))
  let far = 0
  for (let i = 0; i < duration * 120 + 1; i++) {
    step(w, { x: 1, z: -1 })
    far = Math.max(far, w.z)
    if (w.voyage?.time > 1.2 && w.voyage.time < duration - 1.2) {
      const boat = vessel(w)
      assert.equal(w.x, boat.x + 2.75)
      assert.equal(w.z, boat.z)
      assert.ok(Math.abs(w.y - boat.y - 1.045) < 1e-8)
    }
  }
  assert.ok(far > 40)
  assert.equal(w.voyage, null)
  assert.equal(w.lamps, 0)
  assert.ok(Math.abs(w.z - dock) < 0.03)
  walk(w, 'z', 25)
})
test('light seven pitch classes only with sustained, in-tune sound, then return early', () => {
  const w = walkToPier()
  embark(w)
  function play(pitch, n, other = {}) {
    for (let i = 0; i < n; i++) step(w, { pitch, id: pitch, ...other })
  }
  play(48, 140)
  assert.equal(w.lamps, 0)
  play(48, 25)
  play(0, 6)
  play(48, 20)
  play(0, 1)
  play(50, 60, { duck: true })
  play(0, 90)
  play(52, 80, { setup: { index: 1, trim: 30 } })
  assert.equal(w.lamps, 0)
  for (const n of scale) play(48 + n, 43)
  assert.equal(w.lamps, 127)
  assert.ok(w.festival > 0)
  const t = w.festival
  play(60, 100)
  assert.equal(w.festival, t)
  embark(w)
  play(0, 1100)
  assert.equal(w.voyage, null)
  assert.ok(docked(w))
  assert.equal(w.lamps, 127)
})
import { startTour } from '../src/theatre/tuning.js'
test('repeat voyages preserve harbour lights but require a fresh performance for an encore', () => {
  const w = walkToPier()
  w.lamps = 127
  assert.ok(embark(w))
  assert.equal(startTour(w), false)
  for (let i = 0; i < 150; i++) step(w, {})
  for (const n of scale.slice(1)) for (let i = 0; i < 60; i++) step(w, { pitch: 48 + n, id: n })
  assert.equal(w.lamps, 127)
  assert.equal(w.voyage.played, 126)
  assert.ok(w.festival < 0)
  for (let i = 0; i < 60; i++) step(w, { pitch: 48, id: 9 })
  assert.ok(w.festival > 0)
})
