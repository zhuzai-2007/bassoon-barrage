import { walkIn } from './theatre-walk.js'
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
  const walk = (...route) => walkIn(p, ...route)
  await walk(['z', 4.86], ['x', 10.71], ['z', -4.3])
  await p.keyboard.press('f')
  const place = (label) =>
    p.waitForFunction(
      (label) => document.getElementById('place').textContent.includes(label),
      label,
      { timeout: 7000 },
    )
  await place('升降台')
  await p.keyboard.down('6')
  await p.waitForFunction(() => +document.querySelector('#stage').dataset.pitch === 57)
  await p.keyboard.up('6')
  await p.keyboard.press('Escape')
  await p.waitForTimeout(330)
  assert.match(await p.textContent('#place'), /升降台/)
  await p.keyboard.press('Escape')
  await place('右楼座')
  await walk(['z', 2])
  await p.keyboard.press('e')
  await p.waitForTimeout(640)
  await p.screenshot({ path: 'test-results/loft.png' })
  await p.click('#rehearsal')
  await p.waitForFunction(
    () =>
      +document.querySelector('#stage').dataset.beat > -0.15 &&
      document.querySelector('#stage').dataset.beat !== '',
  )
  await p.keyboard.down('2')
  await p.waitForTimeout(620)
  await p.keyboard.up('2')
  await p.waitForFunction(
    () => document.querySelector('#stage').dataset.voices.split(',').length >= 3,
    null,
    { timeout: 2500 },
  )
  await p.screenshot({ path: 'test-results/loft-call.png' })
  await p.click('#rehearsal')
  await p.click('#dismiss')
  await p.keyboard.press('e')
  await walk(['z', -4.38])
  await p.keyboard.press('f')
  await place('升降台')
  await place('舞台 ·')
  await walk(['z', 4.82], ['x', 0])
  assert.ok(await p.isVisible('#tour'))
  assert.deepEqual(errors, [])
  console.log('lift, pause, gallery response and return passed')
} finally {
  await browser.close()
}
