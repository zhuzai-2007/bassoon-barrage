import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const base = process.env.BASE_URL || 'http://127.0.0.1:4173/bassoon-barrage/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1056, height: 660 } })
  // Reload against the actual asset URLs even if the server supports 304.
  await page.route('**/*', (route) => route.continue())
  const errors = []
  const loaded = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('websocket', (ws) => errors.push(ws.url()))
  page.on('requestfailed', (r) => errors.push([r.url(), r.failure()]))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
    if (r.ok() && r.url().startsWith(base)) loaded.add(r.url().slice(base.length))
  })
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.waitForSelector('#local:enabled')
  assert.equal(await page.locator('#duo').count(), 0)
  for (const role of ['b', 't']) {
    loaded.clear()
    await page.reload({ waitUntil: 'networkidle' })
    await page.waitForSelector('#local:enabled')
    assert.equal(await page.locator('#duo').count(), 0)
    await page.click('#solo')
    await page.click('#' + role)
    await page.click('#start')
    await page.waitForSelector('#roll')
    await page.waitForTimeout(4300)
    await page.keyboard.press(role === 'b' ? 'KeyD' : 'ArrowRight')
    await page.screenshot({ path: 'test-results/static-' + role + '.png' })
    console.log(role, [...loaded])
    assert.deepEqual(errors, [])
    for (const name of ['style.css', 'dist/game.js', 'dist/renderer.js', 'title.woff2'])
      assert.ok(loaded.has(name), name)
    assert.equal([...loaded].filter((x) => x.endsWith('.mp3')).length, 16)
  }
} finally {
  await browser.close()
}
await import('./local.js')
