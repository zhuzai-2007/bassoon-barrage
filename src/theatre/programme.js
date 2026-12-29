import { seats, byVoice, deskName } from './seating.js'
import { label } from './music.js'
import { ticket } from './house.js'
import { hosts } from './requests.js'

const guide = [
  [
    '行走与登船',
    [
      [
        'W A S D',
        '离开首席座位，往观众方向按 S。绕开指挥台，经侧廊走到最后一排，中央门通向临港前厅。',
      ],
      ['F', '靠近柜台接委托。由两位柜员中间往老秦一侧挪两步，按 S 穿过拱门。在栈桥金色踏板登船。'],
      [
        '1 — 7',
        '每个音吹稳 0.28 秒，任选顺序和八度。七灯亮起，你的夜曲就写好了。靠岸点「回台演夜曲」。在台上让七种音都获得回应，谢幕可点「还灯」。',
      ],
      [
        'P · E',
        '自由探索时按 P 看地图。舞台侧廊青绿色箭头处按 F 上下楼，E 俯瞰。回到巴松席旁按 E 入座。',
      ],
    ],
  ],
  [
    '巴松与长号',
    [
      ['1 — 7', '吹 C3 至 B3，按住 Shift 高八度，Z X C V B N M 低八度。U 看双手。'],
      [
        'Y · H',
        'Y 轮换弱、中强、强。排练前按 H 开启气息消耗，松开所有音键吸气。后台绿灯旁按 F 挑哨片。',
      ],
      ['空格', '按住低头，吹奏会中断。坐上长号手身旁的合排凳，小心右肘。等危险过去再抬头。'],
      ['`', '回看最近一次碰撞。可慢放、拖动时间轴、切换机位，按 Esc 回到现场。'],
      ['G', '坐稳合排凳，二重奏时交换两小节分谱。吹准八成并留在座位上，今夜再坐这里他会主动收肘。'],
      ['F', '找长号手谈谈。他答应收肘 25 秒。要是他忘了，第一排有人愿意作证。'],
    ],
  ],
  [
    '领奏与看谱',
    [
      [
        'Q R T G',
        '原创合奏每小节先吹两拍。前一拍半吹准至少 0.18 秒，Q 木管、R 铜管、T 全体、G 收音。',
      ],
      ['8', '排练前安排两套编制，演奏中切换。《潮线》或夜曲中选 T，吹准至少 0.8 秒带入打击乐。'],
      [
        'P · , .',
        '原创合奏按 P 切换五线谱。指挥看得见你时按住逗号渐慢、句号渐快，松开回原速。演后可点慢练。',
      ],
      [
        '0 · O',
        '按 0 换座听，点座位查点奏心愿，望远镜跟随这位观众的目光。按 O 切换镜头，拖动环视，滚轮缩放。',
      ],
    ],
  ],
  [
    '听音与对答',
    [
      ['9', '自由探索时按 9 找三位首席，随时再按 9 结束。双簧管在台前，圆号在后台，单簧管在前厅。'],
      ['6 · [ ]', '靠近后按住 6 吹 A3，方括号调自己的音高。按 T 遮住读数，听两人的拍频。'],
      ['Q · R', 'Q 降、R 升，调对方的音。稳定 0.85 秒后，用巴松即兴，留意对方如何接句。'],
      [
        'I',
        '自由探索时从下拉框选声部，按住 I 试听。十八个声部可看近景，管乐按 ↑ ↓ 升降半音。星号表示合成音色。',
      ],
    ],
  ],
]
export function booklet(w, resume) {
  const $ = (id) => document.getElementById(id)
  const dialog = /** @type {HTMLDialogElement} */ ($('booklet'))
  const tabs = $('contents'),
    sheet = $('leaf')
  let score,
    run,
    selected = 0,
    current = 0
  function el(parent, tag, text, css = '') {
    const e = document.createElement(tag)
    e.className = css
    e.textContent = text
    parent.append(e)
    return e
  }
  function status(i) {
    const n = w.voices[i]
    if (n) return '发声 · ' + label(Math.round(n.m))
    if (run?.score.band && !run.lineups[run.locked ? run.plan : run.nextPlan][i]) return '本组休息'
    if (run?.prepare[i]) return '预备 · ' + label(run.prepare[i].m)
    return '休止'
  }
  function seating() {
    const rows = Array.from(new Set(seats.map((s) => s.z))).reverse()
    const chart = el(sheet, 'div', '', 'chairChart')
    const details = el(sheet, 'div', '', 'partInfo')
    const buttons = []
    function pick(i) {
      selected = i
      for (const [j, b] of buttons.entries()) b.setAttribute('aria-pressed', String(i === j))
      const seat = byVoice[i],
        first = score.notes.find((n) => n.voice === i)
      const fans = w.people.flatMap((a, j) =>
        a.wish.voice === i ? [ticket(j).split(' · ')[1]] : [],
      )
      details.replaceChildren()
      el(details, 'b', deskName(seat) + '　／　' + status(i))
      el(
        details,
        'span',
        !i
          ? '你是首席巴松。观众等你开口，乐团等你给出力度。'
          : (first
              ? '第 ' + (1 + (score.first || 0) + Math.floor(first.at / 4)) + ' 小节进入'
              : '本曲休息') +
              '　·　点奏人 ' +
              fans.join('、'),
      )
    }
    for (const z of rows) {
      const row = el(chart, 'div', '')
      for (const seat of seats.filter((s) => s.z === z)) {
        const i = seat.voice
        const button = el(row, 'button', i ? deskName(seat) : '你', 'family' + seat.section)
        button.classList.toggle('sounding', !!w.voices[i])
        button.title = deskName(seat) + ' · ' + status(i)
        button.onclick = () => pick(i)
        buttons[i] = button
      }
    }
    el(chart, 'small', '指挥台　·　亮色为暂停前正在发声的乐手')
    pick(selected)
  }
  function turn(i) {
    current = i
    for (const [j, b] of Array.from(tabs.children).entries())
      b.setAttribute('aria-pressed', String(i === j))
    sheet.replaceChildren()
    if (i === 0) seating()
    else
      for (const [key, note] of guide[i - 1][1]) {
        const row = el(sheet, 'div', '', 'entry')
        el(row, 'b', key)
        el(row, 'span', note)
      }
    sheet.scrollTop = 0
  }
  for (const [i, name] of ['乐团席位', ...guide.map((g) => g[0])].entries()) {
    const b = el(tabs, 'button', name)
    b.onclick = () => turn(i)
  }
  $('resume').onclick = resume
  dialog.oncancel = (e) => {
    e.preventDefault()
    resume()
  }
  return (paused, r, chosen) => {
    if (!paused) {
      dialog.close()
      return
    }
    if (document.querySelector('dialog[open]')) return
    run = r
    score = run?.score ?? chosen
    $('leafTitle').textContent =
      score.title + '　·　' + Math.round(run?.tempo ?? score.bpm) + ' BPM'
    $('leafLog').textContent =
      '节目单 ' +
      w.signatures +
      '/96　·　委托章 ' +
      hosts.filter((h) => w.tickets[h.id] === 'claimed').length +
      '/2'
    turn(current)
    dialog.showModal()
  }
}
