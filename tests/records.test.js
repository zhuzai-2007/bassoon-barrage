import assert from 'node:assert/strict'
import test from 'node:test'
import { initial, step, input, hz, duckDown, duckUp, drainUp, drainKey } from '../public/game.js'
import { song, songs, tracks } from '../public/score.js'
import { category, record, empty, validBook } from '../public/records.js'
import { run } from './sim.js'

test('parked rail yields one brush and allows clean playing, retracting enables a new attack', () => {
  for (const position of [6, 7]) {
    const m = song('park', 60, 'F3/14', 'G3/14'),
      s = initial(true, 0)
    const advance = (n) => {
      for (let i = 0; i < n; i++) step(s, m)
    }
    input(s, 1, duckDown)
    input(s, 0, position - 1)
    advance(hz)
    assert.equal(s.avoid, 1)
    input(s, 1, duckUp)
    advance(22)
    assert.equal(s.bumps, 1)
    assert.ok(s.bump > 0)
    assert.equal(s.pitch[1], 55)
    advance(4 * hz)
    assert.ok(s.aside > 0 && !s.touching && !s.shock)
    assert.equal(s.hit + s.stuns + s.loss, 0)
    assert.ok(s.peak < 0.1)
    input(s, 1, duckDown)
    advance(25)
    input(s, 1, duckUp)
    advance(hz)
    assert.equal(s.bumps, 1)
    input(s, 0, 0)
    advance(hz)
    assert.equal(s.aside, 0)
    input(s, 0, 6)
    advance(hz * 4)
    assert.equal(s.hit, 1)
    assert.equal(s.bumps, 1)
    assert.equal(s.pitch[1], 55)
  }
})
test('a slide already out before downbeat cannot score an attack by waiting', () => {
  const s = initial(true),
    m = songs[0]
  input(s, 0, 6)
  for (let i = 0; i < 6 * hz; i++) step(s, m)
  assert.equal(s.hit + s.avoid + s.bumps, 0)
  assert.ok(s.aside > 0 && s.peak > 0)
})
test('category and independent personal bests, seat-specific achievements and repeat suppression', () => {
  const m = songs[0],
    db = empty(),
    keys = new Set()
  for (const piece of songs) {
    for (const a of [false, true]) {
      keys.add(category(piece, false, 0, a, false, 1))
      for (const b of [false, true]) keys.add(category(piece, true, 1, a, b, 1))
      for (let style = 0; style < 3; style++) keys.add(category(piece, false, 1, false, a, style))
    }
  }
  assert.equal(keys.size, songs.length * 12)
  const state = (k) => run(k, m, false, 8, true).state
  const play = (k, local = true, r = 0, data = db) =>
    record(data, category(m, local, r, false, false, 1), state(k), m, local, r)
  assert.equal(record(db, 'aborted', initial(), m, true, 0), null)
  const a = play('normal')
  assert.equal(a.best.b, 1)
  assert.deepEqual(play('normal').fresh, [])
  const b = play('far')
  assert.ok(b.best.avg === a.best.avg && b.best.hit > 4)
  for (const id of ['assassin', 'plastic', 'forgive', 'clean', 'prank'])
    assert.ok(db.unlocked[id], id)
  const onlyB = play('far', false, 1, empty())
  assert.equal(onlyB.best.t, undefined)
  assert.ok(!onlyB.fresh.some((x) => x.seat === 0))
  const onlyT = play('far', false, 0, empty())
  assert.ok(!onlyT.fresh.some((x) => x.seat === 1))
  play('duck')
  play('chaos')
  play('trick')
  assert.ok(!db.unlocked.war)
  for (const id of [
    'dizzy',
    'farm',
    'fake1',
    'pulse0',
    'pulse1',
    'eggs',
    'conductor',
    'rest',
    'noise0',
  ])
    assert.ok(db.unlocked[id], id)
  assert.equal(db.totals.shows, 6)
})
test('three deliberate late dodges and a high quality water-key performance are achievable', () => {
  const m = songs[0],
    s = initial(true, 0)
  while (!s.done) {
    const i = s.tick % (2 * hz)
    if (i === 0) input(s, 0, 6)
    if (s.eta > 0 && s.eta <= 0.1) input(s, 1, duckDown)
    if (i === 130) input(s, 0, 0)
    if (i === 145) input(s, 1, duckUp)
    step(s, m)
  }
  const db = empty()
  record(db, 'test', s, m, true, 0)
  assert.ok(db.unlocked.war && db.unlocked.late)
  const t = initial(false, 0)
  let count = 0
  while (!t.done) {
    const note = m.parts[0].find((n) => n.end > ((t.tick / hz) * m.bpm) / 60)
    if (note?.m) {
      if (t.drain) input(t, 0, drainUp)
      input(t, 0, tracks(note.m, 0, false)[0])
    }
    if (note && !note.m && !t.drain && count < 3) {
      input(t, 0, drainKey)
      count++
    }
    step(t, m)
  }
  record(db, 'water', t, m, false, 0)
  assert.ok(db.unlocked.water, JSON.stringify(db.records.water))
})

test('save round-trip retains independent scores and rejects incomplete records', () => {
  const data = empty(),
    m = songs[0],
    key = category(m, true, 0, false, false, 1)
  record(data, key, run('far', m, false, 8, true).state, m, true, 0)
  assert.ok(validBook(JSON.parse(JSON.stringify(data))))
  assert.ok(!validBook({ ...data, version: 2 }))
  assert.ok(!validBook({ ...data, settings: { vol: 'bad' } }))
  delete data.records[key].hit
  assert.ok(!validBook(data))
})
