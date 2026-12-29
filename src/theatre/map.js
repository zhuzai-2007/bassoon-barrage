import { risers, back } from './seating.js'
import { stations } from './tuning.js'
import { seats, audience, solo, brass, stool } from './world.js'
export function drawMap(canvas, w) {
  const c = canvas.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.fillStyle = '#1a131fee'
  c.clearRect(0, 0, 300, 408)
  c.fillRect(0, 0, 300, 408)
  const X = (x) => 150 + x * 10,
    Y = (z) => 115 + z * 6.3
  const rect = (x, z, a, b, col) => {
    c.fillStyle = col
    c.fillRect(X(x), Y(z), 10 * a, 6.3 * b)
  }
  const dot = (p, r, col) => {
    c.beginPath()
    c.arc(X(p.x), Y(p.z), r, 0, 2 * Math.PI)
    c.fillStyle = col
    c.fill()
  }
  const gold = '#f1c980',
    green = '#6ae7c8',
    paper = '#ffefd0'
  const label = (txt, x, z, col = paper) => {
    c.fillStyle = col
    c.font = '12px system-ui'
    c.textAlign = 'center'
    c.fillText(txt, X(x), Y(z))
  }
  rect(-12, -14, 24, 32, '#53313c')
  rect(-12, -7, 24, 14.5, '#704436')
  risers.forEach(({ half, front }, i) =>
    rect(-half, back, half * 2, front - back, i ? '#b47748' : '#915740'),
  )
  rect(-9.6, -7.5, 19.2, 0.5, '#271d29')
  rect(-8.6, -12.15, 3.2, 0.9, gold)
  rect(4.7, -14, 4.7, 0.8, '#34232d')
  rect(-1.05, 5.4, 2.1, 1.5, '#332029')
  for (const p of seats) dot(p, 4, p === solo ? green : p === brass ? gold : '#35262e')
  for (const p of audience) dot(p, 3, '#af6668')
  for (const x of [-12, 8.7]) rect(x, 6.3, 3.3, 1.1, '#301c28')
  dot(stool, 4, green)
  label('哨片台', -7, -9.3, gold)
  label('后台', w.tuning ? 0 : 3, -10)
  label('W  ↑', 0, -15.2, gold)
  for (const side of [-1, 1]) {
    rect(side * 10.96 - 1, -5.46, 2, 1.92, green)
    label('楼座', side * 10.96, -6.1, green)
  }
  label('巴松席', -1, 5.2, green)
  label('合排凳', 6.3, 0.5, green)
  label('观众席', 0, 16.8)
  rect(-12, 18, 24, 12, '#18434b')
  rect(-1.75, 17.6, 3.5, 1, gold)
  label('临港前厅', 0, 21.6)
  for (const x of [-5, 5]) {
    rect(x - 1.55, 23, 3.1, 0.6, gold)
    if (!w.tuning) label(x < 0 ? '小满' : '老秦', x, 26.2, gold)
  }
  rect(0.25, 30, 3.5, 4, '#af7951')
  rect(-8, 33.5, 16, 2.2, '#af7951')
  label('夜渡栈桥', -4.3, 32.5, gold)
  label('S  ↓', 9, 31, gold)
  label('A', -13.4, 1.5, gold)
  label('D', 13.4, 1.5, gold)
  if (w.tuning)
    stations.forEach((s, i) => {
      const col = w.tuning.solved[i] ? green : gold
      dot(s, 5, col)
      label((w.tuning.solved[i] ? '✓ ' : '') + s.title, s.x + (s.x > 0 ? 3 : -3), s.z + 0.6, col)
    })
  dot(w, 7, '#191221')
  dot(w, 5, paper)
  c.strokeStyle = paper
  c.beginPath()
  c.arc(X(w.x), Y(w.z), 9 + 1.4 * Math.sin(w.time * 4), 0, Math.PI * 2)
  c.stroke()
  label(w.tuning ? '白点是你　·　金点是热身中的乐手' : '白点是你　·　靠近柜台按 F 交谈', 0, 44)
}
