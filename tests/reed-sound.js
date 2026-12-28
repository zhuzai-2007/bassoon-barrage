import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  await p.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  const result = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {sampler} from './src/theatre/audio.js'
 import {voiceFor} from './src/theatre/reeds.js'
 window.audition=async()=>{
   const ctx=new OfflineAudioContext(1,48000*9,48000)
   const a=await sampler(ctx)
   const stops=[]
   for(let j=0;j<9;j++) {
     stops.push(ctx.suspend(j))
     stops.push(ctx.suspend(j+.78))
   }
   const render=ctx.startRendering()
   for(let j=0;j<stops.length;j++){
     await stops[j]
     if(j%2)a.stop(0)
     else a.play(0,voiceFor([48,55,60][(j/2)%3],j,{index:Math.floor(j/6),trim:0}))
     await ctx.resume()
   }
   const data=(await render).getChannelData(0)
   const energy=[],brightness=[]
   for(let j=0;j<9;j++){
     let e=0,h=0
     for(let k=0;k<38000;k++){
       const i=j*48000+k
       if(k<2400)e+=data[i]**2
       h+=(data[i]-data[i+1])**2
     }
     energy.push(e)
     brightness.push(h)
   }
   const pcm=Int16Array.from(data,x=>Math.max(-32767,Math.min(32767,x*32767)))
   const reader=new FileReader()
   const url=await new Promise(done=>{reader.onload=()=>done(reader.result);reader.readAsDataURL(new Blob([pcm]))})
   return {energy,brightness,b64:url.split(',')[1]}
 }`,
    },
    write: false,
    bundle: true,
  })
  await p.addScriptTag({ content: result.outputFiles[0].text })
  const { energy, brightness, b64 } = await p.evaluate(() => window.audition())
  console.log({ energy, brightness })
  assert.ok(brightness.every((v) => v > 0))
  for (let i = 0; i < 3; i++) {
    assert.ok(energy[i + 3] > energy[i + 6])
    assert.ok(brightness[i + 3] > brightness[i + 6])
  }
  await mkdir('test-results', { recursive: true })
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-f',
      's16le',
      '-ar',
      '48000',
      '-ac',
      '1',
      '-i',
      'pipe:0',
      '-b:a',
      '192k',
      '-y',
      'test-results/reeds.mp3',
    ],
    { input: Buffer.from(b64, 'base64') },
  )
} finally {
  await browser.close()
}
