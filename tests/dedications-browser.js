import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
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
  await mkdir('test-results', { recursive: true })
  await p.click('#openBand')
  await p.waitForSelector('#desk')
  for (let i = 0; i < 4; i++) await p.keyboard.press('o')
  const beat = (n) =>
    p.waitForFunction((n) => {
      const d = document.querySelector('#stage').dataset
      return d.beat !== '' && +d.beat >= n
    }, n)
  await beat(0)
  await p.keyboard.down('2')
  await beat(1)
  await p.keyboard.up('2')
  await p.keyboard.down('6')
  await beat(2)
  await p.keyboard.up('6')
  await beat(4)
  await p.keyboard.down('4')
  await beat(5)
  await p.keyboard.up('4')
  await p.keyboard.down('3')
  await beat(6)
  await p.keyboard.up('3')
  await beat(8.1)
  await p.screenshot({ path: 'test-results/programmes.png' })
  await p.keyboard.press('0')
  await p.waitForSelector('#seatGrid .signed')
  const count = await p.locator('#seatGrid .signed').count()
  assert.ok(count > 0)
  await p.locator('#seatGrid .signed').first().click()
  assert.match(await p.textContent('#wish'), /回赠/)
  await p.waitForTimeout(650)
  await p.screenshot({ path: 'test-results/inscription.png' })
  if (!process.env.THEATRE_OFFLINE) {
    await p.reload()
    await p.click('#start')
    await p.waitForSelector('#intro', { state: 'hidden' })
    await p.keyboard.press('0')
    await p.waitForSelector('#seatGrid .signed')
    assert.equal(await p.locator('#seatGrid .signed').count(), count)
  }
  assert.deepEqual(errors, [])
  console.log(count, 'signed programmes')
} finally {
  await b.close()
}
