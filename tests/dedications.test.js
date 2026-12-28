import { test } from 'node:test'
import assert from 'node:assert/strict'
import { theatre, step } from '../src/theatre/world.js'
import { dedication, restoreSigns, waveAt } from '../src/theatre/dedications.js'
import { tide } from '../src/theatre/band.js'
import { rehearsal } from '../src/theatre/music.js'
import { excerpt } from '../src/theatre/part.js'
import { desks } from '../src/theatre/desks.js'
function play(w, dynamic, score = tide, plan = 'full', end = score.beats) {
  const r = rehearsal(score, [desks(plan)])
  const solo = score.notes.filter((n) => !n.voice)
  while (r.beat < end) {
    const n = solo.find((n) => n.at <= r.beat && r.beat < n.end)
    step(w, { pitch: n?.m, id: n?.at, dynamic }, r)
  }
}
test('each of the 96 programmes is unique and reachable in three full concerts', () => {
  const w = theatre()
  assert.equal(new Set(w.people.map((a, i) => JSON.stringify(dedication(i)))).size, 96)
  for (const dynamic of [0, 1, 2]) {
    play(w, dynamic)
    assert.equal(w.signatures, (dynamic + 1) * 32)
  }
  assert.ok(w.people.every((a) => a.signed && a.replies === 2))
})
test('one bar, silence from a desk, practice and a blocked view cannot replace two heard responses', () => {
  const w = theatre()
  play(w, 1, tide, 'full', 3.98)
  assert.ok(w.people.some((a) => a.replies === 1))
  play(w, 1, tide, 'solo', 10)
  play(w, 1, excerpt(tide, 0))
  assert.equal(w.signatures, 0)
  play(w, 1, tide, 'full', 7)
  assert.ok(w.signatures > 0)
  for (const a of w.people.filter((a) => a.signed)) {
    assert.equal(a.wish.level, 1)
    assert.ok(waveAt(a, w.time) > 0)
  }
  const away = theatre()
  Object.assign(away, { x: 0, z: -10, stand: 1, home: false })
  play(away, 1, tide, 'full', 12)
  assert.equal(away.signatures, 0)
})
test('invalid ids and duplicate ids do not count twice', () => {
  const w = theatre()
  restoreSigns(w, '[')
  restoreSigns(w, '[0,0,-1,7,96,"2"]')
  assert.equal(w.signatures, 2)
})
