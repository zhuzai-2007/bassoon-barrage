import { chromium } from 'playwright'
import { build } from 'esbuild'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir('test-results', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.setContent(
    '<style>body{margin:0}canvas{width:100%;height:100%}</style><canvas></canvas>',
  )
  const bundle = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {renderer} from './src/theatre/view.js'
 import {step,theatre} from './src/theatre/world.js'
 import {rehearsal,ferry} from './src/theatre/music.js'
 const draw=renderer(document.querySelector('canvas'),${JSON.stringify(process.env.BACKEND || 'auto')})
 window.benchmark=(shot,count)=>{
 const w=theatre(),r=rehearsal(ferry)
 while(r.beat<-.5)step(w,{},r)
 const times=[]
 for(let frame=0;frame<count+2;frame++){
 for(let i=0;i<12;i++)step(w,{pitch:r.beat<1?50:r.beat<2?57:0},r)
 const result=draw({w,shot,yaw:.49+(shot===4?frame*.065:0),elevation:.38,zoom:7.3,size:[1280,800,1]})
 if(frame>=2)times.push(result)
 }
 return times
 }`,
    },
    bundle: true,
    write: false,
  })
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  for (const shot of (process.env.SHOTS || '0,1,2,3,4').split(',').map(Number)) {
    const times = await page.evaluate(({ shot, count }) => window.benchmark(shot, count), {
      shot,
      count: +process.env.COUNT || 10,
    })
    const avg = (k) =>
      Math.round((times.reduce((sum, n) => sum + n[k], 0) / times.length) * 10) / 10
    console.log({
      shot,
      cpu: times[0].cpu,
      software: times[0].software,
      prepare: avg('prepare'),
      submit: avg('submit'),
      wait: avg('wait'),
      calls: avg('calls'),
      triangles: avg('triangles'),
    })
  }
} finally {
  await browser.close()
}
