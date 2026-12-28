import { mix } from '../src/theatre/audio.js'
import { fingering } from '../src/theatre/technique.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { step, theatre, second } from '../src/theatre/world.js'
import { rehearsal, ferry, repertoire } from '../src/theatre/music.js'
import { sustain } from '../src/theatre/sustain.js'
function hold(w, n, input, r = null) {
  for (let j = 0; j < n; j++) step(w, input, r)
}
test('player air supply follows sounded pitches, intensity, pauses and release', () => {
  const soft = theatre(),
    loud = theatre(),
    free = theatre()
  hold(soft, 420, { pitch: 48, breath: true, dynamic: 0 })
  hold(loud, 420, { pitch: 48, breath: true, dynamic: 2 })
  assert.ok(soft.breath.air > loud.breath.air)
  assert.ok(soft.voices[0].v < loud.voices[0].v)
  hold(loud, 235, { pitch: 48, breath: true, dynamic: 2 })
  assert.ok(loud.voices[0].m < 48)
  hold(loud, 600, { pitch: 48, breath: true, dynamic: 2 })
  assert.equal(loud.voices[0], null)
  assert.equal(loud.breath.breaks, 1)
  hold(loud, 8, { breath: true })
  hold(loud, 10, { pitch: 55, breath: true })
  assert.equal(loud.voices[0], null)
  hold(loud, 60, { breath: true })
  assert.ok(loud.breath.inhale > 0.5)
  hold(loud, 15, { pitch: 55, breath: true })
  assert.equal(loud.voices[0].m, 55)
  assert.deepEqual(loud.breath.keys, [0.5, 1, 1, 1, 1, 1, 0, 0, 0, 0])
  hold(free, 1800, { pitch: 36 })
  assert.equal(free.voices[0].m, 36)
  assert.equal(free.breath.air, 1)
  hold(free, 45, { duck: true, pitch: 36, breath: true })
  assert.equal(free.voices[0], null)
  assert.ok(free.breath.keys.every((k) => k === 0))
})
test('an exhausted call gets no points, no section response and no audience credit', () => {
  const w = theatre(),
    r = rehearsal(ferry)
  const input = { pitch: 50, breath: true, dynamic: 2 }
  hold(w, 820, input)
  while (r.beat < 3) step(w, input, r)
  assert.equal(r.right, 0)
  assert.equal(r.entries, 0)
  assert.ok(r.miss > 1)
  assert.ok(w.people.every((a) => a.heard === 0))
})
test('phase-matched sustain preserves attack and makes both sides of the loop contiguous', () => {
  for (const sampleRate of [32000, 44100, 48000]) {
    const wave = Float32Array.from({ length: sampleRate * 4 }, (_, i) => Math.sin(i * 0.1167))
    const before = wave.slice()
    const loop = sustain(
      { sampleRate, duration: 4, numberOfChannels: 1, getChannelData: () => wave },
      48,
    )
    const end = Math.round(loop.loopEnd * sampleRate),
      start = Math.round(loop.loopStart * sampleRate)
    assert.deepEqual(wave.slice(0, 2 * sampleRate), before.slice(0, 2 * sampleRate))
    assert.equal(wave[end - 1], wave[start - 1])
    assert.ok(Math.abs(wave[end - 2] - wave[start - 2]) < 0.00001)
  }
})
test('the second bassoon keys track its own sounding notes and release independently', () => {
  const w = theatre(),
    r = rehearsal(repertoire.find((s) => s.band))
  while (r.beat < 2.4) {
    const note = r.score.notes.find((n) => !n.voice && n.at <= r.beat && n.end > r.beat)
    step(w, { pitch: note?.m }, r)
  }
  assert.equal(w.voices[second.voice].m, 38)
  assert.ok(w.breath.keys.every((k) => k === 0))
  assert.deepEqual(w.secondKeys, [...fingering(38)].map(Number))
  hold(w, 24, {})
  assert.ok(w.secondKeys.every((k) => k === 0))
})
test('only accurate played intensity shapes the baton and locked response volume', () => {
  const response = (dynamic) => {
    const w = theatre(),
      r = rehearsal(ferry)
    while (r.beat < 2.32)
      step(w, { pitch: r.beat < 0.8 ? 50 : 36, dynamic: r.beat < 0.8 ? dynamic : 2 - dynamic }, r)
    let gain = 0
    mix(
      {
        play(i, n, level) {
          if (i === 1) gain = level
        },
        stop() {},
      },
      w,
      r,
      0,
    )
    assert.ok(gain > 0)
    return { gain, gesture: w.gesture, reply: r.reply }
  }
  const weak = response(0),
    normal = response(1),
    strong = response(2)
  for (const value of [weak, strong]) {
    assert.ok(Math.abs(value.reply - value.gain / normal.gain) < 1e-5)
    assert.ok(Math.abs(value.gesture - value.reply) < 1e-5)
  }
  assert.ok(weak.gain < normal.gain && normal.gain < strong.gain)
})
