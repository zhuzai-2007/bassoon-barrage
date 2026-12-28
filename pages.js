import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const out = '_site'
mkdirSync(out, { recursive: true })
for (const dir of ['dist', 'snd', 'guide']) mkdirSync(out + '/' + dir, { recursive: true })
const assets = [
  'theatre.html',
  'dist/theatre.js',
  'dist/worker.js',
  'style.css',
  'credits.txt',
  'title.woff2',
  'dist/game.js',
  'dist/renderer.js',
]
for (const name of readdirSync('public/snd')) {
  if (/^(?:[BTFOCHPUIDSYA]|LC|SA|ST|SB|BT|EU)\d+\.mp3$/.test(name)) assets.push('snd/' + name)
}
for (const file of readdirSync('public/guide'))
  if (/^[a-z]+\.(jpg|png)$/.test(file)) assets.push('guide/' + file)
for (const file of assets) copyFileSync('public/' + file, out + '/' + file)
const html = readFileSync('public/index.html', 'utf8').replace('<html ', '<html data-static ')
if (!html.includes('<html data-static ')) throw Error('Missing static marker')
writeFileSync(out + '/index.html', html)
