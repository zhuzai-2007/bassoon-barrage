import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nocturne, rehearsal, keyName, keyPitch } from '../src/theatre/music.js'
import { step, theatre } from '../src/theatre/world.js'
import { embark } from '../src/theatre/voyage.js'
import { byVoice } from '../src/theatre/seating.js'
const phrase = [36, 67, 52, 57, 41, 50, 71]
test('a two-trip theme keeps its octaves and ignores duplicates and partial takes', () => {
  const w = theatre()
  Object.assign(w, { x: 2, y: 0.85, z: 34.9, stand: 1 })
  function play(tones) {
    assert.ok(embark(w))
    for (let i = 0; i < 200; i++) step(w, {})
    for (const pitch of tones) for (let i = 0; i < 65; i++) step(w, { pitch, id: pitch })
    embark(w)
    while (w.voyage) step(w, {})
  }
  play([36, 48, 67])
  assert.equal(w.premiere, null)
  play(phrase.slice(2))
  assert.deepEqual(w.premiere, phrase)
  play([50, 52])
  assert.deepEqual(w.premiere, phrase)
})
test('the custom concert can be conducted through all 46 seats without awarding the Tide commission', () => {
  const score = nocturne(phrase)
  const calls = score.notes.filter((n) => n.voice === 0)
  assert.deepEqual(
    calls.slice(0, 7).map((n) => n.m),
    phrase,
  )
  for (const n of score.notes) {
    if (!n.voice) {
      const key = keyName(n.m),
        ch = key.at(-1)
      assert.equal(keyPitch((/[A-Z]/.test(ch) ? 'Key' : 'Digit') + ch, key.startsWith('⇧')), n.m)
    }
    if (byVoice[n.voice].name.toLowerCase().includes('trombone'))
      assert.ok(n.slide >= 0 && n.slide <= 1)
  }
  const w = theatre(),
    r = rehearsal(score),
    players = new Set()
  w.tickets.usher = 'accepted'
  while (r.beat < score.beats) {
    const n = calls.find((n) => n.at <= r.beat && r.beat < n.end)
    step(w, { pitch: n?.m, id: n?.at }, r)
    w.voices.forEach((v, i) => {
      if (v) players.add(i)
    })
  }
  assert.equal(players.size, 46)
  assert.equal(r.entries, 16)
  assert.equal(w.tickets.usher, 'accepted')
  assert.equal(r.wrong, 0)
})
test('invalid saved themes cannot inject pitches or replace concert scores', () => {
  for (const bad of [
    null,
    {},
    [],
    [...phrase, 60],
    [36, 48, ...phrase.slice(2)],
    [-12, ...phrase.slice(1)],
    [37, ...phrase.slice(1)],
  ])
    assert.equal(nocturne(bad), null)
})
