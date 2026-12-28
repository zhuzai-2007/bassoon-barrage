import { test } from 'node:test'
import assert from 'node:assert/strict'
import { theatre, step, blocked } from '../src/theatre/world.js'
import { ferry, repertoire, rehearsal, choose } from '../src/theatre/music.js'
import { restoreTickets, talk, nearby } from '../src/theatre/requests.js'
function walk(w, axis, to) {
  const input = { [axis]: Math.sign(to - w[axis]) }
  for (let i = 0; i < 1800 && Math.abs(to - w[axis]) > 0.011; i++) step(w, input)
  assert.ok(Math.abs(to - w[axis]) < 0.02, JSON.stringify([axis, to, w.x, w.z]))
}
function play(w, score, cues, silent = false) {
  const r = rehearsal(score)
  while (r.beat < cues.length * 4) {
    const n = score.notes.find((n) => !n.voice && n.at <= r.beat && r.beat < n.end)
    choose(r, cues[Math.floor(r.beat / 4)] ?? 0)
    step(w, { pitch: silent ? 0 : n?.m, id: n?.at }, r)
  }
  return r
}
test('walk through central doors, take two requests, lead, return and collect stamps', () => {
  const w = theatre()
  walk(w, 'z', 5)
  walk(w, 'x', 1.8)
  walk(w, 'z', 7.8)
  walk(w, 'x', 0)
  walk(w, 'z', 22.5)
  walk(w, 'x', 5)
  assert.equal(nearby(w).id, 'pilot')
  talk(w)
  walk(w, 'x', -5)
  talk(w)
  assert.deepEqual(w.tickets, { pilot: 'accepted', usher: 'accepted' })
  walk(w, 'x', 0)
  play(w, ferry, [1, 2])
  assert.equal(w.tickets.pilot, 'accepted')
  walk(w, 'z', 7.8)
  walk(w, 'x', 1.8)
  walk(w, 'z', 5)
  walk(w, 'x', 0)
  walk(w, 'z', 4)
  for (let i = 0; i < 120; i++) step(w, { sit: true })
  assert.equal(w.stand, 0)
  play(w, ferry, [1, 2], true)
  play(w, ferry, [2, 1, 0, 2])
  play(w, ferry, [1])
  play(w, ferry, [2])
  assert.equal(w.tickets.pilot, 'accepted')
  play(w, ferry, [1, 2])
  assert.equal(w.tickets.pilot, 'ready')
  const tide = repertoire.find((s) => s.band)
  play(w, tide, [3, 3, 1, 2])
  play(w, tide, [3])
  assert.equal(w.tickets.usher, 'accepted')
  play(w, tide, [3, 1, 3, 3])
  assert.equal(w.tickets.usher, 'ready')
  talk(w)
  assert.equal(w.tickets.pilot, 'ready')
  walk(w, 'z', 5)
  walk(w, 'x', 7.4)
  walk(w, 'z', 15)
  walk(w, 'x', 0)
  walk(w, 'z', 22.5)
  for (const x of [5, -5]) {
    walk(w, 'x', x)
    talk(w)
    talk(w)
  }
  assert.deepEqual(restoreTickets(JSON.stringify(w.tickets)), {
    pilot: 'claimed',
    usher: 'claimed',
  })
})
test('door acoustics, rear wall collision, corrupt and partial ticket storage', () => {
  const w = theatre()
  assert.equal(blocked(w, { x: 0, z: 24 }), false)
  assert.equal(blocked(w, { x: 5, z: 24 }), true)
  walk(w, 'z', 5)
  walk(w, 'x', 7.4)
  walk(w, 'z', 16)
  for (let i = 0; i < 220; i++) step(w, { z: 1 })
  assert.ok(w.z > 17.5 && w.z < 17.6)
  assert.deepEqual(restoreTickets('null'), w.tickets)
  assert.deepEqual(restoreTickets('['), w.tickets)
  assert.deepEqual(restoreTickets('{"pilot":"ready","usher":true}'), {
    pilot: 'ready',
    usher: 'open',
  })
})

test('applause has staggered contacts, fades, and cannot carry into a silent take', () => {
  const w = theatre()
  play(w, ferry, Array(8).fill(3))
  const count = () => w.people.filter((a) => a.clap >= 0).length
  assert.equal(count(), 0)
  for (let i = 0; i < 40; i++) step(w, {})
  assert.ok(count() > 0 && count() < 96)
  for (let i = 0; i < 70; i++) step(w, {})
  assert.equal(count(), 96)
  for (let i = 0; i < 320; i++) step(w, {})
  assert.equal(count(), 0)
  play(w, ferry, Array(8).fill(3), true)
  for (let i = 0; i < 120; i++) step(w, {})
  assert.ok(w.people.every((a) => a.quality === 0 && a.heard === 0 && a.exposure > 0))
  assert.equal(count(), 0)
})

test('standing ovation responds to individual thresholds and neighbours within the same seating block', () => {
  const w = theatre()
  play(w, ferry, Array(8).fill(3))
  for (let i = 0; i < 220; i++) step(w, {})
  assert.ok(w.people.every((a) => a.applauded))
  assert.ok(w.people.filter((a) => a.kind === 1).every((a) => !a.stood))
  assert.ok(w.people.some((a) => a.kind === 3 && a.stood))
  for (let i = 0; i < 220; i++) step(w, {})
  assert.ok(w.people.every((a) => a.rise === 0 && a.applauded))
})

test('a regular cannot take a standing cue across the aisle', () => {
  const w = theatre()
  play(w, ferry, Array(8).fill(3))
  for (const a of w.people) a.kind = 1
  w.people[7].kind = 0
  w.people[6].kind = w.people[8].kind = 3
  for (let i = 0; i < 260; i++) step(w, {})
  assert.ok(w.people[6].stood && w.people[7].stood)
  assert.equal(w.people[8].stood, false)
})
