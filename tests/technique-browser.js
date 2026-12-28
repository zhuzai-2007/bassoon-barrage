import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  if (process.env.THEATRE_OFFLINE) {
    await page.context().setOffline(true)
    await page.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
  } else await page.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await page.click('#start')
  await page.waitForSelector('#intro', { state: 'hidden' })
  const key = page.keyboard,
    d = () => page.locator('#stage').evaluate((c) => ({ ...c.dataset }))
  await key.press('u')
  await key.press('h')
  await key.press('y')
  await key.down('z')
  await page.waitForFunction(() => +document.querySelector('#stage').dataset.gain > 1.4)
  await mkdir('test-results', { recursive: true })
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'test-results/bassoon-close.png' })
  assert.equal((await d()).fingers, '2222222222')
  await page.waitForFunction(
    () => document.querySelector('#breathe').textContent.includes('气尽'),
    null,
    { timeout: 9000 },
  )
  assert.equal((await d()).pitch, '0')
  await key.up('z')
  await page.waitForFunction(() => +document.querySelector('#stage').dataset.air > 0.97)
  await key.down('5')
  await page.waitForTimeout(450)
  assert.equal((await d()).pitch, '55')
  assert.equal((await d()).fingers, '1222220000')
  await page.screenshot({ path: 'test-results/bassoon-high.png' })
  await key.up('5')
  await page.click('#rehearsal')
  await page.waitForSelector('#air:disabled')
  await key.press('h')
  await key.down('2')
  await page.waitForFunction(() => +document.querySelector('#stage').dataset.beat > 1)
  await page.screenshot({ path: 'test-results/bassoon-score.png' })
  await key.up('2')
  await page.click('#rehearsal')
  assert.match(await page.textContent('#report'), /断气 0 次/)
  assert.deepEqual(errors, [])
  console.log('camera, dynamics, depleted air, intake, half-hole and lock passed')
} finally {
  await b.close()
}
