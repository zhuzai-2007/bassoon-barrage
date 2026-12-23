import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  input,
  step,
  hz,
  opening,
  finale,
  accuracy,
  duckDown,
  duckUp,
  drainKey,
  drainUp,
} from '../public/game.js'
import { songs, tracks } from '../public/score.js'
import { record, empty, medals, validBook } from '../public/records.js'
import { run } from './sim.js'
const m = songs[0],
  key = 'star/test'
const play = (data, s) => record(data, key, s, m, true, 0)
test('two opening draws, no reroll in step, one credit across repeated finale and v1 import', () => {
  const db = empty()
  const prior = run('normal', m, false, 8, true).state
  play(db, prior)
  const old = JSON.parse(JSON.stringify(db))
  const { shows, hits, dodges, eggs } = old.totals
  old.totals = { shows, hits, dodges, eggs }
  delete old.records[key].attacks
  delete old.records[key].dips
  const legacy =
    'debut encore plastic conductor eggs peace prank assassin clean water leak farm war late rest dizzy forgive oops fake0 pulse0 noise0 fake1 pulse1 noise1'.split(
      ' ',
    )
  old.unlocked = Object.fromEntries(legacy.map((id) => [id, key]))
  assert.ok(validBook(old))
  const s = initial()
  const draws = [0.499, 0.099]
  opening(s, m, () => draws.shift())
  assert.ok(s.breath && s.throwTick)
  while (!s.done) step(s, m)
  assert.equal(play(old, s).fresh.filter((a) => a.id === 'stick').length, 1)
  assert.equal(play(old, s), null)
  assert.deepEqual([old.totals.shows, old.totals.breaths, old.totals.sticks], [2, 1, 1])
  assert.ok(validBook(old))
  for (const id of legacy) {
    assert.ok(medals.some((a) => a.id === id))
    assert.equal(old.unlocked[id], key)
  }
  const quiet = initial()
  opening(quiet, m, () => 0.5)
  assert.ok(!quiet.breath && !quiet.throwTick)
})
test('a dip without a threat, a feint and two attacks under one held dodge', () => {
  const s = initial(true, 0)
  const advance = (n) => {
    for (let i = 0; i < n; i++) step(s, m)
  }
  input(s, 1, duckDown)
  advance(18)
  input(s, 1, duckUp)
  advance(30)
  input(s, 0, 6)
  advance(18)
  input(s, 0, 0)
  advance(60)
  assert.deepEqual([s.attacks, s.dips, s.avoid], [0, 1, 0])
  input(s, 1, duckDown)
  for (let i = 0; i < 2; i++) {
    input(s, 0, 6)
    advance(hz * 2)
    input(s, 0, 0)
    advance(hz)
  }
  assert.deepEqual([s.attacks, s.hit, s.dips, s.avoid, s.dodgeActions], [2, 0, 2, 2, 1])
})
test('actual score permits applause, laughter and a fight in one show', () => {
  const s = run('soloist', m, false, 8, true).state
  assert.ok(accuracy(s, 0) >= 0.9 && accuracy(s, 1) >= 0.95)
  assert.equal(finale(s, 2).seat, 0)
  assert.equal(finale(s, 5).seat, 1)
  assert.ok(finale(s, 5).grand)
  const db = empty()
  play(db, s)
  for (const id of ['laugh', 'pair', 'fight']) assert.ok(db.unlocked[id], id)
})
test('water tiers and real bassoon passages during a flood', () => {
  const db = empty()
  for (const style of ['normal', 'far']) play(db, run(style, m, false, 8, true).state)
  assert.ok(db.totals.dryPipe > 0)
  assert.equal(db.totals.steam, 3)
  for (const rescue of [false, true]) {
    const s = initial()
    while (!s.done) {
      const beat = (s.tick * m.bpm) / (60 * hz) - s.lead
      const n = m.parts[1].find((n) => n.end > beat)
      if (n?.m) input(s, 1, tracks(n.m, 1, false)[0])
      if (rescue && s.flooded && s.failBest < hz + 5) input(s, 1, duckDown)
      if (rescue && s.failBest >= hz + 5 && !s.resumed) input(s, 0, s.flooded ? drainKey : drainUp)
      step(s, m)
    }
    play(db, s)
  }
  for (const id of ['clog', 'alone', 'jobless', 'rescue']) assert.ok(db.unlocked[id], id)
})
