import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 1100, height: 680 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:4175/')
  await p.click('#solo')
  await p.click('#song2')
  await p.click('#b')
  const read = () => p.evaluate(() => localStorage.getItem('bb.concert.v1'))
  const before = await read()
  await p.click('#free')
  await p.waitForSelector('#roll')
  await p.waitForSelector('#again', { timeout: 70000 })
  await p.click('.feedback summary')
  assert.match(await p.locator('.feedback').innerText(), /不记成绩.*[\s\S]*巴松/)
  assert.equal(await read(), before)
  assert.deepEqual(errors, [])
  await p.screenshot({ path: 'test-results/rehearsal.png' })
} finally {
  await b.close()
}
