// Render held frames from real input sequences for inspection on slow software GPUs.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { initial, input, step, hz, opening, finale, curtain, drainKey } from '../public/game.js'
import { song, songs } from '../public/score.js'
import { run } from './sim.js'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 900, height: 510 } })
  await p.setContent('<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas>')
  const js = await build({
    stdin: {
      contents:
        "import {stage} from './public/stage.js';window.draw=stage(document.querySelector('canvas'))",
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  })
  await p.addScriptTag({ content: js.outputFiles[0].text })
  async function frame(s, id, bow = 0) {
    await p.evaluate(
      async (args) => {
        for (let i = 0; i < 4; i++) {
          window.draw(...args)
          await new Promise((r) => setTimeout(r, 120))
        }
      },
      [s, bow ? 'bow' : 'play', s.tick / hz, bow, 900, 510, 1],
    )
    await p.screenshot({ path: 'test-results/' + id + '.png' })
  }
  // Reproducible draw for the rare mid-concert toss.
  const cue = initial(),
    music = songs[0]
  opening(cue, music, () => 0.04)
  while (cue.tick < hz) step(cue, music)
  await frame(cue, 'inhale')
  while (cue.tick < cue.throwTick + hz * 0.53) step(cue, music)
  await frame(cue, 'baton')
  const score = song('poses', 60, 'F3/24', 'G3/24'),
    s = initial(true, 0)
  const advance = (n) => {
    for (let i = 0; i < n; i++) step(s, score)
  }
  advance(7 * hz)
  input(s, 0, drainKey)
  advance(18)
  await frame(s, 'valve')
  input(s, 0, 8)
  advance(60)
  for (let i = 0; i < 3; i++) {
    input(s, 0, 6)
    advance(122)
    await frame(s, ['ouch', 'glare', 'stars'][i])
    input(s, 0, 0)
    advance(71)
  }
  input(s, 1, 3)
  input(s, 0, 6)
  advance(130)
  input(s, 1, 4)
  advance(22)
  await frame(s, 'brush')
  advance(110)
  await frame(s, 'aside')
  for (const mode of ['normal', 'ignore', 'soloist']) {
    const { state } = run(mode, undefined, false, 8, true)
    const start = finale(state).duration - (curtain(state) === 'fight' ? 3.3 : 2.65)
    await frame(state, curtain(state), start + 1.6)
    if (mode === 'soloist') await frame(state, 'laugh', 2.84)
    if (mode === 'normal') {
      await frame(state, 'bow-t', 2.82)
      await frame(state, 'bow-b', 5.27)
    }
  }
} finally {
  await browser.close()
}
