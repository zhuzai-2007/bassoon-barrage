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
  await p.click('#start')
  await p.waitForSelector('#intro', { state: 'hidden' })
  await p.keyboard.press('p')
  assert.ok(await p.isVisible('#map'))
  await p.evaluate(async () => {
    const d = document.querySelector('canvas').dataset
    async function walk(code, axis, sign, to) {
      const start = performance.now()
      window.dispatchEvent(new KeyboardEvent('keydown', { code }))
      while (!(sign * (+d[axis] - to) >= 0)) {
        if (performance.now() - start > 9500) throw Error(code + ' stuck at ' + d.x + ',' + d.z)
        await new Promise((r) => setTimeout(r, 12))
      }
      window.dispatchEvent(new KeyboardEvent('keyup', { code }))
    }
    await walk('KeyS', 'z', 1, 4.85)
    await walk('KeyD', 'x', 1, 10.26)
    await walk('KeyW', 'z', -1, 0.24)
    await walk('KeyA', 'x', -1, 3.74)
  })
  await p.keyboard.press('e')
  await p.waitForFunction(() => document.getElementById('stage').dataset.seat === 'duet', null, {
    timeout: 4500,
  })
  await mkdir('test-results', { recursive: true })
  await p.waitForTimeout(1600)
  await p.screenshot({ path: 'test-results/stool.png' })
  await p.selectOption('#programme', '1')
  await p.click('#rehearsal')
  await p.keyboard.down('j')
  await p.waitForFunction(() => +document.getElementById('stage').dataset.elbows > 0, null, {
    timeout: 12000,
  })
  await p.keyboard.up('j')
  await p.waitForTimeout(710)
  await p.keyboard.press('Backquote')
  await p.waitForSelector('#incident')
  await p.click('#filmContact')
  await p.waitForFunction(() =>
    document.getElementById('filmInfo').textContent.includes('0.00 s　接触'),
  )
  const beat = () => p.locator('#stage').getAttribute('data-beat')
  const stopped = await beat()
  await p.waitForSelector('#filmMarks:not([hidden])')
  assert.ok(await p.locator('#filmArm').getAttribute('cx'))
  await p.waitForTimeout(420)
  await p.screenshot({ path: 'test-results/replay.png' })
  await p.click('#filmAngle')
  await p.waitForTimeout(450)
  await p.screenshot({ path: 'test-results/replay-top.png' })
  await p.click('#filmAngle')
  await p.click('#filmPlay')
  await p.waitForTimeout(520)
  assert.equal(await beat(), stopped)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#incident', { state: 'hidden' })
  await p.waitForFunction((n) => +document.querySelector('#stage').dataset.beat > +n, stopped)
  await p.keyboard.press('f')
  await p.waitForFunction(() => +document.getElementById('stage').dataset.tuck === 1)
  await p.keyboard.press('g')
  await p.waitForFunction(() => document.querySelector('#help').textContent.includes('换谱'))
  await p.screenshot({ path: 'test-results/exchange.png' })
  await p.evaluate(async () => {
    let held = ''
    const help = document.querySelector('#help')
    const started = performance.now()
    while (!help.textContent.includes('合排凳')) {
      if (performance.now() - started > 18000) throw Error('missed exchange end')
      const key = document.querySelector('#strip .on')?.firstChild?.textContent || ''
      const next = key === '⇧1' ? 'KeyL' : /^[1-7]$/.test(key) ? 'Digit' + key : ''
      if (held !== next) {
        if (held) window.dispatchEvent(new KeyboardEvent('keyup', { code: held }))
        if (next) window.dispatchEvent(new KeyboardEvent('keydown', { code: next }))
        held = next
      }
      await new Promise(requestAnimationFrame)
    }
    if (held) window.dispatchEvent(new KeyboardEvent('keyup', { code: held }))
  })
  await p.click('#rehearsal')
  console.log(await p.textContent('#report'))
  assert.match(await p.textContent('#report'), /右肘抢拍 1 次/)
  assert.match(await p.textContent('#report'), /收肘之约/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
