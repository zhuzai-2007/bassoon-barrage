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
    await walk('KeyA', 'x', -1, -10.28)
    await walk('KeyW', 'z', -1, -10.36)
    await walk('KeyD', 'x', 1, -7.38)
  })
  await p.keyboard.press('f')
  await p.click('#rack button:nth-child(3)')
  await p.keyboard.down('j')
  await p.waitForFunction(() => document.querySelector('#meter').textContent.includes('-20'))
  await mkdir('test-results', { recursive: true })
  await p.waitForTimeout(1300)
  await p.screenshot({ path: 'test-results/bench.png' })
  await p.keyboard.up('j')
  await p.keyboard.press('Escape')
  assert.match(await p.textContent('#route'), /本色/)
  await p.keyboard.press('f')
  await p.click('#rack button:nth-child(2)')
  await p.locator('#trim').fill('-21')
  await p.keyboard.down('l')
  await p.waitForFunction(
    () =>
      document.querySelector('#meter').textContent.includes('C4') &&
      document.querySelector('#meter').textContent.includes('0 音分'),
  )
  await p.click('#equip')
  await p.keyboard.up('l')
  await p.keyboard.down('j')
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.pitch === 47.82)
  await p.keyboard.up('j')
  if (!process.env.THEATRE_OFFLINE) {
    await p.reload()
    await p.click('#start')
    await p.waitForFunction(() => document.querySelector('#route').textContent.includes('雨燕'))
  }
  assert.deepEqual(errors, [])
  console.log(await p.textContent('#route'))
} finally {
  await browser.close()
}
