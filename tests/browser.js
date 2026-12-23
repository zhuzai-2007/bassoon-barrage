import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
})
const errors = []
async function page() {
  const p = await browser.newPage({
    viewport: {
      width: process.argv[2] === 'net' ? 864 : 1056,
      height: process.argv[2] === 'net' ? 540 : 660,
    },
  })
  p.setDefaultTimeout(45000)
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await p.addInitScript(() => {
    window.framesSeen = 0
    function count() {
      window.framesSeen++
      requestAnimationFrame(count)
    }
    count()
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (out, ...args) {
      if (out instanceof AudioDestinationNode) {
        const dest = this.context.createMediaStreamDestination()
        connect.call(this, dest)
        const rec = (window.rec = new MediaRecorder(dest.stream))
        window.data = []
        rec.ondataavailable = (e) => window.data.push(e.data)
        rec.start(300)
      }
      return connect.call(this, out, ...args)
    }
    window.times = []
    const Base = WebSocket
    window.WebSocket = class extends Base {
      constructor(url) {
        super(url)
        this.addEventListener('message', (e) => {
          const m = JSON.parse(e.data)
          if (m.state) window.times.push([m.state.tick, Date.now(), m.state.hit, m.state.avoid])
        })
      }
    }
  })
  await p.goto(process.env.BASE_URL || 'http://localhost:3000')
  return p
}
const wait = (t) => new Promise((r) => setTimeout(r, t))
const shot = (p, name) => p.screenshot({ path: 'test-results/' + name + '.png', timeout: 45000 })
async function end(p, name) {
  await p.waitForSelector('#again', { timeout: 65000 })
  const result = await p.locator('.result').innerText()
  console.log(name, result, await p.evaluate(() => window.framesSeen))
  await shot(p, name + '-end')
  const bytes = await p.evaluate(async () =>
    Array.from(new Uint8Array(await new Blob(window.data).arrayBuffer())),
  )
  writeFileSync(name + '.webm', Buffer.from(bytes))
  return result
}
try {
  if (process.argv[2] === 'net') {
    const [a, b] = await Promise.all([page(), page()])
    await a.click('#duo')
    await a.click('#hard')
    await a.click('#start')
    const code = await a.locator('.code').innerText()
    await b.click('#duo')
    await b.fill('#code', code)
    await b.click('#join')
    await b.click('#ready')
    await a.click('#ready')
    await Promise.all([a, b].map((p) => p.waitForSelector('#roll')))
    await wait(3300)
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 6; j++) await a.keyboard.press('ArrowRight')
      if (i % 2) await b.keyboard.down('Space')
      await wait(870)
      if (i % 2) await b.keyboard.up('Space')
      await wait(700)
      for (let j = 0; j < 6; j++) await a.keyboard.press('ArrowLeft')
      await wait(900)
      if (i === 1) await shot(a, 'duet')
      await wait(180)
    }
    const [x, y] = await Promise.all([end(a, 'net-t'), end(b, 'net-b')])
    assert.equal(x, y)
    const [l, r] = await Promise.all([a, b].map((p) => p.evaluate(() => window.times)))
    assert.ok(l.at(-1)[2] > 0)
    assert.deepEqual(
      l.map(([t, , h, d]) => [t, h, d]),
      r.map(([t, , h, d]) => [t, h, d]),
    )
    const gap = l.map((v, i) => Math.abs(v[1] - r[i][1])).sort((x, y) => x - y)
    console.log(
      'snapshots',
      gap.length,
      'delivery skew p50/p95',
      gap[Math.floor(gap.length * 0.5)],
      gap[Math.floor(gap.length * 0.95)],
    )
    await a.click('#again')
    await b.reload()
    await a.waitForSelector('#ready:disabled')
  } else {
    const p = await page(),
      bass = process.argv[2] === 'b'
    await p.click('#solo')
    if (bass) await p.click('#b')
    await p.click('#start')
    await p.waitForSelector('#roll')
    await wait(4100)
    await shot(p, bass ? 'bassoon' : 'trombone')
    await p.keyboard.press('Escape')
    await p.click('#resume')
    if (bass) {
      await p.keyboard.press('KeyD')
      await wait(780)
      await p.keyboard.down('Space')
      await wait(240)
      await shot(p, 'action')
      await p.keyboard.up('Space')
      await p.keyboard.press('KeyA')
    } else {
      await p.keyboard.down('ArrowRight')
      await wait(900)
      await p.keyboard.up('ArrowRight')
      await shot(p, 'reach')
    }
    await end(p, bass ? 'solo-b' : 'solo-t')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
