import { byVoice } from './seating.js'

// Original miniature in D minor. Bassoon and tenor trombone, concert pitch.
// The right hand needs time to reach fourth position, even during the joke.
const bars = [
  [
    [50, 57, 53],
    [53, 55],
  ],
  [
    [52, 48],
    [55, 52, 53],
  ],
  [
    [50, 53, 57],
    [53, 52],
  ],
  [
    [55, 52],
    [50, 55],
  ],
  [
    [53, 57],
    [57, 60, 55],
  ],
  [
    [52, 48, 55],
    [55, 52],
  ],
  [
    [45, 52],
    [53, 55, 57],
  ],
  [
    [50, 57, 60],
    [53, 52],
  ],
  [
    [59, 55],
    [55, 50],
  ],
  [
    [57, 52, 48],
    [52, 55],
  ],
  [
    [53, 52],
    [57, 55, 52],
  ],
  [
    [50, 45, 50],
    [53, 52, 50],
  ],
]
function phrase(part, voice, start) {
  const rhythm =
    part.length === 2
      ? [
          [0, 1.35],
          [2, 1.55],
        ]
      : [
          [0, 0.68],
          [1, 0.45],
          [2, 1.24],
        ]
  return part.map((m, i) => {
    const at = start + rhythm[i][0]
    return { at, end: at + rhythm[i][1], m, voice, v: voice ? (i === 0 ? 0.73 : 0.59) : 1 }
  })
}
export const scherzo = {
  title: '右肘休止符',
  bpm: 92,
  beats: 48,
  interactive: false,
  octet: false,
  band: false,
  scherzo: true,
  notes: bars.flatMap(([bassoon, trombone], i) => [
    ...phrase(bassoon, 0, 4 * i),
    ...phrase(trombone, 6, 4 * i),
  ]),
}

// After the apparent cadence, the back row answers the pair's three accents.
export function encore(start) {
  const drum = (instrument, m, offset, v) => {
    const at = start + offset
    return {
      at,
      end: at + 0.45,
      m,
      v,
      voice: byVoice.find((s) => s.instrument === instrument).voice,
    }
  }
  return [
    ...phrase([50, 53, 57], 0, start),
    ...phrase([53, 57, 60], 6, start),
    drum('snare', 38, 4, 0.76),
    drum('snare', 38, 5, 0.48),
    { at: start + 6, end: start + 6.5, m: 50, voice: 0, v: 1 },
    { at: start + 6, end: start + 6.5, m: 50, voice: 6, v: 0.82 },
    drum('triangle', 81, 7, 0.94),
  ]
}
