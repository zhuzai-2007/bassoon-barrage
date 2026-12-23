import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const out = '_site'
mkdirSync(out, { recursive: true })
for (const dir of ['dist', 'snd']) mkdirSync(out + '/' + dir, { recursive: true })
const assets = ['style.css', 'credits.txt', 'title.woff2', 'dist/game.js', 'dist/renderer.js']
for (const name of readdirSync('public/snd')) {
  if (/^[BT]\d+\.mp3$/.test(name)) assets.push('snd/' + name)
}
for (const file of assets) copyFileSync('public/' + file, out + '/' + file)
const html = readFileSync('public/index.html', 'utf8').replace('<html ', '<html data-static ')
if (!html.includes('<html data-static ')) throw Error('Missing static marker')
writeFileSync(out + '/index.html', html)
