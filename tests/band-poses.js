import { sendLights } from '../src/theatre/return.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { theatre, step } from '../src/theatre/world.js'
import { repertoire, rehearsal } from '../src/theatre/music.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('test-results', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.setContent(
    '<style>body{margin:0}canvas{width:960px;height:600px}</style><canvas></canvas>',
  )
  const backend = process.env.BACKEND || 'auto'
  const b = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `import {renderer} from './src/theatre/view.js';window.draw=renderer(document.querySelector('canvas'),${JSON.stringify(backend)})`,
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: b.outputFiles[0].text })
  const w = theatre(),
    r = rehearsal(repertoire.find((s) => s.band))
  while (r.beat < 62.08) {
    const n = r.score.notes.find((n) => !n.voice && n.at <= r.beat && r.beat < n.end)
    step(w, { pitch: n?.m, id: n?.at }, r)
  }
  console.log('live seats', w.voices.filter(Boolean).length)
  for (const shot of [1, 2, 3]) {
    await page.evaluate(
      ({ w, shot }) =>
        window.draw({ w, shot, yaw: 0.49, elevation: 0.38, zoom: 7.3, size: [960, 600, 1] }),
      { w, shot },
    )
    await page.screenshot({
      path: 'test-results/tide-' + (backend === 'auto' ? '' : backend + '-') + shot + '.png',
    })
  }
  while (r.beat < r.score.beats) step(w, {}, r)
  for (let j = 0; j < 210; j++) step(w, {})
  if (!w.people.some((a) => a.applauded)) throw Error('no curtain call')
  w.listen = 27
  await page.evaluate(
    (w) => window.draw({ w, shot: 6, yaw: 0, elevation: 0, zoom: 7.3, size: [960, 600, 1] }),
    w,
  )
  await page.screenshot({ path: 'test-results/bow-' + backend + '.png' })
  w.listen = null
  sendLights(w, [48, 55, 52, 57, 53, 50, 59])
  while (w.time < w.finale.start + 5.7) step(w, {})
  await page.evaluate(
    (w) => window.draw({ w, shot: 4, yaw: 0.49, elevation: 0.38, zoom: 7.3, size: [960, 600, 1] }),
    w,
  )
  await page.screenshot({ path: 'test-results/lights-' + backend + '.png' })
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
