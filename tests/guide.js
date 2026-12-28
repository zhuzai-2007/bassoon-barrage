import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
async function standalone(page, file) {
  if (process.env.TEST_CONTENT) await page.setContent(await readFile(file, 'utf8'))
  else await page.goto(pathToFileURL(file).href)
}
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const offline of [false, true]) {
    const p = await b.newPage({
      offline,
      viewport: offline ? { width: 920, height: 550 } : { width: 1280, height: 720 },
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    if (offline) await standalone(p, 'Bassoon-Barrage.html')
    else await p.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/bassoon-barrage/')
    await p.waitForSelector('#stage[data-ready]')
    const shot = (name) =>
      p.screenshot({ path: 'test-results/' + name + (offline ? '-small' : '') + '.png' })
    await p.waitForTimeout(650)
    await shot('foyer')
    await p.click('#guide')
    for (let i = 0; i < 8; i++) {
      await p
        .locator('.book img')
        .evaluateAll((images) => Promise.all(images.map((im) => im.decode())))
      assert.equal(
        await p.locator('.index [aria-pressed=true]').getAttribute('data-page'),
        String(i),
      )
      assert.deepEqual(
        await p
          .locator('.book')
          .evaluate((n) => [n.scrollWidth - n.clientWidth, n.scrollHeight - n.clientHeight]),
        [0, 0],
      )
      if ([0, 1, 3, 4, 6, 7].includes(i)) await shot('guide' + i)
      if (i === 1) await p.keyboard.press('ArrowRight')
      else await p.click('#next')
    }
    await p.click('#guide')
    await p.click('[data-page="4"]')
    await p.click('#prev')
    assert.match(await p.innerText('.book h2'), /红叹号/)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#local')
    assert.deepEqual(errors, [])
    await p.close()
  }
  const reader = await b.newPage({ offline: true, viewport: { width: 390, height: 844 } })
  await standalone(reader, 'Bassoon-Guide.html')
  assert.equal(await reader.locator('.book').count(), 8)
  await reader.locator('img').evaluateAll((images) => Promise.all(images.map((im) => im.decode())))
  assert.ok(await reader.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await reader.screenshot({ path: 'test-results/phone.png' })
} finally {
  await b.close()
}
