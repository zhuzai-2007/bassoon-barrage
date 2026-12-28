import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { theatre, step } from '../src/theatre/world.js'
import { ride } from '../src/theatre/gallery.js'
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
  for (const side of [-1, 1]) {
    const w = theatre()
    Object.assign(w, { x: side * 10.85, z: -4.5, stand: 1, home: false })
    for (let i = 0; i < 932; i++) {
      if (i === 1) ride(w)
      step(w, i > 400 ? { z: 1, pitch: 50, id: 1 } : {})
      if (i === 931) w.lookout = true
      if ([0, 210, 399, 680, 930, 931].includes(i)) {
        await page.evaluate(
          (w) =>
            window.draw({ w, shot: 0, yaw: 0.49, elevation: 0.38, zoom: 7.3, size: [960, 600, 1] }),
          w,
        )
        await page.screenshot({ path: 'test-results/lift-' + (side < 0 ? 'l' : 'r') + i + '.png' })
      }
    }
  }
} finally {
  await browser.close()
}
