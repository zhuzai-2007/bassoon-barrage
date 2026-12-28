import test from 'node:test'
import assert from 'node:assert/strict'
import { stroke } from '../src/theatre/conducting.js'
import { theatre, step, dt } from '../src/theatre/world.js'
import { rehearsal, repertoire, ferry } from '../src/theatre/music.js'
import { tide } from '../src/theatre/band.js'

test('right-hand four pattern gives a local ictus, rebound and pickup at every tempo', () => {
  for (let n = -4; n <= 8; n++) {
    const beat = stroke(n)
    assert.deepEqual(beat, stroke(n + 4))
    assert.ok(stroke(n - 0.01).y > beat.y && stroke(n + 0.01).y > beat.y)
    assert.ok(Math.abs(stroke(n - 0.00001).x - beat.x) < 0.0001)
  }
  assert.ok(stroke(0).y < stroke(2).y)
  assert.ok(stroke(1).x > 0 && stroke(2).x < 0)
  assert.ok(stroke(3.36).y > stroke(3).y)
})

test('tempo changes preserve score position, pitch, conductor sync and real breath time', () => {
  const slow = theatre(),
    fast = theatre(),
    s = rehearsal(ferry),
    f = rehearsal(ferry)
  for (let j = 0; j < 200; j++) {
    const opts = { pitch: 57, id: 1, breath: true }
    step(slow, { ...opts, tempo: -1 }, s)
    step(fast, { ...opts, tempo: 1 }, f)
    assert.equal(fast.beat, f.beat + 4)
    assert.equal(slow.beat, s.beat + 4)
    assert.equal(fast.voices[0].m, slow.voices[0].m)
    assert.equal(fast.breath.air, slow.breath.air)
  }
  assert.ok(f.beat > s.beat && f.tempo === ferry.bpm * 1.15 && s.tempo === ferry.bpm * 0.72)
  const before = s.beat
  step(slow, {}, s)
  assert.ok(Math.abs(s.beat - before - (dt * s.tempo) / 60) < 1e-9)
  Object.assign(fast, { x: 0, z: -10, sit: false })
  for (let i = 0; i < 100; i++) {
    step(fast, { tempo: 1 }, f)
    step(slow, {}, s)
  }
  assert.equal(f.tempo, ferry.bpm)
  assert.equal(s.tempo, ferry.bpm)
  const duet = rehearsal(repertoire.find((r) => !r.interactive))
  step(slow, { tempo: -1 }, duet)
  assert.equal(duet.tempo, duet.score.bpm)
})

test('the full band can still answer and play percussion at both extremes', () => {
  for (const tempo of [1, -1]) {
    const w = theatre(),
      r = rehearsal(tide)
    while (r.beat < tide.beats) {
      const n = tide.notes.find((n) => !n.voice && n.at <= r.beat && r.beat < n.end)
      step(w, { pitch: n?.m, id: n?.at, tempo }, r)
    }
    assert.equal(r.entries, 16)
    assert.ok(r.drumEntries >= 3)
    assert.equal(r.wrong, 0)
    assert.equal(r.miss, 0)
  }
})
import { curtainCall } from '../src/theatre/conducting.js'
test('the conductor turns toward actual applause before bowing and returning', () => {
  const w = theatre()
  w.applause = 3.4
  w.time = 1.7
  assert.equal(curtainCall(w).turn, 0)
  w.people[7].applauded = true
  const pose = curtainCall(w)
  assert.equal(pose.turn, 1)
  assert.equal(pose.bow, 1)
  assert.equal(pose.lower, 1)
  w.time = 0.78
  assert.ok(curtainCall(w).turn > 0)
  assert.equal(curtainCall(w).bow, 0)
  w.time = 3.4
  assert.equal(curtainCall(w).turn, 0)
  assert.equal(curtainCall(w).lower, 0)
})
test('the conductor looks up to the correct gallery on the pickup and releases for the answer', () => {
  for (const side of [-1, 1]) {
    const w = theatre(),
      r = rehearsal(ferry)
    Object.assign(w, { gallery: side, x: side * 10.7, z: 2, y: 3.95, stand: 1, home: false })
    while (r.beat < 0) step(w, {}, r)
    assert.ok(w.invite > 0.95 && w.leadPitch > 0.3 && w.leadYaw * side < -0.95)
    while (r.beat < 2) step(w, { pitch: 50, id: 1 }, r)
    assert.equal(w.invite, 0)
    assert.ok(r.answer)
  }
  const w = theatre(),
    r = rehearsal(ferry)
  Object.assign(w, { x: 0, z: -10, stand: 1, home: false })
  while (r.beat < 0.2) step(w, {}, r)
  assert.equal(w.invite, 0)
})
