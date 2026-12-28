import { byVoice, seats, deskName } from './seating.js'
export const presets = {
  full: (s) => true,
  pair: (s) => s.name === 'bassoon',
  winds: (s) => s.section === 1,
  brass: (s) => s.section === 2,
  drums: (s) => s.section === 4,
  solo: (s) => false,
}
export function desks(name) {
  return byVoice.map((s) => s.voice === 0 || presets[name](s))
}
export function plans() {
  return [desks('full'), desks('pair')]
}
export function changePlan(r) {
  if (r.score.band) r.nextPlan = 1 - r.nextPlan
}
export function editDesks(dialog, score, apply) {
  const $ = (id) => document.getElementById(id)
  let saved = plans(),
    draft,
    tab = 0
  const buttons = []
  const tabs = [$('planA'), $('planB')]
  const entry = byVoice.map(
    (s) => 1 + Math.floor(score.notes.find((n) => n.voice === s.voice).at / 4),
  )
  function refresh() {
    const chosen = draft[tab]
    tabs.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(tab === i))
      button.textContent =
        '编制 ' + (i ? 'B' : 'A') + ' · ' + draft[i].filter(Boolean).length + ' 席'
    })
    for (const [i, button] of buttons.entries())
      button.setAttribute('aria-pressed', String(chosen[i]))
    const totals = [1, 2, 4].map(
      (section) => byVoice.filter((s) => chosen[s.voice] && s.section === section).length,
    )
    $('totals').textContent = '木管 ' + totals[0] + '　铜管 ' + totals[1] + '　打击乐 ' + totals[2]
  }
  for (const z of [...new Set(seats.map((s) => s.z))].reverse()) {
    const row = document.createElement('div')
    for (const s of seats.filter((s) => s.z === z)) {
      const b = document.createElement('button'),
        i = s.voice
      b.dataset.voice = String(i)
      b.dataset.family = String(s.section)
      b.textContent = i ? deskName(s) : '你 · 巴松'
      b.disabled = !i
      const text = () => {
        $('entry').textContent =
          b.textContent +
          '　·　第 ' +
          entry[i] +
          ' 小节首次进入' +
          (s.name === 'trombone' && !s.part && !draft[tab][i] ? '　·　右肘也一起休息。' : '')
      }
      b.onfocus = b.onmouseenter = text
      b.onclick = () => {
        draft[tab][i] = !draft[tab][i]
        refresh()
        text()
      }
      buttons[i] = b
      row.append(b)
    }
    $('seats').append(row)
  }
  for (const b of dialog.querySelectorAll('[data-preset]'))
    b.onclick = () => {
      draft[tab] = desks(b.dataset.preset)
      $('entry').textContent = '已选「' + b.textContent + '」　·　可继续逐席调整'
      refresh()
    }
  tabs.forEach(
    (b, i) =>
      (b.onclick = () => {
        tab = i
        refresh()
        $('entry').textContent = '点席位决定谁加入这一组。'
      }),
  )
  $('abandon').onclick = () => dialog.close()
  $('confirmDesks').onclick = () => {
    saved = draft
    dialog.close()
    apply()
  }
  return {
    open() {
      draft = saved.map((selection) => selection.slice())
      tab = 0
      refresh()
      $('entry').textContent = '点席位决定谁加入这一组。'
      dialog.showModal()
    },
    get saved() {
      return saved
    },
  }
}
