import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { theatre, step, interact } from '../src/theatre/world.js'
import { repertoire, rehearsal } from '../src/theatre/music.js'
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
  for (const mode of ['elbow', 'duck', 'ask']) {
    const w = theatre(),
      r = rehearsal(repertoire[1])
    for (const [x, z, n] of [
      [0, 1, 131],
      [1, 0, 520],
      [0, -1, 236],
      [-1, 0, 337],
    ])
      for (let j = 0; j < n; j++) step(w, { x, z })
    for (let i = 0; i < 140; i++) step(w, { sit: i === 0 })
    if (!w.sharing || w.stand) throw Error([w.x, w.z].join(','))
    if (mode === 'ask') interact(w)
    let duck = false
    while (r.beat < 4.02) {
      if (mode === 'duck' && w.warn) duck = true
      step(w, { duck, pitch: 48 }, r)
    }
    console.log(mode, w.elbows, w.shock, w.slide)
    await page.evaluate(
      (w) => window.draw({ w, yaw: 0.49, elevation: 0.38, zoom: 7.3, size: [960, 600, 1] }),
      w,
    )
    await page.screenshot({ path: 'test-results/' + mode + '.png' })
  }
} finally {
  await browser.close()
}
