import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { songs } from '../public/score.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1120, height: 680 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const shot = (id) => p.screenshot({ path: 'test-results/' + id + '.png' })
  const click = (id) => p.click('#' + id)
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/bassoon-barrage/')
  await p.waitForSelector('#stage[data-ready]')
  await shot('menu')
  await click('solo')
  await p.keyboard.press('ArrowUp')
  assert.equal(await p.getAttribute('#song2', 'aria-pressed'), 'true')
  await click('b')
  await click('hard')
  await click('song2')
  await shot('programme')
  for (const i of [2, 1, 0]) {
    await click('song' + i)
    assert.equal(await p.getAttribute('#song' + i, 'aria-pressed'), 'true')
    await click('start')
    await p.waitForSelector('#roll')
    assert.ok((await p.innerText('#number')).includes(songs[i].title))
    await p.keyboard.down('Space')
    await p.waitForSelector('#again', { timeout: 70000 })
    await p.keyboard.up('Space')
    await shot('award' + i)
    console.log(await p.innerText('.awards'))
    await click('change')
    assert.match(await p.innerText('#song' + i), /%/)
  }
  await click('easy')
  assert.match(await p.innerText('#song1'), /未演出/)
  await p.reload()
  await p.waitForSelector('#stage[data-ready]')
  await p.waitForTimeout(650)
  await click('honours')
  await shot('wall')
  assert.match(await p.innerText('.archive'), /演出 3 场/)
  await click('history')
  await shot('history')
  assert.equal(await p.locator('.record').count(), 3)
  const [download] = await Promise.all([p.waitForEvent('download'), click('backup')])
  const path = await download.path()
  p.on('dialog', (dialog) => dialog.accept())
  await click('erase')
  assert.equal(await p.locator('.record').count(), 0)
  await p.setInputFiles('#json', {
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await p.waitForSelector('#notice span')
  assert.equal(await p.locator('.record').count(), 0)
  await Promise.all([p.waitForEvent('load'), p.setInputFiles('#json', path)])
  await click('honours')
  await click('history')
  assert.equal(await p.locator('.record').count(), 3)
  await click('back')
  await click('local')
  assert.equal(
    await p
      .locator('.programme b')
      .allInnerTexts()
      .then((a) => a.every((t) => t === '未演出')),
    true,
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
