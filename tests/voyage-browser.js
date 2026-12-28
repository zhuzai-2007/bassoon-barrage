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
  await mkdir('test-results', { recursive: true })
  const walk = async (...route) =>
    p.evaluate(async (route) => {
      const d = document.querySelector('canvas').dataset
      for (const [axis, to] of route) {
        const sign = Math.sign(to - d[axis])
        const code = 'Key' + (axis === 'x' ? (sign > 0 ? 'D' : 'A') : sign > 0 ? 'S' : 'W')
        const start = performance.now()
        window.dispatchEvent(new KeyboardEvent('keydown', { code }))
        while (sign * (to - d[axis]) > 0) {
          if (performance.now() - start > 13000) throw Error(code + ' stuck at ' + d.x + ',' + d.z)
          await new Promise((r) => setTimeout(r, 12))
        }
        window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      }
    }, route)
  await walk(
    ['z', 4.85],
    ['x', 7.46],
    ['z', 15.5],
    ['x', 0.18],
    ['z', 23],
    ['x', 1.97],
    ['z', 34.85],
  )
  await p.waitForTimeout(390)
  await p.screenshot({ path: 'test-results/pier.png' })
  await p.keyboard.press('f')
  await p.waitForFunction(() => document.querySelector('#place').textContent.includes('末班渡船'))
  await p.waitForTimeout(1750)
  assert.ok(await p.isDisabled('#rehearsal'))
  await p.keyboard.press('8')
  assert.equal(await p.isVisible('#parts'), false)
  await p.screenshot({ path: 'test-results/embark.png' })
  for (const note of [1, 3, 2, 6, 5, 7, 4]) {
    await p.keyboard.down(String(note))
    await p.waitForTimeout(449)
    await p.keyboard.up(String(note))
  }
  await p.waitForFunction(
    () => document.querySelector('#route').textContent.includes('七盏'),
    null,
    { timeout: 1800 },
  )
  await p.waitForTimeout(1150)
  await p.screenshot({ path: 'test-results/beacons.png' })
  await p.keyboard.press('f')
  await p.waitForFunction(
    () => document.querySelector('#place').textContent.includes('栈桥'),
    null,
    { timeout: 11000 },
  )
  assert.ok(await p.isEnabled('#rehearsal'))
  assert.match(await p.textContent('#rehearsal'), /回台演夜曲/)
  if (!process.env.THEATRE_OFFLINE) await walk(['z', 28])
  const selected = () => p.textContent('#programme option:checked')
  assert.match(await selected(), /七盏航灯/)
  await p.keyboard.press('8')
  assert.match(await p.textContent('#partsTitle'), /七盏航灯/)
  await p.click('#confirmDesks')
  assert.match(await selected(), /七盏航灯/)
  if (!process.env.THEATRE_OFFLINE) {
    await p.reload()
    await p.click('#start')
    await p.waitForSelector('#intro', { state: 'hidden' })
    const idx = (await p.locator('#programme option').count()) - 1
    await p.selectOption('#programme', { index: idx })
    assert.match(await selected(), /七盏航灯/)
    await p.click('#rehearsal')
    await p.waitForFunction(
      () =>
        +document.querySelector('canvas').dataset.beat > -0.2 &&
        document.querySelector('canvas').dataset.beat !== '',
    )
    await p.keyboard.down('1')
    await p.waitForTimeout(750)
    await p.keyboard.up('1')
    await p.keyboard.down('3')
    await p.waitForTimeout(750)
    await p.keyboard.up('3')
    await p.waitForFunction(
      () => document.querySelector('canvas').dataset.voices.split(',').length > 3,
      null,
      { timeout: 1200 },
    )
    await p.screenshot({ path: 'test-results/nocturne.png' })
  }
  if (process.env.THEATRE_OFFLINE) {
    await p.click('#rehearsal')
    await p.waitForFunction(() => +document.querySelector('canvas').dataset.z < 7)
    assert.ok(await p.isVisible('#desk'))
  }
  assert.deepEqual(errors, [])
  console.log('walked pier, boarded, played, returned to foyer')
} finally {
  await browser.close()
}
