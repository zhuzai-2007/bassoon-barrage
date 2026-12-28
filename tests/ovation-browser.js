import { chromium } from 'playwright'
import { ferry, keyName } from '../src/theatre/music.js'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await p.click('#start')
  await p.waitForSelector('#intro', { state: 'hidden' })
  await p.click('#rehearsal')
  const calls = ferry.notes
    .filter((n) => !n.voice)
    .map((n) => {
      const key = keyName(n.m),
        c = key.at(-1)
      return {
        at: n.at,
        code: (/[A-Z]/.test(c) ? 'Key' : 'Digit') + c,
        shiftKey: key.startsWith('⇧'),
      }
    })
  await p.evaluate(async (calls) => {
    const d = document.querySelector('#stage').dataset,
      start = performance.now()
    let last
    while (document.querySelector('#review').hidden) {
      if (performance.now() - start > 33200) throw Error('stalled beat ' + d.beat)
      const note = d.beat ? calls.find((n) => n.at <= +d.beat && +d.beat < n.at + 1) : null
      if (note !== last) {
        if (last) window.dispatchEvent(new KeyboardEvent('keyup', last))
        if (note) window.dispatchEvent(new KeyboardEvent('keydown', note))
        last = note
      }
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    if (last) window.dispatchEvent(new KeyboardEvent('keyup', last))
  }, calls)
  await p.click('#salute')
  await p.waitForTimeout(1430)
  await mkdir('test-results', { recursive: true })
  await p.screenshot({ path: 'test-results/ovation.png' })
  console.log(await p.textContent('#review'))
  assert.match(await p.textContent('#shot'), /观众席/)
  assert.match(await p.textContent('#salute'), /96 鼓掌 \/ [1-9]\d* 起立/)
  await p.keyboard.press('o')
  assert.match(await p.textContent('#shot'), /跟随/)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
