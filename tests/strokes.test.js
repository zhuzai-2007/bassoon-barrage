import { test } from 'node:test'
import assert from 'node:assert/strict'
import { strokePose } from '../src/theatre/percussion.js'
import { trialNote, root } from '../src/theatre/music.js'
import { theatre, step } from '../src/theatre/world.js'
import { byVoice } from '../src/theatre/seating.js'

test('four mallet arcs keep a rigid shaft and meet the skin, plate or triangle on the onset', () => {
  for (let part = 0; part < 4; part++) {
    for (const j of part === 1 ? [0, 1] : [0]) {
      const at = strokePose(part, j, j, 0, Infinity)
      const length = (p) => Math.hypot(...p.handAt.map((x, i) => x - p.tip[i]))
      for (const p of [
        strokePose(part, j, 1 - j, 1, 0.18),
        strokePose(part, j, j, 0.12, Infinity),
      ]) {
        assert.ok(Math.abs(length(at) - length(p)) < 1e-10)
        assert.ok(Math.hypot(...p.tip.map((x, i) => x - at.tip[i])) > 0.09)
      }
      const [x, y, z] = at.tip
      if (part === 0) assert.ok(Math.abs(z + 0.065 - 0.461) < 0.02 && Math.hypot(x, y - 1.1) < 0.38)
      else if (part === 1) assert.ok(Math.abs(y - 0.024 - 1.18) < 0.005 && Math.abs(x) < 0.2)
      else if (part === 2) assert.ok(Math.abs(y - 0.033 - 1.32) < 0.005 && Math.abs(x) < 0.41)
      else assert.ok(Math.abs(y + 0.011 - 1.297) < 0.005 && Math.abs(z - 0.56) < 0.005)
    }
  }
})
test('tenor and bass slide travel changes audible pitch and settles on the requested position', () => {
  for (const [instrument, fundamental, lowest] of [
    ['trombone', 53, 48],
    ['bassTrombone', 46, 40],
  ]) {
    const w = theatre(),
      voice = byVoice.find((s) => s.instrument === instrument).voice
    for (let m = fundamental; m >= lowest; m--) {
      const note = trialNote(voice, m)
      assert.equal(note.id, trialNote(voice, fundamental).id)
      for (let i = 0; i < 90; i++) {
        step(w, { test: note })
        if (!w.voices[voice]) continue
        assert.ok(Math.abs(w.voices[voice].m + 6 * w.slides[voice] - fundamental) < 1e-8)
        assert.ok(root(voice, w.voices[voice].m))
      }
      assert.equal(w.voices[voice].m, m)
      assert.equal(w.slides[voice], (fundamental - m) / 6)
    }
  }
})

test('the full slide of each trombone runs between the staggered occupied desks ahead', () => {
  for (const s of byVoice.filter((s) => s.instrument.toLowerCase().includes('trombone'))) {
    const horizon = s.z + 2.75
    const seats = byVoice.filter((p) => p.z > s.z && p.z < horizon)
    assert.ok(seats.length)
    for (const p of seats) {
      const rail = s.x + (p.z - s.z) * Math.tan(s.bearing) - (s.voice === 6 ? 0.215 : 0)
      assert.ok(Math.abs(p.x - rail) > 0.47)
    }
  }
})
