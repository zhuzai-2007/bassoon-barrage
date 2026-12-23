import {
  initial,
  hz,
  player,
  input,
  step,
  accuracy,
  curtain,
  preparation,
  drainKey,
  drainUp,
} from '../public/game.js'
import { songs, tracks, positions } from '../public/score.js'
export function run(strategy, song = songs[0], adv = false, seed = 8, capture = false) {
  const s = initial(adv),
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const bots = [player(0, 1, random), player(1, 1, random)]
  let shifts = 0,
    changes = 0,
    angry = 0
  const at = (part, beat) => part.find((n) => n.end > beat)
  while (!s.done) {
    const [kt, kb] = s.keys
    const t = s.tick / hz
    const beat = (t * song.bpm) / 60 - s.lead
    const a = at(song.parts[0], beat),
      b = at(song.parts[1], beat)
    if (!a || !b) {
      step(s, song)
      continue
    }
    const wild = strategy === 'chaos' || (strategy === 'recover' && beat < song.beats * 0.5)
    const fixed = typeof strategy === 'number'
    const next = a.m ? a : song.parts[0][a.i + 1]
    const choices = tracks(next?.m, 0, adv)
    const far = positions(next?.m).at(-1) >= 6
    const prank =
      ['trick', 'ignore', 'duck'].includes(strategy) &&
      far &&
      ((!a.m && s.water < 0.32 && !s.drain && s.armed) ||
        (kt === (adv ? 5 : 3) && choices.includes(kt) && !s.drain))
    // Read ahead like a human. Begin winding up while the previous note still sounds.
    const prepared = at(song.parts[0], beat + (preparation * song.bpm) / (60 * hz))
    const upcoming = prepared?.m ? prepared : song.parts[0][prepared?.i + 1]
    const playFar =
      strategy === 'far' ||
      (strategy === 'soloist' && (s.attacks < 3 || (kt === (adv ? 5 : 3) && choices.includes(kt))))
    const reachAhead =
      prepared !== a &&
      positions(upcoming?.m).at(-1) >= 6 &&
      (playFar ||
        (s.water < 0.32 &&
          !song.parts[0][a.i + 1]?.m &&
          a.m &&
          ['trick', 'ignore', 'duck'].includes(strategy)))
    const valve =
      !a.m &&
      (s.drain || s.water > 0.32) &&
      ((a.end - beat) * 60) / song.bpm > 0.04 &&
      !s.windup &&
      !s.eta
    if (strategy !== 'npc' && valve !== s.drain) input(s, 0, valve ? drainKey : drainUp)
    if (strategy === 'npc') bots[0](s, song)
    else
      input(
        s,
        0,
        wild
          ? Math.floor(t) % 2
            ? 0
            : 6
          : fixed
            ? strategy
            : strategy === 'spam'
              ? (Math.floor(t * 16) % 2) * 6
              : reachAhead
                ? tracks(upcoming.m, 0, adv).at(-1)
                : prank || playFar
                  ? choices.at(-1)
                  : choices[0],
      )
    if (strategy === 'npc') bots[1](s, song)
    else {
      if (b.m) input(s, 1, wild ? Number(b.m < 48) + 1 : tracks(b.m, 1, false)[0])
      if (strategy === 'duck' || (strategy === 'trick' && !b.m && s.eta > 0 && s.eta < 0.45))
        input(s, 1, 3)
      else if (strategy === 'trick' && s.held && (!s.armed || b.m)) input(s, 1, 4)
    }
    changes += Number(s.keys[1] !== kb)
    shifts += Number(s.keys[0] !== kt)
    step(s, song)
    angry = Math.max(angry, s.crowd)
  }
  return {
    mode: strategy,
    ...(capture ? { state: s } : {}),
    ending: curtain(s),
    T: +(accuracy(s, 0) * 100).toFixed(1),
    B: +(accuracy(s, 1) * 100).toFixed(1),
    hit: s.hit,
    dodge: s.avoid,
    clean: s.safe,
    dry: s.perfect,
    eggs: s.egg,
    peak: +s.peak.toFixed(2),
    angry: +angry.toFixed(2),
    end: +s.crowd.toFixed(2),
    shifts,
    changes,
  }
}
if (process.argv[1]?.replaceAll('\\', '/').endsWith('/sim.js'))
  for (const song of songs) {
    console.log(
      song.title,
      song.beats,
      song.parts.map((p) => p.length),
      song.parts[0].filter((n) => positions(n.m).at(-1) >= 6).length,
    )
    console.table(
      [
        'normal',
        'trick',
        'ignore',
        'duck',
        'chaos',
        'recover',
        0,
        1,
        2,
        3,
        'far',
        'spam',
        'npc',
      ].map((k) => run(k, song)),
    )
  }
