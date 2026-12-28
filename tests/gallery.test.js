import assert from 'node:assert/strict'
import { test } from 'node:test'
import { theatre, interact, step } from '../src/theatre/world.js'
import { onDeck, deckHeight, platform, atLift } from '../src/theatre/gallery.js'
import { rehearsal, ferry } from '../src/theatre/music.js'
import { startTour } from '../src/theatre/tuning.js'
function walk(w, axis, to) {
  const input = { [axis]: Math.sign(to - w[axis]) }
  for (let i = 0; i < 1200 && Math.abs(w[axis] - to) > 0.011; i++) step(w, input)
  assert.ok(Math.abs(w[axis] - to) < 0.02, [axis, to, w.x, w.z].join())
}
for (const side of [-1, 1])
  test('walk up to a lift, lead the band from the gallery and return ' + side, () => {
    const w = theatre()
    walk(w, 'z', 4.84)
    walk(w, 'x', 10.31 * side)
    walk(w, 'z', -3.9)
    assert.ok(atLift(w))
    interact(w)
    for (let i = 0; i < 400; i++) {
      const prev = w.y
      step(w, { x: -side, z: 1, pitch: 48, id: 1 })
      assert.equal(w.y, platform(w, side))
      assert.ok(w.y >= prev)
      assert.ok(w.voices[0])
    }
    assert.equal(w.gallery, side)
    assert.equal(w.y, deckHeight)
    assert.ok(!startTour(w))
    for (let i = 0; i < 540; i++) step(w, { z: 1 })
    assert.ok(onDeck(w.x, w.z) && w.z > 5.5)
    for (let i = 0; i < 140; i++) step(w, { x: -side })
    assert.ok(onDeck(w.x, w.z))
    const r = rehearsal(ferry)
    while (r.beat < 3) step(w, { pitch: 50, id: 2 }, r)
    assert.equal(r.entries, 1)
    walk(w, 'z', -4.42)
    interact(w)
    for (let i = 0; i < 400; i++) step(w, {})
    assert.equal(w.y, 0)
    assert.equal(w.gallery, 0)
    walk(w, 'z', 4.82)
    walk(w, 'x', 0)
  })
