import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { theatre, step } from '../src/theatre/world.js'
import { embark } from '../src/theatre/voyage.js'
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
  Object.assign(w, { x: 2, y: 0.85, z: 34.9, stand: 1 })
  if (!embark(w)) throw Error('docking')
  for (let i = 0; i < 2160; i++) {
    const index = Math.floor((i - 270) / 68)
    step(
      w,
      index >= 0 && index < 7 ? { pitch: [48, 50, 52, 53, 55, 57, 59][index], id: index } : {},
    )
    if ([250, 862, 967, 1380, 2000].includes(i)) {
      await page.evaluate(
        (w) =>
          window.draw({
            w,
            shot: 0,
            yaw: Math.PI,
            elevation: 0.38,
            zoom: 7.3,
            size: [960, 600, 1],
          }),
        w,
      )
      await page.screenshot({ path: 'test-results/sail-' + i + '.png' })
    }
  }
} finally {
  await browser.close()
}
