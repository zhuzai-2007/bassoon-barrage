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
  await p.keyboard.press('p')
  assert.ok(await p.isVisible('#map'))
  await p.evaluate(async () => {
    const d = document.querySelector('canvas').dataset
    async function walk(code, axis, sign, to) {
      const start = performance.now()
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      while (!(sign * (+d[axis] - to) >= 0)) {
        if (performance.now() - start > 9500) throw Error(code + ' stuck at ' + d.x + ',' + d.z)
        await new Promise((r) => setTimeout(r, 12))
      }
      window.dispatchEvent(new KeyboardEvent('keyup', { code }))
    }
    await walk('KeyS', 'z', 1, 4.85)
    await walk('KeyD', 'x', 1, 10.26)
    await walk('KeyW', 'z', -1, 0.24)
    await walk('KeyA', 'x', -1, 3.74)
  })
  await p.keyboard.press('e')
  await p.waitForFunction(() => document.getElementById('stage').dataset.seat === 'duet', null, {
    timeout: 4500,
  })
  await mkdir('test-results', { recursive: true })
  await p.waitForTimeout(1600)
  await p.screenshot({ path: 'test-results/stool.png' })
  await p.selectOption('#programme', '1')
  await p.click('#rehearsal')
  await p.keyboard.down('j')
  await p.waitForFunction(() => +document.getElementById('stage').dataset.elbows > 0, null, {
    timeout: 12000,
  })
  await p.keyboard.up('j')
  await p.keyboard.press('f')
  await p.waitForFunction(() => +document.getElementById('stage').dataset.tuck === 1)
  await p.click('#rehearsal')
  console.log(await p.textContent('#report'))
  assert.match(await p.textContent('#report'), /右肘抢拍 1 次/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
