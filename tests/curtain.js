// Drive the shared keyboard from the score. Observe worker messages without changing them.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { songs, tracks } from '../public/score.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 810 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (msg, ...rest) {
      if (msg[1] === 'play') window.current = msg[0]
      if (msg[1] === 'bow') window.elapsed = msg[3]
      return post.call(this, msg, ...rest)
    }
  })
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:3000/')
  const shot = (name) => p.screenshot({ path: 'test-results/' + name + '.jpg', quality: 89 })
  await p.click('#local')
  await p.click('#start')
  await p.waitForSelector('#second')
  await p.evaluate(
    (parts) => {
      const press = (code, type = 'keydown') =>
        window.dispatchEvent(new KeyboardEvent(type, { code }))
      const keys = [0, 1]
      let drain = false
      const player = setInterval(() => {
        const s = window.current
        if (!s) return
        if (window.elapsed) {
          clearInterval(player)
          return
        }
        for (let i = 0; i < 2; i++) {
          const n = parts[i].find((n) => n.end > s.beat)
          if (!n) continue
          if (!i) {
            const valve = !n.m && n.end - s.beat > 0.08
            if (valve !== drain) {
              press('ArrowDown', valve ? 'keydown' : 'keyup')
              drain = valve
            }
          }
          if (!n.m) continue
          while (keys[i] !== n.key) {
            const code = i
              ? ['KeyA', 'KeyS', 'KeyD'][n.key]
              : keys[i] < n.key
                ? 'ArrowRight'
                : 'ArrowLeft'
            press(code)
            press(code, 'keyup')
            keys[i] = i ? n.key : keys[i] + Math.sign(n.key - keys[i])
          }
        }
      }, 10)
    },
    songs[0].parts.map((part, i) => part.map((n) => ({ ...n, key: tracks(n.m, i, false)[0] }))),
  )
  await p.waitForTimeout(1150)
  await shot('opening')
  await p.waitForFunction(() => window.current.water > 0.25)
  await shot('waves')
  await p.waitForSelector('#salute', { timeout: 46000 })
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('bb.concert.v1')))
  assert.equal((await saved()).totals.shows, 1)
  await p.waitForTimeout(970)
  await shot('welcome')
  await p.waitForTimeout(1750)
  await shot('honour')
  console.log(await p.innerText('#salute'))
  await p.keyboard.press('Escape')
  await p.waitForSelector('#again')
  assert.equal((await saved()).totals.shows, 1)
  await shot('finale')
  console.log(await p.innerText('.result'))
  await p.click('#end')
  await p.click('#honours')
  await shot('club')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
