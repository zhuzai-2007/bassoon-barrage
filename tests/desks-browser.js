import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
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
  await p.click('#start')
  await p.waitForSelector('#intro', { state: 'hidden' })
  await p.keyboard.press('8')
  await p.waitForSelector('#parts[open]')
  assert.equal(await p.locator('#seats button').count(), 46)
  await p.click('[data-preset=solo]')
  await p.keyboard.press('Escape')
  await p.click('#lineup')
  assert.equal(await p.locator('#seats [aria-pressed=true]').count(), 46)
  assert.ok(await p.locator('#seats [data-voice="0"]').isDisabled())
  await p.click('[data-preset=pair]')
  await p.click('#planB')
  await p.click('[data-preset=full]')
  await p.click('[data-voice="6"]')
  assert.equal(await p.locator('#seats [aria-pressed=true]').count(), 45)
  await mkdir('test-results', { recursive: true })
  await p.screenshot({ path: 'test-results/lineup.png' })
  await p.click('#confirmDesks')
  assert.equal(await p.inputValue('#programme'), '4')
  await p.click('#rehearsal')
  const result = await p.evaluate(async () => {
    const d = document.querySelector('canvas').dataset,
      start = performance.now()
    const press = (code, on) =>
      window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
    const until = async (beat) => {
      while (!d.beat || +d.beat < beat) {
        if (performance.now() - start > 14000) throw Error('beat ' + d.beat)
        await new Promise((resolve) => setTimeout(resolve, 10))
      }
    }
    press('Digit2', true)
    await until(0.97)
    press('Digit2', false)
    press('Digit6', true)
    await until(1.95)
    press('Digit6', false)
    await until(2.26)
    const first = d.voices
    press('Digit8', true)
    press('Digit8', false)
    await until(2.62)
    const locked = d.plan
    await until(3.96)
    press('Digit4', true)
    await until(4.96)
    press('Digit4', false)
    press('Digit3', true)
    await until(5.95)
    press('Digit3', false)
    await until(6.24)
    return { first, locked, next: d.plan, second: d.voices }
  })
  console.log(result)
  assert.equal(result.first, '11')
  assert.equal(result.locked, '0')
  assert.equal(result.next, '1')
  assert.ok(!result.second.split(',').includes('6'))
  assert.ok(result.second.includes('42'))
  await p.click('#rehearsal')
  assert.match(await p.textContent('#report'), /打击乐进入 1 次/)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
