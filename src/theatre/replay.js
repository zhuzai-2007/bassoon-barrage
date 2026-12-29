import { brass, distances } from './world.js'

// Immutable snapshots close to the trombone only. Keep the exact simulation
// step that established contact, even when it falls between sampled frames.
export function incidentRecorder() {
  const history = []
  let rail = 0,
    elbow = 0,
    incident = null,
    tick = 0
  return {
    get last() {
      return incident
    },
    record(w) {
      const contact = w.elbows > elbow ? 1 : w.hits > rail ? 0 : -1
      rail = w.hits
      elbow = w.elbows
      if (contact < 0 && ++tick % 4 !== 0) return
      while (history.length && w.time - history[0].time > 1.45) history.shift()
      const more = incident && w.time - incident.at <= 1.1
      if (!more && contact < 0 && Math.hypot(w.x - brass.x, w.z - brass.z) > 4.8) return
      const pose = structuredClone(w)
      pose.listen = null
      history.push(pose)
      if (contact >= 0)
        incident = { at: w.time, contact, frames: history.slice(), index: history.length - 1 }
      else if (more) incident.frames.push(pose)
    },
  }
}
export function incidentViewer(close) {
  const $ = (id) => document.getElementById(id)
  const dialog = /** @type {HTMLDialogElement} */ ($('incident'))
  const slider = /** @type {HTMLInputElement} */ ($('filmTime'))
  let event,
    clock = 0,
    previous = 0,
    playing = false,
    lastFrame = '',
    angle = 0
  function toggle(on) {
    playing = on
    $('filmPlay').textContent = on ? '定格' : '慢放'
  }
  function jump(i) {
    toggle(false)
    slider.value = String(i)
    clock = event.frames[i].time
  }
  $('filmPlay').onclick = () => {
    if (playing) toggle(false)
    else {
      if (slider.value === slider.max) jump(0)
      previous = performance.now()
      toggle(true)
    }
  }
  $('filmContact').onclick = () => jump(event.index)
  slider.oninput = () => jump(slider.valueAsNumber)
  $('filmAngle').onclick = () => {
    angle = (angle + 1) % 3
    $('filmAngle').textContent = ['侧面', '俯视', '观众'][angle] + ' · 切换'
  }
  $('filmExit').onclick = close
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  return {
    get opened() {
      return dialog.open
    },
    show(last) {
      lastFrame = ''
      event = last
      const elbow = event.contact === 1
      $('filmTitle').textContent = elbow ? '右肘抢拍 · 现场回看' : '滑管越界 · 现场回看'
      $('filmVerdict').textContent = elbow
        ? '长号手坚持说，这里写的是重音。'
        : '长号手申请把第七把位算作临时席位。'
      slider.max = String(event.frames.length - 1)
      jump(0)
      previous = performance.now()
      toggle(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      dialog.showModal()
    },
    mark(points) {
      if (!dialog.open || !points) return
      const line = $('filmLink')
      for (const [i, [x, y]] of points.entries()) {
        const point = $(i ? 'filmArm' : 'filmHead')
        point.setAttribute('cx', x + '%')
        point.setAttribute('cy', y + '%')
        line.setAttribute('x' + (i + 1), x + '%')
        line.setAttribute('y' + (i + 1), y + '%')
      }
      $('filmMarks').removeAttribute('hidden')
    },
    hide() {
      $('filmMarks').setAttribute('hidden', '')
      dialog.close()
    },
    frame() {
      const frames = event.frames
      let i = slider.valueAsNumber
      if (playing) {
        const now = performance.now()
        clock += Math.min(0.1, (now - previous) / 4000)
        previous = now
        while (i + 1 < frames.length && frames[i + 1].time <= clock) i++
        slider.value = String(i)
        if (i === frames.length - 1) toggle(false)
      }
      const size = [innerWidth, innerHeight, devicePixelRatio]
      const key = [i, angle, ...size].join('/')
      if (lastFrame === key) return null
      lastFrame = key
      const pose = frames[i],
        delta = pose.time - event.at,
        gap = distances(pose)[event.contact]
      $('filmInfo').textContent =
        (delta > 0 ? '+' : '') +
        delta.toFixed(2) +
        ' s　' +
        (gap <= 0 ? '接触' : gap < 0.1 ? '贴近' : '分离') +
        '　' +
        (pose.duck > 0.1 ? '低头' : pose.shock ? '受撞' : '正常')
      return {
        w: pose,
        shot: angle === 2 ? 4 : 0,
        replay: angle !== 2,
        zoom: angle === 1 ? 7.2 : 5.6,
        contact: event.contact,
        yaw: angle === 1 ? 0.49 : 0.65,
        elevation: angle === 1 ? 1.1 : -0.07,
        size,
      }
    },
  }
}
