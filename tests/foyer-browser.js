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
    await walk('KeyD', 'x', 1, 7.42)
    await walk('KeyS', 'z', 1, 15)
    await walk('KeyA', 'x', -1, 0.1)
    await walk('KeyS', 'z', 1, 20.7)
  })
  await mkdir('test-results', { recursive: true })
  await p.keyboard.press('p')
  await p.waitForTimeout(700)
  await p.screenshot({ path: 'test-results/harbour-foyer.png' })
  await p.keyboard.down('s')
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.z >= 22.2)
  await p.keyboard.up('s')
  await p.keyboard.down('d')
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.x >= 4.68)
  await p.keyboard.up('d')
  await p.keyboard.press('f')
  await p.waitForSelector('#request[open]', { timeout: 3000 })
  await p.waitForTimeout(600)
  await p.screenshot({ path: 'test-results/pilot.png' })
  await p.keyboard.press('Escape')
  await p.waitForSelector('#request', { state: 'hidden' })
  assert.equal(await p.textContent('#tickets'), '')
  await p.keyboard.press('f')
  await p.click('#accept')
  await p.waitForFunction(() => document.querySelector('#tickets').textContent.includes('末班渡船'))
  if (!process.env.THEATRE_OFFLINE) {
    await p.reload()
    await p.click('#start')
    await p.waitForFunction(() =>
      document.querySelector('#tickets').textContent.includes('末班渡船'),
    )
  }
  assert.deepEqual(errors, [])
  console.log('Lobby, cancellation, acceptance and ticket display passed.')
} finally {
  await browser.close()
}
