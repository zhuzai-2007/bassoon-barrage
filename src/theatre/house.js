import { inscription } from './dedications.js'
import { byVoice, deskName } from './seating.js'
import { audience } from './world.js'
import { feedback } from './listeners.js'

// One listener per ticket. The host player's coordinates, reach and score never
// change when a listener borrows the camera and stereo pair.
const given = [
  '岚',
  '一舟',
  '知夏',
  '澄',
  '望舒',
  '闻笛',
  '东宁',
  '沐晴',
  '秋白',
  '若水',
  '云帆',
  '小禾',
]
export function ticket(i) {
  const number = (i * 37 + 17) % 96
  const name = '沈陈林许梁唐何方'[Math.floor(number / 12)] + given[number % 12]
  return Math.floor(i / 16) + 1 + ' 排 ' + ((i % 16) + 1) + ' 座 · ' + name
}
export function moveSeat(i, key) {
  const col = i % 16
  switch (key) {
    case 'ArrowLeft':
      return col ? i - 1 : i
    case 'ArrowRight':
      return col < 15 ? i + 1 : i
    case 'ArrowUp':
      return i >= 16 ? i - 16 : i
    case 'ArrowDown':
      return i < 80 ? i + 16 : i
    default:
      return i
  }
}
export function ear(w) {
  const seat = audience[w.listen]
  if (!seat) return null
  const gaze = w.scope ? w.people[w.listen].gaze : null
  return {
    x: seat.x,
    floor: seat.y,
    y: seat.y + 2.28 + 0.32 * w.people[w.listen].rise,
    z: seat.z + 0.02,
    gaze,
    yaw: Math.atan2(seat.x - (gaze?.x ?? 0), seat.z + 0.02 - (gaze?.z ?? 1.6)),
  }
}
export function seatState(a) {
  if (a.stood) return 'rise'
  if (a.applauded) return 'clap'
  if (a.hit) return 'witness'
  return 'idle'
}
export function seatPanel(w, select) {
  const $ = (id) => document.getElementById(id)
  const seats = audience.map((_, i) => {
    const b = document.createElement('button')
    b.title = ticket(i)
    b.setAttribute('aria-label', b.title)
    b.onclick = () => select(i)
    $('seatGrid').append(b)
    return b
  })
  return () => {
    if (w.listen == null) return
    const a = w.people[w.listen]
    const focus = a.gaze.voice
    $('scope').setAttribute('aria-pressed', String(w.scope))
    $('scope').textContent = w.scope ? '收起望远镜' : '望远镜 · 2×'
    $('watching').textContent = '目光　' + (focus < 0 ? '舞台中央' : deskName(byVoice[focus]))
    $('seatName').textContent = ticket(w.listen)
    $('seatQuote').textContent = feedback(a)
    $('wish').textContent = '点奏 · ' + inscription(a)
    $('signed').textContent = '节目单 ' + w.signatures + '/96'
    $('wish').classList.toggle('signed', a.signed)
    $('seatBalance').textContent =
      a.best == null ? '' : '此处伴奏最突出 · ' + deskName(byVoice[a.best])
    $('seatReport').textContent =
      a.exposure > 0
        ? '听到巴松 ' +
          a.heard.toFixed(1) +
          ' 秒 · 合谱 ' +
          Math.round((100 * a.quality) / a.exposure) +
          '%'
        : '等待巴松声部进入'
    seats.forEach((b, i) => {
      const style = seatState(w.people[i]) + (w.people[i].signed ? ' signed' : '')
      if (b.className !== style) b.className = style
      const current = String(i === w.listen)
      if (b.getAttribute('aria-pressed') !== current) b.setAttribute('aria-pressed', current)
    })
  }
}
