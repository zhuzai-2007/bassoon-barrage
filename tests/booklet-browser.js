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
  await p.waitForFunction(
    () =>
      document.querySelector('#stage').dataset.beat !== '' &&
      +document.querySelector('#stage').dataset.beat >= 0,
  )
  await p.keyboard.down('2')
  await p.waitForTimeout(760)
  await p.keyboard.up('2')
  await p.waitForFunction(
    () => document.querySelector('#stage').dataset.voices.split(',').length > 6,
  )
  await p.keyboard.press('Escape')
  await p.waitForSelector('#booklet')
  const beat = () => p.locator('#stage').getAttribute('data-beat')
  const stopped = await beat()
  assert.equal(await p.locator('.chairChart button').count(), 46)
  assert.ok((await p.locator('.chairChart .sounding').count()) > 5)
  await p
    .locator('.chairChart button')
    .filter({ hasText: /长号 1$/ })
    .last()
    .click()
  assert.match(await p.textContent('.partInfo'), /点奏人/)
  await p.screenshot({ path: 'test-results/booklet.png' })
  await p.setViewportSize({ width: 940, height: 560 })
  for (let i = 1; i < 5; i++) {
    await p.locator('#contents button').nth(i).click()
    assert.equal(await p.locator('#leaf .entry').count(), i === 2 ? 6 : 4)
    assert.ok(
      await p.evaluate(
        () =>
          document.getElementById('booklet').scrollWidth <=
          document.getElementById('booklet').clientWidth,
      ),
    )
  }
  await p.screenshot({ path: 'test-results/leaf.png' })
  assert.equal(await beat(), stopped)
  await p.click('#resume')
  await p.waitForFunction((n) => +document.querySelector('#stage').dataset.beat > +n, stopped)
  await p.click('#pause')
  await p.waitForSelector('#booklet')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#booklet', { state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('46 chairs, paused score, guide and resume passed')
} finally {
  await b.close()
}
