import { tracks, label, zones, positions } from './score.js'
import { name } from './controls.js'
import { threat } from './game.js'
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
    dx = (w - 2 * pad) / cols,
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
      rect(pad, y + 1, w - pad * 2, end - y - 2, '#341931dc')
      text('𝄽  休止', w / 2, (y + end) / 2, cream, size)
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
  if (r)
    for (const n of music.parts[0]) {
      const y = line - (n.at - s.beat) * dy
      if (positions(n.m).at(-1) >= 6 && y >= top && y <= line) {
        rect(pad, y - 2, w - 2 * pad, 3, '#ff9628bb')
        for (const side of [1, -1]) {
          const x = side === 1 ? pad : w - pad
          g.fillStyle = orange
          g.beginPath()
          g.moveTo(x, y - 9)
          g.lineTo(x + side * 14, y)
          g.lineTo(x, y + 9)
          g.fill()
        }
      }
    }
  g.restore()
  rect(0, line - 1.5, w, 3, cream)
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
    ? s.shock
      ? '破音'
      : s.duck >= 0
        ? s.held
          ? '涮哨片'
          : '抬头'
        : s.waiting
          ? '吐音'
          : ['低音', '中音', '高音'][sel]
    : s.drain
      ? '排水'
      : s.pos.toFixed(1) + ' 把'
  text((note ? label(note.m) : '预备') + '  ·  ' + status, w / 2, h * 0.902, active, size * 1.08)
  text(
    r
      ? name(3) + ' / ' + name(4) + '  低头'
      : name(5) + ' ' + name(6) + ' 换把　' + name(7) + ' 排水',
    w / 2,
    h * 0.966,
    r && threat(s) ? red : cream,
    size * 0.82,
  )
}
