import { accuracy, ensemble } from './game.js'

const slot = 'bb.concert.v1'
export const rank = (x) => (x > 0.94 ? 'S' : x > 0.84 ? 'A' : x > 0.72 ? 'B' : x > 0.56 ? 'C' : 'D')
export const pct = (x) => (x * 100).toFixed(1) + '%'
export const mark = (x) => rank(x) + ' · ' + pct(x)
export const cast = ['长号', '巴松', '合奏']
export function category(m, local, role, adv, manual, style) {
  const t = adv ? '七把' : '四区',
    b = manual ? '吐音' : '连奏'
  return (
    m.id +
    '/' +
    (local
      ? '同屏 · ' + b + ' / ' + t
      : role
        ? '巴松 · ' + b + ' / ' + ['正经', '调皮', '恶霸'][style]
        : '长号 · ' + t)
  )
}

// Only evaluate at a real finale. Personal awards belong to a human seat.
/** @typedef {[string, number, string, string, (stats:any)=>boolean, boolean?]} Award */
/** @type {Award[]} */
const definitions = [
  ['debut', 2, '开张大吉', '完成一场正式演出', () => true],
  ['encore', 2, '安可！', '合奏获得 A 或 S', (x) => x.avg > 0.84],
  ['plastic', 2, '塑料同事情', '合奏 A 以上，击中至少 4 次', (x) => x.avg > 0.84 && x.hit >= 4],
  ['conductor', 2, '指挥的噩梦', '指挥怒气达到 95%', (x) => x.peakAnger >= 0.95],
  ['eggs', 2, '鸡蛋批发商', '一场收到至少 3 枚鸡蛋', (x) => x.egg >= 3],
  [
    'peace',
    2,
    '室内乐的修养',
    '合奏 A 以上，两席相安无事',
    (x) => x.avg > 0.84 && !x.hit && !x.avoid,
  ],
  ['prank', 0, '职场霸凌', '主动击中巴松至少 4 次', (x) => x.hit >= 4],
  ['assassin', 0, '乐团杀手', '长号准确率 ≥ 84%，红温 ≥ 90%', (x) => x.t >= 0.84 && x.peak >= 0.9],
  ['clean', 0, '谱上写的', '完成一次无损攻击', (x) => x.safe > 0],
  [
    'water',
    0,
    '排水工程师',
    '上台排水至少 3 次，长号准确率 ≥ 80%',
    (x) => x.onstageDrains >= 3 && x.t >= 0.8,
  ],
  ['leak', 0, '漏水的金管', '上台排水至少 5 次', (x) => x.onstageDrains >= 5],
  ['farm', 1, '哨片养殖户', '低头超过全曲 85% 的时间', (x) => x.duckTime > x.duration * 0.85],
  ['war', 1, '身经百战', '分别低头躲开至少 3 次且零击中', (x) => x.dodgeActions >= 3 && !x.hit],
  ['late', 1, '差一根头发', '在接触前 120 毫秒内开始低头并躲开', (x) => x.closeCalls > 0],
  ['rest', 1, '休止符战神', '完成一次无损闪避', (x) => x.perfect > 0],
  ['dizzy', 1, '脑震荡协奏曲', '被连续击中，眼冒金星', (x) => x.stuns > 0],
  ['forgive', 1, '以德报怨', '红温 ≥ 90%，巴松准确率 ≥ 85%', (x) => x.peak >= 0.9 && x.b >= 0.85],
  ['oops', 1, '这里怎么有根管', '抬头擦到停着的滑管', (x) => x.bumps > 0, true],
  ...[0, 1].flatMap(
    (r) =>
      /** @type {Award[]} */ ([
        ['fake' + r, r, '滥竽充数', '个人准确率低于 15%', (x) => x.scores[r] < 0.15],
        [
          'pulse' + r,
          r,
          '人类节拍器',
          '个人准确率 ≥ ' + (r ? '99%' : '92%'),
          (x) => x.scores[r] >= (r ? 0.99 : 0.92),
        ],
        [
          'noise' + r,
          r,
          '现代派首席',
          '错音超过个人演奏时长的一半',
          (x) => x.bad[r] > x.total[r] * 0.5,
        ],
      ]),
  ),
]
export const medals = definitions.map(([id, seat, title, rule, check, secret]) => ({
  id,
  seat,
  title,
  rule,
  check,
  secret,
}))

export const empty = () => ({
  version: 1,
  records: {},
  unlocked: {},
  totals: { shows: 0, hits: 0, dodges: 0, eggs: 0 },
  settings: {},
})
export let persistent = true
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const count = (v) => Number.isSafeInteger(v) && v >= 0
const counts = [
  'hit',
  'avoid',
  'safe',
  'perfect',
  'egg',
  'stuns',
  'onstageDrains',
  'bumps',
  'closeCalls',
]
const numbers = (obj) =>
  object(obj) && Object.values(obj).every((v) => Number.isFinite(v) && v >= 0)
export function validBook(data) {
  if (
    !object(data) ||
    data.version !== 1 ||
    !object(data.records) ||
    !object(data.settings) ||
    !object(data.unlocked) ||
    !object(data.totals)
  )
    return false
  if (Object.hasOwn(data, '__proto__')) return false
  const pref = data.settings
  if (
    ['adv', 'manual'].some((k) => k in pref && typeof pref[k] !== 'boolean') ||
    ['fx', 'vol'].some((k) => k in pref && (!count(pref[k]) || pref[k] > 100)) ||
    ('style' in pref && ![0, 1, 2].includes(pref.style)) ||
    ('role' in pref && ![0, 1].includes(pref.role)) ||
    ('song' in pref && typeof pref.song !== 'string')
  )
    return false
  if (!Object.keys(empty().totals).every((k) => count(data.totals[k]))) return false
  if (
    !Object.values(data.unlocked).every(
      (k) => typeof k === 'string' && Object.hasOwn(data.records, k),
    )
  )
    return false
  return Object.entries(data.records).every(
    ([key, r]) =>
      key.includes('/') &&
      numbers(r) &&
      count(r.plays) &&
      r.plays > 0 &&
      counts.every((k) => count(r[k])) &&
      ('t' in r || 'b' in r) &&
      r.peak <= 1 &&
      r.avg <= 1 &&
      ['t', 'b', 'peak', 'peakAnger'].every((k) => !(k in r) || r[k] <= 1),
  )
}
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(slot))
    if (!data) return empty()
    if (validBook(data)) return data
  } catch {}
  persistent = false
  return empty()
}
export const book = read()
function save() {
  if (!persistent) return
  try {
    localStorage.setItem(slot, JSON.stringify(book))
  } catch {
    persistent = false
  }
}
export function replaceBook(data) {
  if (!validBook(data)) throw Error('invalid backup')
  localStorage.setItem(slot, JSON.stringify(data))
  persistent = true
  Object.assign(book, data)
}
// Read the latest completed performances if two tabs share the same origin.
function refresh() {
  if (!persistent) return
  const current = read()
  if (persistent) Object.assign(book, current)
}
export function settings(values) {
  refresh()
  Object.assign(book.settings, values)
  save()
}
export function record(data, key, s, m, local, role) {
  if (!s.done) return null
  const t = accuracy(s, 0),
    b = accuracy(s, 1),
    avg = ensemble(s)
  const x = { ...s, t, b, avg, scores: [t, b], duration: (m.beats * 60) / m.bpm }
  const old = data.records[key]
  const best = { ...old, plays: (old?.plays || 0) + 1 }
  for (const k of ['avg', 'peak', 'peakAnger', ...counts]) {
    best[k] = Math.max(old?.[k] || 0, x[k])
  }
  if (local || role === 0) best.t = Math.max(old?.t || 0, t)
  if (local || role === 1) best.b = Math.max(old?.b || 0, b)
  data.records[key] = best
  const totals = data.totals
  totals.shows++
  totals.hits += s.hit
  totals.dodges += s.avoid
  totals.eggs += s.egg
  const fresh = medals.filter(
    (a) => (local || a.seat === 2 || a.seat === role) && !data.unlocked[a.id] && a.check(x),
  )
  for (const a of fresh) data.unlocked[a.id] = key
  return { best, fresh, newBest: !old || avg > old.avg }
}
export function finish(key, s, m, local, role) {
  refresh()
  const result = record(book, key, s, m, local, role)
  save()
  return result
}
