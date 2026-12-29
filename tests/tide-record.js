import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  await p.goto(process.env.BASE_URL || 'http://localhost:4175/')
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {sampler,mix} from './src/theatre/audio.js'
 import {rehearsal,nocturne} from './src/theatre/music.js'
 import {tide as original} from './src/theatre/band.js'
 import {exchange} from './src/theatre/exchange.js'
 import {scherzo} from './src/theatre/scherzo.js'
 import {step,theatre,interact,stool} from './src/theatre/world.js'
 window.capture=async({night,duet})=>{
 const tide=duet?scherzo:night?nocturne([48,55,52,57,53,50,59]):original
 const rate=46080,ctx=new OfflineAudioContext(2,Math.ceil(rate*((tide.beats+(duet?8:0))*60/tide.bpm+2)),rate)
 const audio=await sampler(ctx),r=rehearsal(tide),w=theatre()
 if(duet){
 Object.assign(w,{x:stool.x,z:stool.z,y:-stool.drop,sharing:true,sit:true,home:false,yaw:-1.22})
 interact(w)
 for(let i=0;i<120;i++)step(w,{},r)
 }
 r.beat=0
 const played=new Set()

 let pause=ctx.suspend(0)
 const rendering=ctx.startRendering()
 while(r.beat<r.score.beats){
 await pause
 if(duet && !r.trade && !r.duets && r.beat>=6)exchange(w,r)
 const n=r.score.notes.find(n=>!n.voice && n.at<=r.beat && r.beat<n.end)
 step(w,{pitch:n?.m,id:n?.at},r)
 mix(audio,w,r,.49)
 w.voices.forEach((v,i)=>{if(v)played.add(i)})
 if(r.beat<r.score.beats)pause=ctx.suspend(ctx.currentTime+1/120)
 else audio.silence(true)
 await ctx.resume()
 }
 const result=await rendering
 let peak=0
 const pcm=new Int16Array(result.length*2)
 for(let j=0;j<2;j++){
 const data=result.getChannelData(j)
 for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));pcm[i*2+j]=Math.round(data[i]*32767)}
 }
 const b64=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob([pcm]))})
 return {b64,peak,count:duet?r.duets:r.entries,seats:played.size}
 }`,
    },
    write: false,
    bundle: true,
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const duet = !!process.env.DUET
  const result = await p.evaluate((options) => window.capture(options), {
    duet,
    night: !!process.env.VOYAGE,
  })
  assert.equal(result.count, duet ? 1 : 16)
  assert.equal(result.seats, duet ? 4 : 46)
  console.log(result.peak, result.seats)
  assert.ok(result.peak > 0.01 && result.peak < 1)
  await mkdir('test-results', { recursive: true })
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-f',
      's16le',
      '-ar',
      '46080',
      '-ac',
      '2',
      '-i',
      'pipe:0',
      '-af',
      'volume=' + 0.8 / result.peak,
      '-b:a',
      '192k',
      '-y',
      duet
        ? 'test-results/scherzo.mp3'
        : process.env.VOYAGE
          ? 'test-results/nocturne.mp3'
          : 'test-results/tide.mp3',
    ],
    { input: Buffer.from(result.b64.split(',')[1], 'base64') },
  )
  console.log(result.count, result.peak)
} finally {
  await browser.close()
}
