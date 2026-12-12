// Builds site/index.html from site/index.template.html, filling in the animated icon and the pixel pets.
// Usage: node scripts/build-site.mjs   (npm run build:site also builds the live demo into site/app)
import fs from 'fs'
import { SPECIES, firstCoat } from '../src/pets/sprites.js'

const rr = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x} ${y + h - r} V${y + r} A${r} ${r} 0 0 1 ${x + r} ${y} Z`
const pixels = (rows, pal, cls = '') =>
  rows.map((row, y) => `<g class="${cls}">` + [...row].map((c, x) => (c === '.' ? '' : `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${pal[c]}"/>`)).join('') + '</g>').join('')

const LINES = [
  rr(196, 388, 632, 392, 34),           // monitor
  rr(246, 438, 262, 292, 18),           // big tile
  rr(528, 438, 250, 134, 18),           // top-right tile
  rr(528, 594, 250, 136, 18),           // bottom-right tile
  'M377 502 A82 82 0 1 1 376.9 502',    // timer ring
  'M476 780 V838 M548 780 V838',        // neck
  rr(380, 836, 264, 22, 11),            // base
]

function logo(n) {
  const cat = SPECIES.cat
  return `<svg class="logo-svg" viewBox="80 80 864 864" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="sg${n}" x1="196" y1="0" x2="828" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffb48f"/><stop offset=".5" stop-color="#ff8fab"/><stop offset="1" stop-color="#c9b8ff"/></linearGradient>
    <linearGradient id="sf${n}" x1="100" y1="0" x2="924" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffc7a8"/><stop offset=".5" stop-color="#ff9fbd"/><stop offset="1" stop-color="#b8a6ff"/></linearGradient>
    <linearGradient id="ss${n}" x1="0" y1="414" x2="0" y2="754" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2b2258"/><stop offset=".7" stop-color="#5a3470"/><stop offset="1" stop-color="#c0607a"/></linearGradient>
    <filter id="sl${n}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  </defs>
  <path class="sh-frame" d="${rr(104, 104, 816, 816, 184)}" fill="none" stroke="url(#sf${n})" stroke-width="8"/>
  <g class="sh-fill">
    <path d="${rr(222, 414, 580, 340, 16)}" fill="url(#ss${n})"/>
    <path d="${rr(246, 438, 262, 292, 18)}" fill="rgba(255,255,255,.12)"/>
    <path d="${rr(528, 438, 250, 134, 18)}" fill="rgba(255,255,255,.12)"/>
    <path d="${rr(528, 594, 250, 136, 18)}" fill="#ffb48f"/>
    <rect x="552" y="470" width="150" height="16" rx="8" fill="rgba(255,255,255,.55)"/><rect x="552" y="502" width="196" height="14" rx="7" fill="rgba(255,255,255,.25)"/>
    <rect x="552" y="626" width="120" height="16" rx="8" fill="rgba(0,0,0,.4)"/><rect x="552" y="658" width="176" height="14" rx="7" fill="rgba(0,0,0,.22)"/>
  </g>
  <path class="sh-arc" d="M377 502 A82 82 0 1 1 296 596" fill="none" stroke="#ffb48f" stroke-width="16" stroke-linecap="round"/>
  <g class="sh-glow" filter="url(#sl${n})" stroke="url(#sg${n})" stroke-width="18" fill="none" stroke-linecap="round" stroke-linejoin="round">${LINES.map((d) => `<path d="${d}"/>`).join('')}</g>
  <g class="sh-lines" stroke="url(#sg${n})" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round">${LINES.map((d) => `<path d="${d}"/>`).join('')}</g>
  <g transform="translate(360 222) scale(16)" shape-rendering="crispEdges"><g class="sh-cat">${pixels(cat.sleep, cat.coats.ginger, 'px-row')}</g></g>
  <g class="sh-z" fill="#ffb48f" font-family="Silkscreen, monospace"><text class="z1" x="700" y="250" font-size="64">z</text><text class="z2" x="752" y="196" font-size="46">z</text></g>
</svg>`
}

const parade = Object.entries(SPECIES).map(([k, sp]) => {
  const rows = sp.sit
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length
  return `<div class="parade-pet" data-parade="${k}"><svg viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${pixels(rows, sp.coats[firstCoat(k)])}</svg></div>`
}).join('')

const coats = Object.fromEntries(Object.entries(SPECIES).map(([k, sp]) => [k, Object.fromEntries(Object.entries(sp.coats).map(([c, p]) => [c, [p.b, p.d || p.b]]))]))
const tpl = fs.readFileSync(new URL('../site/index.template.html', import.meta.url), 'utf8')
const html = tpl.replace('{{LOGO1}}', logo(1)).replace('{{LOGO2}}', logo(2)).replace('{{PARADE}}', parade).replace('{{COATS}}', JSON.stringify(coats))
fs.writeFileSync(new URL('../site/index.html', import.meta.url), html)
console.log('Wrote site/index.html')

// Wallpapers page, from the list written by scripts/render-wallpapers.mjs
const wpDir = new URL('../site/wallpapers/', import.meta.url)
const list = JSON.parse(fs.readFileSync(new URL('wallpapers.json', wpDir), 'utf8'))
const mb = (b) => `${(b / 1e6).toFixed(1)} MB`
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const cards = list.map((w) => `      <article class="wp-card${w.resolution.startsWith('2560') ? ' pixel' : ''}">
        <video src="wallpapers/${w.file}" poster="wallpapers/${w.poster}" muted loop playsinline preload="none" aria-label="${esc(w.name)} preview"></video>
        <div class="wp-body">
          <div>
            <h2>${esc(w.name)}</h2>
            <p>${esc(w.blurb)}</p>
            <p class="wp-meta">MP4 · ${w.resolution} · ${mb(w.size)} · 12s loop</p>
          </div>
          <a class="bubble-btn sent" href="wallpapers/${w.file}" download>Download</a>
        </div>
      </article>`).join('\n')
const zip = new URL('study-hub-wallpapers.zip', wpDir)
const wtpl = fs.readFileSync(new URL('../site/wallpapers.template.html', import.meta.url), 'utf8')
fs.writeFileSync(new URL('../site/wallpapers.html', import.meta.url), wtpl.replace('{{CARDS}}', cards).replace('{{ZIPSIZE}}', fs.existsSync(zip) ? mb(fs.statSync(zip).size) : 'zip'))
console.log('Wrote site/wallpapers.html')

// Layouts page, from the library written by scripts/build-layouts.mjs
const lyIndex = JSON.parse(fs.readFileSync(new URL('../site/layouts/index.json', import.meta.url), 'utf8'))
const vibes = [...new Set(lyIndex.layouts.map((l) => l.vibe))]
const filters = ['All', ...vibes].map((v) => `      <button type="button" data-vibe="${v}" aria-pressed="${v === 'All'}">${v}<span>${v === 'All' ? lyIndex.layouts.length : lyIndex.layouts.filter((l) => l.vibe === v).length}</span></button>`).join('\n')
const kind = (l) => l.look.layoutMode === 'free' ? 'Free placement' : `${l.look.columns || 5}×${l.look.rows || 3} grid`
const lyCards = lyIndex.layouts.map((l) => `      <article class="ly-card" data-vibe="${esc(l.vibe)}">
        <img src="layouts/${l.thumb}" alt="${esc(l.name)} layout preview" loading="lazy" width="800" height="450" />
        <div class="ly-body">
          <div class="ly-top"><h2>${esc(l.name)}</h2><span class="ly-vibe">${esc(l.vibe)}</span></div>
          <p>${esc(l.desc)}</p>
          <p class="ly-meta">${l.widgets.length} widget${l.widgets.length > 1 ? 's' : ''} · ${kind(l)} · ${esc(l.look.fontDisplay || 'Geist')}${l.look.petBg?.enabled ? ' · pet' : ''}</p>
          <div class="ly-actions">
            <a class="bubble-btn sent" href="layouts/${l.file}" download="${l.slug}.studyhub.json">Download</a>
            <a class="bubble-btn received" href="app/index.html?layout=${l.slug}" target="_blank" rel="noopener">Try it</a>
          </div>
        </div>
      </article>`).join('\n')
const ltpl = fs.readFileSync(new URL('../site/layouts.template.html', import.meta.url), 'utf8')
fs.writeFileSync(new URL('../site/layouts.html', import.meta.url), ltpl.replaceAll('{{COUNT}}', String(lyIndex.layouts.length)).replace('{{FILTERS}}', filters).replace('{{CARDS}}', lyCards))
console.log('Wrote site/layouts.html')
