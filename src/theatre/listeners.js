import { dedication } from './dedications.js'
// Stable seat personalities. A witness remembers what they saw separately from intonation.
const guests = [
  [
    '巴松学生',
    '我在等你换气。',
    '你也听见那一下了吧？我还以为是打击乐。',
    '那个长音很稳。下回能让我看一眼哨片吗？',
    '试试到后台换支哨片，低音也吹给我听听。',
  ],
  [
    '老长号手',
    '看滑管，也得看肘。',
    '让他把肘收一收，把位照样够得到。',
    '巴松的音高听起来很稳。',
    '先吹慢一点，别让手指赶在气息前面。',
  ],
  [
    '首访观众',
    '您给巴松也买了一张票吗？',
    '我以为你们排过这一段。',
    '我能跟着哼出巴松那一句了。',
    '巴松和我预想的旋律有点不一样。',
  ],
  [
    '剧院常客',
    '右侧过道给铜管留着，别把箱子堆在那里。',
    '下回我给长号手的右肘也订个位子。',
    '这段可以过了。',
    '我可以再等十分钟，你们再合一遍吧。',
  ],
]
export function listener(i) {
  const kind = (i * 7 + Math.floor(i / 16) * 3) % guests.length
  return {
    kind,
    wish: dedication(i),
    signed: false,
    replies: 0,
    wave: -10,
    hit: '',
    witnessed: -10,
    quality: 0,
    heard: 0,
    exposure: 0,
    clap: -1,
    rise: 0,
    stood: false,
    applauded: false,
    attention: 0,
    reaction: 0,
  }
}
export function feedback(a) {
  const [role, idle, elbow, good, rough] = guests[a.kind]
  if (a.signed && !a.hit) {
    const thanks = [
      [
        '这段弱奏，老师会让我再练三年。签个名吧。',
        '这个气口我抄在节目单背面了。',
        '我试了两拍。你们怎么还有气？',
      ],
      [
        '这才叫收得住。那个右肘也该学学。',
        '退役十年，右手还记得怎么换把。',
        '铜管一响，我的助听器都站起来了。',
      ],
      ['我把糖纸攥了一整段，没舍得拆。', '这回我听出来是谁在回答你了。', '我的座椅也在跟着唱。'],
      [
        '今天连楼上翻谱的声音都听得见。',
        '我把今晚的座号写给你了。',
        '屋顶还在。明天可以再试一次。',
      ],
    ]
    return role + '　「' + thanks[a.kind][a.wish.level] + '」'
  }
  const text =
    a.hit === 'elbow'
      ? elbow
      : a.hit
        ? '刚才那一下，我跟着你一起低头了。'
        : a.stood
          ? [
              '老师说坐稳了听。刚才那句害我站了起来。',
              '',
              '我还在拍，旁边的人已经问我在哪儿学巴松了。',
              '我平常都坐着听安可。今天破例。',
            ][a.kind]
          : a.exposure > 1 && a.heard < a.exposure * 0.38
            ? '我听清了几声，后面怎么没跟上？'
            : a.heard > 0.2
              ? a.quality / a.heard > 0.65
                ? good
                : rough
              : idle
  return role + '　「' + text + '」'
}
export function startle(a, time) {
  const t = time - a.witnessed
  return t < 0 || t > 0.96 ? 0 : Math.sin((t * Math.PI) / 0.96)
}

// The integer part counts palm contacts, the fraction drives the hands apart.
export function applausePhase(a, i, seconds) {
  const elapsed = seconds - 0.15 - ((i * 17) % 37) * 0.012
  if (
    elapsed < 0 ||
    elapsed > 2.4 + (i % 6) * 0.07 ||
    a.heard < 0.3 ||
    a.quality / Math.max(a.heard, a.exposure || 0) < [0.76, 0.8, 0.53, 0.68][a.kind]
  )
    return -1
  return elapsed * (2.46 + ((i * 13) % 23) * 0.052)
}

// A student or first-time visitor can lead a standing ovation. Regulars wait
// for a neighbour in their block. Never link the two sides of the aisle.
export function curtain(people, seconds, dt) {
  for (const [i, a] of people.entries()) a.clap = applausePhase(a, i, seconds)
  const up = people.map((a) => a.rise > 0.46)
  for (const [i, a] of people.entries()) {
    const left = i % 8 !== 0 && up[i - 1],
      right = i % 8 !== 7 && up[i + 1]
    const inspired = a.kind === 0 || a.kind === 2 || left || right
    const willing =
      a.kind !== 1 && a.exposure >= 2 && a.quality / a.exposure >= [0.94, 1, 0.84, 0.89][a.kind]
    const target = seconds < 2.62 && a.clap > 1 && inspired && willing
    a.rise = Math.max(0, Math.min(1, a.rise + dt * (target ? 2.36 : -1.86)))
    a.stood ||= a.rise === 1
    a.applauded ||= a.clap >= 0
  }
}
