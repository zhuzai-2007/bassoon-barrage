import { tracks, label, zones } from './score.js'
import { name } from './controls.js'
import { threat, blocked, canReach, dodgeNow, clearToRise, warningLevel, wetness } from './game.js'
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
    rail = r ? Math.max(25, width * 0.17) : Math.max(21, width * 0.13),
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
  // Light reflected behind the score. Only the separate gauge carries a reading.
  if (!r && (s.water || s.restored)) {
    const time = s.tick * (s.drain ? 0.094 : 0.032)
    const tint = s.restored ? '108,255,197' : s.flooded ? '255,95,89' : '60,202,255'
    const shine = g.createLinearGradient(0, line, 0, line - (line - top) * (0.12 + 0.88 * s.water))
    shine.addColorStop(0, 'rgba(' + tint + ',' + (0.08 + 0.19 * s.water) + ')')
    shine.addColorStop(1, 'rgba(' + tint + ',0)')
    rect(pad, top, notesWidth, line - top, shine)
    for (let j = 0; j < 8; j++) {
      const phase = (j / 8 + time * 0.024) % 1
      g.beginPath()
      for (let u = 0; u <= notesWidth; u += 3)
        g.lineTo(
          pad + u,
          line -
            phase * (line - top) * s.water +
            4 * Math.sin(time + j + u * 0.055) +
            2 * Math.cos(u * 0.12 - time),
        )
      g.strokeStyle = 'rgba(' + tint + ',' + 0.21 * s.water * (1 - phase) + ')'
      g.lineWidth = 2
      g.stroke()
    }
  }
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
    urgent = dodgeNow(s),
    clear = clearToRise(s),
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
      const color = urgent ? '#ff4536' : '#89dcff'
      const span = line - top - rail * 0.6
      const y = line - Math.min(1, danger / 0.91) * span
      rect(x - rail / 2, top, rail, line, urgent ? '#a01630a0' : '#30528485')
      rect(x - 1, y, 2, line - y, color)
      g.beginPath()
      g.arc(x, y, rail * 0.42, 0, 2 * Math.PI)
      g.fillStyle = color
      g.fill()
      g.strokeStyle = cream
      g.lineWidth = 2
      g.stroke()
      text(urgent ? '!' : '▼', x, y, urgent ? 'white' : '#181c33', rail * 0.54)
    }
  } else {
    // Separate gauge keeps the water surface and both thresholds off the notes.
    const y = (q) => line - (line - top - 12) * q
    const left = x - rail / 2 + 2,
      right = w - pad
    rect(left, top, rail, line, '#1d1731')
    rect(left, y(1), rail, y(warningLevel) - y(1), '#6c2437')
    const level = y(s.water)
    g.beginPath()
    for (let u = left; u <= right; u++)
      g.lineTo(u, level + (2 + 3 * s.water) * Math.sin(u * 0.24 + s.tick * 0.064))
    g.lineTo(right, line)
    g.lineTo(left, line)
    g.closePath()
    g.fillStyle = s.flooded ? '#e64445' : wetness(s) ? '#db743d' : '#258eb6'
    g.fill()
    for (let i = 0; i < 7; i++) {
      const v = (i / 7 + s.tick * (s.drain ? 0.019 : 0.003)) % 1
      const cy = line - v * (line - level)
      if (cy < level + 6) continue
      g.beginPath()
      g.arc(x + rail * 0.26 * Math.sin(i * 8 + s.tick * 0.042), cy, 1 + (i % 3), 0, Math.PI * 2)
      g.strokeStyle = '#fff9'
      g.lineWidth = 1
      g.stroke()
    }
    rect(left, level, rail, 2, '#b8ffff')
    for (const [q, label] of [
      [1, '失声'],
      [warningLevel, '警戒'],
    ]) {
      rect(left, y(q) - 1, rail, 5, '#600f25')
      rect(left, y(q), rail, 3, '#ff5159')
      text(label, x + 1, y(q) + size * 0.86, '#fff6df', size * 0.78, rail - 4)
    }
    text(
      (s.flooded ? Math.ceil(s.water * 100) : Math.floor(s.water * 100)) + '%',
      x + 1,
      line - size,
      cream,
      size * 0.8,
      rail - 3,
    )
  }
  g.restore()
  rect(0, line - 1.5, w, 3, urgent ? '#ff5b46' : cream)
  if (r) {
    const color = danger && !urgent ? '#89dcff' : urgent ? '#ff4937' : parked ? '#a9afff' : orange
    if (parked) {
      rect(x - rail / 2, line - rail * 0.46, rail, rail * 0.92, color, 4)
      text('＝', x, line, '#1d1231', rail * 0.69)
    }
    text(
      danger && !urgent ? '近' : urgent ? '躲' : parked ? '停' : '管',
      x,
      line + h * 0.08,
      color,
      size,
      rail - 2,
    )
    if (urgent) {
      g.strokeStyle = '#ff503d'
      g.lineWidth = 5
      g.strokeRect(2, top, w - 4, line - top + 2)
    }
  }
  if (!r) text('水', x, line + h * 0.08, s.flooded ? red : '#92e5ff', size, rail - 2)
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
        : urgent
          ? '现在闪避 · ' + name(3)
          : '滑管逼近'
      : s.evaded
        ? clear
          ? '躲过了 · 可抬头'
          : '躲过了 · 保持'
        : s.allClear && clear
          ? '已收管 · 可抬头'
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
    : s.flooded
      ? s.drain
        ? '继续排水'
        : '积水过多，按住 ' + name(7) + ' 排水'
      : s.drain
        ? s.water
          ? '排水中'
          : '已排空'
        : s.pos.toFixed(1) + ' 把' + (wetness(s) ? ' · 咕噜！' : s.restored ? ' · 恢复发音' : '')
  text(
    (!r && s.flooded ? '' : (note ? label(note.m) : '预备') + '  ·  ') + status,
    w / 2,
    h * 0.902,
    urgent || (!r && s.flooded)
      ? red
      : danger
        ? '#89dcff'
        : r && s.evaded
          ? mint
          : parked
            ? '#c3caff'
            : active,
    size * 1.08,
  )
  text(
    r
      ? name(3) + ' / ' + name(4) + '  低头'
      : name(5) + ' ' + name(6) + ' 换把　按住 ' + name(7) + ' 排水',
    w / 2,
    h * 0.966,
    r && urgent ? red : cream,
    size * 0.82,
  )
}
