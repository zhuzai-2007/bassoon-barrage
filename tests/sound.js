import { chromium } from 'playwright'
import { build } from 'esbuild'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--autoplay-policy=no-user-gesture-required'],
})
try {
  const p = await b.newPage()
  const bundle = await build({
    stdin: {
      contents: `
import {unlock,perform,silence,volume,stageSound} from './public/audio.js'
import {initial,input,step,hz,opening} from './public/game.js'
import {songs,song,tracks} from './public/score.js'
window.test=async()=>{
 let meter,ctx,record,blobs=[]
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(o,...rest){
 if(o instanceof AudioDestinationNode){
 ctx=this.context
 meter=ctx.createAnalyser();meter.fftSize=8192;meter.smoothingTimeConstant=0;connect.call(this,meter)
 const dest=ctx.createMediaStreamDestination();connect.call(this,dest)
 record=new MediaRecorder(dest.stream);record.ondataavailable=e=>blobs.push(e.data)
 }
 return connect.call(this,o,...rest)
 }
 await unlock()
 const sleep=t=>new Promise(r=>setTimeout(r,t)),samples=[]
 const measure=async(delay=440)=>{
 await sleep(delay)
 const buf=new Float32Array(meter.frequencyBinCount)
 meter.getFloatFrequencyData(buf)
 const peak=Math.max(...buf)
 samples.push([Math.round(buf.indexOf(peak)*ctx.sampleRate/meter.fftSize),Math.round(peak)])
 }
 const scale=song('range',60,'-/5 F3/5','G3/5 -/5')
 let s=initial(false,0)
 for(const key of [1,0,2,3,1]){
 if(s.held)input(s,1,4)
 input(s,1,key)
 for(let i=0;i<(key===1?90:5);i++)step(s,scale)
 perform(s,scale);await measure(key===3?535:430)
 }
 while(s.beat<5)step(s,scale)
 for(const key of [0,1,3]){
 input(s,0,key);for(let i=0;i<(key===3?130:70);i++)step(s,scale)
 perform(s,scale);await measure()
 }
 silence();await sleep(500)
 volume(0);s=initial(false,0); const wet=song("wet",60,"F3/6","-/6");for(let i=0;i<360;i++)step(s,wet);input(s,0,7);for(let i=0;i<16;i++)step(s,wet);perform(s,wet);await measure(385);silence()
 const long=song('hazards',60,'F3/36','-/36')
 s=initial(true,0)
 for(let i=0;i<22*hz;i++)step(s,long)
 perform(s,long);await measure(125);silence();await sleep(350)
 s=initial(true,0);input(s,0,6)
 while(!s.done&&(!s.eta||s.eta>.47))step(s,long)
 perform(s,long);await measure(120);silence()
 // Isolate the baton from notes, count-in, water and audience reactions.
 const empty=song('silent',60,'-/16','-/16')
 s=initial(false,0)
 opening(s,empty,()=>.01)
 while(s.tick<s.throwTick)step(s,empty)
 perform(s,empty);await sleep(750)
 while(s.tick<s.throwTick+1.25*hz)step(s,empty)
 perform(s,empty);await measure(56);silence()
 stageSound('laugh');await measure(67);silence()
 stageSound('fight');await measure(65);silence()
 volume(.68)
 record.start()
 s=initial(false,1)
 const score=songs[0],start=ctx.currentTime
 while(!s.done){
 while(s.tick<=(ctx.currentTime-start)*hz&&!s.done){
 const time=s.tick*score.bpm/(hz*60)-1
 score.parts.forEach((part,r)=>{
 const n=part.find(note=>note.end>time)
 if(n?.m)input(s,r,tracks(n.m,r,false)[0])
 })
 step(s,score)
 }
 perform(s,score)
 await sleep(10)
 }
 await sleep(950)
 await new Promise(resolve=>{record.onstop=resolve;record.stop()})
 window.blob=new Blob(blobs)
 return samples
}
`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  })
  await p.route('**/measure', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Audio test</title>' }),
  )
  await p.goto('http://localhost:3000/measure')
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const readings = await p.evaluate(() => window.test())
  console.log('dominant Hz and dB', readings)
  assert.ok(readings[8][1] > -75, 'drain audible with music fader down')
  assert.ok(readings[9][1] > -70, 'gurgle audible')
  assert.ok(readings[10][1] > -70 && readings[10][0] > 850, 'two-note dodge cue')
  for (const i of [11, 12, 13]) assert.ok(readings[i][1] > -70, 'stage effect ' + i)
  const bytes = await p.evaluate(async () =>
    Array.from(new Uint8Array(await window.blob.arrayBuffer())),
  )
  writeFileSync('test-results/concert.webm', Buffer.from(bytes))
  for (const [i, hz] of [196, 98, 392, 0, 196, 175, 165, 175].entries()) {
    const [freq, db] = readings[i]
    if (!hz) {
      assert.ok(db < readings[0][1] - 20)
      continue
    }
    const ratio = freq / hz
    assert.ok(db > -65 && Math.abs(ratio - Math.round(ratio)) < 0.08)
  }
} finally {
  await b.close()
}
