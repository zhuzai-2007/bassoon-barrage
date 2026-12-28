import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomInt } from 'node:crypto'
import { WebSocketServer } from 'ws'
import { songs } from './public/score.js'
import { hz, step, input, initial, opening } from './public/game.js'
const mime = {
  jpg: 'image/jpeg',
  png: 'image/png',
  txt: 'text/plain',
  js: 'text/javascript',
  html: 'text/html',
  css: 'text/css',
  mp3: 'audio/mpeg',
  woff2: 'font/woff2',
}
const server = http.createServer(async (req, res) => {
  const path = req.url.split('?')[0] || '/'
  if (path === '/health') {
    res.end('ready')
    return
  }
  const f = path === '/' ? 'index.html' : path.slice(1)
  try {
    if (
      !/^(guide\/[a-z]+\.(jpg|png)|credits\.txt|index\.html|theatre\.html|style\.css|dist\/(game|renderer|theatre|worker)\.js|snd\/(?:[BTFOCHPUIDSYA]|LC|SA|ST|SB|BT|EU)\d+\.mp3|title\.woff2)$/.test(
        f,
      )
    )
      throw Error()
    const data = await readFile('public/' + f)
    res.setHeader('Content-Type', mime[f.split('.').pop()])
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
const rooms = new Map(),
  now = () => performance.now()
const send = (ws, d) => {
  if (ws?.readyState === 1 && ws.bufferedAmount < 65536) ws.send(JSON.stringify(d))
}
function info(room) {
  const { code, song, ready, adv, manual, peers } = room
  peers.forEach((ws, you) =>
    send(ws, { code, song, ready, adv, manual, you, full: !!peers[0] && !!peers[1] }),
  )
}
function all(room, data) {
  room.peers.forEach((w) => send(w, data))
}
const wss = new WebSocketServer({ server, maxPayload: 512 })
wss.on('connection', (ws, req) => {
  if (req.headers.origin && URL.parse(req.headers.origin)?.host !== req.headers.host)
    return ws.close()
  let room,
    quota = 0,
    alive = true
  ws.on('pong', () => (alive = true))
  const timer = setInterval(() => {
    if (!alive) return ws.terminate()
    alive = false
    ws.ping()
    quota = 0
  }, 6000)
  ws.on('message', (buf) => {
    if (++quota > 500) return ws.close()
    let msg
    try {
      msg = JSON.parse(buf.toString())
    } catch {
      return
    }
    if (!msg) return
    if (msg.ping != null) return send(ws, { pong: msg.ping, at: now() })
    if (!room) {
      if (msg.create) {
        let code
        do {
          code = String(randomInt(100000, 1000000))
        } while (rooms.has(code))
        const r = msg.role === 1 ? 1 : 0
        room = {
          code,
          peers: [null, null],
          ready: [false, false],
          adv: false,
          manual: false,
          song: Number.isInteger(msg.song) && songs[msg.song] ? msg.song : 0,
        }
        room.peers[r] = ws
        rooms.set(code, room)
      } else {
        const q = rooms.get(msg.join)
        if (!q || q.peers.every(Boolean)) return send(ws, { error: '房间不存在或已满' })
        room = q
        room.peers[room.peers.indexOf(null)] = ws
      }
      info(room)
      return
    }
    const r = room.peers.indexOf(ws)
    if (room.state) {
      if (msg.key != null && now() >= room.start) input(room.state, r, msg.key)
      if (msg.quit) {
        room.state = null
        room.ready = [false, false]
        all(room, { stop: '演出已取消' })
        info(room)
      }
      return
    }
    if (msg.swap && !room.ready.some(Boolean)) {
      room.peers.reverse()
      room.adv = false
      room.manual = false
    }
    if (Number.isInteger(msg.song) && songs[msg.song] && !room.ready.some(Boolean))
      room.song = msg.song
    if (r && typeof msg.manual === 'boolean' && !room.ready[1]) room.manual = msg.manual
    if (!r && typeof msg.adv === 'boolean' && !room.ready[0]) room.adv = msg.adv
    if (typeof msg.ready === 'boolean' && room.peers.every(Boolean)) room.ready[r] = msg.ready
    if (room.ready.every(Boolean)) {
      room.start = now() + 450
      room.state = initial(room.adv, 4, room.manual)
      opening(room.state, songs[room.song])
      all(room, { start: room.start, song: room.song, adv: room.adv, manual: room.manual })
    } else info(room)
  })
  ws.on('close', () => {
    clearInterval(timer)
    if (!room) return
    room.peers[room.peers.indexOf(ws)] = null
    if (!room.peers.some(Boolean)) rooms.delete(room.code)
    else {
      room.ready = [false, false]
      room.state = null
      all(room, { stop: '搭档离场，可用原房间码重新加入' })
      info(room)
    }
  })
})
setInterval(() => {
  const t = now()
  for (const room of rooms.values()) {
    const s = room.state
    if (!s || t < room.start) continue
    while (!s.done && s.tick <= ((t - room.start) * hz) / 1000) step(s, songs[room.song])
    all(room, { state: s })
    if (s.done) {
      room.state = null
      room.ready = [false, false]
    }
  }
}, 1000 / 30)
server.listen(Number(process.env.PORT) || 3000, process.env.HOST || '0.0.0.0', () =>
  console.log('Concert hall ready'),
)
