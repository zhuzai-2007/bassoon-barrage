import assert from 'node:assert/strict'
import { test } from 'node:test'
import { positions } from '../public/score.js'
import { exchange } from '../src/theatre/exchange.js'
import { repertoire, rehearsal, keyPitch, keyName } from '../src/theatre/music.js'
import { step, theatre, stool, interact } from '../src/theatre/world.js'
function seat() {
  return Object.assign(theatre(), {
    x: stool.x,
    z: stool.z,
    y: -stool.drop,
    sharing: true,
    sit: true,
    home: false,
    yaw: -1.22,
  })
}
test('each duet swaps two bars without changing pitches, invalidating slide positions or altering the library', () => {
  for (const score of repertoire.filter((s) => !s.interactive)) {
    const original = structuredClone(score)
    for (let start = 0; start < score.beats - 4; start += 4) {
      const r = rehearsal(score),
        w = seat()
      r.beat = start - 1.3
      exchange(w, r)
      assert.equal(r.trade.start, start)
      assert.equal(exchange(w, r), undefined)
      for (const n of r.score.notes) {
        const was = score.notes.find(
          (m) =>
            m.voice === (n.at >= start && n.at < start + 8 ? 6 - n.voice : n.voice) &&
            m.at === n.at,
        )
        assert.equal(n.m, was.m)
        assert.equal(n.end, was.end)
        if (n.voice) assert.ok(positions(n.m).includes(n.slide * 6 + 1))
        else {
          assert.equal(n.slide, undefined)
          const key = keyName(n.m).replace('⇧', '')
          assert.equal(keyPitch((/\d/.test(key) ? 'Digit' : 'Key') + key, n.m >= 60), n.m)
        }
      }
    }
    assert.deepEqual(score, original)
  }
})
test('a seated pair can earn a standing agreement, but silence or leaving the stool cannot', () => {
  for (const mode of ['play', 'silent', 'leave']) {
    const w = seat(),
      r = rehearsal(repertoire[1])
    interact(w)
    w.people[0].hit = 'elbow'
    exchange(w, r)
    while (r.beat < 8) {
      const note = r.score.notes.find((n) => !n.voice && n.at <= r.beat && n.end > r.beat)
      step(
        w,
        {
          pitch: mode === 'silent' ? 0 : note?.m,
          id: note?.at,
          z: mode === 'leave' && r.beat > 4 ? 1 : 0,
        },
        r,
      )
    }
    assert.equal(r.duets, 1)
    assert.equal(w.partner, mode === 'play')
    assert.equal(w.people[0].reconciled, mode === 'play')
    assert.equal(w.people[1].reconciled, false)
    assert.equal(r.bestDuet, mode === 'silent' ? 0 : 1)
    w.careful = 0
    for (let i = 0; i < 90; i++) step(w, {})
    assert.equal(w.tuck, mode === 'play' ? 1 : 0)
  }
})
test('late exchanges respect the pickup, the last bar and interactive cues', () => {
  const r = rehearsal(repertoire[1]),
    w = seat()
  r.beat = 3.8
  exchange(w, r)
  assert.equal(r.trade.start, 8)
  const late = rehearsal(repertoire[1])
  late.beat = late.score.beats - 8
  assert.match(exchange(w, late), /再见/)
  assert.equal(exchange(w, rehearsal(repertoire[0])), undefined)
})
test('the original scherzo earns one playable encore and two actual percussion desks, even on a last-minute exchange', () => {
  const score = repertoire.find((s) => s.scherzo)
  for (const start of [0, 40, null]) {
    const r = rehearsal(score),
      w = seat()
    const hits = []
    let requested = false
    while (r.beat < r.score.beats) {
      if (w.careful - w.time < 1) interact(w)
      if (start !== null && !requested && r.beat >= start - 2) {
        exchange(w, r)
        requested = true
      }
      const note = r.score.notes.find((n) => !n.voice && n.at <= r.beat && n.end > r.beat)
      step(w, { pitch: note?.m, id: note?.at }, r)
      for (const v of w.voices) {
        if (v && v.voice > 6 && hits.at(-1) !== v.at) hits.push(v.at)
      }
    }
    assert.equal(w.partner, start !== null)
    assert.equal(r.score.beats, start === null ? 48 : 56)
    assert.deepEqual(hits, start === null ? [] : [52, 53, 55])
    assert.equal(score.beats, 48)
    assert.ok(score.notes.every((n) => n.voice === 0 || n.voice === 6))
  }
})
