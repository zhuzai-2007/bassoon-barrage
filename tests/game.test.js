import test from 'node:test'
import assert from 'node:assert/strict'
import { songs, song, positions, tracks } from '../public/score.js'
import { initial, step, input, target, hz } from '../public/game.js'
import { run } from './sim.js'
test('concert pitch, alternate slides, range', () => {
  assert.deepEqual(positions(40), [7])
  assert.deepEqual(positions(53), [1, 6])
  assert.deepEqual(positions(52), [2, 7])
  assert.deepEqual(positions(60), [3, 6])
  assert.deepEqual(tracks(60, 0, false), [1, 3])
  for (const piece of songs)
    for (const [r, part] of piece.parts.entries())
      for (const n of part) if (n.m) assert.ok(tracks(n.m, r, true).length)
})
test('one zone handles 2→3; no automatic rescue', () => {
  const s = initial(false, 0),
    score = song('positions', 60, 'E3 D#3 F3', 'G3/3')
  input(s, 0, 1)
  for (let i = 0; i < hz * 3; i++) {
    step(s, score)
    if (i === 100) assert.equal(s.pos, 2)
    if (i === 200) assert.equal(s.pos, 3)
  }
  assert.equal(target(s, 53), 2)
  assert.equal(s.pitch[0], 52)
})
test('sustained octave error, interrupted duration and recovery', () => {
  const s = initial(false, 0),
    score = song('cut', 60, 'F3/4', 'G3/4')
  input(s, 1, 0)
  for (let i = 0; i < hz; i++) step(s, score)
  assert.equal(s.pitch[1], 43)
  input(s, 1, 2)
  step(s, score)
  assert.equal(s.pitch[1], 67)
  input(s, 1, 1)
  input(s, 1, 3)
  step(s, score)
  assert.equal(s.pitch[1], 0)
  for (let i = 1; i < 57; i++) step(s, score)
  input(s, 1, 4)
  while (!s.done) step(s, score)
  assert.ok(s.cut[1] > 0.61 && s.cut[1] < 0.65)
  assert.ok(Math.abs(s.bad[1] - 1) < 0.01)
  assert.ok(s.total[1] > 3.99)
})
test('same physical stroke, glide, one collision and no repeat at rest', () => {
  for (const adv of [false, true]) {
    const s = initial(adv, 0),
      score = song('long', 60, 'F3/4', 'G3/4')
    input(s, 0, adv ? 5 : 3)
    step(s, score)
    assert.ok(s.pos > 1 && s.pos < 1.1)
    const pitches = new Set()
    while (!s.done) {
      step(s, score)
      pitches.add(s.pitch[0])
    }
    assert.ok(pitches.size > 25)
    assert.equal(s.pos, 6)
    assert.equal(s.hit, 1)
    assert.equal(s.safe, 0)
    assert.ok(s.loss > 0.42)
  }
})
test('A–D gameplay and degenerate policies', () => {
  const a = run('normal'),
    b = run('trick'),
    c = run('chaos'),
    d = run('recover')
  assert.ok(!a.hit && a.T > 90 && a.B === 100)
  assert.ok(b.clean && b.dry && b.T > 85 && b.B > 90)
  assert.ok(c.peak > 0.95 && c.eggs && c.angry > 0.75)
  assert.ok(d.eggs && d.end < 0.14)
  assert.ok(run('duck').B < 10)
  assert.ok(run('spam').hit === 0)
  for (let z = 0; z < 4; z++) assert.ok(run(z).T < 70)
  assert.ok(run('far').hit > run('far').clean)
})
test('complete catalogue and varied NPC actions', () => {
  for (const song of songs) {
    for (const adv of [true, false]) {
      const a = run('normal', song, adv),
        b = run('npc', song, adv)
      assert.ok(a.T > 75 && a.B > 95 && b.T > 50 && b.B > 50)
    }
  }
})
test('independent phrase articulation mutes only the missed entrance', () => {
  const score = song('air', 60, 'F3/4', 'G3 G3 - G3')
  const s = initial(false, 0, true)
  step(s, score)
  assert.ok(s.waiting)
  assert.equal(s.pitch[1], 0)
  input(s, 1, 1)
  step(s, score)
  assert.equal(s.pitch[1], 55)
  while (s.beat < 1.5) step(s, score)
  assert.equal(s.pitch[1], 55)
  while (s.beat < 3) step(s, score)
  assert.ok(s.waiting)
})

import { threat, player, duckDown, duckUp, drainKey, curtain } from '../public/game.js'
const advance = (s, score, n) => {
  for (let i = 0; i < n; i++) step(s, score)
}
test('real moving warning allows a 200ms response from stationary positions', () => {
  const score = song('timing', 60, 'F3/5', 'G3/5')
  for (let p = 1; p <= 5; p++) {
    const s = initial(true, 0)
    input(s, 0, p - 1)
    advance(s, score, hz)
    assert.equal(threat(s), 0)
    input(s, 0, 6)
    step(s, score)
    assert.ok(threat(s))
    const duck = structuredClone(s)
    const tick = s.tick
    while (!s.hit && !s.done) step(s, score)
    assert.equal(s.hit, 1)
    console.log('from', p, 'ms', Math.round(((s.tick - tick) * 1000) / hz))
    advance(duck, score, 24)
    input(duck, 1, duckDown)
    advance(duck, score, hz)
    assert.equal(duck.avoid, 1)
    input(duck, 1, 0)
    assert.equal(duck.duck, 1)
    input(duck, 1, duckUp)
    advance(duck, score, 22)
    assert.equal(duck.pitch[1], 43)
  }
})
test('drain disarms, respects rests and leaves the other part alone', () => {
  const score = song('water', 60, '- F3/3', 'G3/4'),
    s = initial(true, 0)
  input(s, 0, drainKey)
  input(s, 0, 6)
  advance(s, score, 78)
  assert.equal(s.pos, 1)
  assert.equal(s.hit + s.cut[0], 0)
  input(s, 0, 0)
  advance(s, score, 60)
  input(s, 0, drainKey)
  advance(s, score, hz)
  assert.ok(s.cut[0] > 0.65 && s.cut[0] < 0.7)
  assert.equal(s.cut[1] + s.bad[1], 0)
})
test('dizziness requires recent hits and expires', () => {
  const score = song('density', 60, 'F3/18', 'G3/18')
  for (const spacing of [1.35, 4.6]) {
    const s = initial(true, 0)
    for (let i = 0; i < 3; i++) {
      input(s, 0, 6)
      advance(s, score, 80)
      input(s, 0, 0)
      if (i < 2) advance(s, score, hz * spacing - 80)
    }
    assert.equal(s.hit, 3)
    assert.equal(s.stuns, Number(spacing < 2))
    advance(s, score, 3 * hz)
    assert.equal(s.dizzy, 0)
  }
})
test('NPC personality varies physical strokes, distinct closing reactions', () => {
  const counts = []
  for (let style = 0; style < 3; style++) {
    let seed = 7656,
      count = 0
    for (let i = 0; i < 24; i++) {
      const s = initial(),
        bot = player(0, style, () => (seed = (seed * 16807) % 2147483647) / 2147483647)
      while (!s.done) {
        bot(s, songs[0])
        step(s, songs[0])
      }
      count += s.hit
    }
    counts.push(count)
  }
  console.log('NPC total hits over 24 performances', counts)
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2])
  assert.equal(run('normal').ending, 'friends')
  assert.equal(run('ignore').ending, 'snub')
  assert.equal(run('chaos').ending, 'weary')
})
