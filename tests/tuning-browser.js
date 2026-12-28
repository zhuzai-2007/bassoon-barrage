import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  if (process.env.THEATRE_OFFLINE) {
    await p.context().setOffline(true)
    await p.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
  } else await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await p.click('#start')
  await p.waitForSelector('#intro', { state: 'hidden' })
  await mkdir('test-results', { recursive: true })
  await p.keyboard.press('9')
  assert.ok(await p.isVisible('#soundcheck'))
  assert.ok(await p.isDisabled('#rehearsal'))
  await p.keyboard.press('t')
  await p.waitForSelector('#listenOnly[aria-pressed="true"]')
  await p.keyboard.press('t')
  await p.waitForSelector('#listenOnly[aria-pressed="false"]')
  await p.keyboard.press('p')
  await p.waitForTimeout(400)
  await p.screenshot({ path: 'test-results/tour-map.png' })
  await p.keyboard.press('p')
  const walk = async (...route) =>
    p.evaluate(async (route) => {
      const d = document.querySelector('canvas').dataset
      for (const [axis, to] of route) {
        const sign = Math.sign(to - d[axis])
        const code = 'Key' + (axis === 'x' ? (sign > 0 ? 'D' : 'A') : sign > 0 ? 'S' : 'W')
        const start = performance.now()
        window.dispatchEvent(new KeyboardEvent('keydown', { code }))
        while (sign * (to - d[axis]) > 0) {
          if (performance.now() - start > 13000) throw Error(code + ' stuck at ' + d.x + ',' + d.z)
          await new Promise((r) => setTimeout(r, 12))
        }
        window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      }
    }, route)
  async function tune(name, count) {
    await p.waitForFunction(
      (name) => document.querySelector('#station').textContent.includes(name),
      name,
      { timeout: 2000 },
    )
    await p.waitForTimeout(680)
    await p.keyboard.down('6')
    await p.waitForSelector('#theirs', { timeout: 5000 })
    await p.screenshot({ path: 'test-results/tuning-' + count + '.png' })
    await p.evaluate(async (count) => {
      const start = performance.now()
      let held
      const change = (code) => {
        if (held === code) return
        if (held) window.dispatchEvent(new KeyboardEvent('keyup', { code: held }))
        if (code) window.dispatchEvent(new KeyboardEvent('keydown', { code }))
        held = code
      }
      const label = (id) => document.getElementById(id).textContent
      while (!label('tourCount').startsWith(count === 3 ? '全员' : String(count))) {
        if (performance.now() - start > 14000)
          throw Error(label('tourTip') + label('theirTone') + label('myTone'))
        const deviation = parseFloat(label('theirTone').slice(3))
        change(deviation > 1 ? 'KeyQ' : deviation < -1 ? 'KeyR' : null)
        await new Promise((r) => setTimeout(r, 20))
      }
      change(null)
    }, count)
    await p.keyboard.up('6')
    await p.waitForFunction(() => +document.querySelector('canvas').dataset.pitch === 0)
    await p.keyboard.down('2')
    await p.waitForTimeout(350)
    await p.keyboard.up('2')
    await p.waitForFunction(
      (voice) => document.querySelector('canvas').dataset.voices.split(',').includes(String(voice)),
      [2, 4, 3][count - 1],
      { timeout: 3000 },
    )
  }
  await walk(['z', 4.85], ['x', -4])
  await tune('双簧管', 1)
  await walk(['x', -10.4], ['z', -9.5], ['x', 4])
  await tune('圆号', 2)
  await walk(['x', -10.4], ['z', 5], ['x', -7.42], ['z', 15.4], ['x', 0], ['z', 25.7], ['x', -3.2])
  await tune('单簧管', 3)
  await p.screenshot({ path: 'test-results/tour-finale.png' })
  await p.keyboard.press('9')
  assert.ok(await p.isHidden('#soundcheck'))
  assert.ok(await p.isEnabled('#rehearsal'))
  assert.deepEqual(errors, [])
  console.log('all three principals tuned')
} finally {
  await browser.close()
}
