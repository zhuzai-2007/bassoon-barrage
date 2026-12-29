import { lantern } from './return.js'
import { strokePose } from './percussion.js'
import { byVoice } from './seating.js'
import { localPlayer, stations, stationIndex, holdTime } from './tuning.js'
import { Group, Vector3 } from 'three'
import { bassoon } from '../../public/stage.js'
import { palms, keywork } from './keywork.js'
import { hosts } from './requests.js'
import { waveAt } from './dedications.js'
import { startle } from './listeners.js'
import { audience, seats } from './world.js'
import { batch, ink, velvet, gold, paper, oak } from './hall.js'
const hair = [0x291923, 0x573231, 0x18172b, 0x927774, 0xb88752, 0x3e2425]
const skin = [0xffcca1, 0xd99d76, 0x975842, 0xe7af82, 0xc38862]
const suits = [0x25314e, 0x632542, 0x24515a, 0x744330, 0x432951, 0x273443, 0x672135, 0x34473a]
function profile(i) {
  let n = Math.imul(i + 741, 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  const pick = (a) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return a[n % a.length]
  }
  return {
    hair: pick(hair),
    skin: pick(skin),
    suit: pick(suits),
    style: n % 7,
    outfit: (n >>> 16) % 6,
    accent: [0xc84446, 0xf4b863, 0x52b3ae, 0x9a9dcf, 0xe89786, 0xd5d9ca][(n >>> 20) % 6],
    h: 0.94 + ((n >>> 8) % 16) * 0.01,
  }
}
const looks = Array.from({ length: 142 + hosts.length }, (_, i) => profile(i))
export function cast(scene, software) {
  const { begin, put, line, end, shadow } = batch(scene, software)
  const desk = new Group(),
    instrument = bassoon(desk, true),
    playKeys = keywork(instrument, software)
  scene.add(desk)
  instrument.scale.setScalar(0.79)
  function draw(w, frustum, camera, audition) {
    desk.visible = false
    begin()
    shadow(w.x, w.y, w.z, 1.42, 1.24)
    function person(i, seat, spectator) {
      const { x, z, name, voice } = seat
      if (
        audition != null &&
        voice !== audition &&
        Math.hypot(camera.x - x, camera.z - z) <
          (byVoice[audition].name.toLowerCase().includes('trombone') ? 2.34 : 1.55)
      )
        return
      if (!frustum.intersectsSphere({ center: { x, y: (seat.y || 0) + 1, z }, radius: 1.85 }))
        return
      const distant = software && Math.hypot(x - camera.x, z - camera.z) > 11
      const { hair: tone, skin: c, suit, style, h, outfit, accent } = looks[i],
        coat = seat.coat ?? (spectator ? suit : i % 2 ? 0x1b3542 : 0x222038)
      const angle = seat.standing
        ? stationIndex(w) === stations.indexOf(seat)
          ? Math.atan2(w.x - x, w.z - z)
          : seat.angle
        : seat.coat
          ? Math.PI + Math.atan2(x, 6)
          : spectator
            ? Math.PI
            : seat.bearing
      const ca = Math.cos(angle),
        sa = Math.sin(angle),
        y = seat.y || 0
      if (seat.standing) shadow(x, y, z, 1.5, 1.3)
      const rise = spectator ? w.people[i].rise : 0
      const scale = spectator ? 0.8 : 1.06
      const at = (a, b, d) => [
        x + scale * (a * ca + d * sa),
        y + scale * b,
        z + scale * (d * ca - a * sa) - 0.195 * rise,
      ]
      const ball = (col, a, b, d, l, k, r, roll = 0) =>
        put('ball', col, ...at(a, b, d), l * scale, k * scale, r * scale, 0, angle, roll)
      const join = (col, a, b, r) => line(col, at(...a), at(...b), r * scale)
      const state = w.people[i],
        cheering = spectator && state.clap >= 0,
        lamp = spectator ? lantern(w, i) : null,
        wave = lamp?.lift ?? (spectator && !cheering ? waveAt(state, w.time) : 0),
        surprise = spectator ? startle(state, w.time) : 0,
        gaze = spectator && state.gaze
      const turn = gaze
        ? Math.max(-1.17, Math.min(1.17, Math.atan2(x - gaze.x, z - gaze.z)))
        : 0.08 * Math.sin(w.time + i)
      const percussion = name === 'percussion',
        hip =
          seat.coat || seat.standing || percussion ? 0.99 : spectator ? 0.72 + 0.345 * rise : 0.6
      const neck = hip + 0.71 * h,
        cy =
          neck +
          0.29 +
          (cheering ? 0.026 * Math.sin(state.clap * 3.14) : 0) +
          (state?.kind === 2 ? -0.13 : 0.045) * surprise +
          (spectator && state.reaction > w.time ? 0.05 * Math.sin(w.time * 13) : 0)
      const face = (col, a, b, d, l, k, r) =>
        put(
          'ball',
          col,
          ...at(
            a * Math.cos(turn) + d * Math.sin(turn),
            cy + b,
            0.05 + d * Math.cos(turn) - a * Math.sin(turn),
          ),
          l * scale,
          k * scale,
          r * scale,
          0,
          angle + turn,
        )
      ball(coat, 0, hip + 0.33, 0, 0.27, 0.45 * h, 0.215)
      if (!spectator || outfit < 2) ball(paper, 0, neck - 0.17, 0.18, 0.111, 0.155, 0.041)
      if (spectator && outfit === 1) ball(accent, 0, neck - 0.2, 0.225, 0.046, 0.172, 0.029)
      if (spectator && outfit === 2) {
        ball(accent, 0, neck - 0.068, 0.041, 0.263, 0.101, 0.225)
        ball(accent, 0.118, neck - 0.225, 0.206, 0.07, 0.213, 0.038, 0.27)
      }
      if (spectator && outfit === 3) ball(gold, -0.15, neck - 0.187, 0.18, 0.056, 0.058, 0.032)
      face(c, 0, 0, 0, 0.308, 0.336, 0.29)
      face(tone, 0, 0.22, -0.04, 0.333, 0.19, 0.291)
      face(tone, 0, 0.06, -0.169, 0.305, style === 2 ? 0.37 : 0.25, 0.18)
      if (!seat.coat && (style === 1 || style === 6)) face(tone, 0, 0.376, -0.14, 0.175, 0.16, 0.17)
      if (style === 4 || style === 3) face(tone, 0.114, 0.24, 0.17, 0.216, 0.142, 0.101)
      if (distant && spectator && !wave && state.clap < 0 && rise === 0) {
        if (camera.z < z)
          for (const d of [-1, 1]) face(ink, d * 0.116, 0.01, 0.278, 0.048, 0.059, 0.025)
        for (const d of [-1, 1])
          join(coat, [d * 0.195, neck - 0.1, 0], [d * 0.23, hip + 0.12, 0.18], 0.107)
        return
      }
      const blink = Math.min(
        1,
        0.1 + Math.abs(((w.time + i * 0.47) % (3.9 + 0.073 * (i % 13))) - 0.1) * 10,
      )
      const engaged = !spectator && !!w.voices[voice]
      const glance = gaze
        ? Math.max(-0.022, Math.min(0.023, (gaze.y - 1.4 - y) * 0.014))
        : engaged
          ? 0.003
          : !spectator && w.lifts[voice] > 0.1
            ? -0.022
            : 0
      if (cheering) {
        face(0x681d2e, 0, -0.139, 0.26, 0.088, 0.039 + 0.014 * Math.sin(state.clap * 3), 0.019)
        face(paper, 0, -0.121, 0.274, 0.077, 0.014, 0.013)
      } else face(0x762f32, 0, -0.148, 0.257, 0.057, 0.018 + 0.038 * surprise, 0.02)
      face(c, 0, -0.065, 0.28, 0.043, 0.043, 0.044)
      for (const d of [-1, 1]) {
        face(c, d * 0.299, -0.04, 0, 0.064, 0.081, 0.06)
        face(tone, d * 0.253, 0.108, 0.049, 0.085, style === 5 ? 0.26 : 0.136, 0.185)
        face(paper, d * 0.116, 0.01, 0.254, 0.084, 0.095 * blink, 0.043)
        face(ink, d * 0.116, 0.01 + glance * blink, 0.29, 0.043, 0.062 * blink, 0.021)
        if (!distant && blink > 0.6)
          face(0xfff9d9, d * 0.116 + 0.012, 0.037 + glance, 0.308, 0.011, 0.012, 0.008)
        if (spectator && style === 5) face(gold, d * 0.317, -0.123, 0.01, 0.025, 0.045, 0.024)
        if (spectator && outfit === 4)
          ball(paper, d * 0.094, neck - 0.102, 0.188, 0.124, 0.047, 0.035, d * 0.52)
        if (spectator && outfit === 5)
          ball(accent, d * 0.122, neck - 0.232, 0.174, 0.046, 0.202, 0.033, -d * 0.51)
        if (cheering || wave) face(0xcf705b, d * 0.18, -0.087, 0.212, 0.055, 0.027, 0.019)
        face(tone, d * 0.118, cheering ? 0.149 : 0.126, 0.235, 0.08, 0.017, 0.022)
        if (style === 1 || style === 3)
          put(
            'ring',
            gold,
            ...at(
              d * 0.125 * Math.cos(turn) + 0.317 * Math.sin(turn),
              cy + 0.01,
              0.05 + 0.317 * Math.cos(turn) - d * 0.125 * Math.sin(turn),
            ),
            0.107 * scale,
            0.11 * scale,
            0.1 * scale,
            0,
            angle + turn,
          )
        if (!spectator || outfit === 0)
          ball(
            spectator ? accent : i % 2 ? velvet : gold,
            d * 0.044,
            neck - 0.057,
            0.214,
            0.067,
            0.055,
            0.025,
            d * 0.29,
          )
        const k = [
          d * 0.136,
          seat.standing || seat.coat || percussion ? 0.53 : hip - 0.51 * rise,
          seat.standing || seat.coat || percussion ? 0.09 : 0.364 - 0.23 * rise,
        ]
        join(ink, [d * 0.136, hip, 0], k, 0.11)
        join(ink, k, [d * 0.14, 0.12, k[2] + 0.03], 0.09)
        ball(ink, d * 0.14, 0.097, k[2] + 0.106, 0.1, 0.087, 0.17)
      }
      const hands = [
        [0.16, hip + 0.14, 0.33],
        [-0.16, hip + 0.14, 0.33],
      ]
      if (seat.coat) {
        const pilot = seat.id === 'pilot'
        if (pilot) {
          put('rod', paper, ...at(0, cy + 0.35, 0), 0.405, 0.25, 0.405)
          ball(ink, 0, cy + 0.213, 0.22, 0.34, 0.036, 0.26)
          face(gold, 0, 0.28, 0.36, 0.065, 0.067, 0.04)
          face(tone, 0, -0.114, 0.28, 0.132, 0.05, 0.03)
        } else {
          ball(velvet, 0, cy + 0.33, -0.03, 0.39, 0.18, 0.36, 0.27)
          face(gold, 0.2, 0.32, 0.25, 0.066, 0.07, 0.05)
        }
        for (let j = 0; j < 3; j++)
          ball(gold, 0, hip + 0.16 + j * 0.088, 0.213, 0.026, 0.026, 0.026)
        if (Math.hypot(x - w.x, z - w.z) < 3.5)
          hands[0] = [0.48 + 0.08 * Math.sin(w.time * 6), neck + 0.08, 0.28]
        else hands[0] = [0.25, hip + 0.09, 0.37]
        hands[1] = [-0.23, hip + 0.08, 0.4]
      } else if (spectator) {
        if (surprise > 0) {
          if (state.kind === 0 || state.kind === 3)
            hands[0] = [0.12, hip + 0.14 + 0.75 * surprise, 0.37]
          else
            for (let j = 0; j < 2; j++)
              hands[j] = [(j ? -1 : 1) * 0.28, hip + 0.14 + 0.88 * surprise, 0.29]
        } else if (lamp) {
          const px = lamp.px
          const py = hip + lamp.py
          hands[0] = [px, py, 0.31]
          const r = lamp.radius
          ball(lamp.colour, px, py + 1.53 * r, 0.32, r, r * 1.28, r)
          ball(0xfff3ce, px, py + 1.55 * r, 0.32 + r * 0.89, 0.48 * r, 0.73 * r, 0.25 * r)
          for (const h of [0.31, 2.79])
            put('rod', gold, ...at(px, py + h * r, 0.32), 0.63 * r, 0.26 * r, 0.63 * r)
        } else if (wave > 0) {
          const px = 0.16 + wave * (0.18 + 0.08 * Math.sin(9 * (w.time - state.wave)))
          const py = hip + 0.14 + 1.16 * wave
          hands[0] = [px, py, 0.34]
          const slip = (col, offset, width, height, z) =>
            put(
              'box',
              col,
              ...at(px, py + offset * wave, z),
              width * wave * scale,
              height * wave * scale,
              0.018 * scale,
              0,
              angle,
            )
          slip(paper, 0.17, 0.242, 0.36, 0.337)
          slip(accent, 0.295, 0.245, 0.063, 0.353)
          slip(ink, 0.206, 0.155, 0.016, 0.354)
          slip(gold, 0.077, 0.246, 0.035, 0.354)
        } else if (state.clap >= 0) {
          const spread = 0.076 + 0.15 * Math.abs(Math.sin(state.clap * Math.PI))
          const centre = 0.047 * Math.sin(i * 1.62),
            height = neck - 0.28 + 0.058 * state.kind + 0.04 * rise
          hands[0] = [centre + spread, height + 0.02, 0.36]
          hands[1] = [centre - spread, height - 0.02, 0.36]
        }
      } else if (percussion) {
        const part = seat.part,
          age = w.time - w.strikes[voice],
          side = part === 1 ? w.strikeSide[voice] : 0
        const silver = 0xcbd7da
        const disk = (col, y, r, h) =>
          put('rod', col, ...at(0, y, 0.56), scale * r, scale * h, scale * r)
        const top = [1.03, 1.16, 1.32, 1.39][part]
        if (part === 1 || part === 2) {
          disk(silver, 0.56, 0.025, 1.1)
          for (let k = 0; k < 3; k++)
            join(
              silver,
              [0, 0.34, 0.56],
              [0.34 * Math.sin(k * 2.094), 0.02, 0.56 + 0.34 * Math.cos(k * 2.094)],
              0.018,
            )
        }
        if (part === 0) {
          // Pivot stand and two skins. Local cylinder axis points along the shell.
          const wheel = (col, z, r, h) =>
            put('rod', col, ...at(0, 1.1, z), scale * r, scale * h, scale * r, Math.PI / 2, angle)
          wheel(0x753423, 0.715, 0.475, 0.46)
          for (const d of [-1, 1]) {
            wheel(0xb96a2f, 0.715 + d * 0.224, 0.5, 0.048)
            wheel(paper, 0.715 + d * 0.245, 0.453, 0.018)
            const x = 0.54 * d
            join(ink, [x, 0.07, 0.715], [x, 1.1, 0.715], 0.033)
            join(silver, [x, 1.1, 0.715], [0.45 * d, 1.1, 0.715], 0.052)
            join(ink, [x, 0.065, 0.36], [x, 0.065, 1.07], 0.026)
            for (const z of [0.36, 1.07]) ball(ink, x, 0.045, z, 0.051, 0.052, 0.051)
          }
          for (let k = 0; k < 12; k++) {
            const a = (k * Math.PI) / 6,
              x = 0.487 * Math.sin(a),
              y = 1.1 + 0.487 * Math.cos(a)
            join(silver, [x, y, 0.47], [x, y, 0.963], 0.012)
            ball(gold, x, y, 0.963, 0.021, 0.021, 0.021)
          }
          hands[1] = [0.33, 1.35, 0.427]
        } else if (part === 1) {
          const radius = 0.275,
            height = 0.19
          disk(silver, top - height / 2, radius, height)
          for (const y of [top, top - height]) disk(gold, y, radius + 0.014, 0.033)
          disk(paper, top + 0.012, radius, 0.016)
          for (let k = 0; k < 8; k++) {
            const x = radius * Math.sin((k * Math.PI) / 4),
              z = 0.56 + radius * Math.cos((k * Math.PI) / 4)
            join(silver, [x, top, z], [x, top - height, z], 0.015)
          }
        } else if (part === 2) {
          put(
            'rod',
            gold,
            ...at(0, top, 0.56),
            0.41,
            0.018,
            0.41,
            0.09 * Math.sin(age * 42) * Math.exp(-age * 6),
            angle,
          )
          ball(gold, 0, top + 0.012, 0.56, 0.1, 0.045, 0.1)
          disk(ink, top + 0.068, 0.028, 0.056)
        } else {
          hands[1] = [0.08, 1.72, 0.5]
          join(ink, hands[1], [0, 1.62, 0.56], 0.008)
          for (const d of [-1, 1]) join(silver, [0, 1.62, 0.56], [d * 0.18, 1.31, 0.56], 0.013)
          join(silver, [-0.18, 1.31, 0.56], [0.14, 1.31, 0.56], 0.013)
        }
        for (let j = 0; j < (part === 1 ? 2 : 1); j++) {
          const { handAt, tip } = strokePose(part, j, side, age, w.pickup[voice])
          hands[j] = handAt
          join(part === 3 ? silver : oak, handAt, tip, part === 3 ? 0.009 : 0.014)
          const rad = [0.065, 0.024, 0.033, 0.011][part]
          ball(part === 3 ? silver : paper, ...tip, rad, rad, rad)
        }
      } else {
        const lift = w.lifts[voice] || 0,
          silver = 0xcbd7da,
          low = 1 - lift
        const base = cy - 0.148 - 0.29 * low
        const point = (a, b, d) => [a, base + b - low * d * 0.23, 0.315 + d]
        const pipe = (col, a, b, r) => join(col, point(...a), point(...b), r)
        const grip = (a, b) => {
          hands[0] = point(...a)
          hands[1] = point(...b)
        }
        const bell = (a, b, d, size, tilt = 0, col = gold) =>
          put(
            col === gold && !distant ? 'flare' : 'bell',
            col,
            ...at(...point(a, b, d)),
            size * scale,
            size * 1.48 * scale,
            size * scale,
            tilt,
            angle,
          )
        // The player's right hand is on local -X. Piston 1 is closest to
        // the mouthpiece on trumpet, and nearest the bell on these upright rigs.
        function pistons(upright) {
          for (let j = 0; j < 3; j++) {
            const down = w.valves[voice][j]
            const x = upright ? 0.06 - j * 0.077 : 0
            const z = upright ? 0.315 : 0.25 + j * 0.072
            const y = upright ? -0.275 : 0.024
            const button = y + 0.09 - 0.053 * down
            pipe(0xc78032, [x, y - 0.205, z], [x, y, z], 0.032)
            pipe(silver, [x, y, z], [x, button, z], 0.013)
            ball(paper, ...point(x, button, z), 0.032, 0.013, 0.032)
            if (!distant) {
              const tip = [x, button + 0.024, z]
              const knuckle = [x - (upright ? 0.033 : 0.082), y + 0.122, z - (upright ? 0.065 : 0)]
              pipe(c, upright ? [-0.086, -0.13, 0.2] : [-0.1, 0.119, 0.32], knuckle, 0.022)
              pipe(c, knuckle, tip, 0.019)
              ball(c, ...point(...tip), 0.021, 0.021, 0.021)
              const end = upright ? [x, y - 0.35 - 0.03 * j, z] : [x + 0.08, y - 0.15, z]
              pipe(gold, [x, y - 0.13, z], end, 0.016)
              pipe(gold, end, [x + 0.03, y - 0.17, z - 0.032], 0.014)
            }
          }
        }
        if (name === 'bassoon') {
          desk.visible = true
          desk.position.set(x, y, z)
          desk.scale.setScalar(scale)
          desk.rotation.y = angle
          instrument.rotation.set(-0.36 - 0.25 * low, -0.79, -0.28 + 0.12 * low, 'YXZ')
          const pointOnInstrument = (coords) =>
            new Vector3(...coords).multiplyScalar(0.79).applyQuaternion(instrument.quaternion)
          instrument.position
            .set(0.26 * Math.sin(turn), base, 0.31 + 0.09 * low)
            .sub(pointOnInstrument([-0.648, 0.039, 0]))
          for (const [j, pt] of palms.entries())
            hands[j] = pointOnInstrument(pt).add(instrument.position).toArray()
          playKeys(w.secondKeys, c)
        } else if (name === 'flute' || name === 'piccolo') {
          const l = name === 'flute' ? 0.83 : 0.54
          pipe(silver, [0.14, 0, -0.022], [-l, 0, 0.158], 0.029)
          pipe(ink, [-0.08, 0.023, 0.05], [-l * 0.94, 0.023, 0.2], 0.008)
          ball(silver, ...point(0, 0.009, 0), 0.052, 0.024, 0.041)
          for (const t of [0.09, 0.46, 0.94])
            pipe(gold, [-l * t, 0, 0.158 * t], [-l * t - 0.016, 0, 0.158 * t], 0.036)
          for (let hand = 0; hand < 2; hand++) {
            const mid = hand ? 0.232 : 0.75
            hands[1 - hand] = point(-mid * l, 0.04, mid * 0.158 - 0.083)
            for (let f = 0; f < 3; f++) {
              const t = mid + (f - 1) * 0.099,
                press = w.woodKeys[voice][f + (hand ? 0 : 3)]
              const d = t * 0.158
              const key = 0.046 - 0.013 * press
              ball(silver, ...point(-l * t, key, d), 0.026, 0.013, 0.026)
              if (!distant) {
                const curl = [-l * t, key + 0.021 + 0.04 * (1 - press), d]
                pipe(c, [-l * t, 0.108, d - 0.065], curl, 0.018)
                ball(c, ...point(...curl), 0.02, 0.02, 0.02)
              }
            }
          }
        } else if (['clarinet', 'bassClarinet', 'oboe'].includes(name) || name.endsWith('Sax')) {
          const sax = name.endsWith('Sax'),
            bass = name === 'bassClarinet'
          const size = { altoSax: 0, tenorSax: 1, baritoneSax: 2 }[name] ?? 0
          const length = sax ? 0.74 + 0.135 * size : bass ? 1.11 : name === 'oboe' ? 0.736 : 0.83
          const crook = [0.035, -0.135, 0.068]
          if (sax || bass) {
            const metal = sax ? gold : silver
            pipe(ink, [0, 0, 0], [0, -0.026, 0.066], 0.019)
            pipe(metal, [0, -0.026, 0.066], [0.027, 0.004, 0.109], 0.019)
            pipe(metal, [0.027, 0.004, 0.109], crook, 0.028)
            if (size === 2) {
              pipe(gold, [0.027, 0.004, 0.109], [0.137, 0.018, 0.159], 0.029)
              pipe(gold, [0.137, 0.018, 0.159], [0.137, -0.111, 0.162], 0.029)
              pipe(gold, [0.137, -0.111, 0.162], crook, 0.029)
            }
            for (const side of [-1, 1])
              join(ink, [side * 0.14, neck, 0.109], point(0.076, -0.36, 0.13), 0.013)
          } else {
            pipe(
              name === 'oboe' ? 0xffdd92 : ink,
              [0, 0, 0],
              [0, -0.063, 0.032],
              name === 'oboe' ? 0.009 : 0.02,
            )
            pipe(ink, [0, -0.063, 0.032], crook, 0.031)
          }
          pipe(sax ? gold : ink, crook, [0.18, -length, 0.38], 0.046)
          for (const t of [0.02, 0.42, 0.91]) {
            const pos = (k) => [0.035 + 0.145 * k, -0.135 - (length - 0.135) * k, 0.068 + 0.312 * k]
            pipe(sax ? 0xf5d481 : silver, pos(t), pos(t + 0.019), 0.052)
          }
          pipe(silver, [0.075, -0.14, 0.07], [0.22, -length, 0.38], 0.009)
          for (let hand = 0; hand < 2; hand++) {
            const mid = hand ? 0.34 : 0.68,
              side = hand ? 1 : -1
            const tube = (t) => (t * length - 0.135) / (length - 0.135)
            const pos = (t) => [0.035 + 0.145 * tube(t), -t * length, 0.068 + 0.312 * tube(t)]
            const [x, y, z] = pos(mid)
            hands[1 - hand] = point(x + side * 0.091, y, z + 0.003)
            for (let f = 0; f < 3; f++) {
              const t = mid + (f - 1) * 0.073
              const [a, b, d] = pos(t),
                press = w.woodKeys[voice][f + (hand ? 0 : 3)]
              const key = d + 0.064 - 0.015 * press
              ball(silver, ...point(a, b, key), 0.031, 0.026, 0.012)
              if (!distant) {
                const tip = [a, b, key + 0.026 + 0.036 * (1 - press)]
                pipe(c, [a + side * 0.089, b, d + 0.054], tip, 0.019)
                ball(c, ...point(...tip), 0.021, 0.022, 0.019)
              }
            }
          }
          if (sax || bass) {
            const metal = sax ? gold : silver,
              radius = bass ? 0.097 : 0.111 + 0.013 * size
            let last = [0.18, -length, 0.38]
            for (let j = 1; j <= 6; j++) {
              const a = (j * Math.PI) / 6
              const next = [0.18, -length - radius * Math.sin(a), 0.38 + radius * (1 - Math.cos(a))]
              pipe(metal, last, next, 0.048 + j * 0.002)
              last = next
            }
            const height = bass ? 0.145 : 0.221 + 0.071 * size
            pipe(metal, last, [0.18, height - length, last[2] + 0.037], 0.062)
            if (sax) {
              pipe(0xa25c26, [0.18, 0.103 - length, 0.342], [0.18, 0.103 - length, last[2]], 0.016)
              for (const d of [0.045, 0.121])
                ball(0xc78b38, ...point(0.24, d - length, last[2] + 0.01), 0.013, 0.03, 0.026)
            }
            bell(
              0.18,
              height - length + 0.064,
              last[2] + 0.061,
              bass ? 0.112 : 0.13 + size * 0.018,
              0.39,
              metal,
            )
          } else bell(0.18, -length, 0.38, name === 'oboe' ? 0.066 : 0.095, Math.PI - 0.39, ink)
        } else if (name.toLowerCase().includes('trombone')) {
          const extension = w.slides[voice] * 0.87
          pipe(silver, [0, 0, 0], [0, 0, 1.11 + extension], 0.021)
          pipe(silver, [0, -0.13, 0.12], [0, -0.13, 1.11 + extension], 0.021)
          pipe(gold, [0, 0, 1.11 + extension], [0, -0.13, 1.11 + extension], 0.023)
          pipe(gold, [0, -0.13, 0.12], [-0.22, 0.1, -0.16], 0.03)
          pipe(gold, [-0.22, 0.1, -0.16], [-0.22, 0.1, 0.8], 0.036)
          bell(-0.22, 0.1, 0.8, 0.178, Math.PI / 2)
          pipe(gold, [0, 0, 0.32 + extension], [0, -0.13, 0.32 + extension], 0.019)
          grip([0, -0.055, 0.32 + extension], [0, -0.045, 0.14])
        } else if (name === 'trumpet') {
          const l = 0.62
          pipe(silver, [0, 0, 0], [0, 0, 0.085], 0.027)
          pipe(gold, [0, 0, 0.085], [0, 0, 0.485], 0.018)
          pipe(gold, [0, 0, 0.485], [0, -0.117, 0.485], 0.02)
          pipe(gold, [0, -0.117, 0.485], [0, -0.117, 0.11], 0.022)
          pipe(gold, [0, -0.117, 0.11], [0.068, -0.025, 0.11], 0.023)
          pipe(gold, [0.068, -0.025, 0.11], [0.068, -0.025, l - 0.105], 0.03)
          ball(0x643618, ...point(0.068, -0.025, l - 0.102), 0.034, 0.034, 0.006)
          pistons(false)
          bell(0.068, -0.025, l, 0.151, Math.PI / 2)
          grip([-0.1, 0.119, 0.32], [0.065, -0.13, 0.25])
        } else if (name === 'horn') {
          const brass = 0xca8235,
            highlights = 0xffdb83
          pipe(silver, [0, 0, 0], [0, 0, 0.09], 0.024)
          pipe(gold, [0, 0, 0.09], [0.21, -0.07, 0.21], 0.016)
          pipe(gold, [0.21, -0.07, 0.21], [0.26, -0.29, 0.2], 0.017)
          // Main wrap, tuning slides and rotors sit in front of the left hand.
          for (let j = 0; j < 3; j++) {
            const r = 0.285 - j * 0.045
            put(
              'ring',
              j === 1 ? brass : gold,
              ...at(...point(0.01, -0.37, 0.19 + j * 0.024)),
              r * scale,
              r * scale,
              0.27 * scale,
              0,
              angle,
            )
          }
          const valves = w.valves[voice]
          for (let j = 0; j < 3; j++) {
            const p = [0.098 - j * 0.069, -0.29 - j * 0.048, 0.242]
            ball(brass, ...point(...p), 0.055, 0.055, 0.043)
            ball(highlights, ...point(p[0], p[1], 0.285), 0.031, 0.031, 0.013)
            const lift = valves[j]
            const lever = [p[0] + 0.058, p[1] + 0.107 - lift * 0.028, 0.26]
            pipe(silver, p, lever, 0.012)
            ball(silver, ...point(...lever), 0.043, 0.015, 0.023)
            ball(c, ...point(lever[0], lever[1] + 0.024, 0.265), 0.028, 0.032, 0.027)
            pipe(brass, p, [p[0], -0.52, 0.21], 0.014)
          }
          // Flare opens over the player's right side and back. Place the
          // palm just inside the rim, not on the front of the valve block.
          pipe(gold, [-0.27, -0.37, 0.19], [-0.29, -0.46, 0.135], 0.04)
          const flare = at(...point(-0.402, -0.505, 0.039))
          put(
            distant ? 'bell' : 'flare',
            gold,
            ...flare,
            0.22 * scale,
            0.34 * scale,
            0.22 * scale,
            0,
            angle - 0.72,
            1.86,
          )
          put(
            'ring',
            highlights,
            ...at(...point(-0.525, -0.554, -0.068)),
            0.22 * scale,
            0.22 * scale,
            0.115 * scale,
            0.29,
            angle - 2.29,
          )
          grip([-0.476, -0.54, -0.038], [0.167, -0.225, 0.165])
        } else {
          const size = name === 'tuba' ? 0.39 : 0.307
          const height = size * 1.22
          const top = -0.44 + 0.62 * height
          pipe(silver, [0, 0, 0], [0, 0, 0.081], 0.028)
          pipe(gold, [0, 0, 0.081], [-0.205, -0.055, 0.156], 0.023)
          pipe(gold, [-0.205, -0.055, 0.156], [-0.205, -0.34, 0.315], 0.023)
          pipe(gold, [-0.205, -0.34, 0.315], [0.085, -0.34, 0.315], 0.023)
          put(
            'bows',
            gold,
            ...at(...point(0, -0.44, 0.15)),
            scale * size,
            scale * height,
            scale * size,
            0,
            angle,
          )
          ball(0x653420, ...point(size, top + 0.008, 0.15), size * 0.14, 0.01, size * 0.14)
          bell(size, top + size * 0.46, 0.15, size * 0.633)
          pistons(true)
          grip([-0.086, -0.13, 0.2], [size - 0.045, -0.41, 0.18])
        }
      }
      for (let j = 0; j < 2; j++) {
        const d = j ? -1 : 1,
          elbow =
            name === 'flute' || name === 'piccolo'
              ? [
                  d < 0 ? hands[j][0] - 0.019 : 0.225,
                  neck - 0.247 - 0.22 * (1 - w.lifts[voice]),
                  0.084,
                ]
              : [d * 0.31, neck - 0.44, 0.13]
        if (!j && (name === 'trombone' || name === 'bassTrombone')) {
          const reach = w.slides[voice]
          elbow[0] = -0.32 + 0.17 * reach
          elbow[1] = neck - 0.43 + 0.31 * reach
          elbow[2] = 0.24 + 0.48 * reach
        }
        if (!j && wave && !surprise) {
          elbow[0] += 0.096 * wave
          elbow[1] += 0.615 * wave
          elbow[2] += 0.078 * wave
        }
        join(coat, [d * 0.185, neck - 0.1, 0.01], elbow, 0.099)
        ball(coat, ...elbow, 0.1, 0.102, 0.099)
        join(coat, elbow, hands[j], 0.081)
        if (name !== 'bassoon') ball(c, ...hands[j], 0.082, 0.091, 0.076)
      }
    }
    if (w.tuning) {
      const near = stationIndex(w)
      stations.forEach((s, i) => {
        const level = w.tuning.solved[i] ? 1 : near === i ? w.tuning.hold / holdTime : 0
        for (let j = 0; j < 32; j++) {
          const a = (j * Math.PI) / 16
          put(
            'box',
            j < 32 * level ? 0x60ffd0 : near === i ? paper : gold,
            s.x + 0.61 * Math.sin(a),
            s.y + 0.026,
            s.z + 0.61 * Math.cos(a),
            0.1,
            0.016,
            0.038,
            0,
            a,
          )
        }
      })
    }
    hosts.forEach((p, i) => person(142 + i, p, false))
    audience.forEach((p, i) => person(i, p, true))
    seats.forEach((p, i) => {
      if (p.voice !== 0 && p.voice !== 6) person(i + 96, localPlayer(w, p.voice) ?? p, false)
    })
    end()
  }
  return draw
}
