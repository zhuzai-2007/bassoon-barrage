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
    hit: '',
    witnessed: -10,
    quality: 0,
    heard: 0,
    exposure: 0,
    clap: -1,
    attention: 0,
    reaction: 0,
  }
}
export function feedback(a) {
  const [role, idle, elbow, good, rough] = guests[a.kind]
  const text =
    a.hit === 'elbow'
      ? elbow
      : a.hit
        ? '刚才那一下，我跟着你一起低头了。'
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
