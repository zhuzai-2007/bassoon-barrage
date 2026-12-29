// An off-line render of actual game states. This is not a frame-rate benchmark.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const voyage = !!process.env.VOYAGE,
  finale = !voyage && !!process.env.FINALE
const browser = await chromium.launch({ executablePath: process.env.CHROME })
const dir = await mkdtemp(join(tmpdir(), 'tide-film-'))
try {
  const p = await browser.newPage()
  await p.goto(process.env.BASE_URL || 'http://localhost:4175/')
  let frames = 0
  await p.exposeFunction('writeFrame', async (data) => {
    await writeFile(join(dir, frames + '.jpg'), Buffer.from(data.split(',')[1], 'base64'))
    frames++
    if (frames % 60 === 0) console.log(frames, 'frames')
  })
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {sampler,mix} from './src/theatre/audio.js'
 import {soundscape} from './src/theatre/soundscape.js'
 import {closingTheme,sendLights} from './src/theatre/return.js'
 import {rehearsal,nocturne} from './src/theatre/music.js'
 import {tide as concert} from './src/theatre/band.js'
 import {step,theatre} from './src/theatre/world.js'
 import {renderer} from './src/theatre/view.js'
 import {embark} from './src/theatre/voyage.js'
 window.capture=async({voyage,finale})=>{
 const tide=finale?nocturne([48,55,52,57,53,50,59]):concert
 let rewarded=false
 const rate=46080,ticks=1740,ctx=new OfflineAudioContext(2,ticks*384,rate)
 const canvas=document.createElement('canvas'),draw=renderer(canvas,'cpu')
 const audio=await sampler(ctx),room=soundscape(ctx),r=rehearsal(tide),w=theatre()
 const calls=tide.notes.filter(n=>!n.voice)
 function advance(){
 if(r.beat>=tide.beats){
   if(finale&&!rewarded){
    const notes=closingTheme(r)
    if(!notes)throw Error('missing signal')
    sendLights(w,notes)
    rewarded=true
   }
   step(w,{});return
 }
 const n=calls.find(n=>n.at<=r.beat&&r.beat<n.end)
 const dynamic=r.beat<52?0:r.beat<60?1:2
 step(w,{pitch:n?.m,id:n?.at,breath:true,dynamic},r)
 }
 if(voyage){
 Object.assign(w,{x:2,y:.85,z:34.9,stand:1})
 if(!embark(w))throw Error('could not board')
 }else while(r.beat<(finale?60:48))advance()
 const phrase=[48,55,52,57,53,50,59,null,60,null,55,57,52,50,48]
 function playDeck(tick){
 const i=Math.floor((tick-240)/92)
 step(w,(tick-240)%92<79 && phrase[i]?{pitch:phrase[i],id:i+1,dynamic:1}:{})
 }
 let pause=ctx.suspend(0)
 const rendering=ctx.startRendering()
 for(let tick=0;tick<ticks;tick++){
 await pause
 if(voyage)playDeck(tick)
 else advance()
 mix(audio,w,voyage||rewarded?null:r,.49)
 room.update(w,.49,voyage?!!w.voices[0]:r.beat<tide.beats)
 if(tick%5===0){
 const curtain=w.applause?w.time-w.applause+3.4:0
 const shot=voyage?0:finale?(r.beat<62?5:r.beat<64?1:tick<580?2:4):r.beat<50.15?5:r.beat<53?2:r.beat<56?3:r.beat<60?0:r.beat<64?1:curtain<1?4:6
 if(shot===6)w.listen=27
 draw({w,shot,yaw:.49,elevation:.38,zoom:7.3,size:[848,480,1]})
 await window.writeFrame(canvas.toDataURL('image/jpeg',.96))
 }
 if(tick+1<ticks)pause=ctx.suspend(ctx.currentTime+1/120)
 await ctx.resume()
 }
 const result=await rendering,pcm=new Int16Array(result.length*2)
 let peak=0
 for(let j=0;j<2;j++){
 const data=result.getChannelData(j)
 for(let i=0;i<data.length;i++){peak=Math.max(peak,Math.abs(data[i]));pcm[i*2+j]=Math.round(data[i]*32767)}
 }
 const b64=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(new Blob([pcm]))})
 return {b64,peak,count:voyage?w.lamps:r.entries,claps:w.people.filter(a=>a.applauded).length}
 }`,
    },
    bundle: true,
    write: false,
  })
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const { b64, peak, count, claps } = await p.evaluate((v) => window.capture(v), { voyage, finale })
  console.log({ frames, peak, count, claps })
  assert.equal(frames, 348)
  assert.equal(count, voyage ? 127 : 16)
  if (!voyage) assert.equal(claps, 96)
  assert.ok(peak > 0.01 && peak < 1)
  await mkdir('test-results', { recursive: true })
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-framerate',
      '24',
      '-i',
      join(dir, '%d.jpg'),
      '-f',
      's16le',
      '-ar',
      '46080',
      '-ac',
      '2',
      '-i',
      'pipe:0',
      '-af',
      'volume=' + 0.8 / peak,
      '-ar',
      '48000',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-c:v',
      'libx264',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-y',
      voyage
        ? 'test-results/Voyage.mp4'
        : finale
          ? 'test-results/Lanterns.mp4'
          : 'test-results/Tide.mp4',
    ],
    { input: Buffer.from(b64.split(',')[1], 'base64') },
  )
} finally {
  await browser.close()
  await rm(dir, { recursive: true, force: true })
}
