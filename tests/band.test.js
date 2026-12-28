import test from 'node:test'
import assert from 'node:assert/strict'
import { byVoice, auditions, trumpetValves, hornValves } from '../src/theatre/seating.js'
import { rehearsal, choose, root } from '../src/theatre/music.js'
import { tide } from '../src/theatre/band.js'
import { step, theatre } from '../src/theatre/world.js'
test('band score: playable, monophonic parts at all 46 seats with real sampled pitches', () => {
  const r = rehearsal(tide),
    w = theatre(),
    heard = new Set(),
    strikes = new Set()
  assert.equal(auditions.size, 18)
  for (const [i, t] of auditions) root(i, t.pitch)
  assert.equal(trumpetValves(58), 0)
  assert.equal(trumpetValves(60), 5)
  for (const [i, s] of byVoice.entries()) {
    assert.equal(s.voice, i)
    let end = 0
    for (const n of tide.notes.filter((n) => n.voice === i)) {
      assert.ok(n.at >= end && n.at < n.end && n.end <= tide.beats)
      end = n.end
    }
  }
  let peak = 0
  while (r.beat < tide.beats) {
    const n = tide.notes.find((n) => !n.voice && n.at <= r.beat && r.beat < n.end)
    step(w, { pitch: n?.m, id: n?.at }, r)
    peak = Math.max(peak, w.voices.filter(Boolean).length)
    w.voices.forEach((v, i) => {
      if (!v) return
      root(i, v.m)
      heard.add(i)
      if (byVoice[i].section === 4) {
        assert.ok(w.strikes[i] >= 0)
        strikes.add(i)
      } else if (i && i !== 6) assert.ok(w.lifts[i] >= 0.99)
    })
  }
  assert.equal(r.entries, 16)
  assert.equal(r.drumEntries, 16)
  assert.equal(heard.size, 46)
  assert.equal(strikes.size, 4)
  assert.ok(peak >= 43)
})
test('band cues separate winds, brass and sustained-call percussion, release cuts all sections', () => {
  for (const [choice, duration, expected] of [
    [3, 0, []],
    [1, 2, [1]],
    [2, 2, [2]],
    [3, 0.55, [1, 2]],
    [3, 2, [1, 2, 4]],
  ]) {
    const r = rehearsal(tide),
      w = theatre()
    choose(r, choice)
    while (r.beat < 2.3) step(w, { pitch: r.beat < duration ? (r.beat < 1 ? 50 : 57) : 0 }, r)
    assert.deepEqual(
      [...new Set(w.voices.flatMap((n, i) => (n ? [byVoice[i].section] : [])))].sort(),
      expected,
    )
    choose(r, 0)
    step(w, {}, r)
    assert.equal(w.voices.filter(Boolean).length, 0)
  }
})

test('F horn levers track concert pitches and hold through small tuning bends', () => {
  const down = [0, 2, 1, 3, 3, 5, 4, 6]
  const open = [41, 48, 53, 57, 60, 65, 67, 69, 72, 74, 76, 77]
  for (let pitch = 40; pitch <= 64; pitch++) {
    const mask = hornValves(pitch)
    assert.ok(open.includes(pitch + down[mask]))
    assert.equal(hornValves(pitch + 0.39), mask)
    assert.equal(hornValves(pitch - 0.4), mask)
  }
  assert.equal(hornValves(57), 0)
  assert.equal(hornValves(56), 2)
  assert.equal(hornValves(55), 1)
  assert.equal(hornValves(), 0)
})

test('the orchestra wash tracks the sounding section and releases on exit', () => {
  const w = theatre()
  const r = rehearsal(tide)
  while (r.beat < 2.55) {
    const n = tide.notes.find((n) => !n.voice && n.at <= r.beat && r.beat < n.end)
    step(w, { pitch: n?.m, id: n?.at }, r)
  }
  assert.equal(w.lights.fade, 1)
  assert.ok(w.lights.answer > 0)
  assert.ok(Number.isFinite(w.lights.x) && Number.isFinite(w.lights.z))
  for (let i = 0; i < 160; i++) step(w, {})
  assert.equal(w.lights.fade, 0)
})
