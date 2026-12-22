import { tracks, label, zones, positions } from './score.js'
export function roll(el, s, music, r) {
  const w = el.clientWidth,
    h = el.clientHeight,
    d = devicePixelRatio
  if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
    el.width = w * d
    el.height = h * d
  }
  const g = el.getContext('2d')
  g.setTransform(d, 0, 0, d, 0, 0)
  g.clearRect(0, 0, w, h)
  const adv = !r && s.adv,
    rows = r ? 3 : adv ? 7 : 4
  const left = w * 0.17,
    cursor = w * 0.318,
    dx = (w - cursor) / 6.1,
    dy = (h - 10) / rows
  const part = music.parts[r],
    n = part[s.notes[r]],
    actual = s.pitch[r]
  const good = !n?.m || Math.abs(actual - n.m) < 0.35
  const gold = '#ffd582',
    mint = '#78e6ce',
    red = '#ff7a73',
    cream = '#fff3d4'
  const text = (str, x, y, color, size = 14, align = 'center') => {
    g.textBaseline = 'middle'
    g.textAlign = align
    g.fillStyle = color
    g.font = 'bold ' + size + 'px sans-serif'
    g.fillText(str, x, y)
  }
  const size = Math.min(w * 0.014, h * 0.111)
  text(r ? '巴松   A S D' : '长号   ← →', left * 0.46, h * 0.17, gold, size)
  text(n ? label(n.m) : '预备', left * 0.46, h * 0.43, good ? cream : red, size * 1.68)
  text(
    r
      ? s.waiting
        ? '按音区键吐音'
        : s.shock
          ? '破音！'
          : s.duck >= 0
            ? '涮哨片…'
            : ['低音区', '中音区', '高音区'][s.keys[1]]
      : '实际  ' + s.pos.toFixed(1) + ' 把',
    left * 0.46,
    h * 0.68,
    good ? mint : red,
    size * 0.91,
  )
  text(
    r ? '空格  ·  低头' : adv ? '七把位' : '分区自动选把',
    left * 0.46,
    h * 0.87,
    '#d7bace',
    size * 0.77,
  )
  const selected = s.keys[r],
    font = Math.min(dy * 0.65, size * 0.93)
  for (let i = 0; i < rows; i++) {
    const y = 5 + i * dy
    g.fillStyle = i === selected ? '#80533988' : '#ffe0b00b'
    g.fillRect(left * 0.9, y, w, dy - 2)
    text(
      r ? ['A  低', 'S  中', 'D  高'][i] : adv ? String(i + 1) : zones[i].join(' · '),
      left * 1.06,
      y + dy / 2,
      i === selected ? gold : '#bd9cae',
      font,
    )
  }
  g.save()
  g.beginPath()
  g.rect(left * 1.23, 0, w, h)
  g.clip()
  for (let i = Math.floor(s.beat) - 2; i < s.beat + 7; i++) {
    g.fillStyle = i % 4 ? '#ffffff12' : '#ffffff44'
    g.fillRect(cursor + (i - s.beat) * dx, 0, 1, h)
  }
  for (const note of part) {
    const x = cursor + (note.at - s.beat) * dx,
      width = (note.end - note.at) * dx - 4
    if (x > w || x + width < left) continue
    if (!note.m) {
      text('休', x + width / 2, h / 2, cream, font)
      continue
    }
    for (const j of tracks(note.m, r, adv)) {
      const y = 5 + j * dy
      g.fillStyle = note === n ? (good ? gold : red) : !r && j === rows - 1 ? '#ffaa71' : mint
      g.beginPath()
      g.roundRect(x, y + 2, width, dy - 5, Math.min(7, dy / 3))
      g.fill()
      text(
        (s.manual && note.tongue ? '◆' : '') + label(note.m),
        x + Math.min(width / 2, 29),
        y + dy / 2,
        '#22142b',
        font,
      )
    }
  }
  if (r) {
    for (const other of music.parts[0]) {
      const x = cursor + (other.at - s.beat) * dx
      if (x < left || x > w || !(positions(other.m).at(-1) >= 6)) continue
      g.fillStyle = '#ffa557'
      g.beginPath()
      g.moveTo(x - 6, 0)
      g.lineTo(x + 6, 0)
      g.lineTo(x, 10)
      g.fill()
    }
  }
  g.fillStyle = '#10081999'
  g.fillRect(left, 0, cursor - left, h)
  g.fillStyle = cream
  g.fillRect(cursor - 1.5, 0, 3, h)
  g.fillStyle = good ? gold : red
  g.beginPath()
  g.arc(cursor, 5 + (selected + 0.5) * dy, Math.min(7, dy * 0.36), 0, Math.PI * 2)
  g.fill()
  g.restore()
}
