import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  const b = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {acoustics} from './src/theatre/acoustics.js'
 window.measure=async (z,drop)=>{
 const rate=48000,ctx=new OfflineAudioContext(2,rate*3,rate),room=acoustics(ctx,ctx.destination)
 const src=ctx.createBufferSource()
 src.buffer=ctx.createBuffer(1,1,rate)
 src.buffer.getChannelData(0)[0]=1
 src.connect(room.input)
 room.move(z,drop)
 src.start(.5)
 const out=await ctx.startRendering()
 const l=out.getChannelData(0).slice(rate/2),r=out.getChannelData(1).slice(rate/2)
 const power=(a,b)=>l.slice(rate*a,rate*b).reduce((s,x)=>s+x*x,0)
 return {direct:l[0],early:power(.001,.08),tail:power(.4,1.5),late:power(.95,2),stereo:l.some((x,i)=>x!==r[i])}
 }`,
    },
    bundle: true,
    write: false,
  })
  await p.addScriptTag({ content: b.outputFiles[0].text })
  const [front, back, short, pier] = await p.evaluate(async () =>
    Promise.all(
      [
        [8, 0],
        [15, 0],
        [15, 1],
        [32, 0],
      ].map(([z, d]) => window.measure(z, d)),
    ),
  )
  console.log({ front, back, short, pier })
  for (const sample of [front, back, short, pier]) assert.equal(sample.direct, 1)
  assert.ok(front.stereo && back.stereo && short.stereo)
  assert.ok(front.early > 0 && back.early > front.early)
  assert.ok(back.tail > short.tail * 10 && short.tail > 0)
  assert.ok(back.late > 1e-9 && short.late < 1e-12)
  assert.equal(pier.early + pier.tail, 0)
} finally {
  await browser.close()
}
