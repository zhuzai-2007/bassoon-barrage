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
const code = `const offlineSounds=${JSON.stringify(assets)};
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
