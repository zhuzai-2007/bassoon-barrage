import { spread, pageCount } from './public/guide.js'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const read = (p) => readFileSync(p, 'utf8')
const data = (p, mime) => 'data:' + mime + ';base64,' + readFileSync(p).toString('base64')
const assets = Object.fromEntries(
  readdirSync('public/snd').map((file) => [
    './snd/' + file,
    data('public/snd/' + file, 'audio/mpeg'),
  ]),
)
const style = read('public/style.css').replace(
  './title.woff2',
  data('public/title.woff2', 'font/woff2'),
)
const licenses = ['node_modules/three/LICENSE', 'docs/VSCO-LICENSE', 'docs/FONT-LICENSE']
  .map(read)
  .join('\n')
const plates = Object.fromEntries(
  readdirSync('public/guide')
    .filter((f) => /^[a-z]+\.(jpg|png)$/.test(f))
    .map((f) => [f, data('public/guide/' + f, f.endsWith('jpg') ? 'image/jpeg' : 'image/png')]),
)
const duetAssets = Object.fromEntries(
  Object.entries(assets).filter(([path]) => /\/[BT]\d+\.mp3$/.test(path)),
)
const code = `const offlineGuide=${JSON.stringify(plates)};
const offlineSounds=${JSON.stringify(duetAssets)};
const offlineStage=URL.createObjectURL(new Blob([atob("${readFileSync('public/dist/renderer.js').toString('base64')}")],{type:'text/javascript'}));
${read('public/dist/game.js')}`
const page = read('public/index.html')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + style + '#duo{display:none}</style>')
  .replace(
    /<script src=[^>]*><\/script>/,
    () => '<script type="module">' + code.replaceAll('</script', '<\\/script') + '</script>',
  )
  .replace(
    '</body>',
    () =>
      '<template>' +
      licenses.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template></body>',
  )
writeFileSync('Bassoon-Barrage.html', page)
// A script-free companion that can be sent without the game or read on a phone.
writeFileSync(
  'Bassoon-Guide.html',
  `<!doctype html><html lang="zh-CN">
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>巴松生存指南 · 乐团新成员手册 v0.2.0</title>
<style>${read('public/style.css').replace(/@font-face\s*\{[^}]*\}/, '')}
body{overflow:auto;user-select:text;padding:2rem 0}
.book{margin:1rem auto;max-height:none;break-inside:avoid}
h1{transform:none;text-align:center;font: bold 2rem serif;color:var(--gold);margin:.5rem auto}
@media(max-width:740px){.spread{display:flex;flex-direction:column}.book img{max-width:100%}.book p{font-size:16px}.book .strip img{max-height:48vh}.book figure div{gap:.35rem}}
@media print {body{print-color-adjust:exact}.book{break-before:page;box-shadow:none}h1{display:none}}
</style><body><h1>巴松生存指南 · 演奏指南</h1>
${Array.from({ length: pageCount }, (_, i) => spread(i, plates)).join('')}</body></html>`,
)

// Standalone theatre. Keep the same client and worker as the web build.
const theatreData = {
  sounds: assets,
  worker: readFileSync('public/dist/worker.js').toString('base64'),
}
const theatre = read('public/theatre.html')
  .replace('<a href="./">返回</a>', '')
  .replace(/<a href="\.\/">‹ 离场<\/a\s*>/, '<button onclick="location.reload()">‹ 离场</button>')
  .replace(
    '<script type="module" src="./dist/theatre.js"></script>',
    () =>
      '<script type="application/json" id="embedded">' +
      JSON.stringify(theatreData) +
      '</script>' +
      '<script type="module">' +
      read('public/dist/theatre.js').replaceAll('</script', '<\\/script') +
      '</script>' +
      '<template>' +
      read('public/credits.txt').replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
      '</template>',
  )
if (!theatre.includes('id="embedded"') || theatre.includes('href="./"'))
  throw Error('Theatre packaging failed')
writeFileSync('Harbour-Theatre.html', theatre)
