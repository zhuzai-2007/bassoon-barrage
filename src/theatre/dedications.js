import { byVoice, deskName } from './seating.js'

// A unique programme inscription at each seat. Rotate the omitted dynamic
// across the band; six principals have all three levels represented.
const levels = ['p', 'mf', 'f']
export function dedication(i) {
  const index = (i * 37 + 13) % 96
  const voice = (index % 45) + 1
  const level = (voice + Math.floor(index / 45)) % 3
  return { voice, level }
}
export function inscription(a) {
  const { voice, level } = a.wish
  const player = byVoice[voice]
  const cue = ['', 'Q', 'R', '', 'T'][player.section]
  const name = deskName(player)
  return (
    name +
    ' · ' +
    levels[level] +
    '　' +
    (a.signed ? '已收到回赠' : cue + ' 回应 ' + a.replies + '/2')
  )
}
export function observeWishes(w, r, dt) {
  if (!r.score.interactive || r.score.practice || r.bar < 0) return
  const level = r.reply < 0.73 ? 0 : r.reply > 1.19 ? 2 : 1
  for (const a of w.people) {
    if (a.signed) continue
    if (a.callBar !== r.bar) {
      a.callBar = r.bar
      a.callQuality = a.quality
      a.replyTime = 0
    }
    if (
      !r.answer ||
      a.lastReply === r.bar ||
      level !== a.wish.level ||
      a.quality - a.callQuality < 0.32
    )
      continue
    if (!w.voices[a.wish.voice]) continue
    a.replyTime += dt
    if (a.replyTime < 0.055) continue
    a.lastReply = r.bar
    if (++a.replies === 2) {
      a.signed = true
      a.wave = w.time + 0.05 + 0.031 * (a.wish.voice % 9)
      w.signatures++
    }
  }
}
export function waveAt(a, time) {
  const t = time - a.wave
  return t < 0 || t > 2.3 ? 0 : Math.min(1, t / 0.36, (2.3 - t) / 0.46)
}
export function restoreSigns(w, raw) {
  let ids
  try {
    ids = JSON.parse(raw)
  } catch {
    return
  }
  if (!Array.isArray(ids)) return
  for (const i of ids) {
    if (!Number.isInteger(i) || !w.people[i] || w.people[i].signed) continue
    Object.assign(w.people[i], { signed: true, replies: 2 })
    w.signatures++
  }
}
