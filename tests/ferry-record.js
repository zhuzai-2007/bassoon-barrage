import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir, readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const p = await browser.newPage()
  await p.route('http://localhost/**', async (r) => {
    const path = new URL(r.request().url()).pathname
    if (/^\/snd\/[BTFOCHPUIDSYA]\d+\.mp3$/.test(path))
      await r.fulfill({ body: await readFile('public' + path) })
    else await r.fulfill({ contentType: 'text/html', body: '<title>Test</title>' })
  })
  await p.goto('http://localhost/')
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {sampler} from './src/theatre/audio.js'
 import {ferry,perform,choose,rehearsal} from './src/theatre/music.js'
 window.capture=async()=>{
 const rate=48000,ctx=new OfflineAudioContext(2,Math.ceil(rate*(32*60/84+.5)),rate)
 const audio=await sampler(ctx),r=rehearsal(ferry)
 r.beat=0
 let pause=ctx.suspend(0)
 const rendering=ctx.startRendering()
 while(r.beat<32){
 await pause
 const beat=r.beat
 choose(r,[1,2,3,1,2,1,2,3][Math.floor(beat/4)])
 const target=ferry.notes.find(n=>!n.voice&&n.at<=beat&&n.end>beat)
 perform(r,512/rate,target?.m||0)
 audio.play(0,target)
 for(let i=1;i<=7;i++)audio.play(i,r.voices[i],.42,(i-4)*.19)
 if(r.beat<32)pause=ctx.suspend(ctx.currentTime+512/rate)
 else audio.silence()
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
 return {b64,peak,count:r.entries}
 }`,
    },
    write: false,
    bundle: true,
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const result = await p.evaluate(() => window.capture())
  assert.equal(result.count, 8)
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
      '48000',
      '-ac',
      '2',
      '-i',
      'pipe:0',
      '-af',
      'volume=' + 0.8 / result.peak,
      '-b:a',
      '192k',
      '-y',
      'test-results/ferry.mp3',
    ],
    { input: Buffer.from(result.b64.split(',')[1], 'base64') },
  )
  console.log(result.count, result.peak)
} finally {
  await browser.close()
}
