import { noteFor } from './review.js'
import { spread, pageCount } from './guide.js'
import {
  empty,
  validBook,
  replaceBook,
  book,
  settings,
  medals,
  progress,
  mark,
  rank as grade,
  pct as percent,
  cast,
  category,
  finish,
  persistent,
} from './records.js'
import {
  initial,
  step,
  input,
  player,
  hz,
  accuracy,
  clamp,
  threat,
  dodgeNow,
  clearToRise,
  wetness,
  duckDown,
  duckUp,
  drainKey,
  drainUp,
  ensemble,
  waterPenalty,
  blocked,
  curtain,
  opening,
  finale,
  batonTime,
} from './game.js'
import {
  validKeys,
  restoreKeys,
  keys,
  name,
  keyName,
  actions,
  assign,
  reset,
  bassKeys,
  windKeys,
} from './controls.js'
import { songs, lesson } from './score.js'
import { unlock, perform, silence, volume, fxVolume, applause, stageSound } from './audio.js'

import { roll } from './roll.js'
const $ = (id) => document.getElementById(id)
const ui = $('page'),
  clock = () => performance.now()
let busy = false
const surface = /** @type {HTMLCanvasElement} */ ($('stage'))
function failed() {
  ui.innerHTML =
    '<div class="veil">无法启动 3D 舞台，请使用支持 WebGL 2 的新版桌面浏览器并刷新。</div>'
}
const painter = new Worker(
  typeof offlineStage === 'undefined' ? './dist/renderer.js' : offlineStage,
)
painter.onerror = failed
painter.onmessage = () => {
  busy = false
  if (!surface.hasAttribute('data-ready')) surface.setAttribute('data-ready', '')
}
if (surface.transferControlToOffscreen) {
  const canvas = surface.transferControlToOffscreen()
  painter.postMessage({ canvas }, [canvas])
} else {
  failed()
  throw Error('OffscreenCanvas unavailable')
}
function draw(state, name, time, bow) {
  if (busy) return
  busy = true
  painter.postMessage([
    state,
    name,
    time,
    bow,
    surface.clientWidth,
    surface.clientHeight,
    devicePixelRatio,
  ])
}
const pressed = new Set()
let local = false,
  style = 1,
  binding = -1,
  authoritative = 0,
  manual = false,
  mode = '',
  s = initial(),
  role = 0,
  index = 0,
  adv = false,
  online = false,
  room,
  ws,
  music,
  bots = [],
  start = 0,
  paused = 0,
  offset = 0,
  best = Infinity,
  queue = [],
  bowAt = 0,
  lastCue = '',
  free = false,
  practice = false,
  hold = 0,
  repeat = 0,
  flash,
  loading = false
const preferences = book.settings
if ([0, 1, 2].includes(preferences.style)) style = preferences.style
if ([0, 1].includes(preferences.role)) role = preferences.role
manual = preferences.manual === true
adv = preferences.adv === true
index = Math.max(
  0,
  songs.findIndex((m) => m.id === preferences.song),
)
const btn = (id, title, kind = '', disabled = false) =>
  '<button id="' +
  id +
  '" class="' +
  kind +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  title +
  '</button>'
const on = (id, f) => {
  if ($(id)) $(id).onclick = f
}
function message(m) {
  clearTimeout(flash)
  $('notice').innerHTML = m ? '<span>' + m + '</span>' : ''
  flash = setTimeout(() => messageOff(), 2800)
}
function messageOff() {
  $('notice').innerHTML = ''
}
function screen(name, html, title = '', back = '‹ 返回') {
  clearKeys()
  document.body.className =
    name === 'play'
      ? (local ? 'concert pair' : role ? 'concert left' : 'concert right') + (adv ? ' seven' : '')
      : ''
  $('gear').hidden = !['home', 'setup', 'pause'].includes(name)
  mode = name
  ui.innerHTML = html
  $('number').textContent = title
  $('back').hidden = name === 'home'
  $('back').textContent = back
  hold = 0
}
function panel(en, title, body, cls = '') {
  return (
    '<div class="veil"><section class="panel ' +
    cls +
    '"><div class="en">' +
    en +
    '</div><h2>' +
    title +
    '</h2>' +
    body +
    '</section></div>'
  )
}
let leaf = 0
function guide(i) {
  if (i >= pageCount) return home()
  leaf = Math.max(0, i)
  screen('guide', spread(leaf), '演奏指南')
  ui.querySelectorAll('button[data-page]').forEach((button) =>
    button.addEventListener('click', () => guide(Number(button.getAttribute('data-page')))),
  )
  on('next', () => guide(leaf + 1))
  on('prev', () => guide(leaf - 1))
}
function menuIcon(path) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
}
function home() {
  if (ws) {
    ws.onclose = null
    ws.onmessage = null
    ws.close()
    ws = null
  }
  silence()
  local = false
  online = false
  room = null
  paused = 0
  free = false
  practice = false
  s = initial()
  messageOff()
  screen(
    'home',
    '<div class="logo"><h1>巴松生存指南</h1><div class="en">BASSOON BARRAGE</div></div><nav>' +
      (typeof offlineStage === 'undefined' ? btn('theatre', '港湾剧院 · 探索版', 'hot') : '') +
      btn('solo', '单人排练', 'hot') +
      btn('local', '同屏双人') +
      (document.documentElement.hasAttribute('data-static') || typeof offlineStage !== 'undefined'
        ? ''
        : btn('duo', '在线房间', 'link room')) +
      '<div class="extras">' +
      btn(
        'guide',
        menuIcon('M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20') + '演奏指南',
      ) +
      btn(
        'lesson',
        menuIcon(
          'M8 17V6L20 3V14M8 10L20 7M8 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0M20 14a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0',
        ) + '后台试音',
      ) +
      btn(
        'honours',
        menuIcon(
          'M6 3H18V8Q18 15 12 15Q6 15 6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V21M7 21H17',
        ) + '乐团荣誉墙',
      ) +
      '</div>' +
      '</nav>',
  )
  on('guide', () => guide(0))
  on('honours', () => archive())
  on('local', () => {
    local = true
    setup(false)
  })
  on('theatre', () => location.assign('./theatre.html'))
  on('solo', () => setup(false))
  on('duo', () => setup(true))
  on('lesson', () => setup(false, true))
}
const choose = () =>
  '<div class="row">' +
  btn('t', '长号手', role ? '' : 'on') +
  btn('b', '巴松手', role ? 'on' : '') +
  '</div>'
const levels = () =>
  role
    ? '<div class="row">' +
      btn('easy', '基础 · 连奏', manual ? '' : 'on') +
      btn('hard', '进阶 · 吐音', manual ? 'on' : '') +
      '</div><p>' +
      (manual
        ? '◆ 乐句起音时再按一次对应音区键'
        : bassKeys() + ' 切换音区　按住 ' + name(3) + ' 涮哨片') +
      '</p>'
    : '<div class="row">' +
      btn('easy', '基础 · 四区', adv ? '' : 'on') +
      btn('hard', '进阶 · 七把位', adv ? 'on' : '') +
      '</div>'
const pick = () =>
  '<div class="choice">' +
  btn('prev', '‹', 'link') +
  '<strong>' +
  songs[index].title +
  '　♩' +
  songs[index].bpm +
  '</strong>' +
  btn('next', '›', 'link') +
  '</div>'
let review = null
const keyFor = (m) => category(m, local, role, adv, manual, style)
const programme = () =>
  '<div class="programme">' +
  songs
    .map((m, i) => {
      const best = book.records[keyFor(m)]
      return (
        '<button id="song' +
        i +
        '" aria-pressed="' +
        (i === index) +
        '"><i>' +
        (i === index ? '♫' : String(i + 1).padStart(2, '0')) +
        '</i><strong>' +
        m.title +
        '</strong><small>' +
        m.difficulty +
        ' · ♩' +
        m.bpm +
        '</small><b>' +
        (best ? mark(best.avg) : '未演出') +
        '</b></button>'
      )
    })
    .join('') +
  '</div>'
const escapeText = (t) =>
  String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function archive(history = false) {
  const { unlocked, totals, records } = book
  const entries = Object.entries(records).reverse()
  const label = (key) =>
    escapeText(
      String(key).replace(
        /^([^/]+)\//,
        (_, id) => (songs.find((m) => m.id === id)?.title || id) + ' · ',
      ),
    )
  const wall = medals
    .map((a) => {
      const got = unlocked[a.id],
        hidden = a.secret && !got
      return (
        '<article class="' +
        (got ? 'won' : 'locked') +
        '"><b>' +
        (got ? '✦ ' : '◇ ') +
        cast[a.seat] +
        '</b><strong>' +
        (hidden ? '隐藏彩蛋' : a.title) +
        '</strong><small>' +
        (hidden ? '演完一曲，留心舞台上的意外…' : a.rule) +
        '</small>' +
        (!hidden && progress(a.id, totals)
          ? '<small class="tally">' + progress(a.id, totals) + '</small>'
          : '') +
        (got ? '<em>首次 · ' + label(got) + '</em>' : '') +
        '</article>'
      )
    })
    .join('')
  const past = entries
    .map(
      ([key, r]) =>
        '<article class="record"><b>' +
        Number(r.plays) +
        ' 场</b><strong>' +
        label(key) +
        '</strong><small>合奏 ' +
        mark(r.avg) +
        (r.b != null ? '　巴松 ' + mark(r.b) : '') +
        (r.t != null ? '　长号 ' + mark(r.t) : '') +
        '</small><em>长号攻击 ' +
        (r.attacks ?? '—') +
        ' · 得手 ' +
        Number(r.hit) +
        '（无损攻击 ' +
        Number(r.safe) +
        '）<br>巴松闪避 ' +
        (r.dips ?? '—') +
        ' · 成功躲避 ' +
        Number(r.avoid) +
        '（无损闪避 ' +
        Number(r.perfect) +
        '） · 红温 ' +
        Math.round(100 * r.peak) +
        '%<br>排水 ' +
        Number(r.onstageDrains) +
        ' · 鸡蛋 ' +
        Number(r.egg) +
        ' · 眩晕 ' +
        Number(r.stuns) +
        ' · 擦碰 ' +
        Number(r.bumps) +
        ' · 极限闪避 ' +
        Number(r.closeCalls) +
        ' · 指挥怒气 ' +
        Math.round(r.peakAnger * 100) +
        '%' +
        '</em></article>',
    )
    .join('')
  screen(
    'archive',
    panel(
      'ORCHESTRA CLUB',
      '乐团荣誉墙',
      '<p>已获 ' +
        medals.filter((a) => unlocked[a.id]).length +
        ' / ' +
        medals.length +
        '　·　演出 ' +
        Number(totals.shows) +
        ' 场　·　收到 ' +
        Number(totals.eggs) +
        ' 枚鸡蛋</p>' +
        btn('medals', '荣誉徽章', history ? '' : 'on') +
        ' ' +
        btn('history', '演出纪录', history ? 'on' : '') +
        '<p>' +
        (persistent ? '仅保存在当前浏览器' : '存储不可用，离开页面后记录会丢失') +
        (history
          ? ' · 各项独立取单场最高，— 表示旧档未记录'
          : ' · 正式演出结束时颁发，铜 / 银 / 金依次进阶') +
        '</p>' +
        '<div class="collection">' +
        (history ? past || '<p>首场演出还在等你上台。</p>' : wall) +
        '</div>' +
        (history
          ? '<div class="storage">' +
            btn('backup', '导出存档', 'link') +
            btn('restore', '导入存档', 'link') +
            btn('erase', '清空纪录', 'link') +
            '<input type="file" hidden id="json" accept=".json"></div>'
          : ''),
      'archive',
    ),
  )
  on('medals', () => archive())
  on('history', () => archive(true))
  if (!history) return
  on('backup', () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ book, keys })], { type: 'application/json' }),
    )
    a.download = 'Bassoon-Barrage-save.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1500)
  })
  const file = /** @type {HTMLInputElement} */ ($('json'))
  on('restore', () => file.click())
  file.onchange = async () => {
    const selected = file.files[0]
    if (!selected) return
    file.value = ''
    try {
      if (selected.size > 1000000) throw Error()
      const data = JSON.parse(await selected.text())
      if (!validBook(data.book) || !validKeys(data.keys)) throw Error()
      if (!confirm('用备份中的 ' + data.book.totals.shows + ' 场演出替换当前存档、设置和按键？'))
        return
      replaceBook(data.book)
      restoreKeys(data.keys)
      location.reload()
    } catch {
      message('导入失败，请检查存档格式或浏览器存储权限')
    }
  }
  on('erase', () => {
    if (!confirm('清空所有演出纪录和荣誉？设置与键位会保留。此操作无法撤销。')) return
    try {
      replaceBook({ ...empty(), settings: book.settings })
      archive(true)
    } catch {
      message('存储不可用，未清空')
    }
  })
}
function highlights() {
  if (!review) return ''
  const { best, newBest, fresh } = review
  return (
    '<div class="awards"><strong>' +
    (newBest ? '✦ 合奏新纪录' : '合奏最佳') +
    '　' +
    mark(best.avg) +
    '</strong><small>' +
    (best.b != null ? '巴松最佳 ' + percent(best.b) + '　' : '') +
    (best.t != null ? '长号最佳 ' + percent(best.t) : '') +
    '</small>' +
    (fresh.length
      ? '<div>新获荣誉　' +
        fresh
          .map(
            (a) =>
              '<span>✦ ' +
              cast[a.seat] +
              ' · ' +
              a.title +
              (['dryPipe', 'steam'].includes(a.id) ? ' · ' + progress(a.id, book.totals) : '') +
              '</span>',
          )
          .join(' ') +
        '</div>'
      : '') +
    (persistent ? '' : '<small>本地存储不可用，仅本次有效</small>') +
    '</div>'
  )
}
function setup(net, training = false) {
  if (!net && !training) settings({ style, role, manual, adv, song: songs[index].id })

  online = net
  free = false
  practice = training
  screen(
    'setup',
    panel(
      training ? 'SOUND CHECK' : net ? 'DUET' : '演出节目单 · 合奏最佳',
      training ? '后台试音' : net ? '双人合奏' : local ? '同屏双人' : '单人排练',
      (training ? '' : net ? pick() : programme()) +
        (local
          ? '<div class="row">巴松' +
            btn('be', '基础 · 连奏', manual ? '' : 'on') +
            btn('bh', '进阶 · 吐音', manual ? 'on' : '') +
            '</div><p>' +
            bassKeys() +
            ' 音区　按住 ' +
            name(3) +
            ' 或 ' +
            name(4) +
            ' 低头' +
            (manual ? '<br>◆ 起音时再按一次音区键' : '') +
            '</p>' +
            '<div class="row">长号' +
            btn('easy', '基础 · 四区', adv ? '' : 'on') +
            btn('hard', '进阶 · 七把位', adv ? 'on' : '') +
            '</div><p>' +
            windKeys() +
            ' 收伸滑管　按住 ' +
            name(7) +
            ' 排水</p>'
          : choose() +
            levels() +
            (role && !net
              ? '<div class="row">长号搭档' +
                ['正经', '调皮', '恶霸']
                  .map((v, i) => btn('bot' + i, v, style === i ? 'on' : ''))
                  .join('') +
                '</div>'
              : '') +
            '<p>' +
            (role
              ? '◇ 可选远把　▼ 滑管逼近　＝ 停管'
              : windKeys() + ' 换把　警戒前按住 ' + name(7) + ' 排水') +
            '</p>') +
        (!net && !training ? btn('free', '自由排练 · 不记成绩') + ' ' : '') +
        btn('start', net ? '创建房间' : training ? '开始试音' : '上台演奏', 'hot') +
        (net
          ? '<div class="row"><input placeholder="六位房间码" maxlength="6" inputmode="numeric" id="code">' +
            btn('join', '加入') +
            '</div>'
          : ''),
    ),
  )
  function update() {
    setup(net, training)
  }
  songs.forEach((_, i) =>
    on('song' + i, () => {
      index = i
      update()
    }),
  )
  on('t', () => {
    role = 0
    update()
  })
  on('b', () => {
    role = 1
    update()
  })
  for (let i = 0; i < 3; i++)
    on('bot' + i, () => {
      style = i
      update()
    })
  on('be', () => {
    manual = false
    update()
  })
  on('bh', () => {
    manual = true
    update()
  })
  on('easy', () => {
    if (!local && role) manual = false
    else adv = false
    update()
  })
  on('hard', () => {
    if (!local && role) manual = true
    else adv = true
    update()
  })
  for (const [id, n] of [
    ['prev', -1],
    ['next', 1],
  ])
    on(id, () => {
      index = (index + Number(n) + songs.length) % songs.length
      update()
    })
  on('free', () =>
    ready(() => {
      free = true
      begin()
    }),
  )
  on('start', () =>
    net
      ? connect('')
      : ready(() => {
          free = false
          begin()
        }),
  )
  on('join', () => {
    const code = /** @type {HTMLInputElement} */ ($('code')).value.trim()
    if (/^\d{6}$/.test(code)) connect(code)
    else message('请输入六位房间码')
  })
}
async function ready(f) {
  if (loading) return
  loading = true
  message('乐手调音中…')
  const current = mode
  try {
    await unlock()
    messageOff()
    if (current === mode) f()
  } catch (e) {
    console.error(e)
    message('音源加载失败，请检查网络后重试')
  } finally {
    loading = false
  }
}
function send(data) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(data))
}
function connect(code) {
  if (ws) return
  offset = 0
  best = Infinity
  const socket = (ws = new WebSocket(
    (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host,
  ))
  message('正在连接音乐厅…')
  socket.onopen = () => {
    messageOff()
    for (let i = 0; i < 5; i++)
      setTimeout(() => {
        if (ws === socket) send({ ping: clock() })
      }, i * 160)
    send(code ? { join: code } : { create: true, role, song: index })
    if (!code) send(role ? { manual } : { adv })
  }
  socket.onclose = () => {
    home()
    message('连接已中断，请重新创建或加入房间')
  }
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.error) {
      socket.onclose = null
      socket.close()
      ws = null
      message(m.error)
      return
    }
    if (m.pong != null) {
      const rtt = clock() - m.pong
      if (rtt < best) {
        best = rtt
        offset = m.at - m.pong - rtt / 2
      }
    } else if (m.code) {
      room = m
      if (mode === 'bow' || mode === 'result') return
      role = m.you
      adv = m.adv
      manual = m.manual
      index = m.song
      lobby()
    } else if (m.start != null) {
      index = m.song
      adv = m.adv
      manual = m.manual
      begin(m.start - offset + 65)
    } else if (m.state) queue.push(m.state)
    else if (m.stop) {
      silence()
      message(m.stop)
    }
  }
}
function lobby() {
  const locked = room.ready.some(Boolean)
  const me = room.ready[role],
    other = room.ready[1 - role]
  screen(
    'lobby',
    panel(
      'ROOM',
      '双人合奏',
      '<p>将房间码告诉搭档</p><div class="code">' +
        room.code +
        '</div>' +
        pick() +
        '<div class="row">我的席位 · ' +
        (role ? '巴松' : '长号') +
        btn('swap', '换席', '', locked) +
        '</div>' +
        levels() +
        '<p>' +
        (room.full ? (other ? '搭档已就位' : '搭档正在调音') : '等待搭档加入…') +
        '</p>' +
        btn('ready', me ? '取消准备' : '准备演出', 'hot', !room.full),
    ),
  )
  for (const key of ['next', 'prev']) $(key).toggleAttribute('disabled', locked)
  for (const key of ['easy', 'hard']) $(key).toggleAttribute('disabled', me)
  on('ready', () => (me ? send({ ready: false }) : ready(() => send({ ready: true }))))
  on('swap', () => send({ swap: true }))
  on('easy', () => send(role ? { manual: false } : { adv: false }))
  on('hard', () => send(role ? { manual: true } : { adv: true }))
  for (const [id, n] of [
    ['prev', -1],
    ['next', 1],
  ])
    on(id, () => {
      if (!locked) send({ song: (index + Number(n) + songs.length) % songs.length })
    })
}
function begin(at = clock() + 150) {
  start = at
  authoritative = 0
  remoteChoice = 0
  paused = 0
  queue = []
  music = practice ? lesson : songs[index]
  review = null
  s = initial(adv && (online || local || !role), 4, manual && (local || online || !!role))
  if (!practice && !online) opening(s, music)
  bots = online || local ? [] : [player(1 - role, style)]
  silence()
  messageOff()
  showPlay()
}
function showPlay() {
  const score = (id, r) =>
    '<canvas class="score ' + (r ? 'bass' : 'horn') + '" id="' + id + '"></canvas>'
  screen(
    'play',
    '<div id="progress"></div><div id="band"><div class="hint" id="hint"></div><div id="count"></div><div id="warning"></div><div id="scoreline"></div></div>' +
      score('roll', local ? 1 : role) +
      (local ? score('second', 0) : ''),
    music.title +
      (free ? '　·　自由排练' : '') +
      '　·　' +
      (local ? '同屏双人' : role ? '巴松' : '长号') +
      '　♩' +
      music.bpm,
    online ? '退出演出' : 'Ⅱ 暂停',
  )
}
function pause() {
  if (mode !== 'play' || online) return
  paused = clock()
  silence()
  pausedMenu()
}
function pausedMenu() {
  screen(
    'pause',
    panel(
      'INTERMISSION',
      '幕间休息',
      '<p>乐谱已暂停</p>' + btn('resume', '继续演奏', 'hot') + ' ' + btn('leave', '离场'),
    ),
  )
  on('resume', () =>
    ready(() => {
      start += clock() - paused
      paused = 0
      showPlay()
    }),
  )
  on('leave', home)
}
function action(k, r = role) {
  if (online) send({ key: k })
  else input(s, r, k)
}
let remoteChoice = 0
function arrow() {
  const current = online ? remoteChoice : s.keys[0]
  remoteChoice = clamp(current + hold, 0, adv ? 6 : 3)
  action(remoteChoice, 0)
}
function back() {
  if (mode === 'bow') {
    silence()
    result()
    return
  }
  if (mode === 'controls') {
    return returnMenu()
  }
  if (mode === 'play') {
    if (online) send({ quit: true })
    else pause()
  } else if (mode === 'pause') $('resume').click()
  else home()
}
on('back', back)
const vol = /** @type {HTMLInputElement} */ ($('vol'))
const fx = /** @type {HTMLInputElement} */ ($('fx'))
fx.oninput = () => {
  fxVolume(+fx.value / 100)
  settings({ fx: +fx.value })
}
vol.oninput = () => {
  volume(+vol.value / 100)
  settings({ vol: +vol.value })
  $('sound').textContent = +vol.value ? '♫' : '×'
}
for (const fader of [vol, fx]) {
  if (Number.isFinite(preferences[fader.id])) {
    fader.value = preferences[fader.id]
    fader.dispatchEvent(new Event('input'))
  }
}
on('sound', () => {
  vol.value = +vol.value ? '0' : '68'
  vol.dispatchEvent(new Event('input'))
})
on('full', () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen(),
)
let returnMenu = home
function controls() {
  binding = -1
  screen(
    'controls',
    panel(
      'KEY CHECK',
      '键位检测',
      '<p>同时按键，确认每个键都会亮起。点击键帽可改键。</p>' +
        actions.map((v, i) => '<label>' + v + btn('bind' + i, name(i)) + '</label>').join('') +
        '<p id="probe">试试同时按 ' +
        name(0) +
        ' + ' +
        name(3) +
        ' + ' +
        name(6) +
        '</p>' +
        btn('defaults', '恢复默认') +
        ' ' +
        btn('ok', '完成', 'hot'),
      'bindings',
    ),
  )
  actions.forEach((_, i) =>
    on('bind' + i, () => {
      binding = i
      $('probe').textContent = '为「' + actions[i] + '」按新键，Esc 取消'
    }),
  )
  on('defaults', () => {
    reset()
    controls()
  })
  on('ok', () => returnMenu())
}
on('gear', () => {
  if (!['home', 'setup', 'pause'].includes(mode)) return
  const net = online,
    training = practice
  returnMenu = mode === 'home' ? home : mode === 'pause' ? pausedMenu : () => setup(net, training)
  controls()
})
function probe() {
  actions.forEach((_, i) => $('bind' + i).classList.toggle('on', pressed.has(keys[i])))
  $('probe').textContent = [...pressed].map(keyName).join(' + ') || '按键检测中'
}
function clearKeys() {
  if (mode === 'play' && (local || !role) && pressed.has(keys[7])) action(drainUp, 0)
  if (mode === 'play' && (local || role) && (pressed.has(keys[3]) || pressed.has(keys[4])))
    action(duckUp, 1)
  pressed.clear()
  hold = 0
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (mode === 'guide' && ['ArrowRight', 'ArrowLeft'].includes(e.code)) {
    e.preventDefault()
    if (!e.repeat) guide(clamp(leaf + (e.code === 'ArrowRight' ? 1 : -1), 0, pageCount - 1))
    return
  }
  if (e.code === 'Escape' && !e.repeat) {
    e.preventDefault()
    if (mode === 'controls' && binding >= 0) controls()
    else back()
    return
  }
  if (
    mode === 'setup' &&
    !online &&
    !practice &&
    ['ArrowUp', 'ArrowDown'].includes(e.code) &&
    !(e.target instanceof HTMLInputElement)
  ) {
    e.preventDefault()
    const next = (index + (e.code === 'ArrowDown' ? 1 : -1) + songs.length) % songs.length
    $('song' + next).click()
    $('song' + next).focus()
    return
  }
  if (mode === 'controls') {
    if (e.code === 'Tab') return
    e.preventDefault()
    if (e.repeat) return
    if (binding >= 0) {
      const error = assign(binding, e.code)
      if (error) $('probe').textContent = error
      else controls()
    } else {
      pressed.add(e.code)
      probe()
    }
    return
  }
  const k = keys.indexOf(e.code)
  if (mode !== 'play' || k < 0) return
  e.preventDefault()
  if (e.repeat || pressed.has(e.code)) return
  pressed.add(e.code)
  if (k < 5 && (role || local)) action(k < 3 ? k : duckDown, 1)
  if (k >= 5 && (!role || local)) {
    if (k === 7) action(drainKey, 0)
    else {
      hold = k === 5 ? -1 : 1
      repeat = clock() + 245
      arrow()
    }
  }
})
window.addEventListener('keyup', (e) => {
  if (!pressed.delete(e.code)) return
  if (mode === 'controls') {
    probe()
    return
  }
  if (mode !== 'play') return
  e.preventDefault()
  const i = keys.indexOf(e.code)
  if ((i === 3 || i === 4) && (local || role) && !pressed.has(keys[3]) && !pressed.has(keys[4]))
    action(duckUp, 1)
  if (i === 7 && (local || !role)) action(drainUp, 0)
  if (i === 5 || i === 6) {
    hold = pressed.has(keys[5]) ? -1 : pressed.has(keys[6]) ? 1 : 0
    repeat = clock() + 100
  }
})
window.addEventListener('blur', () => {
  clearKeys()
  if (mode === 'controls') probe()
  pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearKeys()
    pause()
  }
})
window.addEventListener('focus', () => {
  if (mode === 'play' && online) unlock().catch(() => message('请点击页面恢复声音'))
})
function update() {
  if (mode !== 'play') return
  const t = clock()
  while (hold && t >= repeat) {
    arrow()
    repeat += 110
    if (t - repeat > 800) repeat = t + 110
  }
  const tick = ((t - start) * hz) / 1000
  if (online) {
    while (queue.length && (queue[0].tick <= tick + 1 || queue.length > 9)) {
      s = queue.shift()
      authoritative = s.tick
    }
    // Advance the shared score against local time between samples. Never predict
    // a new collision, dodge or final bar ahead of the server.
    if (authoritative && !s.done && s.tick < tick && s.tick < authoritative + hz * 0.18) {
      const predicted = structuredClone(s)
      while (predicted.tick < tick && predicted.tick < authoritative + hz * 0.18 && !predicted.done)
        step(predicted, music)
      if (!predicted.done && predicted.hit === s.hit && predicted.avoid === s.avoid) s = predicted
    }
  } else
    while (s.tick <= tick && !s.done) {
      bots.forEach((bot) => bot(s, music))
      step(s, music)
    }
  perform(s, music, local || !!role)
  if (s.done) {
    if (!free && !practice && !online) review = finish(keyFor(music), s, music, local, role)
    silence()
    applause(ensemble(s))
    bowAt = t
    lastCue = ''
    screen('bow', '<div id="salute"></div>', music.title + '　·　谢幕', '跳过谢幕 · Esc')
  }
}
setInterval(update, 12)
function result() {
  const pct = (r) => (accuracy(s, r) * 100).toFixed(1) + '%'
  const avg = ensemble(s)
  const rank = grade(avg)
  const relation = {
    friends: s.hit ? '握手言和' : '相敬如宾',
    snub: '拒绝握手',
    fight: '大打出手',
  }[curtain(s)]
  const remark =
    avg < 0.62
      ? '指挥请求将这首曲子列为禁曲。'
      : avg < 0.8
        ? '谱子上没有标注自由发挥。'
        : s.hit >= 2
          ? '音乐上配合默契，其他方面建议重新排座。'
          : s.perfect
            ? '休止符战神，哨片比开场时更干净。'
            : '掌声献给两位，滑管请小心收好。'
  const row = (a, b) => '<div class="row">' + a + '<strong>' + b + '</strong></div>'
  screen(
    'result',
    panel(
      'FINALE',
      music.title,
      row('合奏评价', rank + '　' + (avg * 100).toFixed(1) + '%') +
        '长号 ' +
        pct(0) +
        '　·　巴松 ' +
        pct(1) +
        '<p>错音 ' +
        (s.bad[0] + s.bad[1]).toFixed(1) +
        ' 秒　·　断音 ' +
        (s.cut[0] + s.cut[1]).toFixed(1) +
        ' 秒</p>' +
        (waterPenalty(s) > 0.0005
          ? '<small>积水影响音色 · 合奏 −' + (100 * waterPenalty(s)).toFixed(1) + ' 分</small>'
          : '') +
        row('同事关系', relation) +
        `<div class="tactics"><div>长号攻击 <b>${s.attacks}</b>　得手 <b>${s.hit}</b></div><div>巴松闪避 <b>${s.dips}</b>　成功躲避 <b>${s.avoid}</b></div></div>
        <small>无损攻击 ${s.safe} · 无损闪避 ${s.perfect}（自身无错音或断音）</small><p>遇袭损失 ` +
        s.loss.toFixed(1) +
        ' 秒　·　最高红温 ' +
        Math.round(s.peak * 100) +
        '%</p><small>排水 ' +
        s.onstageDrains +
        '　鸡蛋 ' +
        s.egg +
        '　抬头擦碰 ' +
        s.bumps +
        '</small><p>' +
        remark +
        '</p>' +
        btn('again', online ? '返回房间' : practice ? '正式排练' : '再来一遍', 'hot') +
        ' ' +
        (!online && !practice ? btn('change', '换曲') + ' ' : '') +
        btn('end', '离场') +
        '<details class="feedback"><summary>排练笔记' +
        (free ? ' · 本次不记成绩' : '') +
        '</summary>' +
        (local ? [1, 0] : [role])
          .map((r) => '<p>' + (r ? '巴松' : '长号') + '　' + noteFor(s, r) + '</p>')
          .join('') +
        '</details>' +
        highlights(),
      'result',
    ),
  )
  on('again', () => {
    if (online) {
      role = room.you
      adv = room.adv
      manual = room.manual
      index = room.song
      lobby()
    } else if (practice) setup(false)
    else ready(() => begin())
  })
  on('change', () => setup(false))
  on('end', home)
}
function hint() {
  if (s.breath && s.beat < -0.6) return '指挥：「跟我一起呼吸」'
  if (batonTime(s) >= 0 && batonTime(s) < 1.6 && !s.flooded && !s.eta) return '指挥：我的棒？！'
  if (!role || local) {
    if (s.flooded)
      return s.drain ? '继续排水，降到 64% 即可松开' : '积水过多，按住 ' + name(7) + ' 排水'
    if (s.restored) return s.drain ? '通了！松开继续吹' : '已恢复发音'
    if (!s.drain && wetness(s)) return '咕噜！趁换气按住 ' + name(7) + ' 排水'
  }
  if ((role || local) && !s.eta) {
    if (s.evaded) return clearToRise(s) ? '✓ 闪避成功 · 可以抬头' : '✓ 闪避成功 · 保持低头'
    if (s.allClear && clearToRise(s)) return '滑管已撤 · 可以抬头'
    if (blocked(s) && s.held) return '滑管停住了 · 可以抬头侧身'
  }
  if (s.drain)
    return role && !local
      ? '长号正在排水'
      : s.water > 0
        ? '排水中 · 松开继续演奏'
        : '水已排空 · 松开继续演奏'
  if (s.bump) return '哎，管子还在！'
  if (s.dizzy) return '巴松手眼冒金星！'
  if (local && s.beat < 1 && !s.manual) return '横线是现在 · 同一排任选一轨'
  if ((local || role) && s.manual && (s.waiting || s.beat < 0))
    return '◆ 按对应的 ' + bassKeys() + ' 吐音'
  if (practice)
    return role
      ? s.beat < 3
        ? name(1) + ' 中音区　保持连吹，试试 ' + name(0) + ' 听低八度'
        : s.beat < 6
          ? '按 ' + name(0) + ' 切到低音区'
          : s.beat < 8
            ? '按 ' + name(2) + ' 切到高音区'
            : s.beat < 10
              ? '休止了！按住 ' + name(3) + ' 低头，提前松开'
              : '松开后保持 ' + name(2) + ' 继续吹奏'
      : s.beat < 2
        ? 'F3 可用一把或六把，按 ' + name(6) + ' 试试远端橙色轨'
        : s.beat < 4
          ? 'E3 可用二把或七把，收管也需要时间'
          : s.beat < 8
            ? name(5) + ' 收管　让金点对准音条，观察实际把位'
            : '试着从休止开始伸管，让 F3 落在六把'
  if (local && s.beat < 5) return '◇ 可能　▼ 逼近　! 现在躲　＝ 停管'
  if (s.beat < 2)
    return role
      ? bassKeys() + ' 低中高 · 保持即可连续吹奏'
      : windKeys() + ' 收伸 · 同排音条任选一条'
  if (s.shock > 0.08) return '哎哟！'
  if (s.duck > 0) return '涮哨片…'
  if (s.crowd > 0.49) return '观众开始翻找菜篮子了…'
  if ((!role || local) && s.water > 0.24 && s.notes[0] >= 0 && !music.parts[0][s.notes[0]].m)
    return '趁休止按住 ' + name(7) + ' 排水'

  if (s.anger > 0.47) return '指挥正在盯着你们'
  if (s.heat > 0.68) return '巴松手请求调座'
  if (s.beat < 7)
    return role ? '◇ 可能　▼ 逼近　! 现在躲　＝ 停管' : '橙色远把位能碰到前排，小心来不及收管'
  return ''
}
function frame() {
  const now = clock()
  if (mode === 'bow') {
    const elapsed = (now - bowAt) / 1000
    const { seat, solo, duet, grand, laughing, ending, duration } = finale(s, elapsed)
    if (elapsed >= duration) result()
    else {
      const laugh = seat === 0 && laughing && solo > 0.65
      const caption = duet
        ? {
            fight: '指挥：两位！先把乐器放好！',
            snub: '巴松：这只手，刚才伸得够远了。',
            friends: '握手言和　·　下场还坐一起',
          }[ending]
        : laugh
          ? '全场哄笑　·　掌声送给加害者'
          : seat >= 0
            ? cast[seat] +
              '　' +
              percent(accuracy(s, seat)) +
              (grand ? '　✦ 掌声雷动' : '　起立致谢')
            : '全曲终　·　向观众致意'
      if ($('salute').textContent !== caption) $('salute').textContent = caption
      const cue = laugh ? 'laugh' : seat >= 0 ? 'seat' + seat : duet > 0.88 ? ending : ''
      if (cue && cue !== lastCue) {
        lastCue = cue
        if (cue.startsWith('seat')) applause(grand ? 1 : 0.74)
        else stageSound(cue)
      }
    }
  }
  draw(s, mode, now * 0.001, mode === 'bow' ? (now - bowAt) * 0.001 : 0)
  if (mode === 'play') {
    roll($('roll'), s, music, local ? 1 : role)
    if (local) roll($('second'), s, music, 0)
    const danger = (local || role) && threat(s)
    const counters = '<span>躲开 ' + s.avoid + '</span><b>✦</b><i>得手 ' + s.hit + '</i>'
    if ($('scoreline').innerHTML !== counters) $('scoreline').innerHTML = counters
    $('warning').classList.toggle('active', !!danger)
    $('warning').classList.toggle('early', !!danger && !dodgeNow(s))
    $('warning').textContent = !danger
      ? ''
      : s.held
        ? '保持低头'
        : dodgeNow(s)
          ? '现在闪避 · 按住 ' + name(3)
          : '▼  滑管逼近'

    $('progress').style.width = 100 * clamp(s.beat / music.beats) + '%'
    const str = hint()
    $('hint').textContent = str
    $('hint').style.display = str ? 'block' : 'none'
    const count = s.beat < 0 ? '<span class="cue">' + Math.ceil(-s.beat) + '</span>' : ''
    if ($('count').innerHTML !== count) $('count').innerHTML = count
  }
  requestAnimationFrame(frame)
}
home()
frame()
