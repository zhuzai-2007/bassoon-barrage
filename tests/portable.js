import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ offline: true, viewport: { width: 1100, height: 680 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e))
  if (process.env.TEST_FILE) await p.goto(pathToFileURL('Bassoon-Barrage.html').href)
  else await p.setContent(readFileSync('Bassoon-Barrage.html', 'utf8'))
  await p.waitForSelector('#local')
  assert.equal(await p.locator('#duo:visible').count(), 0)
  if (process.env.TEST_FILE) {
    await p.setViewportSize({ width: 920, height: 550 })
    await p.click('#local')
    await p.click('#hard')
    await p.click('#bh')
    await p.click('#start')
    await p.waitForSelector('#second')
    await p.waitForTimeout(3200)
    await p.keyboard.down('Space')
    await p.keyboard.press('KeyD')
    await p.keyboard.down('ArrowRight')
    await p.waitForTimeout(1350)
    await p.screenshot({ path: 'test-results/compact.png' })
    await p.keyboard.up('Space')
    await p.keyboard.up('ArrowRight')
    await p.keyboard.press('Escape')
    await p.click('#leave')
  }
  await p.click('#lesson')
  await p.click('#b')
  await p.click('#hard')
  await p.click('#start')
  await p.waitForSelector('#roll')
  await p.waitForTimeout(3400)
  await p.keyboard.press('KeyS')
  await p.waitForTimeout(2750)
  await p.keyboard.down('Space')
  await p.waitForTimeout(570)
  await p.screenshot({ path: 'test-results/dip.png' })
  await p.keyboard.up('Space')
  await p.waitForSelector('#again')
  console.log(await p.locator('.result').innerText())
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
