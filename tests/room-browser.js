import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const page = await browser.newPage()
  const built = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {soundscape} from './src/theatre/soundscape.js'
 import {theatre,step} from './src/theatre/world.js'
 import {ferry,rehearsal} from './src/theatre/music.js'
 window.renderRoom=async limit=>{
 const w=theatre(),r=rehearsal(ferry)
 while(r.beat<ferry.beats){
 const n=ferry.notes.find(n=>n.voice===0&&n.at<=r.beat&&n.end>r.beat)
 step(w,{pitch:r.beat<limit?n?.m:0,id:n?.at},r)
 }
 const rate=44100,ctx=new OfflineAudioContext(2,rate*4,rate),room=soundscape(ctx)
 let first=ctx.suspend(.01)
 const rendering=ctx.startRendering()
 const guests=new Set()
 for(let i=0;i<210;i++){
 await first
 step(w,{});step(w,{})
 room.update(w,.49,false)
 w.people.forEach((a,j)=>{if(a.clap>=0)guests.add(j)})
 if(i<209)first=ctx.suspend(.01+(i+1)/60)
 await ctx.resume()
 }
 const out=await rendering
 let peak=0,tail=0,energy=0
 for(let i=0;i<2;i++)out.getChannelData(i).forEach((v,j)=>{
 peak=Math.max(peak,Math.abs(v))
 if(j>3.55*rate)tail=Math.max(tail,Math.abs(v))
 energy+=v*v
 })
 return {guests:guests.size,peak,tail,energy}
 }
 `,
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: built.outputFiles[0].text })
  for (const limit of [0, 2, 20, 32]) {
    const data = await page.evaluate((n) => window.renderRoom(n), limit)
    console.log(limit, data)
    assert.ok(data.tail === 0 && data.peak < 1)
    if (limit < 3) assert.equal(data.peak, 0)
    else {
      assert.ok(data.energy > 0)
      if (limit === 20) assert.ok(data.guests > 0 && data.guests < 96)
      else assert.equal(data.guests, 96)
    }
  }
} finally {
  await browser.close()
}
