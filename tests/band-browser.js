import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (!r.ok()) errors.push(r.url())
  })
  if (process.env.THEATRE_OFFLINE) {
    await p.context().setOffline(true)
    await p.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
  } else await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await p.click('#start')
  await p.waitForSelector('#intro', { state: 'hidden' })
  assert.equal(await p.locator('#section option').count(), 18)
  await p.selectOption('#programme', '4')
  await p.keyboard.press('o')
  assert.match(await p.textContent('#shot'), /全景/)
  await p.click('#rehearsal')
  const result = await p.evaluate(async () => {
    const d = document.querySelector('canvas').dataset
    const press = (code, down) =>
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
    const begin = performance.now()
    function wait(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms))
    }
    async function until(beat) {
      while (!d.beat || +d.beat < beat) {
        if (performance.now() - begin > 9500) throw Error('stalled at ' + d.beat)
        await wait(8)
      }
    }
    press('Digit2', true)
    await until(0.96)
    press('Digit2', false)
    press('Digit6', true)
    await until(1.95)
    press('Digit6', false)
    await until(2.2)
    const voices = d.voices,
      roster = document.querySelector('#roster').textContent
    press('KeyG', true)
    press('KeyG', false)
    await until(2.85)
    return { voices, roster, cut: d.voices }
  })
  console.log(result)
  assert.ok(result.voices.split(',').includes('42'))
  assert.match(result.roster, /打击乐就绪/)
  assert.equal(result.cut, '')
  await p.click('#rehearsal')
  assert.match(await p.textContent('#report'), /打击乐进入 1 次/)
  await p.keyboard.press('o')
  await p.keyboard.press('o')
  assert.match(await p.textContent('#shot'), /打击乐/)
  await p.keyboard.press('s')
  assert.match(await p.textContent('#shot'), /跟随/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
