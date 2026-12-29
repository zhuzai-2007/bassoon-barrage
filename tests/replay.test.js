import assert from 'node:assert/strict'
import { test } from 'node:test'
import { step, stool, theatre, distances, interact } from '../src/theatre/world.js'
import { repertoire, rehearsal } from '../src/theatre/music.js'
import { incidentRecorder } from '../src/theatre/replay.js'
test('replays retain the exact contact pose, with bounded history and no incident if the arm is tucked', () => {
  for (const ask of [false, true]) {
    const w = theatre(),
      r = rehearsal(repertoire[1]),
      film = incidentRecorder()
    Object.assign(w, {
      x: stool.x,
      z: stool.z,
      y: -stool.drop,
      sharing: true,
      sit: true,
      home: false,
      yaw: -1.22,
    })
    if (ask) interact(w)
    let instant
    while (r.beat < 8) {
      step(w, { pitch: 48, id: 1 }, r)
      if (w.elbows && !instant) instant = w.time
      film.record(w)
    }
    if (ask) {
      assert.equal(film.last, null)
      continue
    }
    const { frames, contact, index, at } = film.last
    assert.equal(at, instant)
    assert.equal(contact, 1)
    assert.equal(frames[index].time, instant)
    assert.ok(distances(frames[index])[contact] <= 0)
    assert.ok(distances(frames[index - 1])[contact] > 0)
    assert.ok(frames[index].shock > 0)
    assert.ok(frames.length > 63 && frames.length <= 80)
    assert.ok(frames[0].time > at - 1.5 && frames.at(-1).time <= at + 1.11)
    const time = w.time
    frames[index].people[0].hit = 'changed'
    assert.notEqual(w.people[0].hit, 'changed')
    assert.equal(w.time, time)
  }
})
