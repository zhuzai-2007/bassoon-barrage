import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('test-results', { recursive: true })
  for (const mode of ['Band', 'Tour', 'Pier', 'Duet']) {
    const p = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      reducedMotion: mode === 'Tour' ? 'reduce' : 'no-preference',
    })
    const errors = [],
      requests = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('request', (r) => requests.push(r.url()))
    if (process.env.THEATRE_OFFLINE) {
      await p.context().setOffline(true)
      await p.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
    } else await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
    await p.waitForSelector('#intro[data-ready="true"]', { timeout: 9000 })
    assert.ok(!requests.some((url) => url.endsWith('.mp3')))
    await p.screenshot({ path: 'test-results/opening.png' })
    await p.setViewportSize({ width: 940, height: 560 })
    await p.waitForTimeout(390)
    await p.screenshot({ path: 'test-results/opening-small.png' })
    await p.click('#open' + mode)
    await p.waitForSelector('#intro', { state: 'hidden', timeout: 8000 })
    await p.waitForFunction(() => +document.querySelector('canvas').dataset.frames >= 3)
    if (mode === 'Tour') assert.ok(await p.isVisible('#soundcheck'))
    else if (mode === 'Duet') {
      assert.match(await p.locator('#programme option:checked').textContent(), /右肘休止符/)
      assert.equal(await p.locator('#stage').getAttribute('data-seat'), 'duet')
      await p.keyboard.press('g')
      await p.waitForFunction(() => document.querySelector('#help').textContent.includes('换谱'))
      await p.screenshot({ path: 'test-results/scherzo.png' })
    } else if (mode === 'Pier') {
      assert.match(await p.textContent('#place'), /栈桥/)
      await p.keyboard.press('f')
      await p.waitForFunction(() =>
        document.getElementById('place').textContent.includes('末班渡船'),
      )
    } else {
      assert.ok(await p.isVisible('#desk'))
      assert.match(await p.locator('#programme option:checked').textContent(), /潮线/)
    }
    assert.deepEqual(errors, [])
    console.log(mode, 'opening OK')
    await p.close()
  }
} finally {
  await browser.close()
}
