import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const b = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await b.newPage()
  await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  const code = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {sampler} from './src/theatre/audio.js'
 import {banks} from './src/theatre/music.js'
 window.checkTone=async()=>{
 const rate=44100, duration=7
 const pitches=banks.bassoon.slice(1)
 const ctx=new OfflineAudioContext(1,rate*duration*pitches.length,rate)
 const audio=await sampler(ctx)
 let pause=ctx.suspend(0)
 const rendered=ctx.startRendering()
 for(const [i,m] of pitches.entries()){
 await pause
 audio.play(0,{id:i,m})
 pause=ctx.suspend(i*duration+6)
 await ctx.resume()
 await pause
 audio.stop(0)
 if(i+1<pitches.length)pause=ctx.suspend((i+1)*duration)
 await ctx.resume()
 }
 const wave=(await rendered).getChannelData(0)
 return pitches.map((pitch,i)=>{
 function rms(start,length){
 let sum=0
 const offset=Math.round((i*duration+start)*rate)
 const n=Math.round(length*rate)
 for(let j=0;j<n;j++)sum+=wave[offset+j]**2
 return Math.sqrt(sum/n)
 }
 return {pitch,first:rms(.3,1),sustain:rms(5,1),release:rms(6.2,.7)}
 })
 }`,
    },
    bundle: true,
    write: false,
  })
  await p.addScriptTag({ content: code.outputFiles[0].text })
  const stats = await p.evaluate(() => window.checkTone())
  console.table(stats)
  for (const { first, sustain, release } of stats) {
    assert.ok(first > 0.001 && sustain > first * 0.12 && sustain < first * 4)
    assert.ok(release < 0.00001)
  }
} finally {
  await b.close()
}
