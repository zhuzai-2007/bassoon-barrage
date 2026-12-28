import { test } from 'node:test'
import assert from 'node:assert/strict'
import { desks, plans, changePlan } from '../src/theatre/desks.js'
import { rehearsal, choose, repertoire } from '../src/theatre/music.js'
import { tide } from '../src/theatre/band.js'
import { theatre, step, second } from '../src/theatre/world.js'
function session(lineups = plans()) {
  const w = theatre(),
    r = rehearsal(tide, lineups)
  w.tickets.usher = 'accepted'
  function until(beat) {
    while (r.beat < beat) {
      const n = tide.notes.find((n) => !n.voice && n.at <= r.beat && n.end > r.beat)
      step(w, { pitch: n?.m, id: n?.at }, r)
    }
  }
  return { w, r, until }
}
test('section choices intersect both rosters and switches respect the conductor lock', () => {
  const { w, r, until } = session()
  changePlan(r)
  until(1.7)
  changePlan(r)
  until(2.3)
  assert.equal(r.plan, 1)
  assert.equal(w.signal, 1)
  assert.deepEqual(
    w.voices.filter(Boolean).map((n) => n.voice),
    [second.voice],
  )
  assert.equal(r.drums, false)
  assert.equal(r.drumEntries, 0)
  until(6.25)
  assert.equal(r.plan, 0)
  assert.equal(w.signal, 7)
  assert.equal(r.drumEntries, 1)
  assert.equal(r.request.count, 1)
  choose(r, 0)
  until(6.33)
  assert.equal(w.signal, 0)
  assert.equal(w.voices.filter(Boolean).length, 0)
  choose(r, 2)
  changePlan(r)
  until(10.5)
  assert.equal(r.answer, 0)
  assert.equal(w.voices.filter(Boolean).length, 0)
  assert.equal(r.entries, 2)
})
test('muted desks do not prepare, play or fulfill percussion requests', () => {
  const { w, r, until } = session([desks('solo'), desks('pair')])
  until(3)
  assert.equal(w.signal, 0)
  assert.equal(r.entries, 0)
  changePlan(r)
  until(16)
  assert.equal(r.entries, 3)
  assert.equal(r.drumEntries, 0)
  assert.equal(w.tickets.usher, 'accepted')
  assert.equal(r.request.count, 0)
  assert.ok(w.lifts.every((l, i) => i === second.voice || !l))
  assert.ok(w.strikes.every((t) => t === -1))
})
test('a late triangle counts only on its stroke, and a cut before the strike gives no credit', () => {
  const selection = desks('pair')
  selection[45] = true
  const { w, r, until } = session([selection, desks('full')])
  until(2.67)
  assert.ok(r.drums)
  assert.equal(w.signal, 5)
  assert.equal(r.entries, 1)
  assert.equal(r.drumEntries, 0)
  choose(r, 0)
  until(3.5)
  assert.equal(w.strikes[45], -1)
  choose(r, 3)
  until(7.1)
  assert.equal(r.drumEntries, 1)
  assert.equal(r.request.count, 1)
  assert.ok(w.strikes[45] > 0)
})
test('lineups are independent and leave other scores untouched', () => {
  assert.deepEqual(
    ['full', 'pair', 'winds', 'brass', 'drums', 'solo'].map(
      (name) => desks(name).filter(Boolean).length,
    ),
    [46, 2, 25, 18, 5, 1],
  )
  for (const score of repertoire.filter((s) => !s.band)) {
    const r = rehearsal(score, [desks('solo'), desks('solo')])
    changePlan(r)
    assert.equal(r.nextPlan, 0)
  }
})
test('conductor faces the actual desks, with one vote per seat and no cue after release', () => {
  const single = desks('pair')
  const { r, w, until } = session([single, desks('brass')])
  until(1.6)
  assert.equal(w.cueAngle, Math.atan2(-second.x, 6.2 - second.z))
  assert.deepEqual(
    r.responders.flatMap((v, i) => (v ? [i] : [])),
    [second.voice],
  )
  choose(r, 0)
  until(1.7)
  assert.equal(w.cueAngle, 0)
  assert.equal(r.responders.length, 0)
  assert.equal(w.voices.filter((v, i) => i && v).length, 0)
})
