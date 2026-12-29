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
  const coords = () =>
    p.evaluate(() => {
      const { x, z } = document.querySelector('canvas').dataset
      return [x, z]
    })
  await p.waitForFunction(() => !!document.querySelector('canvas').dataset.z)
  const origin = await coords()
  await p.keyboard.press('0')
  assert.equal(await p.locator('#seatGrid button').count(), 96)
  const select = async (i) => {
    await p.locator('#seatGrid button').nth(i).click()
    await p.waitForTimeout(400)
    assert.equal(await p.locator('#seatGrid [aria-pressed=true]').count(), 1)
    assert.ok(
      (await p.textContent('#seatName')).startsWith(
        Math.floor(i / 16) + 1 + ' 排 ' + ((i % 16) + 1) + ' 座',
      ),
    )
  }
  await select(0)
  await p.keyboard.press('ArrowLeft')
  await p.keyboard.press('ArrowUp')
  await p.screenshot({ path: 'test-results/house-front.png' })
  await select(95)
  await p.click('#drape')
  await p.waitForFunction(() => document.getElementById('drape').textContent.includes('0.72'))
  await p.waitForTimeout(350)
  await p.screenshot({ path: 'test-results/house-curtain.png' })
  await p.click('#drape')
  await p.waitForFunction(() => document.getElementById('drape').textContent.includes('1.9'))
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('ArrowLeft')
  assert.match(await p.textContent('#seatName'), /^5 排 15 座/)
  await p.keyboard.down('6')
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.pitch === 57)
  await p.screenshot({ path: 'test-results/house-rear.png' })
  await p.keyboard.up('6')
  assert.deepEqual(await coords(), origin)
  await p.click('#rehearsal')
  await select(88)
  await p.click('#scope')
  await p.waitForFunction(
    () => document.querySelector('#scope').getAttribute('aria-pressed') === 'true',
  )
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.beat > -0.15)
  await p.keyboard.down('2')
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.beat > 0.88)
  await p.keyboard.up('2')
  await p.keyboard.down('6')
  await p.waitForFunction(() => +document.querySelector('canvas').dataset.beat > 1.9)
  await p.keyboard.up('6')
  await p.waitForFunction(
    () => document.querySelector('#seatBalance').textContent.includes('伴奏'),
    null,
    { timeout: 3000 },
  )
  await p.waitForFunction(
    () => document.querySelector('#watching').textContent.includes('长号'),
    null,
    { timeout: 2400 },
  )
  await p.waitForTimeout(600)
  await p.screenshot({ path: 'test-results/binoculars.png' })
  await p.click('#scope')
  await select(76)
  await p.screenshot({ path: 'test-results/house-mid.png' })
  await p.keyboard.press('0')
  assert.ok(await p.isHidden('#seatPanel'))
  await p.click('#rehearsal')
  await p.keyboard.press('0')
  await p.keyboard.press('w')
  assert.ok(await p.isHidden('#seatPanel'))
  assert.deepEqual(errors, [])
  console.log('96 seats, arrows, playing and return to stage passed')
} finally {
  await browser.close()
}
