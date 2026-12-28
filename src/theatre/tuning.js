import { scale } from './music.js'
import { byVoice } from './seating.js'

// The principals leave their chairs for a pre-concert sound check. Coordinates
// are shared by rendering, collision, the map and the stereo listener.
export const stations = [
  {
    voice: 2,
    x: -4,
    z: 6.78,
    y: 0,
    angle: Math.PI,
    room: '台前',
    title: '双簧管',
    reply: '隔两拍模仿旋律',
    degrees: 7,
    low: 58,
    delay: 2,
    remark: '指挥说今晚由你给音。我终于能听听别人怎么吹这个 A 了。',
  },
  {
    voice: 4,
    x: 4,
    z: -11.4,
    y: 0,
    angle: 0,
    room: '后台',
    title: '圆号',
    reply: '隔一拍接低五度',
    degrees: -4,
    low: 40,
    delay: 1,
    remark: '右手挪一点，音就变了。长号那位挪一下，变的是你的发型。',
  },
  {
    voice: 3,
    x: -3.2,
    z: 27.58,
    y: 0.85,
    angle: Math.PI,
    room: '前厅',
    title: '单簧管',
    reply: '隔半拍接上三度',
    degrees: 2,
    low: 52,
    delay: 0.5,
    remark: '我看的是降 B 调谱。你吹 A，我吹谱上的 B，咱俩声音才一样。',
  },
].map((s) => ({ ...byVoice[s.voice], ...s, standing: true }))
export const localPlayer = (w, voice) => (w.tuning ? stations.find((s) => s.voice === voice) : null)
export const distance = (w, s) => Math.hypot(w.x - s.x, w.z - s.z)
export const clearance = 1.54
export const range = 2.5
export function nearbyPlayer(w) {
  return w.tuning ? stations.find((s) => distance(w, s) < range) : null
}
export function startTour(w, random = Math.random) {
  if (w.gallery || w.elevator || w.voyage || stations.some((s) => distance(w, s) < clearance))
    return false
  const zero = Math.floor(random() * 3),
    sign = random() < 0.5 ? 1 : -1
  w.tuning = {
    offset: stations.map((_, i) =>
      i === zero ? 0 : (i === (zero + 1) % 3 ? sign : -sign) * (22 + Math.floor(random() * 19)),
    ),
    solved: [false, false, false],
    trim: 0,
    still: 0,
    manual: false,
    ear: false,
    echo: null,
    hold: 0,
    elapsed: 0,
    done: false,
    beats: null,
  }
  return true
}
export function stationIndex(w) {
  return stations.indexOf(nearbyPlayer(w))
}
export const holdTime = 0.85
export function tuningInput(w, input, dt) {
  const t = w.tuning
  if (!t) return
  const partner = nearbyPlayer(w)
  if (partner && !w.walk && !w.sit) {
    t.still += dt
    const diff = Math.atan2(partner.x - w.x, partner.z - w.z) - 1 - w.yaw
    w.yaw += Math.max(-8 * dt, Math.min(8 * dt, Math.atan2(Math.sin(diff), Math.cos(diff))))
  } else {
    t.still = 0
    t.manual = false
  }
  if (t.done) return
  t.elapsed += dt
  const i = stationIndex(w)
  const move = (old, axis, bound) => Math.max(-bound, Math.min(bound, old + (axis || 0) * 24 * dt))
  t.trim = move(t.trim, input.lip, 65)
  if (i >= 0 && !t.solved[i]) t.offset[i] = move(t.offset[i], input.tune, 55)
}
export function practiceTones(w) {
  const t = w.tuning
  if (!t || t.done) return
  const here = stationIndex(w)
  stations.forEach((s, i) => {
    if (t.solved[i]) return
    const time = t.elapsed + i * 1.16,
      period = 3.48
    if (time % period < 2.72)
      w.voices[s.voice] = {
        id: 'warm' + Math.floor(time / period),
        m: 57 + t.offset[i] / 100,
        v: here < 0 || here === i ? 0.86 : 0.09,
      }
  })
}
export const frequency = (m) => 220 * 2 ** ((m - 57) / 12)
export function measure(w, dt) {
  const t = w.tuning
  if (!t || t.done) return
  const i = stationIndex(w),
    me = w.voices[0],
    partner = w.voices[stations[i]?.voice]
  t.beats = null
  if (i < 0 || t.solved[i] || !me || !partner || me.note !== 57) {
    t.hold = 0
    return
  }
  t.beats = Math.abs(frequency(me.m) - frequency(partner.m))
  const high = Math.max(Math.abs(me.m - 57), Math.abs(partner.m - 57), Math.abs(me.m - partner.m))
  t.hold = high <= 0.050001 ? t.hold + dt : 0
  if (t.hold + 1e-8 >= holdTime) {
    t.solved[i] = true
    t.waitRelease = true
    t.hold = 0
    t.done = t.solved.every(Boolean)
    w.message = stations[i].title + '　「' + stations[i].remark + '」'
    w.until = w.time + 4
  }
}

// Answer only the player's next phrase. Each instrument keeps its own register
// and diatonic interval. The conductor marks 96 bpm outside rehearsal.
export function replyNote(s, note) {
  const degree = scale.indexOf(note % 12)
  if (degree < 0) return null
  const target = degree + s.degrees
  let pitch = 12 * (Math.floor(note / 12) + Math.floor(target / 7)) + scale[(target + 7) % 7]
  while (pitch < s.low) pitch += 12
  while (pitch > s.low + 24) pitch -= 12
  return pitch
}
export function answer(w, dt) {
  const t = w.tuning
  if (!t) return
  const i = stationIndex(w),
    s = stations[i],
    me = w.voices[0]
  if (!me) t.waitRelease = false
  if (!s || !t.solved[i] || t.waitRelease) {
    t.echo = null
    return
  }
  if (t.echo?.voice !== s.voice) t.echo = { voice: s.voice, notes: [] }
  const queue = t.echo.notes
  const at = w.time + s.delay / 1.6
  const last = queue.at(-1)
  if (me) {
    if (last && last.source === me.id && last.note === me.note && last.end >= at - 1e-6) {
      last.end = at + dt
    } else {
      const m = replyNote(s, me.note)
      if (m != null)
        queue.push({
          at,
          end: at + dt,
          id: 'reply' + w.time,
          source: me.id,
          note: me.note,
          m,
          v: me.v * 0.82,
        })
    }
  }
  while (queue.length && queue[0].end <= w.time + 1e-6) queue.shift()
  const n = queue[0]
  if (!n) return
  if (n.at - w.time < 0.29) w.wait[s.voice] = w.time + 0.4
  if (n.at <= w.time + 1e-6 && w.time - n.at < 2.5) w.voices[s.voice] = n
}
