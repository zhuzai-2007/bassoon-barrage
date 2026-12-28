import test from 'node:test'
import assert from 'node:assert/strict'
import { theatre, step } from '../src/theatre/world.js'
import { startTour, stationIndex, stations, distance } from '../src/theatre/tuning.js'
import { mix } from '../src/theatre/audio.js'
const a = { pitch: 57, id: 1 }
function ticks(w, n, input = {}) {
  for (let k = 0; k < n; k++) step(w, input)
}
function walk(w, axis, to) {
  const input = { [axis]: Math.sign(to - w[axis]) }
  for (let i = 0; i < 1800 && Math.abs(to - w[axis]) > 0.011; i++) step(w, input)
  assert.ok(Math.abs(to - w[axis]) < 0.02, JSON.stringify([axis, to, w.x, w.z]))
}
function begin() {
  const w = theatre()
  assert.ok(startTour(w, () => 0))
  assert.deepEqual(w.tuning.offset, [0, 22, -22])
  walk(w, 'z', 4.85)
  walk(w, 'x', -4)
  return w
}
function align(w, i, tune) {
  assert.equal(stationIndex(w), i)
  if (tune) ticks(w, 110, { tune })
  ticks(w, 620, a)
  assert.ok(w.tuning.solved[i])
  ticks(w, 12)
  assert.ok(!w.voices[stations[i].voice])
}
test('walk the entire sound check through the wings and stalls, tune both directions and finish once', () => {
  const w = begin()
  align(w, 0, 0)
  walk(w, 'x', -10.4)
  walk(w, 'z', -9.5)
  walk(w, 'x', 4)
  align(w, 1, -1)
  walk(w, 'x', -10.4)
  walk(w, 'z', 5)
  walk(w, 'x', -7.42)
  walk(w, 'z', 15.4)
  walk(w, 'x', 0)
  walk(w, 'z', 25.7)
  walk(w, 'x', -3.2)
  align(w, 2, 1)
  assert.equal(w.tuning.done, true)
  const time = w.tuning.elapsed
  ticks(w, 240, { tune: 1 })
  assert.equal(w.tuning.elapsed, time)
  assert.ok(startTour(w, () => 0.92))
  assert.deepEqual(w.tuning.solved, [false, false, false])
  assert.equal(w.tuning.offset[2], 0)
})
test('equal detuning, wrong notes, interruptions and rests do not count', () => {
  const w = begin()
  ticks(w, 110, { lip: 1, tune: 1 })
  ticks(w, 520, a)
  assert.equal(w.tuning.hold, 0)
  assert.equal(w.tuning.solved[0], false)
  ticks(w, 110, { lip: -1, tune: -1 })
  ticks(w, 530, { pitch: 55, id: 2 })
  assert.equal(w.tuning.solved[0], false)
  for (let i = 0; i < 500 && w.tuning.hold < 0.3; i++) step(w, a)
  assert.ok(w.tuning.hold >= 0.3)
  ticks(w, 1)
  assert.equal(w.tuning.hold, 0)
  ticks(w, 540, { ...a, duck: true })
  assert.ok(!w.tuning.solved[0])
  ticks(w, 40)
  for (let i = 0; i < 460 && w.tuning.elapsed % 3.48 < 2.4; i++) step(w, {})
  ticks(w, 70, a)
  assert.equal(w.tuning.hold, 0)
  assert.equal(w.tuning.beats, null)
})
test('roaming principals have solid positions and pan from the actual room', () => {
  const w = theatre()
  startTour(w, () => 0)
  ticks(w, 36, { tune: 1 })
  assert.deepEqual(w.tuning.offset, [0, 22, -22])
  const voices = []
  mix(
    { play: (id, n, gain, pan, wall) => (voices[id] = { gain, pan, wall }), stop: () => {} },
    w,
    null,
    0,
  )
  assert.ok(voices[2].pan < 0 && voices[4].pan > 0)
  assert.ok(voices[2].gain > voices[4].gain)
  assert.ok(!voices[2].wall && voices[4].wall)
  walk(w, 'z', 4.85)
  walk(w, 'x', -4)
  ticks(w, 120, { z: 1 })
  assert.ok(distance(w, stations[0]) >= 1.54 && distance(w, stations[0]) < 1.57)
  w.tuning = null
  ticks(w, 60, { z: 1 })
  assert.equal(startTour(w), false)
})
import { replyNote } from '../src/theatre/tuning.js'
import { scale, root } from '../src/theatre/music.js'
test('after tuning, a fresh phrase returns after two beats, preserving rests and releases', () => {
  const w = begin()
  align(w, 0, 0)
  ticks(w, 24, { pitch: 48, id: 2 })
  ticks(w, 24)
  ticks(w, 35, { pitch: 52, id: 3 })
  ticks(w, 67)
  assert.ok(!w.voices[2])
  ticks(w, 1)
  assert.equal(w.voices[2].m, 60)
  ticks(w, 24)
  assert.ok(!w.voices[2])
  ticks(w, 24)
  assert.equal(w.voices[2].m, 64)
  ticks(w, 35)
  assert.ok(!w.voices[2])
  ticks(w, 30, a)
  walk(w, 'x', -7)
  assert.equal(w.tuning.echo, null)
  ticks(w, 100)
  assert.ok(!w.voices[2])
})
test('all response intervals have samples over the entire keyboard', () => {
  assert.deepEqual(
    stations.map((s) => replyNote(s, 57)),
    [69, 50, 60],
  )
  for (const s of stations)
    for (const base of [36, 48, 60])
      for (const pitch of scale) {
        assert.ok(root(s.voice, replyNote(s, base + pitch)).file)
      }
})
test('a sharp reed can be corrected by ear even after overshooting half a semitone', () => {
  const w = begin()
  const note = { ...a, setup: { index: 1, trim: 30 } }
  ticks(w, 75, { ...note, lip: 1 })
  assert.ok(w.voices[0].cents > 50)
  assert.equal(w.voices[0].note, 57)
  ticks(w, 310, { ...note, lip: -1 })
  ticks(w, 620, note)
  assert.ok(w.tuning.solved[0])
})
