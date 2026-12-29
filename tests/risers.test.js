import assert from 'node:assert/strict'
import { test } from 'node:test'
import { seats, rise, stageHeight } from '../src/theatre/seating.js'
import { theatre, step, deskX } from '../src/theatre/world.js'
test('the raised low brass and percussion decks support each chair, stand and player', () => {
  assert.equal(seats.filter((s) => s.y === rise).length, 6)
  assert.equal(seats.filter((s) => s.y === 2 * rise).length, 4)
  for (const s of seats) {
    assert.equal(s.y, stageHeight(s.x, s.z))
    if (s.name !== 'percussion') assert.equal(s.y, stageHeight(deskX(s), s.z + 0.66))
  }
  const w = Object.assign(theatre(), { x: 0, y: 0, z: -1.8, stand: 1, home: false })
  for (const [z, ticks, height] of [
    [-1, 67, rise],
    [-1, 110, rise * 2],
    [1, 110, rise],
    [1, 67, 0],
  ]) {
    for (let i = 0; i < ticks; i++) {
      const h = w.y
      step(w, { z })
      assert.ok(Math.abs(w.y - h) < 0.02)
    }
    assert.equal(w.y, height)
  }
  assert.ok(Math.abs(w.z + 1.8) < 1e-5)
  assert.equal(stageHeight(10.96, -4.5), 0)
  assert.equal(stageHeight(-10.96, -4.5), 0)
})
