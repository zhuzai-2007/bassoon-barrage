import {
  initial,
  step,
  input,
  player,
  hz,
  accuracy,
  clamp,
  threat,
  duckDown,
  duckUp,
  drainKey,
  curtain,
} from './game.js'
import { keys, name, keyName, actions, assign, reset, bassKeys, windKeys } from './controls.js'
import { songs, lesson } from './score.js'
import { unlock, perform, silence, volume, fxVolume, applause } from './audio.js'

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
  practice = false,
  hold = 0,
  repeat = 0,
  flash,
  loading = false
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
  practice = false
  s = initial()
  messageOff()
  screen(
    'home',
    '<div class="logo"><h1>巴松生存指南</h1><div class="en">BASSOON BARRAGE</div></div><nav>' +
      btn('solo', '单人排练', 'hot') +
      btn('local', '同屏双人') +
      (document.documentElement.hasAttribute('data-static') || typeof offlineStage !== 'undefined'
        ? ''
        : btn('duo', '在线房间', 'link room')) +
      btn('lesson', '♪　第一次来？后台试音', 'link') +
      '</nav>',
  )
  on('local', () => {
    local = true
    setup(false)
  })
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
function setup(net, training = false) {
  online = net
  practice = training
  screen(
    'setup',
    panel(
      training ? 'SOUND CHECK' : net ? 'DUET' : 'REHEARSAL',
      training ? '后台试音' : net ? '双人合奏' : local ? '同屏双人' : '单人排练',
      (training ? '' : pick()) +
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
            ' 收伸滑管　' +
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
              ? '橙线预告远把位，亮红时滑管正在靠近'
              : windKeys() + ' 换把　橙轨能碰到前排　' + name(7) + ' 排水') +
            '</p>') +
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
  on('start', () => (net ? connect('') : ready(() => begin())))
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
  s = initial(adv, 4, manual && (local || online || !!role))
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
    music.title + '　·　' + (local ? '同屏双人' : role ? '巴松' : '长号') + '　♩' + music.bpm,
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
fx.oninput = () => fxVolume(+fx.value / 100)
vol.oninput = () => {
  volume(+vol.value / 100)
  $('sound').textContent = +vol.value ? '♫' : '×'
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
  if (mode === 'play' && (local || role) && (pressed.has(keys[3]) || pressed.has(keys[4])))
    action(duckUp, 1)
  pressed.clear()
  hold = 0
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code === 'Escape' && !e.repeat) {
    e.preventDefault()
    if (mode === 'controls' && binding >= 0) controls()
    else back()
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
  perform(s, music)
  if (s.done) {
    silence()
    applause((accuracy(s, 0) + accuracy(s, 1)) / 2)
    bowAt = t
    screen(
      'bow',
      '',
      music.title +
        '　·　' +
        { friends: '握手谢幕', snub: '拒绝握手', weary: '总算吹完了', formal: '谢幕' }[curtain(s)],
      '离场',
    )
  }
}
setInterval(update, 12)
function result() {
  const pct = (r) => (accuracy(s, r) * 100).toFixed(1) + '%'
  const avg = (accuracy(s, 0) + accuracy(s, 1)) / 2
  const rank = avg > 0.94 ? 'S' : avg > 0.84 ? 'A' : avg > 0.72 ? 'B' : avg > 0.56 ? 'C' : 'D'
  const relation =
    s.hit >= 4
      ? '濒临决裂'
      : s.hit >= 2
        ? '申请换座'
        : s.hit
          ? '心有芥蒂'
          : s.avoid
            ? '有惊无险'
            : '相敬如宾'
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
        row('同事关系', relation) +
        '击中 ' +
        s.hit +
        '（无损 ' +
        s.safe +
        '）　闪避 ' +
        s.avoid +
        '（无损 ' +
        s.perfect +
        '）<p>遇袭损失 ' +
        s.loss.toFixed(1) +
        ' 秒　·　最高红温 ' +
        Math.round(s.peak * 100) +
        '%</p><p>' +
        remark +
        '</p>' +
        btn('again', online ? '返回房间' : practice ? '正式排练' : '再来一遍', 'hot') +
        ' ' +
        btn('end', '离场'),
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
  on('end', home)
}
function hint() {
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
  if (local && s.beat < 5) return '橙线预告机会 · 红光提示滑管逼近'
  if (s.beat < 2)
    return role
      ? bassKeys() + ' 低中高 · 保持即可连续吹奏'
      : windKeys() + ' 收伸 · 同排音条任选一条'
  if (s.shock > 0.08) return '哎哟！'
  if (s.duck > 0) return '涮哨片…'
  if (s.crowd > 0.49) return '观众开始翻找菜篮子了…'
  if (s.anger > 0.47) return '指挥正在盯着你们'
  if (s.heat > 0.68) return '巴松手请求调座'
  if (s.beat < 7)
    return role ? '橙线预告机会 · 红光提示滑管逼近' : '橙色远把位能碰到前排，小心来不及收管'
  return ''
}
function frame() {
  const now = clock()
  if (mode === 'bow' && now - bowAt > 3450) result()
  draw(s, mode, now * 0.001, mode === 'bow' ? (now - bowAt) * 0.001 : 0)
  if (mode === 'play') {
    roll($('roll'), s, music, local ? 1 : role)
    if (local) roll($('second'), s, music, 0)
    const danger = (local || role) && threat(s)
    const counters = '<span>闪避 ' + s.avoid + '</span><b>✦</b><i>击中 ' + s.hit + '</i>'
    if ($('scoreline').innerHTML !== counters) $('scoreline').innerHTML = counters
    $('warning').classList.toggle('active', !!danger)
    $('warning').textContent = danger ? '❯❯　' + (s.held ? '保持低头' : '按住 ' + name(3)) : ''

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
