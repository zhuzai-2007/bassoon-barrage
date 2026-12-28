import { stations, stationIndex, holdTime } from './tuning.js'

const $ = (id) => document.getElementById(id)
const cents = (n) => (n > 0 ? '+' : '') + Math.round(n) + ' ¢'
const pin = (id, value) => {
  const el = $(id)
  el.hidden = value == null
  if (value != null) el.style.left = Math.min(99, Math.max(1, 50 + value)) + '%'
}
export function tuner(w) {
  const t = w.tuning
  if (!t) return
  const i = stationIndex(w),
    s = stations[i],
    player = w.voices[0]
  const progress = t.solved.filter(Boolean).length
  $('tourCount').textContent = t.done ? '全员就绪' : progress + ' / 3'
  $('places').textContent = stations
    .map((p, j) => (t.solved[j] ? '✓ ' : '') + p.room + '·' + p.title)
    .join('　')
  $('station').textContent = t.done
    ? '巡音完成 · ' + t.elapsed.toFixed(1) + ' 秒'
    : s
      ? s.title + ' · ' + s.room
      : '巡场校音'
  $('listenOnly').textContent = t.ear ? '显示对方的针 · T' : '藏起对方的针 · T'
  $('listenOnly').setAttribute('aria-pressed', String(t.ear))
  function hint() {
    if (!s)
      return t.done
        ? '回到任何一位首席旁即兴合奏，或按 9 召集乐手。'
        : '按 P 看金色标记，靠近一位乐手。按住 6 吹 A3，比对两支乐器。'
    if (t.solved[i])
      return (
        (t.waitRelease ? '松开音键，再' : '') +
        '用 1–7 即兴，' +
        s.title +
        '会' +
        s.reply +
        '。' +
        (t.done ? '按 9 结束。' : '按 P 找下一位。')
      )
    if (w.breath.empty) return '气息用尽，松开音键吸气。'
    if (!w.voices[s.voice]) return '对方在换气，等下一声再吹。'
    if (!player || player.note !== 57)
      return t.ear ? '按住 6 吹 A3，听两支乐器的声音起伏。' : '按住 6 吹 A3，让两支针都靠近中央。'
    if (Math.abs(player.cents) > 5) return '先调巴松，用 [ 降低、] 升高。'
    if (t.ear) return '试着轻点 Q 或 R，拍频变慢就沿这个方向微调。'
    if (t.hold) return '保持同音 0.85 秒'
    return t.offset[i] > player.cents ? '对方偏高，按 Q 降低。' : '对方偏低，按 R 升高。'
  }
  $('tourTip').textContent = hint()
  const mine = player && player.note === 57 ? player.cents : null
  const theirs = t.ear || t.beats == null || !s || t.solved[i] ? null : t.offset[i]
  pin('mine', mine)
  pin('theirs', theirs)
  $('myTone').textContent = '巴松 ' + (mine == null ? '—' : cents(mine))
  $('theirTone').textContent = '对方 ' + (theirs == null ? '—' : cents(theirs))
  $('beating').textContent = theirs == null ? 'A3 · 220 Hz' : '拍频约 ' + t.beats.toFixed(1) + ' Hz'
  $('steady').hidden = t.ear
  $('steady').style.width = Math.min(100, (t.hold / holdTime) * 100) + '%'
  $('pitchPanel').hidden = t.done || !!t.solved[i]
}
