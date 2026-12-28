import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sixKeys } from '../src/theatre/woodwind.js'
import { theatre, step } from '../src/theatre/world.js'
test('main key rigs transpose to written notes and cross the clarinet register break', () => {
  for (const [name, concert] of [
    ['altoSax', 58],
    ['tenorSax', 53],
    ['baritoneSax', 46],
    ['flute', 67],
    ['oboe', 67],
    ['piccolo', 79],
  ])
    assert.equal(sixKeys(name, concert), 7)
  for (const [name, b] of [
    ['clarinet', 69],
    ['bassClarinet', 57],
  ]) {
    assert.equal(sixKeys(name, b - 1), 0)
    assert.equal(sixKeys(name, b), 63)
  }
  assert.equal(sixKeys('flute', 74), 62)
  assert.equal(sixKeys('flute', 62), 63)
})
test('woodwind fingers close before the note speaks and relax on release', () => {
  const w = theatre()
  const test = { voice: 1, m: 69, id: 1, at: 0 }
  step(w, { test })
  const fingers = w.woodKeys[1]
  assert.ok(fingers[0] > 0 && fingers[0] < 1)
  assert.ok(!w.voices[1])
  for (let j = 0; j < 40; j++) step(w, { test })
  assert.equal(w.voices[1].m, 69)
  assert.deepEqual(fingers, [1, 1, 0, 0, 0, 0])
  for (let j = 0; j < 7; j++) step(w, {})
  assert.deepEqual(fingers, [0, 0, 0, 0, 0, 0])
})
