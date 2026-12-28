import { test } from 'node:test'
import assert from 'node:assert/strict'
import { excerpt, staffStep, engrave } from '../src/theatre/part.js'
import { nocturne, rehearsal, ferry } from '../src/theatre/music.js'
import { tide } from '../src/theatre/band.js'
import { step, theatre } from '../src/theatre/world.js'
test('bass clef positions, ledgers and final double bar for each interactive score', () => {
  assert.deepEqual([36, 43, 53, 57, 60, 71].map(staffStep), [-4, 0, 6, 8, 10, 16])
  for (const score of [ferry, tide, nocturne([36, 67, 52, 57, 41, 50, 71])]) {
    for (let first = 0; first < score.beats; first += 4) {
      const page = engrave(score, first)
      assert.equal(page.match(/ellipse/g).length, first === score.beats - 4 ? 2 : 4)
      assert.ok(!page.includes('NaN'))
    }
  }
})
test('practising the end includes the prior bar and all responders without claiming rewards or applause', () => {
  const w = theatre()
  w.tickets.pilot = 'accepted'
  const score = excerpt(ferry, 7),
    r = rehearsal(score)
  assert.equal(score.first, 6)
  assert.equal(score.bpm, 67)
  assert.equal(score.notes[0].at, 0)
  assert.equal(ferry.notes.at(-1).end > 30, true)
  while (r.beat < score.beats) {
    r.choice = r.beat < 4 ? 1 : 2
    const n = score.notes.find((n) => !n.voice && r.beat >= n.at && r.beat < n.end)
    step(w, { pitch: n?.m, id: n?.at }, r)
  }
  assert.equal(r.entries, 2)
  assert.equal(w.tickets.pilot, 'accepted')
  assert.ok(!w.applause)
})
