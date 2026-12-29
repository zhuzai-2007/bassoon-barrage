import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() =>
    localStorage.setItem('bb.theatre.nocturne.v1', JSON.stringify([48, 55, 52, 57, 53, 50, 59])),
  )
  await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await p.click('#start')
  await p.waitForSelector('#intro', { state: 'hidden' })
  await p.selectOption('#programme', { index: (await p.locator('#programme option').count()) - 1 })
  assert.match(await p.textContent('#programme option:checked'), /七盏/)
  await p.click('#rehearsal')
  await p.evaluate(async () => {
    const start = performance.now()
    let held = ''
    while (document.querySelector('#review').hidden) {
      if (performance.now() - start > 66000)
        throw Error('stuck ' + document.querySelector('#beat').textContent)
      const key = document.querySelector('#strip .on')?.firstChild?.textContent || ''
      const next = /^[1-7]$/.test(key) ? 'Digit' + key : ''
      if (held !== next) {
        if (held) window.dispatchEvent(new KeyboardEvent('keyup', { code: held }))
        if (next) window.dispatchEvent(new KeyboardEvent('keydown', { code: next }))
        held = next
      }
      await new Promise(requestAnimationFrame)
    }
    if (held) window.dispatchEvent(new KeyboardEvent('keyup', { code: held }))
  })
  console.log(await p.textContent('#report'))
  assert.match(await p.textContent('#report'), /航灯 7\/7/)
  await p.click('#sendLights')
  await p.waitForFunction(() => document.querySelector('#stage').dataset.voices !== '')
  await mkdir('test-results', { recursive: true })
  await p.waitForTimeout(5060)
  await p.screenshot({ path: 'test-results/lanterns.png' })
  await p.waitForFunction(() => document.querySelector('#stage').dataset.voices === '')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
