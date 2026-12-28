// Right-handed four pattern, in the conductor's own plane. Positive x is
// inward from the baton hand. The two middle points cross on opposite arcs.
const contacts = [
  [0, -1],
  [0.76, -0.35],
  [-0.94, -0.41],
  [-0.22, 0.29],
]
// First and second control handles of the rebound and approach on each beat.
const arcs = [
  [
    [-0.17, 0.32],
    [0.54, 0.12],
  ],
  [
    [0.51, 0.53],
    [-0.71, 0.37],
  ],
  [
    [-1.08, 0.42],
    [-0.59, 0.66],
  ],
  [
    [0.09, 1.22],
    [0.04, 1.13],
  ],
]
export function stroke(beat) {
  const position = ((beat % 4) + 4) % 4
  const i = Math.floor(position),
    p = position - i,
    u = 1 - p
  const a = contacts[i],
    b = contacts[(i + 1) % 4],
    [r, s] = arcs[i]
  const axis = (j) =>
    u * u * u * a[j] + 3 * p * u * u * r[j] + 3 * p * p * u * s[j] + p * p * p * b[j]
  return { x: axis(0), y: axis(1), phase: p, position }
}

// Players can lean into or relax a beat with the conductor in sight.
// Seconds remain real seconds for the air reservoir and cue thresholds.
export function followTempo(r, input, visible, dt) {
  const lean = r.score.interactive && visible ? Math.max(-1, Math.min(1, input.tempo || 0)) : 0
  const target = r.score.bpm * (1 + lean * (lean > 0 ? 0.15 : 0.28))
  const change = r.score.bpm * dt * 0.46
  r.tempo += Math.max(-change, Math.min(change, target - r.tempo))
}

// Curtain call begins only once there is a real palm contact in the house.
// Lower the baton, step around, bow, straighten and face the desks again.
export function curtainCall(w) {
  const time = w.time - w.applause + 3.4
  if (!w.applause || !w.people.some((a) => a.applauded))
    return { turn: 0, bow: 0, lower: 0, stride: 0 }
  const ease = (from, to) => {
    const x = Math.max(0, Math.min(1, (time - from) / (to - from)))
    return x * x * (3 - 2 * x)
  }
  const turn = ease(0.28, 1.08) - ease(2.48, 3.28)
  const bow = ease(1.08, 1.67) - ease(1.89, 2.48)
  const lower = ease(0.16, 0.58) - ease(2.99, 3.4)
  return { turn, bow, lower, stride: Math.sin(turn * Math.PI * 4) }
}
