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
  await p.click('#openBand')
  await p.waitForSelector('#intro', { state: 'hidden' })
  await mkdir('test-results', { recursive: true })
  const at = (expression) => p.waitForFunction(expression, null, { timeout: 3500 })
  await p.keyboard.press('o')
  await p.keyboard.press('o')
  await p.keyboard.down(',')
  await at(() => +document.querySelector('canvas').dataset.tempo < 64)
  await p.screenshot({ path: 'test-results/ritardando.png' })
  await p.keyboard.press('Escape')
  const read = () => p.evaluate(() => document.querySelector('canvas').dataset.beat)
  const stopped = await read()
  await p.waitForTimeout(350)
  assert.equal(await read(), stopped)
  await p.keyboard.up(',')
  await p.keyboard.press('Escape')
  await p.keyboard.down('.')
  await at(() => +document.querySelector('canvas').dataset.tempo > 101)
  await p.keyboard.up('.')
  await at(() => +document.querySelector('canvas').dataset.tempo === 88)
  await p.click('#rehearsal')
  await p.waitForSelector('#desk', { state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('opening, rubato, pause and return to tempo passed')
} finally {
  await browser.close()
}
