import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { theatre, step } from '../src/theatre/world.js'
import { startTour, stations } from '../src/theatre/tuning.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('test-results', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  await page.setContent(
    '<style>body{margin:0}canvas{width:960px;height:600px}</style><canvas></canvas>',
  )
  const b = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents:
        "import {renderer} from './src/theatre/view.js';window.draw=renderer(document.querySelector('canvas'))",
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: b.outputFiles[0].text })
  const w = theatre()
  startTour(w, () => 0)
  const s = stations[1]
  Object.assign(w, { x: s.x, z: s.z + 2, stand: 1 })
  for (let k = 0; k < 90; k++) step(w, { pitch: 57, id: 1 })
  async function shoot(name, yaw, zoom = 6) {
    await page.evaluate(
      ({ w, yaw, zoom }) => window.draw({ w, yaw, elevation: 0.21, zoom, size: [960, 600, 1] }),
      { w, yaw, zoom },
    )
    await page.screenshot({ path: 'test-results/' + name + '.png' })
  }
  await shoot('wings-duet', Math.PI / 2 - 0.21)
  w.tuning.manual = true
  await shoot('wings-horn', -2.42, 3.9)
  w.x = -1
  w.z = -10.1
  await shoot('wings-corridor', -1.44)
} finally {
  await browser.close()
}
