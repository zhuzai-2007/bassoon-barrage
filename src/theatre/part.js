import { keyName, scale } from './music.js'

// Bass clef. Steps run upward from G2 (the bottom line).
export function staffStep(m) {
  return 7 * (Math.floor(m / 12) - 3) + scale.indexOf(m % 12) - 4
}
export function excerpt(original, bar) {
  const first = Math.min(Math.max(0, bar), Math.ceil(original.beats / 4) - 2)
  const start = 4 * first
  return {
    ...original,
    practice: true,
    first,
    bpm: Math.round(original.bpm * 0.8),
    beats: 8,
    notes: original.notes
      .filter((n) => n.end > start && n.at < start + 8)
      .map((n) => ({ ...n, at: Math.max(0, n.at - start), end: Math.min(8, n.end - start) })),
  }
}
// The three interactive scores share two quarter-note calls followed by a half rest.
export function engrave(score, first) {
  let svg = '<g fill="#382531" stroke="none">'
  for (let i = 0; i < 5; i++)
    svg += '<rect x="10" y="' + (40 + i * 9) + '" width="818" height="1"/>'
  svg +=
    '<path d="M17 51 C16 34 44 36 44 51 C44 66 29 73 16 77 C25 72 38 62 38 50 C38 37 21 40 20 48 C28 44 30 56 22 56 Q17 56 17 51"/><circle cx="49" cy="45" r="2.2"/><circle cx="49" cy="54" r="2.2"/><text x="59" y="57" font-family="serif" font-size="22" font-weight="bold">4<tspan x="59" dy="19">4</tspan></text>'
  for (let bar = 0; bar < 2; bar++) {
    const at = first + bar * 4,
      x = 82 + bar * 372
    if (at >= score.beats) break
    svg +=
      '<rect x="' +
      (x + 372) +
      '" y="40" width="' +
      (at + 4 === score.beats ? 4 : 1) +
      '" height="37"/>'
    if (at + 4 === score.beats) svg += '<rect x="' + (x + 366) + '" y="40" width="1" height="37"/>'
    svg +=
      '<text font-size="13" x="' + x + '" y="28">' + (at / 4 + 1 + (score.first || 0)) + '</text>'
    for (const n of score.notes) {
      if (n.voice || n.at < at || n.at >= at + 4) continue
      const step = staffStep(n.m),
        y = 76 - 4.5 * step,
        cx = x + 46.5 + (n.at - at) * 93
      svg += '<g transform="translate(' + cx + ' 0)" data-time="' + n.at + '">'
      for (let k = step < 0 ? -2 : 10; step < 0 ? k >= step : k <= step; k += step < 0 ? -2 : 2)
        svg += '<rect x="-11" y="' + (76 - k * 4.5) + '" width="22" height="1.3"/>'
      svg +=
        '<g transform="translate(0 ' +
        y +
        ')"><ellipse rx="7" ry="4.6" transform="rotate(-22)"/><rect x="' +
        (step >= 4 ? -6.9 : 5.4) +
        '" y="' +
        (step >= 4 ? 0 : -30) +
        '" height="30" width="1.5"/></g>'
      svg +=
        '<text y="111" font-size="16" font-weight="bold" text-anchor="middle">' +
        keyName(n.m) +
        '</text></g>'
    }
    svg +=
      '<g data-time="' +
      (at + 2) +
      '"><rect x="' +
      (x + 271) +
      '" y="53.5" width="16" height="5"/><text x="' +
      (x + 279) +
      '" y="111" font-size="13" text-anchor="middle">休止</text></g>'
  }
  return svg + '</g><path id="needlePart" d="M0 6 V115" stroke="#bc5b2c" stroke-width="2"/>'
}
export function showPart(svg, run, first) {
  if (svg.dataset.page !== String(first)) {
    svg.innerHTML = engrave(run.score, first)
    svg.dataset.page = String(first)
  }
  for (const symbol of svg.querySelectorAll('[data-time]')) {
    const at = Number(symbol.getAttribute('data-time'))
    symbol.setAttribute(
      'fill',
      run.beat >= at && run.beat < at + (at % 4 === 2 ? 2 : 1) ? '#007965' : '#382531',
    )
  }
  svg
    .querySelector('#needlePart')
    .setAttribute('transform', 'translate(' + (82 + 93 * Math.max(0, run.beat - first)) + ' 0)')
}
