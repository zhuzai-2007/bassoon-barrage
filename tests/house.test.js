import assert from 'node:assert/strict'
import test from 'node:test'
import { ear, moveSeat, ticket } from '../src/theatre/house.js'
import { theatre, audience, step } from '../src/theatre/world.js'
import { byVoice } from '../src/theatre/seating.js'
import { mix } from '../src/theatre/audio.js'
import { hearBand } from '../src/theatre/balance.js'
import { rehearsal, ferry } from '../src/theatre/music.js'

test('96 named listeners, navigation respects row ends and the stage', () => {
  const w = theatre()
  assert.equal(new Set(audience.map((_, i) => ticket(i).split('·')[1])).size, 96)
  for (let i = 0; i < 96; i++) {
    w.listen = i
    assert.equal(ear(w).x, audience[i].x)
    assert.ok(moveSeat(i, 'ArrowUp') >= 0)
    assert.ok(moveSeat(i, 'ArrowDown') < 96)
    assert.equal(Math.floor(moveSeat(i, 'ArrowLeft') / 16), Math.floor(i / 16))
    assert.equal(Math.floor(moveSeat(i, 'ArrowRight') / 16), Math.floor(i / 16))
  }
  assert.equal(moveSeat(7, 'ArrowRight'), 8)
})
function monitor(w, i) {
  w.listen = i
  const channels = []
  mix(
    { play: (id, n, gain, pan, wall) => (channels[id] = { gain, pan, wall }), stop: () => {} },
    w,
    null,
    0.49,
  )
  return channels
}
test('moving the listening point pans and attenuates the bassoon, leaving the soloist in place', () => {
  const w = theatre()
  step(w, { pitch: 57, id: 1 })
  const front = monitor(w, 0)[0],
    right = monitor(w, 15)[0],
    rear = monitor(w, 80)[0]
  assert.ok(front.gain > rear.gain)
  assert.equal(front.gain, right.gain)
  assert.ok(front.pan * right.pan < 0)
  assert.equal(w.x, 0)
  assert.equal(w.z, 3.2)
  assert.deepEqual(monitor(w, null)[0], { gain: 1, pan: 0, wall: false })
  w.z = -11
  assert.equal(monitor(w, 0)[0].wall, true)
})
test('opposite seats remember different accompanying instruments from the same mix', () => {
  const w = theatre()
  const outer = byVoice.filter((p) => p.z === 3.2 && Math.abs(p.x) > 7).sort((a, b) => a.x - b.x)
  assert.equal(outer.length, 2)
  for (const s of outer) w.voices[s.voice] = { v: 1 }
  hearBand(w, null, audience, 0.5)
  assert.equal(w.people[0].best, outer[0].voice)
  assert.equal(w.people[15].best, outer[1].voice)
  const channels = monitor(w, 15)
  assert.ok(channels[outer[1].voice].gain > channels[outer[0].voice].gain)
  w.voices[outer[0].voice].v = 0
  hearBand(w, null, audience, 10)
  assert.equal(w.people[0].best, outer[1].voice)
  step(w, {}, rehearsal(ferry))
  assert.ok(w.people.every((a) => a.best == null))
})

test('a short trombone entry turns only its own listeners after their individual delays and pans the optional opera glasses', () => {
  const w = theatre()
  w.listen = 88
  const initial = ear(w)
  step(w, { test: { voice: 6, m: 53, id: 'short' } })
  const a = w.people[88]
  assert.equal(a.gaze.voice, -1)
  assert.notEqual(a.gaze.start, w.people[10].gaze.start)
  for (let i = 0; i < 88; i++) step(w, {})
  for (const guest of w.people) assert.equal(guest.gaze.voice, guest.wish.voice === 6 ? 6 : -1)
  assert.equal(ear(w).yaw, initial.yaw)
  w.scope = true
  assert.ok(Math.abs(ear(w).yaw - initial.yaw) > 0.1)
  assert.ok(Math.abs(ear(w).gaze.x - byVoice[6].x) < 0.45)
  for (let i = 0; i < 400; i++) step(w, {})
  assert.equal(a.gaze.voice, -1)
  assert.equal(ear(w).yaw, initial.yaw)
})
