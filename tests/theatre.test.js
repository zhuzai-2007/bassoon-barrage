import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import {
  ferry,
  repertoire,
  choose,
  perform,
  rehearsal,
  root,
  keyName,
  keyPitch,
} from '../src/theatre/music.js'
import { step, dt, theatre, interact, seats, audience, brass } from '../src/theatre/world.js'

test('all score notes have a real sample and the bassoon can play each displayed key', () => {
  for (const score of repertoire)
    for (const n of score.notes) {
      assert.ok(readFileSync(root(n.voice, n.m).file.replace('./', 'public/')).length > 1000)
      if (!n.voice) {
        const key = keyName(n.m),
          ch = key.at(-1)
        assert.equal(keyPitch((/[A-Z]/.test(ch) ? 'Key' : 'Digit') + ch, key.startsWith('⇧')), n.m)
      }
    }
  for (const s of JSON.parse(readFileSync('docs/band-samples.json', 'utf8')).samples)
    assert.equal(createHash('sha256').update(readFileSync(s.file)).digest('hex'), s.sha256)
})
test('each bar responds to a played call only, with section lock and immediate release', () => {
  const r = rehearsal(ferry)
  const until = (beat, pitch = 0, visible = true) => {
    while (r.beat < beat) perform(r, dt, pitch, visible)
  }
  until(2.25)
  assert.equal(r.entries, 0)
  until(4)
  until(6.25, 53, false)
  assert.equal(r.entries, 0)
  until(8)
  choose(r, 1)
  until(9.75, 48)
  choose(r, 2)
  until(10.25)
  assert.deepEqual(
    r.voices.filter(Boolean).map((n) => n.voice),
    [1, 2, 3],
  )
  until(12)
  until(13.2, 45)
  until(14.25)
  assert.deepEqual(
    r.voices.filter(Boolean).map((n) => n.voice),
    [4, 5, 6, 7],
  )
  choose(r, 0)
  until(14.4)
  assert.equal(r.voices.filter(Boolean).length, 0)
  choose(r, 3)
  until(15.45)
  assert.equal(r.voices.filter(Boolean).length, 0)
  until(16)
  until(17.1, 50)
  until(18.25)
  assert.equal(r.voices.filter(Boolean).length, 7)
  assert.equal(r.entries, 3)
})
test('walk from the bassoon to the rear row, converse and return by the side doors', () => {
  const w = theatre()
  assert.equal(seats.length, 46)
  assert.equal(audience.length, 96)
  function walk(axis, to) {
    const input = { [axis]: Math.sign(to - w[axis]) }
    for (let i = 0; i < 1800 && Math.abs(to - w[axis]) > 0.011; i++) step(w, input)
    assert.ok(Math.abs(to - w[axis]) < 0.02, JSON.stringify([axis, to, w.x, w.z]))
  }
  walk('z', 5)
  walk('x', 1.8)
  walk('z', 7.8)
  walk('x', 0)
  walk('z', 12.8)
  assert.ok(Math.abs(w.y - 0.68) < 0.01)
  interact(w)
  assert.match(w.message, /5 排/)
  walk('z', 15)
  walk('x', 7.6)
  walk('z', 5)
  walk('x', 10.4)
  walk('z', -9)
  walk('z', 5)
  walk('x', 0.74)
  walk('z', 3.2)
  for (let i = 0; i < 160; i++) step(w, { sit: true })
  assert.equal(w.stand, 0)
})
test('the moving rail interrupts sound once, a pre-emptive dip clears the same stroke', () => {
  for (const duck of [false, true]) {
    const w = theatre()
    w.x = brass.x - 0.215
    w.z = brass.z + 2.35
    w.duck = duck ? 1 : 0
    const r = rehearsal(repertoire[1])
    r.beat = 0
    let cut = false
    for (let i = 0; i < 120; i++) {
      r.voices[6] = { slide: 1 }
      step(w, { duck, pitch: 50 }, r)
      if (w.shock > 0 && !w.voices[0]) cut = true
    }
    assert.equal(w.hits, duck ? 0 : 1)
    assert.equal(cut, !duck)
  }
})

import { restore, voiceFor, standard, atBench } from '../src/theatre/reeds.js'
test('reed intonation changes the actual call, audience reaction and attack', () => {
  for (const raw of [null, '', '[]', '{"index":99,"trim":0}', '{"index":1,"trim":31}'])
    assert.deepEqual(restore(raw), standard)
  assert.equal(voiceFor(48, 1).m, 48)
  assert.equal(voiceFor(48, 1, { index: 2, trim: 0 }).cents, -20)
  assert.equal(voiceFor(60, 1, { index: 1, trim: -21 }).cents, 0)
  for (const trim of [30, -6]) {
    const w = theatre(),
      r = rehearsal(ferry)
    r.beat = 0
    while (r.beat < 1.6) step(w, { pitch: 50, id: 5, setup: { index: 1, trim } }, r)
    assert.equal(w.voices[0].m, trim === 30 ? 50.36 : 50)
    assert.equal(w.voices[0].attack, 5)
    assert.equal(r.answer > 0, trim === -6)
    assert.equal(w.people[0].quality > 0, trim === -6)
    for (let i = 0; i < 30; i++) step(w, { pitch: 50, id: 5, duck: true })
    assert.equal(w.voices[0], null)
  }
})
test('chair to workbench and back through the wing', () => {
  const w = theatre()
  function walk(x, z, goal) {
    for (let i = 0; i < 1200; i++) {
      if (Math.abs((x ? w.x : w.z) - goal) < 0.02) return
      step(w, { x, z })
    }
    assert.fail('blocked ' + w.x + ',' + w.z)
  }
  walk(0, 1, 4.95)
  walk(-1, 0, -10.4)
  walk(0, -1, -10.5)
  walk(1, 0, -7)
  assert.ok(atBench(w))
  walk(-1, 0, -10.4)
  walk(0, 1, 4.95)
  walk(1, 0, 0)
  walk(0, -1, 4)
  for (let i = 0; i < 150; i++) step(w, { sit: true })
  assert.equal(w.stand, 0)
  assert.equal(w.z, 3.2)
})

test('shared stool: a played sixth position reaches the head, dipping or making room prevents it', () => {
  for (const mode of ['stay', 'ask', 'duck', 'early']) {
    const w = theatre(),
      r = rehearsal(repertoire[1])
    function walk(x, z, goal) {
      for (let i = 0; i < 900; i++) {
        if (Math.abs((x ? w.x : w.z) - goal) < 0.02) return
        step(w, { x, z })
      }
      assert.fail('blocked ' + w.x + ',' + w.z)
    }
    walk(0, 1, 4.9)
    walk(1, 0, 10.4)
    walk(0, -1, 0.18)
    walk(-1, 0, 3.68)
    for (let i = 0; i < 130; i++) step(w, { sit: i === 0 })
    assert.ok(w.sharing && w.sit && !w.stand)
    if (mode === 'ask') interact(w)
    let hold = 0,
      warned = false,
      cut = false,
      unsafe = false
    while (r.beat < 10) {
      if (w.warn) warned = true
      if (w.unsafeRise) unsafe = true
      if (mode === 'duck' && (w.warn || w.unsafeRise)) hold = 6
      if (mode === 'early' && w.warn) hold = 100
      step(w, { pitch: 50, id: 1, duck: hold-- > 0 }, r)
      if (w.shock > 0 && !w.voices[0]) cut = true
    }
    const hit = mode === 'stay' || mode === 'early'
    assert.equal(w.elbows, Number(hit))
    assert.equal(w.hits, 0)
    assert.equal(cut, hit)
    assert.equal(warned, mode !== 'ask')
    assert.equal(unsafe, mode === 'duck' || mode === 'early')
    assert.equal(w.people[0].hit, hit ? 'elbow' : '')
    walk(0, 1, 0.18)
    walk(1, 0, 10.4)
    assert.equal(w.sharing, false)
    walk(0, 1, 4.9)
    walk(-1, 0, 0)
    walk(0, -1, 4)
    for (let i = 0; i < 140; i++) step(w, { sit: i === 0 })
    assert.equal(w.stand, 0)
    assert.equal(w.y, 0)
    assert.equal(w.z, 3.2)
  }
})

import { feedback, listener, startle } from '../src/theatre/listeners.js'
test('witnesses keep individual responses and only react after the visual delay', () => {
  const guests = Array.from({ length: 4 }, (_, i) => listener(i))
  for (const a of guests) {
    assert.equal(startle(a, 0), 0)
    a.heard = a.quality = 1
    const before = feedback(a)
    a.hit = 'elbow'
    a.witnessed = 2.1
    assert.notEqual(feedback(a), before)
    assert.equal(startle(a, 2), 0)
    assert.ok(startle(a, 2.56) > 0.9)
    assert.equal(startle(a, 3.5), 0)
  }
  assert.equal(new Set(guests.map(feedback)).size, 4)
})
