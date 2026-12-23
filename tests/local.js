import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  p.on('websocket', (w) => errors.push(w.url()))
  await p.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('#warning.active')) window.warned = true
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] })
    const post = Worker.prototype.postMessage
    Worker.prototype.postMessage = function (msg, ...args) {
      if (msg[1] === 'play') window.lastState = msg[0]
      return post.call(this, msg, ...args)
    }
  })
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:4173/bassoon-barrage/')
  const shot = (name) => p.screenshot({ path: 'test-results/' + name + '.png' })
  const wait = (t) => p.waitForTimeout(t)
  const state = () => p.evaluate(() => window.lastState)
  const press = (k) => p.keyboard.press(k)
  await p.click('#gear')
  await p.click('#bind3')
  await press('KeyA')
  assert.match(await p.innerText('#probe'), /已分配/)
  await press('KeyF')
  await p.click('#ok')
  await p.click('#local')
  await p.click('#hard')
  await shot('seats')
  await p.click('#start')
  await p.waitForSelector('#second')
  await wait(3200)
  await shot('pair')
  await p.keyboard.down('KeyF')
  await p.keyboard.down('ShiftLeft')
  await press('KeyD')
  await p.keyboard.down('ArrowRight')
  await p.keyboard.up('KeyF')
  await wait(1050)
  await shot('low')
  await p.waitForFunction(() => window.lastState.avoid > 0 && window.lastState.pos === 7)
  await p.keyboard.up('ArrowRight')
  const low = await state()
  assert.ok(await p.evaluate(() => window.warned))
  assert.equal(low.duck, 1)
  assert.equal(low.keys[1], 2)
  assert.equal(low.keys[0], 6)
  assert.ok(low.avoid)
  await p.keyboard.up('ShiftLeft')
  await press('KeyS')
  await p.waitForFunction(() => window.lastState.duck === -1)
  assert.equal((await state()).duck, -1)
  assert.equal((await state()).bumps, 1)
  await p.keyboard.down('ArrowDown')
  await press('KeyD')
  await wait(250)
  await shot('water')
  await p.keyboard.up('ArrowDown')
  await p.waitForFunction(() => !window.lastState.drain && window.lastState.pitch[0] > 0)
  const wet = await state()
  assert.equal(wet.drains, 1)
  assert.ok(!wet.drain && wet.pitch[0])
  assert.equal(wet.keys[1], 2)
  await p.keyboard.down('ShiftLeft')
  await p.keyboard.down('ArrowDown')
  await wait(230)
  await press('Escape')
  await p.keyboard.up('ArrowDown')
  await p.keyboard.up('ShiftLeft')
  await p.click('#resume')
  await p.waitForFunction(
    () => !window.lastState.drain && !window.lastState.held && window.lastState.duck === -1,
  )
  for (let i = 0; i < 3; i++) {
    for (let k = 0; k < 6; k++) await press('ArrowLeft')
    await wait(610)
    for (let k = 0; k < 6; k++) await press('ArrowRight')
    await p.waitForFunction(() => window.lastState.pos >= 6)
  }
  await p.waitForFunction(() => window.lastState.stuns > 0, null, { timeout: 3500 })
  await shot('dizzy')
  await p.waitForSelector('#again', { timeout: 49000 })
  await shot('review')
  console.log(await p.innerText('.result'))
  assert.match(await p.innerText('.awards'), /脑震荡协奏曲/)
  await p.click('#end')
  await p.click('#honours')
  await p.click('#history')
  assert.match(await p.innerText('.record'), /同屏 · 连奏 . 七把/)
  assert.ok((await p.innerText('.record')).includes('擦碰 ' + (await state()).bumps + ' ·'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
