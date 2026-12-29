import { closingTheme, sendLights } from './return.js'
import { exchange } from './exchange.js'
import { incidentRecorder, incidentViewer } from './replay.js'
import { booklet } from './programme.js'
import { restoreSigns } from './dedications.js'
import { atLift } from './gallery.js'
import { showPart, excerpt } from './part.js'
import { embark, pierHint } from './voyage.js'
import { seatPanel, moveSeat } from './house.js'
import { startTour, nearbyPlayer } from './tuning.js'
import { tuner } from './tuner.js'
import { changePlan, editDesks } from './desks.js'
import { dynamics } from './technique.js'
import { soundscape } from './soundscape.js'
import { hosts, nearby, restoreTickets, talk } from './requests.js'
import { auditions, byVoice } from './seating.js'
import { drawMap } from './map.js'
import { atBench, restore, reeds } from './reeds.js'
import { solo, dt, theatre, step, interact, blocked, atStool, stool } from './world.js'
import {
  nocturne,
  trialNote,
  groups,
  keyPitch,
  keyName,
  label,
  choose,
  repertoire,
  rehearsal,
} from './music.js'
import { sampler, mix } from './audio.js'
const $ = (id) => document.getElementById(id),
  canvas = /** @type {HTMLCanvasElement} */ ($('stage')),
  world = theatre(),
  keys = new Set(),
  held = []
const controlsFor = (i) => world.woodKeys[i] || world.valves[i]
let auditionOffset = 0
let ctx,
  audio,
  room,
  run,
  worker,
  paused = false,
  busy = false,
  yaw = 0.49,
  elevation = 0.38,
  zoom = 7.3,
  drag,
  last = 0,
  acc = 0,
  attack = 0,
  stepSeat = false,
  shot = 0,
  breath = false,
  dynamic = 1,
  frame = 0

const options = /** @type {HTMLSelectElement} */ ($('programme'))
const section = /** @type {HTMLSelectElement} */ ($('section'))
repertoire.forEach((s, i) => options.add(new Option(s.title + ' · ' + s.bpm + ' BPM', String(i))))
for (const [voice, { name }] of auditions) section.add(new Option(name, String(voice)))
for (const el of [options, section]) el.onchange = () => canvas.focus()
function clear(keepTail = false) {
  stepSeat = false
  keys.clear()
  held.length = 0
  room?.quiet()
  audio?.silence(keepTail)
}
const parts = /** @type {HTMLDialogElement} */ ($('parts'))
const tideIndex = repertoire.findIndex((s) => s.band)
const themeSlot = 'bb.theatre.nocturne.v1'
const personalIndex = repertoire.length
function programmeTheme(notes, select) {
  const score = nocturne(notes)
  if (!score) return
  repertoire[personalIndex] = score
  const entry = new Option(score.title + ' · ' + score.bpm + ' BPM', String(personalIndex))
  options.options[personalIndex] = entry
  if (select) options.selectedIndex = personalIndex
}
try {
  programmeTheme(JSON.parse(localStorage.getItem(themeSlot)), false)
} catch {}
const editor = editDesks(parts, repertoire[tideIndex], () => {
  if (options.selectedIndex !== personalIndex) options.selectedIndex = tideIndex
})
parts.onclose = () => {
  clear()
  canvas.focus()
}
$('lineup').onclick = () => {
  if (!audio || paused || world.voyage || world.tuning) return
  if (run) {
    changePlan(run)
    canvas.focus()
    return
  }
  clear()
  const title = options.selectedIndex === personalIndex ? '七盏航灯' : '潮线'
  $('partsTitle').textContent = title + ' · 分排'
  $('confirmDesks').textContent = '应用并选《' + title + '》'
  editor.open()
}
const request = /** @type {HTMLDialogElement} */ ($('request'))
const signatureSlot = 'bb.theatre.programmes.v1'
try {
  restoreSigns(world, localStorage.getItem(signatureSlot))
} catch {}
let savedSigns = world.signatures
const ticketSlot = 'bb.theatre.tickets.v1'
try {
  world.tickets = restoreTickets(localStorage.getItem(ticketSlot))
} catch {}
let saved = JSON.stringify(world.tickets)
function saveTickets() {
  const current = JSON.stringify(world.tickets)
  if (saved === current) return
  saved = current
  try {
    localStorage.setItem(ticketSlot, current)
  } catch {
    world.message = '本次有效 · 浏览器未开放本地保存'
    world.until = world.time + 4
  }
}
function showRequest(h) {
  clear()
  switchView(0)
  const state = world.tickets[h.id]
  $('who').textContent = h.person
  $('story').textContent = state === 'claimed' || state === 'ready' ? h.done : h.ask
  $('title').textContent = h.title
  $('task').textContent =
    state === 'claimed' ? '已收藏 · ' + h.stamp : state === 'ready' ? '领取 · ' + h.stamp : h.goal
  $('accept').hidden = state === 'claimed' || state === 'accepted'
  $('accept').textContent = state === 'ready' ? '盖章' : '接下委托'
  request.showModal()
}
$('accept').onclick = () => {
  talk(world)
  saveTickets()
  request.close()
}
$('leave').onclick = () => request.close()
request.onclose = () => {
  clear()
  canvas.focus()
}
function facing() {
  if (world.tuning?.still > 0.22 && !world.tuning.manual && !shot) {
    const s = nearbyPlayer(world)
    return Math.atan2(world.z - s.z, s.x - world.x) - 0.21
  }
  const t = Math.max(0, Math.min(1, (world.z - 11) / 5))
  if (world.gallery && world.lookout) return (world.gallery * Math.PI) / 2
  if (world.elevator || world.gallery) return Math.PI
  return yaw + (Math.PI - 0.49) * t * t * (3 - 2 * t)
}
const bench = /** @type {HTMLDialogElement} */ ($('bench'))
const trim = /** @type {HTMLInputElement} */ ($('trim'))
const slot = 'bb.theatre.reed.v1'
let equipped = restore(null),
  trial
try {
  equipped = restore(localStorage.getItem(slot))
} catch {}
const signed = (n) => (n > 0 ? '+' : '') + n + ' 音分'
function setTrim() {
  trial.trim = trim.valueAsNumber
  $('offset').textContent = signed(trial.trim)
}
trim.oninput = setTrim
const buttons = reeds.map((reed, index) => {
  const b = document.createElement('button')
  b.textContent = reed.name
  b.style.setProperty('--thread', '#' + reed.thread.toString(16).padStart(6, '0'))
  b.onclick = () => selectReed(index, 0)
  $('rack').append(b)
  return b
})
function selectReed(index, value) {
  clear()
  trial = { index }
  trim.value = String(value)
  setTrim()
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(index === i)))
  $('character').textContent = reeds[index].note
}
function closeBench(save) {
  clear()
  if (save) {
    equipped = trial
    try {
      localStorage.setItem(slot, JSON.stringify(equipped))
    } catch {
      world.message = '本次有效 · 浏览器未开放本地保存'
      world.until = world.time + 4
    }
  }
  benchFrame = ''
  trial = null
  bench.close()
  canvas.focus()
}
$('equip').onclick = () => closeBench(true)
$('discard').onclick = () => closeBench(false)
bench.oncancel = (e) => {
  e.preventDefault()
  closeBench(false)
}
const film = incidentRecorder()
const viewer = incidentViewer(() => {
  viewer.hide()
  clear()
  paused = false
  last = ctx.currentTime
  acc = 0
  canvas.focus()
})
$('watchHit').onclick = () => {
  if (!audio || paused || !film.last || document.querySelector('dialog[open]')) return
  clear()
  paused = true
  viewer.show(film.last)
}
const readBook = booklet(world, pause)
function pause() {
  if (!audio) return
  paused = !paused
  clear()
  last = ctx.currentTime
  acc = 0
  $('pause').textContent = paused ? '继续' : '暂停'
  readBook(paused, run, repertoire[+options.value])
  if (!paused) ctx.resume()
  else panel()
  canvas.focus()
}
$('pause').onclick = pause
window.onblur = () => {
  clear()
  if ((run || world.tuning || world.z > 16) && !paused) {
    if (request.open) request.close()
    pause()
  }
}
document.onvisibilitychange = () => {
  if (document.hidden && request.open) request.close()
  if (document.hidden && bench.open) closeBench(false)
  if (document.hidden && audio && !paused) pause()
}
const map = /** @type {HTMLCanvasElement} */ ($('map'))
$('listenOnly').onclick = () => {
  if (world.tuning && !paused) world.tuning.ear = !world.tuning.ear
  canvas.focus()
}
$('tourMap').onclick = () => $('guide').click()
$('guide').onclick = () => {
  map.hidden = !map.hidden
  $('guide').textContent = map.hidden ? '剧院平面图 · P' : '收起平面图 · P'
  canvas.focus()
}
$('tour').onclick = () => {
  if (!audio || run || paused || world.voyage || world.gallery || world.elevator) return
  clear()
  switchView(0)
  if (world.tuning) world.tuning = null
  else if (!startTour(world)) {
    world.message = '请先给热身的乐手让出一点位置。'
    world.until = world.time + 3
    return
  }
  world.until = 0
  $('review').hidden = true
  const active = !!world.tuning
  document.body.classList.toggle('onTour', active)
  $('tour').textContent = active ? '结束巡音 · 9' : '巡场校音 · 9'
  $('tour').setAttribute('aria-pressed', String(active))
  $('soundcheck').hidden = !active
  options.disabled = active
  $('rehearsal').toggleAttribute('disabled', active)
  if (!map.hidden) $('guide').click()
}
const views = ['跟随', '全景', '指挥', '打击乐', '观众席']
let selectedSeat = 76
function listenAt(i) {
  if (world.tuning || paused || !audio) return
  selectedSeat = i
  if (!map.hidden) $('guide').click()
  switchView(6)
}
const showSeat = seatPanel(world, listenAt)
$('scope').onclick = () => {
  if (!paused && shot === 6) world.scope = !world.scope
  canvas.focus()
}
$('drape').onclick = () => {
  if (!paused && shot === 6) world.absorb = !world.absorb
  canvas.focus()
}
$('listen').onclick = () => (shot === 6 ? switchView(0) : listenAt(selectedSeat))
function switchView(n) {
  if (n !== 6) world.scope = false
  world.listen = n === 6 ? selectedSeat : null
  $('seatPanel').hidden = n !== 6
  $('listen').textContent = n === 6 ? '回舞台 · 0' : '换座听 · 0'
  showSeat()
  document.body.classList.toggle('crowd', n === 4 || n === 5 || n === 6)
  shot = n
  $('shot').textContent = (n === 6 ? '座席' : n === 5 ? '巴松' : views[n]) + ' · O'
  canvas.focus()
}
$('detail').onclick = () => switchView(shot === 5 ? 0 : 5)
$('air').onclick = () => {
  if (run || paused) return
  breath = !breath
  canvas.focus()
}
$('level').onclick = () => {
  if (!paused) dynamic = (dynamic + 1) % 3
  canvas.focus()
}
$('shot').onclick = () => switchView(shot >= 5 ? 0 : (shot + 1) % views.length)
window.onkeydown = (e) => {
  if (!audio || e.target instanceof HTMLSelectElement || e.metaKey || e.altKey || e.ctrlKey) return
  if (viewer.opened) return
  if (request.open || parts.open || $('booklet').hasAttribute('open')) return
  const code = e.code
  if (bench.open) {
    const pitch = keyPitch(code, e.shiftKey)
    if (pitch && !e.repeat && !paused) held.push({ code, pitch, id: ++attack })
    return
  }
  if (code === 'Escape' && !e.repeat) {
    e.preventDefault()
    pause()
    return
  }
  if (paused || e.repeat) return
  if (code === 'Backquote' && film.last) return $('watchHit').click()
  if (code === 'Space') e.preventDefault()
  if (code === 'Digit0') return $('listen').click()
  if (shot === 6 && code.startsWith('Arrow')) {
    e.preventDefault()
    return listenAt(moveSeat(selectedSeat, code))
  }
  if (shot === 6 && /^(Key[FP])$/.test(code)) switchView(0)
  if (code === 'KeyI') auditionOffset = 0
  if (
    keys.has('KeyI') &&
    !run &&
    !world.tuning &&
    byVoice[+section.value].section !== 4 &&
    (code === 'ArrowUp' || code === 'ArrowDown')
  ) {
    e.preventDefault()
    auditionOffset = Math.max(
      byVoice[+section.value].name === 'bassTrombone' ? -1 : -5,
      Math.min(5, auditionOffset + (code === 'ArrowUp' ? 1 : -1)),
    )
    return
  }
  if (code === 'Digit9') return $('tour').click()
  if (code === 'Digit8') return $('lineup').click()
  if (code === 'KeyH') $('air').click()
  if (code === 'KeyY') $('level').click()
  if (code === 'KeyU') $('detail').click()
  if (code === 'KeyO') $('shot').click()
  if (shot && /^(Key[WASDE]|Arrow.*)$/.test(code)) switchView(0)
  if (code === 'KeyP' && run?.score.interactive) return $('readPart').click()
  if (code === 'KeyP' && !run) $('guide').click()
  if (code === 'KeyE' && world.gallery && !world.elevator) {
    world.lookout = !world.lookout
    return
  }
  if (code === 'KeyE' && !keys.size) stepSeat = true
  keys.add(code)
  if (world.tuning && code === 'KeyF') return
  if (world.tuning && code === 'KeyT') return $('listenOnly').click()
  if (code === 'KeyF' && !run && world.z > 29.35) {
    if (embark(world)) {
      switchView(0)
      $('review').hidden = true
      if (!map.hidden) $('guide').click()
    } else {
      world.message = pierHint(world)
      world.until = world.time + 3
    }
    return
  }
  if (code === 'KeyF' && !run && nearby(world)) return showRequest(nearby(world))
  if (code === 'KeyF' && atBench(world) && !run) {
    selectReed(equipped.index, equipped.trim)
    bench.showModal()
    return
  }
  if (code === 'KeyF') interact(world)
  if (code === 'KeyG' && run && !run.score.interactive) {
    const line = exchange(world, run)
    if (line) {
      world.message = line
      world.until = world.time + 4
      $('strip').dataset.page = ''
    }
    return
  }
  const cue = { KeyQ: 1, KeyR: 2, KeyT: 3, KeyG: 0 }[code]
  if (run?.score.interactive && cue !== undefined) choose(run, cue)
  const pitch = keyPitch(code, e.shiftKey)
  if (pitch) held.push({ code, pitch, id: ++attack })
}
window.onkeyup = (e) => {
  keys.delete(e.code)
  const i = held.findIndex((n) => n.code === e.code)
  if (i >= 0) held.splice(i, 1)
}
canvas.onpointerdown = (e) => {
  if (shot) switchView(0)
  if (world.tuning) world.tuning.manual = true
  drag = [e.clientX, e.clientY]
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (!drag) return
  yaw -= (e.clientX - drag[0]) * 0.006
  elevation = Math.max(0.12, Math.min(1.14, elevation + (e.clientY - drag[1]) * 0.005))
  drag = [e.clientX, e.clientY]
}
canvas.onpointerup = canvas.onpointercancel = () => (drag = null)
canvas.onwheel = (e) => {
  if (world.tuning) world.tuning.manual = true
  zoom = Math.max(3.8, Math.min(12, zoom + e.deltaY * 0.006))
}
const scorePage = /** @type {SVGSVGElement} */ (document.querySelector('#bassPart'))
let notation = false,
  retry
$('readPart').onclick = () => {
  notation = !notation
  canvas.focus()
}
$('retry').onclick = () => {
  if (!retry || run || world.tuning || world.voyage) return
  if (paused) pause()
  options.selectedIndex = repertoire.indexOf(retry.original)
  beginRehearsal(retry.score)
  run.nextPlan = retry.plan
  run.choice = retry.choice
}
let lastTheme = null
$('sendLights').onclick = () => {
  if (paused || run || world.tuning || world.voyage || !lastTheme) return
  clear(true)
  sendLights(world, lastTheme)
  switchView(4)
  $('review').hidden = true
  world.message = '老秦　「港口朝剧院亮了七盏灯。今晚，轮到剧院回答了。」'
  world.until = world.finale.start + 2
}
function finish() {
  lastTheme = closingTheme(run)
  $('sendLights').hidden = !lastTheme
  const { right, miss, wrong, over, bars, entries, score } = run
  const total = right + miss + wrong,
    most = bars.reduce((a, b, i) => (b > (bars[a] || 0) ? i : a), 0)
  if (!score.practice) {
    retry =
      score.interactive && bars[most]
        ? { score: excerpt(score, most), original: score, plan: run.nextPlan, choice: run.choice }
        : null
  }
  $('retry').hidden = !retry
  if (retry)
    $('retry').textContent =
      '慢练第 ' + (retry.score.first + 1) + '–' + (retry.score.first + 2) + ' 小节'
  $('report').textContent =
    (score.personal && !score.practice
      ? '航灯 ' + run.signals.toString(2).replaceAll('0', '').length + '/7 · '
      : '') +
    (score.practice ? '慢练 · ' : '') +
    (total ? '音高吻合 ' + Math.round((100 * right) / total) + '%' : '尚未进入分谱') +
    ' · 错音 ' +
    wrong.toFixed(1) +
    ' 秒 · 未响 ' +
    miss.toFixed(1) +
    ' 秒 · 休止多吹 ' +
    over.toFixed(1) +
    ' 秒' +
    (breath ? ' · 断气 ' + (world.breath.breaks - run.breaks) + ' 次' : '') +
    (score.interactive ? ' · 回应 ' + entries + ' 次' : '') +
    (score.band ? ' · 打击乐进入 ' + run.drumEntries + ' 次' : '') +
    (bars[most] && !score.interactive ? ' · 重练第 ' + (most + 1) + ' 小节' : '') +
    (world.signatures > run.startSigns
      ? ' · 收到 ' + (world.signatures - run.startSigns) + ' 张节目单'
      : '') +
    (score.coda && run.beat >= score.beats ? ' · 加演「后排的谢礼」' : '') +
    (run.duets
      ? ' · 换谱 ' +
        run.duets +
        ' 次 · 最佳 ' +
        Math.round(100 * run.bestDuet) +
        '%' +
        (run.partners ? ' · 收肘之约' : '')
      : '') +
    (world.elbows > run.startElbows
      ? ' · 右肘抢拍 ' + (world.elbows - run.startElbows) + ' 次'
      : '')
  $('salute').hidden = !!score.practice || run.beat < score.beats
  run = null
  options.disabled = section.disabled = false
  $('desk').hidden = true
  $('review').hidden = false
  $('rehearsal').textContent = '开始排练'
  clear(!$('salute').hidden)
}
$('salute').onclick = () => switchView(4)
$('dismiss').onclick = () => {
  $('review').hidden = true
  canvas.focus()
}
function pierConcert() {
  return !run && world.z > 29.35 && !world.voyage && options.selectedIndex === personalIndex
}
$('rehearsal').onclick = () => {
  if (world.tuning) return
  if (world.voyage) return
  if (paused) pause()
  if (run) {
    finish()
    return
  }
  beginRehearsal(repertoire[+options.value])
}
function beginRehearsal(score) {
  clear()
  if (pierConcert()) {
    Object.assign(world, {
      x: solo.x,
      y: 0,
      z: solo.z,
      yaw: 0,
      sit: true,
      home: true,
      stand: 0,
      walk: false,
      until: 0,
    })
    yaw = 0.49
    switchView(0)
    if (!map.hidden) $('guide').click()
  }
  run = rehearsal(score, editor.saved)
  scorePage.dataset.page = ''
  run.startSigns = world.signatures
  run.startElbows = world.elbows
  run.breaks = world.breath.breaks
  last = ctx.currentTime
  acc = 0
  options.disabled = section.disabled = true
  $('desk').hidden = false
  $('review').hidden = true
  $('rehearsal').textContent = '结束排练'
  $('help').textContent = run.score.band
    ? '8 切组　Q 木管　R 铜管　T 组内全体　G 收音　·　选 T，前一拍半吹准 0.8 秒带入打击乐'
    : (run.score.interactive
        ? 'Q 木管　R 铜管　T 全体　G 收音　·　第二拍过半前选择'
        : '长号与巴松二重奏') + '　·　⇧ 升八度　·　休止松键'
  $('strip').replaceChildren()
  $('strip').dataset.page = ''
  canvas.focus()
}
function panel() {
  $('watchHit').hidden = !film.last
  tuner(world)
  showSeat()
  $('tour').hidden = !!run || !!world.voyage || !!world.gallery || !!world.elevator
  $('rehearsal').toggleAttribute('disabled', !!world.voyage || !!world.tuning)
  if (!run) $('rehearsal').textContent = pierConcert() ? '回台演夜曲' : '开始排练'
  const air = world.breath
  $('lineup').hidden = !!world.voyage || (!!run && !run.score.band)
  const plan = run?.nextPlan || 0
  const count = editor.saved[plan].filter(Boolean).length
  $('lineup').textContent = run?.score.band
    ? '编制 ' + (plan ? 'B' : 'A') + ' · ' + count + '席 ⇄ 8'
    : options.selectedIndex === personalIndex
      ? '夜曲分排 · 8'
      : '潮线分排 · 8'
  if (run?.score.band && run.locked && run.nextPlan !== run.plan)
    $('lineup').textContent = '下轮 ' + (plan ? 'B' : 'A') + ' · ' + count + '席 ⇄ 8'
  canvas.dataset.plan = run?.score.band ? String(run.locked ? run.plan : run.nextPlan) : ''
  $('air').textContent = breath ? '换气开 · H' : '换气关 · H'
  $('air').toggleAttribute('disabled', !!run)
  $('air').setAttribute('aria-pressed', String(breath))
  $('level').textContent = '力度 ' + dynamics[dynamic] + ' · Y'
  $('detail').textContent = shot === 5 ? '返回 · U' : '巴松特写 · U'
  $('lungs').hidden = !breath
  $('reserve').style.width = air.air * 100 + '%'
  $('lungs').classList.toggle('low', air.air < 0.2)
  $('breathe').textContent = air.empty
    ? '气尽 · 松开音键'
    : air.inhale > 0.24
      ? '吸气'
      : air.air < 0.2
        ? '松键换气'
        : '余气 ' + Math.round(air.air * 100) + '%'
  if (shot === 6) {
    const d = world.drape
    $('drape').textContent =
      (world.absorb ? '升起' : '放下') +
      '吸声幕 · ' +
      (d === 0 ? '音乐厅 1.9 秒' : d === 1 ? '排练 0.72 秒' : '已降 ' + Math.round(d * 100) + '%')
    $('drape').setAttribute('aria-pressed', String(world.absorb))
  }
  canvas.dataset.air = String(air.air)
  canvas.dataset.fingers = air.keys.map((k) => Math.round(k * 2)).join('')
  canvas.dataset.gain = String(world.voices[0]?.v ?? 0)

  if (!map.hidden && !run && !bench.open) drawMap(map, world)
  $('msg').classList.toggle('alert', world.warn)
  $('msg').textContent = world.warn
    ? '右肘靠近 · 按住空格'
    : world.unsafeRise
      ? '右肘还在头顶 · 继续低头'
      : world.time < world.until
        ? world.message
        : world.sharing && world.sit
          ? world.partner
            ? '收肘之约 · 长号手给你留了位置'
            : world.careful > world.time
              ? '长号收肘中 · ' + Math.ceil(world.careful - world.time) + ' 秒'
              : world.duck > 0.9
                ? '可以起身'
                : '合排凳 · F 请长号收肘 · 空格低头'
          : atStool(world)
            ? 'E 坐上合排凳 · 选一首二重奏'
            : ''
  canvas.dataset.seat = world.sit && world.sharing && world.stand === 0 ? 'duet' : ''
  canvas.dataset.elbows = String(world.elbows)
  canvas.dataset.tuck = String(world.tuck)
  canvas.dataset.beat = String(run?.beat ?? '')
  if (!run) canvas.dataset.tempo = ''
  const audition = +section.value
  const keyDisplay =
    !run && !world.tuning && !world.voyage && keys.has('KeyI') && byVoice[audition].section !== 4
  $('audition').textContent = keyDisplay
    ? '实音 ' + label(auditions.get(audition).pitch + auditionOffset) + ' · ↑↓ 半音'
    : 'I 试音 · * 合成音色'
  canvas.dataset.pads =
    keyDisplay && controlsFor(audition)
      ? controlsFor(audition)
          .map((n) => Math.round(n))
          .join('')
      : ''
  if (keyDisplay && !controlsFor(audition)) {
    const position = 1 + 6 * world.slides[audition]
    $('audition').textContent += ' · ' + position.toFixed(1) + ' 把位'
  }
  if (keyDisplay && world.valves[audition]) {
    const fingers = Array.from(canvas.dataset.pads, (p, i) =>
      p === '1' ? String(i + 1) : '',
    ).filter(Boolean)
    $('audition').textContent += ' · ' + (fingers.length ? '阀 ' + fingers.join('·') : '开放')
  }
  canvas.dataset.pitch = String(world.voices[0]?.m || 0)
  canvas.dataset.voices = world.voices
    .map((n, i) => (n ? i : null))
    .filter((i) => i != null)
    .join(',')
  canvas.dataset.frames = String(frame)
  canvas.dataset.x = String(world.x)
  if (bench.open) {
    const n = world.voices[0]
    $('needle').hidden = !n
    if (n) $('needle').style.left = Math.max(0, Math.min(100, 50 + n.cents / 1.2)) + '%'
    $('meter').textContent = n
      ? label(Math.round(n.m - n.cents / 100)) + '　' + signed(n.cents)
      : '等待试吹'
  }
  canvas.dataset.z = String(world.z)
  if (!run) {
    $('place').parentElement.classList.toggle('harbour', world.z > 18)
    if (!$('salute').hidden && !$('review').hidden) {
      const claps = world.people.filter((a) => a.applauded).length
      const rises = world.people.filter((a) => a.stood).length
      $('salute').textContent = '看观众 · ' + claps + ' 鼓掌 / ' + rises + ' 起立'
    }
    const h = nearby(world)
    const route = world.elevator
      ? '升降中 · 可以继续吹奏'
      : atLift(world)
        ? world.tuning
          ? '按 9 结束校音'
          : 'F ' + (world.gallery ? '下楼回舞台 · E 俯瞰' : '上楼座 · 可从高处领奏')
        : world.gallery
          ? 'E 切换俯瞰 · W 回绿灯，F 下楼'
          : world.z > 29.35
            ? pierHint(world)
            : h
              ? 'F 交谈 · ' + h.person
              : world.z > 18
                ? 'W 回剧场 · A 找小满，D 找老秦 · S 从中央偏右出海'
                : world.z > 14
                  ? '中央门按 S 进入临港前厅'
                  : atStool(world)
                    ? '合排凳 · 试试《小星星》里的第六、七把位'
                    : atBench(world)
                      ? 'F 打开哨片盒'
                      : world.z < -7.5
                        ? '工作台在后台左侧 · 靠近绿灯'
                        : world.z > 7.5
                          ? 'W 回舞台 · S 穿过后排中央门去前厅'
                          : Math.abs(world.x) > 9.9
                            ? 'W 沿侧廊找绿灯升降台，再往前是后台'
                            : world.z > 4.4
                              ? 'A 沿台前向左到侧廊，再按 W 进后台'
                              : '去工作台 · S 离座，沿台前向左到侧廊，再按 W 进后台'
    $('route').textContent =
      world.z > 18
        ? route
        : '哨片「' + reeds[equipped.index].name + '」 ' + signed(equipped.trim) + '　' + route
    $('place').textContent = world.elevator
      ? '舞台升降台'
      : world.gallery
        ? world.x < 0
          ? '左楼座'
          : '右楼座'
        : world.voyage
          ? '末班渡船 · ' +
            Math.ceil((24 - world.voyage.time) / (world.voyage.returning ? 2.65 : 1)) +
            ' 秒'
          : world.z > 29.35
            ? '夜渡栈桥'
            : world.z > 18
              ? '临港前厅'
              : world.z >= 14.22
                ? '后排通廊'
                : world.z >= 7.5
                  ? '观众席 · F 询问附近观众'
                  : world.z < -7.5
                    ? '后台 · 由两侧门返回'
                    : '舞台 · 绕过指挥台前往观众席'
    $('tickets').textContent = hosts
      .map(
        (h) =>
          ({
            open: '',
            accepted: h.short,
            ready: h.title + ' · 回前厅盖章',
            claimed: '✦ ' + h.stamp,
          })[world.tickets[h.id]],
      )
      .filter(Boolean)
      .join('\n')
    $('stats').textContent = '滑管接触 ' + world.hits + '　手肘接触 ' + world.elbows
    return
  }
  const { beat, score, locked, answer, choice, held: duration } = run,
    first = Math.max(0, Math.floor(beat / 4) * 4),
    strip = $('strip')
  if (!score.interactive) {
    const t = run.trade
    $('help').textContent = t
      ? (beat < t.start
          ? '第 ' + (t.start / 4 + 1) + ' 小节换谱'
          : '交换中 · ' + Math.ceil(t.end - beat) + ' 拍后换回') + '　·　吹准八成，约定收肘'
      : score.coda && beat >= score.coda - 4
        ? '加演 · 小鼓答两拍，第三拍齐奏，最后一拍留给三角铁'
        : '合排凳 G 交换两小节　·　F 收肘　·　⇧ 高八度'
  }
  const written = score.interactive && notation
  $('readPart').hidden = !score.interactive
  $('readPart').textContent = written ? '键位 · P' : '五线谱 · P'
  scorePage.toggleAttribute('hidden', !written)
  strip.hidden = !!written
  if (written) showPart(scorePage, run, first)
  if (strip.dataset.page !== String(first)) {
    strip.dataset.page = String(first)
    strip.replaceChildren()
    let start = first
    function add(m, at, end) {
      const item = document.createElement('div'),
        name = document.createElement('small')
      item.style.left = (at - first) * 12.5 + '%'
      item.style.width = (end - at) * 12.5 + '%'
      item.dataset.at = at
      item.dataset.end = end
      item.textContent = keyName(m)
      name.textContent = label(m)
      item.append(name)
      strip.append(item)
    }
    for (const n of score.notes)
      if (!n.voice && n.end > first && n.at < first + 8) {
        if (start < n.at) add(0, start, n.at)
        start = Math.min(n.end, first + 8)
        add(n.m, Math.max(first, n.at), start)
      }
    if (start < Math.min(score.beats, first + 8)) add(0, start, Math.min(score.beats, first + 8))
  }
  for (const item of strip.querySelectorAll('div'))
    item.classList.toggle('on', beat >= +item.dataset.at && beat < +item.dataset.end)
  strip.style.setProperty('--cursor', Math.max(0, beat - first) * 12.5 + '%')
  $('beat').textContent =
    beat < 0
      ? '准备拍 ' + Math.ceil(-beat)
      : (score.practice ? '慢练 · 第 ' : '第 ') +
        (first / 4 + 1 + (score.first || 0)) +
        ' 小节　' +
        (1 + Math.floor(beat % 4)) +
        ' / 4'
  $('tempo').hidden = !score.interactive
  $('tempo').textContent = ', 慢　' + Math.round(run.tempo) + ' BPM　. 快'
  canvas.dataset.tempo = String(run.tempo)
  $('roster').hidden = !score.band
  if (score.band) {
    const count = world.voices.filter(Boolean).length
    const cue =
      choice === 3
        ? locked
          ? run.drums && answer
            ? '打击乐就绪'
            : ''
          : !run.lineups[run.nextPlan].some((on, i) => on && byVoice[i].section === 4)
            ? ''
            : '打击乐 ' + Math.min(100, Math.floor(duration * 125)) + '%'
        : ''
    $('roster').textContent =
      ((run.locked ? run.plan : run.nextPlan) ? 'B' : 'A') +
      ' · ' +
      (score.personal && !score.practice
        ? '航灯 ' +
          Array.from({ length: 7 }, (_, i) => (run.signals & (1 << i) ? '◆' : String(i + 1))).join(
            '',
          )
        : ['雾中', '离岸', '逆流', '潮顶'][Math.floor(first / 16)]) +
      '　' +
      count +
      ' 席发声　' +
      cue
  }
  $('cue').textContent = !score.interactive
    ? '巴松分谱'
    : blocked(world, { x: 0, z: 6.2 })
      ? '后墙挡住了指挥视线'
      : !locked
        ? (duration >= 0.18 ? '指挥已听见' : '巴松领奏') + ' · ' + groups[choice]
        : answer
          ? (score.band
              ? ['', '木管', '铜管', '管乐', '打击乐', '木管与打击乐', '铜管与打击乐', '合奏'][
                  run.sections
                ]
              : groups[answer]) +
            (run.answered ? '应答中' : '准备进入') +
            ' ' +
            (run.reply < 0.73 ? 'p' : run.reply > 1.19 ? 'f' : 'mf') +
            ' · 下轮 ' +
            groups[choice]
          : duration < 0.18
            ? '乐团等待下一句'
            : score.band && choice
              ? '此组本节休止'
              : '独奏 · 下轮 ' + groups[choice]
}
// Musical transport is independent of render requests. Never queue stale world snapshots.
function pulse() {
  if (paused || !audio) return
  const now = ctx.currentTime
  acc += now - last
  last = now
  if (acc > 0.65) {
    if (bench.open) closeBench(false)
    pause()
    return
  }
  const key = held.at(-1),
    voice = +section.value
  const demo = !run && !world.tuning && !world.voyage && keys.has('KeyI')
  const pitch = auditions.get(voice).pitch + (byVoice[voice].section !== 4 ? auditionOffset : 0)
  const input = {
    x:
      +(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft')),
    z:
      +(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp')),
    breath: breath && !trial,
    dynamic: trial ? 1 : dynamic,
    tempo: Number(keys.has('Period')) - Number(keys.has('Comma')),
    tune: Number(keys.has('KeyR')) - Number(keys.has('KeyQ')),
    lip: Number(keys.has('BracketRight')) - Number(keys.has('BracketLeft')),
    setup: trial || equipped,
    pitch: key?.pitch,
    id: key?.id,
    duck: keys.has('Space'),
    sit: stepSeat || keys.has('KeyE'),
    test: demo ? trialNote(voice, pitch) : null,
  }
  while (acc >= dt) {
    step(world, input, run)
    film.record(world)

    stepSeat = false
    acc -= dt
    if (run && run.beat >= run.score.beats) {
      saveTickets()
      finish()
      return
    }
  }
  if (world.premiere) {
    programmeTheme(world.premiere, true)
    try {
      localStorage.setItem(themeSlot, JSON.stringify(world.premiere))
    } catch {}
    world.premiere = null
  }
  if (world.signatures !== savedSigns) {
    savedSigns = world.signatures
    try {
      localStorage.setItem(
        signatureSlot,
        JSON.stringify(world.people.flatMap((a, i) => (a.signed ? [i] : []))),
      )
    } catch {}
  }
  if (run?.request) saveTickets()
  room.update(world, facing(), !!run || !!world.voices[0])
  mix(audio, world, run, facing())
}
let benchFrame = '',
  sentAt = 0
function submitFrame() {
  if (viewer.opened && !busy) {
    const frame = viewer.frame()
    if (!frame) return
    busy = true
    sentAt = performance.now()
    worker.postMessage(frame)
    return
  }
  // The close-up is stationary. Only the DOM meter changes while auditioning.
  const next = bench.open ? [trial.index, innerWidth, innerHeight, devicePixelRatio].join('/') : ''
  if (!busy && !paused && (!next || benchFrame !== next)) {
    benchFrame = next
    busy = true
    sentAt = performance.now()
    worker.postMessage({
      shot,
      audition:
        !shot && !run && !world.tuning && !world.voyage && world.z < 18 && keys.has('KeyI')
          ? +section.value
          : null,
      bench: bench.open,
      selected: trial?.index,
      w: world,
      host: request.open ? nearby(world) : null,
      yaw: world.gallery || world.elevator ? yaw : facing(),
      elevation,
      zoom,
      size: [innerWidth, innerHeight, devicePixelRatio],
    })
  }
}
function render() {
  submitFrame()
  requestAnimationFrame(render)
}
function fail(msg) {
  $('error').textContent = msg
  $('intro').hidden = false
  room?.quiet()
  audio?.silence()
  paused = true
}
// Render the opening tableau with the same worker, instruments and cast. The
// audio context is only created after a deliberate click. While in the menu,
// leave at most one frame pending and honour reduced-motion preferences.
let pack,
  opening = true,
  marqueeTimer
async function prepareStage() {
  pack = $('embedded') ? JSON.parse($('embedded').textContent) : null
  const url = pack
    ? URL.createObjectURL(
        new Blob([Uint8Array.from(atob(pack.worker), (c) => c.charCodeAt(0))], {
          type: 'text/javascript',
        }),
      )
    : './dist/worker.js'
  worker = new Worker(url, { type: pack ? 'classic' : 'module' })
  const ready = new Promise((resolve, reject) => {
    worker.onerror = (e) => reject(Error(e.message || '浏览器无法加载三维线程'))
    worker.onmessage = (e) => (e.data.error ? reject(Error(e.data.error)) : resolve(true))
  })
  const off = canvas.transferControlToOffscreen()
  worker.postMessage({ canvas: off }, [off])
  await ready
  if (pack) URL.revokeObjectURL(url)
  worker.onerror = (e) => fail('无法绘制剧院 · ' + (e.message || '请重新加载'))
  const tableau = theatre()
  tableau.lights.fade = 0.81
  tableau.lights.lead = 0.35
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  function marquee() {
    if (!opening || paused) return
    if (document.hidden) {
      marqueeTimer = setTimeout(marquee, 350)
      return
    }
    tableau.time = still.matches ? 1.35 : performance.now() / 1000
    tableau.beat = tableau.time * 0.65
    worker.postMessage({
      shot: 7,
      w: tableau,
      yaw: 0,
      elevation: 0.31,
      zoom: 5,
      size: [innerWidth, innerHeight, devicePixelRatio],
    })
  }
  worker.onmessage = (e) => {
    if (e.data.error) return fail(e.data.error)
    $('intro').dataset.ready = 'true'
    if (!still.matches) marqueeTimer = setTimeout(marquee, 75)
  }
  window.addEventListener('resize', () => {
    if (opening && still.matches) {
      clearTimeout(marqueeTimer)
      marqueeTimer = setTimeout(marquee, 140)
    }
  })
  marquee()
  return true
}
const stageReady = prepareStage().catch((e) => {
  fail('无法进入剧院 · ' + e.message)
  return false
})
for (const id of ['start', 'openBand', 'openTour', 'openPier', 'openDuet'])
  $(id).onclick = () => enter(id)
async function enter(id) {
  if (!opening || paused) return
  opening = false
  clearTimeout(marqueeTimer)
  for (const b of document.querySelectorAll('#intro button')) b.setAttribute('disabled', '')
  $('error').textContent = '乐手正在入座…'
  try {
    ctx = new AudioContext({ latencyHint: 'interactive' })
    await ctx.resume()
    if (!(await stageReady)) return
    const sound = await sampler(ctx, ctx.destination, pack?.sounds)
    pack = null
    if (paused) return
    clearTimeout(marqueeTimer)
    $('error').textContent = ''
    worker.onmessage = (e) => {
      if (e.data.error) return fail(e.data.error)
      viewer.mark(e.data.markers)
      busy = false
      frame++
      // If drawing took longer than one display interval, feed the idle worker
      // immediately with current poses. Never queue intermediate snapshots.
      if (performance.now() - sentAt >= 1000 / 60) submitFrame()
    }
    room = soundscape(ctx)
    audio = sound
    last = ctx.currentTime
    $('intro').hidden = true
    canvas.focus()
    if (id === 'openPier') {
      Object.assign(world, { x: 2, y: 0.85, z: 34.85, stand: 1, home: false })
    }
    if (id === 'openDuet') {
      Object.assign(world, {
        x: stool.x,
        y: -stool.drop,
        z: stool.z,
        home: false,
        sit: true,
        sharing: true,
        yaw: -1.22,
        message: '「咱俩共用一个谱架。右肘？那是我的第二根指挥棒。」',
        until: 4,
      })
      options.selectedIndex = repertoire.findIndex((s) => 'scherzo' in s)
      $('rehearsal').click()
    }
    if (id === 'openTour') $('tour').click()
    if (id === 'openBand') {
      options.selectedIndex = tideIndex
      $('rehearsal').click()
    }
    panel()
    setInterval(pulse, 8)
    setInterval(panel, 40)
    render()
  } catch (e) {
    fail('无法进入剧院 · ' + e.message)
  }
}
