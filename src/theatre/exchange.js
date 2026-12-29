import { encore } from './scherzo.js'
import { markSlides, indexBars } from './music.js'

// Pass two bars across the stand. Leave enough time for a preparatory slide,
// and never rewrite the shared library or a note already being played.
export function exchange(w, r) {
  if (!r || r.score.interactive || r.score.practice || r.trade) return
  const start = Math.max(0, 4 * Math.ceil((r.beat + 1.25) / 4))
  const end = start + 8
  if (!w.sharing || !w.sit || w.stand) return '长号手指了指身边的绿凳。「坐近点，咱俩才好换谱。」'
  if (end > (r.score.coda ?? r.score.beats)) return '长号手翻到谱底。「剩下的纸只够写个再见。」'
  const notes = r.score.notes
    .map((n) => {
      const copy = { ...n }
      if (n.at >= start && n.at < end) {
        copy.voice = n.voice ? 0 : 6
        delete copy.slide
      }
      return copy
    })
    .sort((a, b) => a.at - b.at)
  r.score = { ...r.score, notes }
  markSlides(r.score)
  r.barsOfMusic = indexBars(r.score)
  r.trade = { start, end, total: 0, good: 0, over: 0, left: false }
  return (
    (w.elbows
      ? '「上次给你的是肘，这次给你主旋律。」'
      : '「借你两小节主旋律。别把我那口气也借走。」') +
    '　第 ' +
    (1 + start / 4) +
    ' 小节换谱'
  )
}

export function followExchange(w, r, pitch, dt, beat) {
  const t = r.trade
  if (!t || beat < t.start) return
  t.left ||= !w.sharing || !w.sit
  if (r.target) {
    t.total += dt
    if (pitch && Math.abs(pitch - r.target.m) <= 0.35) t.good += dt
  } else if (pitch) t.over += dt
  if (r.beat < t.end) return
  r.trade = null
  r.duets++
  const quality = t.good / (t.total + t.over || 1)
  r.bestDuet = Math.max(r.bestDuet, quality)
  if (t.left) return '长号手把谱放回架上。「下次别演到一半去赶船啊。」'
  if (quality < 0.8) return '长号手　「主旋律是有点烫手。再换两小节？」'
  r.partners = true
  w.partner = true
  for (const guest of w.people) {
    if (guest.hit && guest.witnessed <= w.time && guest.heard > 0) guest.reconciled = true
  }
  if (r.score.scherzo && !r.score.coda) {
    const coda = r.score.beats
    r.score = { ...r.score, coda, beats: coda + 8, notes: [...r.score.notes, ...encore(coda)] }
    markSlides(r.score)
    r.barsOfMusic = indexBars(r.score)
    return '「收肘，算我答应了。」后排小鼓手又递来两小节。'
  }
  return '长号手在谱上画了个小弯钩。「这是收肘记号。往后坐我旁边就行。」'
}
