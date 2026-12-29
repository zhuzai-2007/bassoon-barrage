import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { newKeys, sixKeys } from '../src/theatre/woodwind.js'
import { auditions, byVoice, newValves, valveMask } from '../src/theatre/seating.js'
import { bankFor, banks } from '../src/theatre/music.js'
const browser = await chromium.launch({ executablePath: process.env.CHROME })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = [],
    loaded = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
    if (r.ok()) loaded.add(new URL(r.url()).pathname.split('/').at(-1))
  })
  if (process.env.THEATRE_OFFLINE) {
    await page.context().setOffline(true)
    await page.setContent(await readFile('Harbour-Theatre.html', 'utf8'))
  } else await page.goto((process.env.BASE_URL || 'http://localhost:4175/') + 'theatre.html')
  await page.click('#start')
  await page.waitForSelector('#intro', { state: 'hidden' })
  const played = []
  await mkdir('test-results', { recursive: true })
  for (const [voice, { name }] of auditions) {
    const [prefix, ...roots] = banks[bankFor[voice]]
    if (prefix.length !== 2) continue
    assert.ok(name.includes('*'))
    if (!process.env.THEATRE_OFFLINE)
      for (const m of roots) assert.ok(loaded.has(prefix + m + '.mp3'))
    await page.selectOption('#section', String(voice))
    await page.keyboard.down('i')
    await page.waitForFunction(
      (i) => document.querySelector('canvas').dataset.voices.split(',').includes(String(i)),
      voice,
      { timeout: 3000 },
    )
    await page.waitForTimeout(180)
    if (prefix === 'ST') await page.screenshot({ path: 'test-results/tenor-audition.png' })
    await page.keyboard.up('i')
    await page.waitForFunction(() => !document.querySelector('canvas').dataset.voices)
    played.push(name)
  }
  assert.equal(played.length, 6)
  for (const [voice, { pitch }] of auditions) {
    const seat = byVoice[voice]
    const valves = newValves(seat)
    if (!newKeys(seat) && !valves) continue
    const z = await page.locator('#stage').getAttribute('data-z')
    await page.selectOption('#section', String(voice))
    await page.keyboard.down('i')
    const pads = async (m) => {
      const bits = (valves ? valveMask : sixKeys)(seat.instrument, m)
        .toString(2)
        .padStart(valves ? 3 : 6, '0')
        .split('')
        .reverse()
        .join('')
      await page.waitForFunction(
        (bits) => document.querySelector('canvas').dataset.pads === bits,
        bits,
        { timeout: 3000 },
      )
    }
    await pads(pitch)
    await page.waitForTimeout(470)
    await page.screenshot({ path: 'test-results/keys-' + seat.instrument + '.png' })
    await page.keyboard.press('ArrowUp')
    await pads(pitch + 1)
    if (valves) {
      await page.waitForTimeout(330)
      await page.screenshot({ path: 'test-results/pressed-' + seat.instrument + '.png' })
    }
    await page.keyboard.press('ArrowDown')
    await pads(pitch)
    await page.keyboard.up('i')
    await page.waitForFunction(() => !document.querySelector('canvas').dataset.pads)
    assert.equal(await page.locator('#stage').getAttribute('data-z'), z)
  }
  for (const [voice] of auditions) {
    const s = byVoice[voice],
      name = s.instrument
    if (newKeys(s) || newValves(s)) continue
    await page.selectOption('#section', String(voice))
    await page.keyboard.down('i')
    if (s.section !== 4) {
      await page.keyboard.press('ArrowDown')
      const pos = voice === 6 ? '2.0' : '7.0'
      await page.waitForFunction(
        (pos) => document.getElementById('audition').textContent.includes(pos + ' 把位'),
        pos,
        { timeout: 3000 },
      )
    }
    await page.waitForTimeout(430)
    await page.screenshot({ path: 'test-results/keys-' + name + '.png' })
    await page.keyboard.up('i')
  }
  assert.deepEqual(errors, [])
  console.log(played.join(' · '))
} finally {
  await browser.close()
}
