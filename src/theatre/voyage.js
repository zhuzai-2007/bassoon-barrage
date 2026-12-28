import { scale } from './music.js'

const ease = (value) => {
  const u = Math.min(1, Math.max(0, value))
  return u * u * (3 - 2 * u)
}
export const volleyInterval = 0.38
export const duration = 24
export const docked = (w) => !w.voyage && Math.abs(w.x - 2) < 1.05 && w.z > 34.28
export function overWater(x, z) {
  if (z <= 29.35) return false
  const walkway = z <= 35.41 && Math.abs(x - 2) < 1.39
  const quay = z >= 33.59 && z <= 35.41 && Math.abs(x) < 7.65
  return !walkway && !quay
}
export function vessel(w) {
  const t = w.voyage?.time ?? 0
  const u = ease((t - 1.2) / (duration - 2.4)),
    angle = 2 * Math.PI * u
  return {
    x: -0.75 + 7.8 * Math.sin(angle),
    y: 0.065 * Math.sin(w.time * 1.55),
    z: 37 + 1.68 * (1 - Math.cos(angle)),
  }
}
export function embark(w) {
  if (w.voyage) {
    w.voyage.returning = true
    return true
  }
  if (!docked(w) || w.tuning) return false
  if (w.lamps === 127) w.motif = []
  w.voyage = {
    time: 0,
    x: w.x,
    z: w.z,
    returning: false,
    played: w.lamps === 127 ? 0 : w.lamps,
    note: -1,
    held: 0,
  }
  w.until = 0
  return true
}
export function sail(w, dt) {
  const v = w.voyage
  if (!v) return
  v.time += dt * (v.returning ? 2.65 : 1)
  const boat = vessel(w),
    blend = ease(Math.min(v.time, duration - v.time) / 1.2)
  w.x = v.x + (boat.x + 2.75 - v.x) * blend
  w.y = 0.85 + (0.195 + boat.y) * blend
  w.z = v.z + (boat.z - v.z) * blend
  w.walk = blend < 1
  if (w.walk) w.stride += dt * 8.5
  const angle = 2.12 * blend
  const turn = angle - w.yaw
  w.yaw += Math.max(-dt * 5, Math.min(dt * 5, Math.atan2(Math.sin(turn), Math.cos(turn))))
  if (v.time >= duration) {
    w.voyage = null
    w.walk = false
    w.message =
      v.played === 127
        ? '老秦　「谱子送到指挥手上了。按 W 回剧院，等你开场。」'
        : '老秦　「到站了。巴松带走，船锚留下。」'
    w.until = w.time + 3.5
  }
}
export function beacons(w, dt) {
  const v = w.voyage
  if (!v || v.time < 1.2 || v.time > duration - 1.2) return
  const m = w.voices[0]?.m,
    note = Math.round(m)
  const i = Math.abs(m - note) < 0.25 ? scale.indexOf(note % 12) : -1
  if (i !== v.note) v.held = 0
  v.note = i
  if (i < 0) return
  v.held += dt
  if (v.held + 1e-8 < 0.28 || v.played & (1 << i)) return
  w.motif.push(note)
  v.played |= 1 << i
  w.lamps |= 1 << i
  if (v.played === 127) {
    w.premiere = w.motif.slice()
    w.festival = w.time
    w.message = '老秦　「全港都看见你了。汽笛下班吧。」'
    w.until = w.time + 3.4
  }
}
export function pierHint(w) {
  if (w.voyage) {
    if (w.voyage.returning) return '正在返航 · 靠岸后按 W 走回前厅'
    const played = w.voyage.played
    const row = scale.map((_, i) => (played & (1 << i) ? '◆' : String(i + 1))).join(' ')
    return (
      (played === 127
        ? '七盏航灯已亮 · 已把你的音序编成 46 席夜曲。'
        : row + (w.lamps === 127 ? '　再吹七音重放烟花。' : '　每音吹稳 0.28 秒点灯。')) +
      ' F 快速返航'
    )
  }
  if (docked(w))
    return w.tuning ? '按 9 结束校音后可以登船。' : '按 F 登船，航程 24 秒 · 点灯顺序会写成你的夜曲'
  return '沿栈桥走到中间的金色踏板 · F 登船　W 回前厅'
}
