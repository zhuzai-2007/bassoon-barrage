import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('response', (r) => {
    if (r.status() >= 400) console.log('HTTP', r.status(), r.url())
  })
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 300))
  })
  if (process.env.THEATRE_OFFLINE) {
    await p.context().setOffline(true)
    if (process.env.TEST_FILE) await p.goto(pathToFileURL('Harbour-Theatre.html').href)
    else await p.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
  } else {
    await p.goto(process.env.BASE_URL || 'http://127.0.0.1:4175/')
    await p.click('#theatre')
    await p.waitForURL('**/theatre.html')
  }
  await p.click('#start')
  await p.waitForFunction(
    () =>
      document.querySelector('#intro').hidden ||
      document.querySelector('#error').textContent.includes('无法'),
    null,
    { polling: 50 },
  )
  assert.equal(await p.locator('#intro').isHidden(), true, await p.locator('#error').textContent())
  await p.waitForFunction(
    () =>
      +document.querySelector('#stage').dataset.frames > 0 ||
      !document.querySelector('#intro').hidden,
    null,
    { polling: 50 },
  )
  assert.equal(await p.locator('#intro').isHidden(), true, await p.locator('#error').textContent())
  const test = await p.evaluate(async () => {
    const q = (id) => document.getElementById(id),
      d = q('stage').dataset
    const wait = (ms) => new Promise((r) => setTimeout(r, ms))
    const start = performance.now(),
      initial = +d.frames
    q('rehearsal').click()
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit2' }))
    while ((!d.beat || +d.beat < 0) && performance.now() - start < 6500) await wait(15)
    const count = performance.now() - start
    while (+d.beat < 0.55 && performance.now() - start < 7000) await wait(12)
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit2' }))
    while (d.voices.split(',').length !== 7 && performance.now() - start < 8800) await wait(15)
    const elapsed = performance.now() - start,
      drawn = +d.frames - initial
    const voices = d.voices
    q('pause').click()
    await wait(100)
    const beat = d.beat
    await wait(250)
    return {
      count,
      voices,
      beat,
      paused: d.beat,
      frames: drawn,
      elapsed,
      fps: Math.round((drawn * 10000) / elapsed) / 10,
      error: q('error').textContent,
    }
  })
  console.log(test)
  await p.screenshot({ path: 'test-results/ferry.png' })
  assert.ok(Math.abs(test.count - (4000 * 60) / 84) < 450)
  assert.equal(test.voices, '1,2,3,4,5,6,7')
  assert.equal(test.beat, test.paused)
  await p.evaluate(() => document.querySelector('#pause').click())
  await p.keyboard.press('KeyG')
  await p.waitForFunction(() => document.querySelector('#stage').dataset.voices === '', null, {
    polling: 40,
  })
  await p.evaluate(() => document.querySelector('#rehearsal').click())
  assert.match(await p.locator('#report').textContent(), /回应 1 次/)
  await p.keyboard.down('KeyS')
  await p.waitForFunction(() => +document.querySelector('#stage').dataset.z > 4.6, null, {
    polling: 40,
  })
  await p.keyboard.up('KeyS')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
