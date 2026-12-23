import { chromium } from 'playwright'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1152, height: 720 } })
p.on('pageerror', console.error)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text())
})
await p.goto('http://localhost:3000')
await p.waitForSelector('#stage[data-ready]')
await p.waitForTimeout(600)
await p.screenshot({ path: 'test-results/home.png' })
await b.close()
