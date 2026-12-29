import { test } from 'node:test'
import assert from 'node:assert/strict'
import { theatre, step, second } from '../src/theatre/world.js'
import { rehearsal, nocturne } from '../src/theatre/music.js'
import { closingTheme, lantern, sendLights } from '../src/theatre/return.js'
const motif = [67, 36, 57, 50, 41, 71, 52]
test('each lamp requires a tuned bassoon call and an audible response in that same bar', () => {
  for (const mode of ['all', 'solo', 'incomplete', 'practice']) {
    const w = theatre(),
      r = rehearsal({ ...nocturne(motif), practice: mode === 'practice' })
    if (mode === 'solo') r.choice = 0
    const calls = r.score.notes.filter((n) => !n.voice)
    while (r.beat < r.score.beats) {
      const n = calls.find((n) => n.at <= r.beat && n.end > r.beat)
      const pitch = mode === 'incomplete' && n?.m % 12 === 7 ? 0 : n?.m
      if (r.beat > 63) assert.equal(closingTheme(r), null)
      step(w, { pitch, id: n?.at }, r)
    }
    assert.deepEqual(closingTheme(r), mode === 'all' ? motif : null)
    assert.equal(r.signals, mode === 'all' ? 127 : mode === 'incomplete' ? 111 : 0)
  }
})
test('after applause the second bassoon returns the seven exact pitches and 96 coloured lanterns rise and fall', () => {
  const w = theatre()
  w.applause = w.time + 3.4
  sendLights(w, motif)
  const heard = [],
    colours = new Set()
  let peak = 0
  while (w.finale) {
    step(w, {})
    const n = w.voices[second.voice]
    if (n && n.m !== heard.at(-1)) heard.push(n.m)
    const lamps = w.people.flatMap((_, i) => lantern(w, i) ?? [])
    if (w.time < 4) assert.ok(!n && !lamps.length)
    for (const lamp of lamps) colours.add(lamp.colour)
    peak = Math.max(peak, lamps.filter((l) => l.lift === 1).length)
    assert.ok(w.time < 12)
  }
  assert.deepEqual(heard, motif)
  assert.equal(peak, 96)
  assert.equal(colours.size, 7)
  assert.equal(w.signatures, 0)
  assert.ok(!w.voices[second.voice])
})
