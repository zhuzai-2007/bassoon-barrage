import { tracks, label, zones } from './score.js'
import { name } from './controls.js'
import { threat, blocked, canReach } from './game.js'
export function roll(el, s, music, r) {
  const w = el.clientWidth,
    h = el.clientHeight,
    d = Math.min(2, devicePixelRatio)
  if (!w || !h) return
  if (el.width !== Math.round(w * d) || el.height !== Math.round(h * d)) {
    el.width = w * d
    el.height = h * d
  }
  const g = el.getContext('2d')
  g.setTransform(d, 0, 0, d, 0, 0)
  g.clearRect(0, 0, w, h)
  const adv = !r && s.adv,
    cols = r ? 3 : adv ? 7 : 4
  const pad = 6,
    width = w - 2 * pad,
    rail = r ? Math.max(25, width * 0.17) : 0,
    notesWidth = width - rail,
    dx = notesWidth / cols,
    top = Math.min(72, h * 0.137),
    line = h * 0.74,
    dy = (line - top) / 5
  const note = music.parts[r][s.notes[r]],
    sel = s.keys[r],
    good = !note?.m || Math.abs(s.pitch[r] - note.m) < 0.35
  const gold = '#ffd380',
    mint = '#74ead2',
    red = '#ff7969',
    cream = '#fff2cf',
    orange = '#ff9b55'
  const size = Math.max(12, Math.min(w / 13, 17, h * 0.031)),
    small = Math.min(size, dx * 0.43)
  const text = (str, x, y, color = cream, px = size, max = w - 10) => {
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = color
    g.font = 'bold ' + px + 'px sans-serif'
    g.fillText(str, x, y, max)
  }
  const rect = (x, y, a, b, c, z = 0) => {
    g.fillStyle = c
    g.beginPath()
    g.roundRect(x, y, a, b, z)
    g.fill()
  }
  const mid = (i) => pad + (i + 0.5) * dx
  text(r ? '巴 松' : '长 号', w / 2, top * 0.3, gold, size * 1.22)
  text(
    r ? (s.manual ? '进阶 · 吐音' : '基础 · 连奏') : adv ? '进阶 · 七把位' : '基础 · 四区',
    w / 2,
    top * 0.72,
    '#d6bcc4',
    size * 0.8,
  )
  g.save()
  g.beginPath()
  g.rect(pad, top, w - pad * 2, line - top + h * 0.04)
  g.clip()
  for (let i = 0; i < cols; i++)
    rect(pad + i * dx, top, dx - 1, line, i === sel ? '#ffca5350' : '#ffefe510')
  for (let i = Math.floor(s.beat); i < s.beat + 6; i++)
    rect(pad, line - (i - s.beat) * dy, w, i % 4 ? 1 : 2, i % 4 ? '#ffffff21' : '#ffdb9166')
  for (const n of music.parts[r]) {
    const end = line - (n.at - s.beat) * dy,
      y = line - (n.end - s.beat) * dy
    if (y > line + h * 0.04 || end < top) continue
    if (!n.m) {
      rect(pad, y + 1, notesWidth, end - y - 2, '#245376')
      rect(pad, y + 1, notesWidth, 2, '#a3eaff')
      text(
        '𝄽  休止',
        pad + notesWidth / 2,
        Math.min(line - size * 0.65, (y + end) / 2),
        '#d3f9ff',
        Math.min(size, (end - y) * 0.7),
      )
      continue
    }
    for (const j of tracks(n.m, r, adv)) {
      const color = n === note && j === sel ? gold : !r && j >= (adv ? 5 : 3) ? orange : mint
      rect(mid(j) - dx / 2 + 2, y + 2, dx - 4, end - y - 4, color, Math.min(7, dx / 5))
      text(
        (s.manual && n.tongue ? '◆' : '') + label(n.m),
        mid(j),
        Math.max(y + small * 0.76, Math.min(line - small, end - small - 0.5)),
        '#21172b',
        small,
        dx - 5,
      )
    }
  }
  const x = pad + notesWidth + rail / 2,
    danger = r && threat(s),
    parked = r && blocked(s)
  if (r) {
    rect(x - rail / 2, top, rail, line, '#160f24')
    // Hollow diamonds belong only to the score. Their tails span legal notes.
    for (const n of music.parts[0]) {
      const y = line - (n.at - s.beat) * dy,
        end = line - (n.end - s.beat) * dy
      if (!canReach(n.m) || y < top || end > line) continue
      const a = Math.min(rail * 0.24, 9)
      rect(x - 1.5, end + 2, 3, y - end - 2, '#e8a35991')
      g.beginPath()
      g.moveTo(x, y - a)
      g.lineTo(x + a, y)
      g.lineTo(x, y + a)
      g.lineTo(x - a, y)
      g.closePath()
      g.fillStyle = '#21122b'
      g.fill()
      g.strokeStyle = orange
      g.lineWidth = 2
      g.stroke()
    }
    if (danger) {
      const pulse = 0.5 + 0.5 * Math.sin(s.tick * 0.14)
      rect(x - rail / 2, top, rail, line, 'rgba(255,49,52,' + (0.22 + 0.3 * pulse) + ')')
      // The leading chevron approaches the judgement line as the gap closes.
      const y = line - 9 - (1 - danger) * dy * 1.55
      for (let i = 0; i < 3; i++) {
        const v = y - i * rail * 0.39
        g.beginPath()
        g.moveTo(x - rail * 0.37, v - 8)
        g.lineTo(x, v)
        g.lineTo(x + rail * 0.37, v - 8)
        g.strokeStyle = i === 0 ? 'white' : '#ff674b'
        g.lineWidth = 5
        g.stroke()
      }
    }
  } else if (s.water > 0) {
    const level = line - (line - top) * s.water
    g.beginPath()
    for (let u = 0; u <= width; u++)
      g.lineTo(pad + u, level + 2 * Math.sin(u * 0.09 + s.tick * 0.036))
    g.strokeStyle = s.water > 0.69 ? '#66ddff' : '#7fe8ff9a'
    g.lineWidth = 2
    g.stroke()
    g.lineTo(w - pad, line)
    g.lineTo(pad, line)
    g.closePath()
    g.fillStyle = '#49ccff19'
    g.fill()
  }
  g.restore()
  rect(0, line - 1.5, w, 3, danger ? '#ff5b46' : cream)
  if (r) {
    const color = danger ? '#ff4937' : parked ? '#a9afff' : orange
    if (danger || parked) {
      rect(x - rail / 2, line - rail * 0.46, rail, rail * 0.92, color, 4)
      text(danger ? '!' : '＝', x, line, danger ? 'white' : '#1d1231', rail * 0.69)
    }
    text(danger ? '躲' : parked ? '停' : '管', x, line + h * 0.08, color, size, rail - 2)
    if (danger) {
      g.strokeStyle = '#ff503d'
      g.lineWidth = 5
      g.strokeRect(2, top, w - 4, line - top + 2)
    }
  }
  const active = good ? gold : red
  g.beginPath()
  g.arc(mid(sel), line, 7, 0, Math.PI * 2)
  g.fillStyle = active
  g.fill()
  g.strokeStyle = '#2c1424'
  g.lineWidth = 2
  g.stroke()
  for (let j = 0; j < cols; j++) {
    if (j === sel) rect(mid(j) - dx * 0.48, line + h * 0.047, dx * 0.96, h * 0.064, active, 6)
    text(
      r ? name(j) : adv ? String(j + 1) : zones[j].join('·'),
      mid(j),
      line + h * 0.08,
      j === sel ? '#321327' : cream,
      size,
      dx - 4,
    )
  }
  const status = r
    ? danger
      ? s.held
        ? '保持低头'
        : '按住 ' + name(3)
      : parked
        ? '停管 · 可抬头'
        : s.shock
          ? '破音'
          : s.duck >= 0
            ? s.held
              ? '涮哨片'
              : '抬头'
            : s.waiting
              ? '吐音'
              : ['低音', '中音', '高音'][sel]
    : s.drain
      ? s.water
        ? '排水中'
        : '已排空'
      : s.pos.toFixed(1) + ' 把' + (s.water > 0.69 ? ' · 积水' : '')
  text(
    (note ? label(note.m) : '预备') + '  ·  ' + status,
    w / 2,
    h * 0.902,
    danger ? red : parked ? '#c3caff' : active,
    size * 1.08,
  )
  text(
    r
      ? name(3) + ' / ' + name(4) + '  低头'
      : name(5) + ' ' + name(6) + ' 换把　按住 ' + name(7) + ' 排水',
    w / 2,
    h * 0.966,
    r && threat(s) ? red : cream,
    size * 0.82,
  )
}
