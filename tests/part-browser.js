import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  if (process.env.THEATRE_OFFLINE) {
    await p.context().setOffline(true)
    await p.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
  } else await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await mkdir('test-results', { recursive: true })
  await p.click('#openBand')
  await p.waitForSelector('#desk')
  await p.keyboard.press('p')
  await p.waitForSelector('#bassPart')
  assert.equal(await p.locator('#bassPart ellipse').count(), 4)
  await p.waitForFunction(() => +document.querySelector('#stage').dataset.beat > 1)
  await p.screenshot({ path: 'test-results/part.png' })
  await p.click('#rehearsal')
  await p.click('#retry')
  await p.waitForSelector('#bassPart')
  await p.waitForFunction(() => +document.querySelector('#stage').dataset.tempo === 70)
  await p.waitForFunction(() => +document.querySelector('#stage').dataset.beat > 0)
  await p.keyboard.down('2')
  await p.waitForTimeout(560)
  await p.keyboard.up('2')
  await p.waitForFunction(() => document.querySelector('#bassPart').dataset.page === '4')
  assert.equal(await p.locator('#bassPart ellipse').count(), 2)
  await p.click('#readPart')
  await p.waitForSelector('#strip')
  await p.waitForSelector('#retry')
  assert.match(await p.textContent('#report'), /慢练/)
  assert.ok(await p.isHidden('#salute'))
  await p.screenshot({ path: 'test-results/part-result.png' })
  assert.deepEqual(errors, [])
  console.log('live part, page turn and two-bar slow practice passed')
} finally {
  await b.close()
}
