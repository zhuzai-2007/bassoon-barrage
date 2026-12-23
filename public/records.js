import { accuracy, ensemble, finale, hz, batonTime } from './game.js'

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
  ['plastic', 2, '塑料同事情', '合奏 A 以上，长号得手至少 4 次', (x) => x.avg > 0.84 && x.hit >= 4],
  ['conductor', 2, '指挥的噩梦', '指挥怒气达到 95%', (x) => x.peakAnger >= 0.95],
  ['eggs', 2, '鸡蛋批发商', '一场收到至少 3 枚鸡蛋', (x) => x.egg >= 3],
  [
    'peace',
    2,
    '室内乐的修养',
    '合奏 A 以上，两席相安无事',
    (x) => x.avg > 0.84 && !x.hit && !x.avoid,
  ],
  ['prank', 0, '职场霸凌', '得手至少 4 次', (x) => x.hit >= 4],
  ['assassin', 0, '乐团杀手', '长号准确率 ≥ 84%，红温 ≥ 90%', (x) => x.t >= 0.84 && x.peak >= 0.9],
  ['clean', 0, '谱上写的', '无损攻击一次（得手且伸管全程无错音或断音）', (x) => x.safe > 0],
  [
    'water',
    0,
    '排水工程师',
    '上台排水至少 3 次，长号准确率 ≥ 80%',
    (x) => x.onstageDrains >= 3 && x.t >= 0.8,
  ],
  ['leak', 0, '漏水的金管', '上台排水至少 5 次', (x) => x.onstageDrains >= 5],
  ['farm', 1, '哨片养殖户', '低头超过全曲 85% 的时间', (x) => x.duckTime > x.duration * 0.85],
  ['war', 1, '身经百战', '分别低头躲开至少 3 次且未被击中', (x) => x.dodgeActions >= 3 && !x.hit],
  ['late', 1, '差一根头发', '在接触前 120 毫秒内开始低头并躲开', (x) => x.closeCalls > 0],
  ['rest', 1, '休止符战神', '无损闪避一次（躲开且低头至恢复无错音或断音）', (x) => x.perfect > 0],
  ['dizzy', 1, '脑震荡协奏曲', '被连续击中，眼冒金星', (x) => x.stuns > 0],
  ['forgive', 1, '以德报怨', '红温 ≥ 90%，巴松准确率 ≥ 85%', (x) => x.peak >= 0.9 && x.b >= 0.85],
  ['oops', 1, '这里怎么有根管', '抬头擦到停着的滑管', (x) => x.bumps > 0, true],
  ['breath', 2, '跟我一起呼吸', '听见指挥的开场吸气提示', (x) => x.breath, true],
  ['stick', 2, '小飞棍来喽', '指挥棒飞出并落地', (x) => x.flew, true],
  ['laugh', 2, '掌声送给加害者', '长号起立，得手至少 3 次引发哄笑', (x) => x.laughing, true],
  ['snub', 2, '艺术家的尊严', '巴松拒绝握手', (x) => x.ending === 'snub', true],
  ['fight', 2, '友谊的小船', '谢幕时打成一团', (x) => x.ending === 'fight', true],
  ['pair', 2, '双首席', '两席准确率均达 90%，先后起立', (x) => Math.min(x.t, x.b) >= 0.9],
  ['ovation', 2, '返场预定', '累计 3 场两席都起立', (x) => x.totals.pairs >= 3],
  ['season', 2, '驻团乐手', '累计完成 10 场正式演出', (x) => x.totals.shows >= 10],
  [
    'house',
    2,
    '台下比台上热闹',
    '同场遇到吸气、飞棒、敲台、扔蛋、哄笑中至少三种',
    (x) => [x.breath, x.flew, x.scolds, x.egg, x.laughing].filter(Boolean).length >= 3,
    true,
  ],
  [
    'inquiry',
    2,
    '乐团事故调查委员会',
    '飞棒、失声、眩晕、擦碰、扔蛋中同场出现三种',
    (x) => [x.flew, x.floods, x.stuns, x.bumps, x.egg].filter(Boolean).length >= 3,
    true,
  ],
  ['dryPipe', 0, '滴水不漏', '准确率 ≥ 80%，最高水位 ≤ 70 / 50 / 38%', (x) => x.dryLevel > 0],
  ['steam', 0, '水深火热', '水位 ≥ 70% 连续吹准 0.5 / 1 / 1.5 秒', (x) => x.hotLevel > 0],
  ['last', 0, '最后一口气', '水位 ≥ 95% 累计吹准半秒', (x) => x.lastBreath >= hz / 2],
  ['clog', 0, '管道堵塞', '积水到顶失声', (x) => x.floods > 0],
  ['rescue', 0, '抢救现场', '失声后排水并重新发声', (x) => x.resumed],
  [
    'alone',
    1,
    '一个人的乐团',
    '同屏长号失声时连续吹准 2 秒，全曲巴松 ≥ 90%',
    (x) => x.local && x.soloBest >= hz * 2 && x.b >= 0.9,
  ],
  [
    'jobless',
    1,
    '独奏家失业',
    '同屏长号失声时巴松连续错音或断音 1 秒',
    (x) => x.local && x.failBest >= hz,
    true,
  ],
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

const extra = { breaths: 0, sticks: 0, pairs: 0, dryPipe: 0, steam: 0 }
export const tier = (n) => ['未获', '铜', '银', '金'][n]
export function progress(id, t) {
  return (
    {
      breath: t.breaths + ' 次',
      stick: t.sticks + ' 次',
      season: t.shows + ' / 10 场',
      ovation: t.pairs + ' / 3 场',
      dryPipe: '最高 · ' + tier(t.dryPipe),
      steam: '最高 · ' + tier(t.steam),
    }[id] || ''
  )
}
export const empty = () => ({
  version: 1,
  records: {},
  unlocked: {},
  totals: { shows: 0, hits: 0, dodges: 0, eggs: 0, ...extra },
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
  if (
    !Object.keys(empty().totals).every(
      (k) => (Object.hasOwn(extra, k) && !(k in data.totals)) || count(data.totals[k]),
    )
  )
    return false
  if (data.totals.dryPipe > 3 || data.totals.steam > 3) return false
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
      ['attacks', 'dips'].every((k) => !(k in r) || count(r[k])) &&
      ('t' in r || 'b' in r) &&
      r.peak <= 1 &&
      r.avg <= 1 &&
      ['t', 'b', 'peak', 'peakAnger'].every((k) => !(k in r) || r[k] <= 1),
  )
}
// Additive v1 migration. Never infer active dips from old successful dodges.
function migrate(data) {
  data.totals = { ...extra, ...data.totals }
  return data
}
function read() {
  try {
    const data = JSON.parse(localStorage.getItem(slot))
    if (!data) return empty()
    if (validBook(data)) return migrate(data)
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
  localStorage.setItem(slot, JSON.stringify(migrate(data)))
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
// The simulation object survives pause/resume. A replay creates a fresh object.
const credited = new WeakSet()
export function record(data, key, s, m, local, role) {
  if (!s.done || credited.has(s)) return null
  credited.add(s)
  const { totals } = migrate(data)
  const { ending, laughing } = finale(s)
  const t = accuracy(s, 0),
    b = accuracy(s, 1),
    avg = ensemble(s)
  const dryLevel = t >= 0.8 ? [0.7, 0.5, 0.38].filter((q) => s.maxWater <= q + 1e-9).length : 0
  const hotLevel = [0.5, 1, 1.5].filter((q) => s.hotBest >= hz * q).length
  const x = {
    ...s,
    t,
    b,
    avg,
    totals,
    local,
    ending,
    laughing,
    dryLevel,
    hotLevel,
    flew: batonTime(s) >= 1.25,
    scores: [t, b],
    duration: (m.beats * 60) / m.bpm,
  }
  const old = data.records[key]
  const best = { ...old, plays: (old?.plays || 0) + 1 }
  for (const k of ['avg', 'peak', 'peakAnger', 'attacks', 'dips', ...counts]) {
    best[k] = Math.max(old?.[k] || 0, x[k])
  }
  if (local || role === 0) best.t = Math.max(old?.t || 0, t)
  if (local || role === 1) best.b = Math.max(old?.b || 0, b)
  data.records[key] = best
  totals.breaths += Number(s.breath)
  totals.sticks += Number(x.flew)
  totals.pairs += Number(Math.min(t, b) >= 0.9)
  totals.shows++
  totals.hits += s.hit
  totals.dodges += s.avoid
  totals.eggs += s.egg
  const fresh = medals.filter(
    (a) => (local || a.seat === 2 || a.seat === role) && !data.unlocked[a.id] && a.check(x),
  )
  for (const a of fresh) data.unlocked[a.id] = key
  if (local || role === 0)
    for (const [id, n] of /** @type {[string,number][]} */ ([
      ['dryPipe', dryLevel],
      ['steam', hotLevel],
    ])) {
      if (n <= totals[id]) continue
      totals[id] = n
      const award = medals.find((a) => a.id === id)
      if (!fresh.includes(award)) fresh.push(award)
    }
  return { best, fresh, newBest: !old || avg > old.avg }
}
export function finish(key, s, m, local, role) {
  refresh()
  const result = record(book, key, s, m, local, role)
  save()
  return result
}
