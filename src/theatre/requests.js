import { byVoice } from './seating.js'

export const hosts = [
  {
    id: 'pilot',
    x: 5,
    y: 0.85,
    z: 24,
    coat: 0x19334b,
    person: '老秦 · 夜渡船长',
    title: '隔岸应答',
    stamp: '夜渡通行章',
    ask: '我开了三十年船，隔着雾也听得出对岸是谁。今晚换你来喊。先让木管从这头开口，再让铜管从对岸答一句。',
    done: '就是这个距离！我给船上留盏灯。上船时把巴松横过来，别又把天线顶掉了。',
    goal: '回舞台吹《末班渡船》。连续两小节，先按 Q 让木管回应，下一小节按 R 让铜管回应。每节前一拍半要吹准至少 0.18 秒。',
    short: '末班渡船 · Q 木管 → R 铜管',
  },
  {
    id: 'usher',
    x: -5,
    y: 0.85,
    z: 24,
    coat: 0x98334b,
    person: '小满 · 检票员',
    title: '最后一排的心跳',
    stamp: '满座纪念章',
    ask: '我弟弟在最后一排打鼓。上周他数了八十小节休止，刚要敲，指挥说从头来。今天能让他响三次吗？',
    done: '听到了！他终于能在节目单的职业那栏写打击乐了。上个月他填的是计数员。彩灯也该亮了。',
    goal: '回舞台吹《潮线》，按 T 选全团。在同一场排练中让打击乐进入三次。每节前一拍半累计吹准 0.8 秒，记得换第二个音。',
    short: '潮线 · T 全团带入打击乐',
  },
]
export const nearby = (w) => hosts.find((h) => Math.hypot(w.x - h.x, w.z - h.z) < 2.15)
export function restoreTickets(raw) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {}
  return Object.fromEntries(
    hosts.map(({ id }) => [
      id,
      ['accepted', 'ready', 'claimed'].includes(data?.[id]) ? data[id] : 'open',
    ]),
  )
}
export function talk(w) {
  const h = nearby(w)
  if (!h) return
  const state = w.tickets[h.id]
  if (state === 'open') w.tickets[h.id] = 'accepted'
  if (state === 'ready') w.tickets[h.id] = 'claimed'
}
export function observe(w, r) {
  if (r.score.practice || r.score.personal || !r.score.interactive || r.bar < 0) return
  const h = hosts[r.score.band ? 1 : 0]
  if (w.tickets[h.id] !== 'accepted') return
  const log = (r.request ??= { last: -2, count: 0 })
  if (log.last === r.bar) return
  if (log.last < r.bar - 1 && !r.score.band) log.count = 0
  if (w.z > 7 || w.z < -7 || !r.answer) return
  const section = r.score.band ? 4 : r.answer
  if (!w.voices.some((v, i) => i > 0 && v && byVoice[i].section === section)) return
  log.count = r.score.band
    ? log.count + 1
    : r.answer === 1
      ? 1
      : r.answer === 2 && log.count === 1
        ? 2
        : 0
  log.last = r.bar
  const goal = r.score.band ? 3 : 2
  if (log.count === goal) w.tickets[h.id] = 'ready'
  w.message =
    h.title +
    '　' +
    log.count +
    ' / ' +
    goal +
    (log.count === goal
      ? '　回前厅找' + h.person.split(' · ')[0] + '盖章'
      : !r.score.band && log.count
        ? '　下一小节按 R'
        : '')
  w.until = w.time + 2.5
}
