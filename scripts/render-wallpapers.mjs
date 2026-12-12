#!/usr/bin/env node
// Renders the downloadable live wallpapers in site/wallpapers/ as seamless MP4 loops.
//   node scripts/render-wallpapers.mjs [id ...]
// Needs ffmpeg and Playwright's Chromium. Each scene is stepped frame by frame (no real-time
// timing), then the last FADE seconds are crossfaded into the first so the loop has no seam.
import { build } from 'esbuild'
import { createRequire } from 'module'
import { execFileSync } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { fileURLToPath } from 'url'

// Playwright is loaded with require so a global install works too (npm i -D playwright && npx playwright install chromium)
const { chromium } = createRequire(import.meta.url)('playwright')
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'site', 'wallpapers')
const LOOP = 12 // seconds in the final loop
const FADE = 2 // seconds crossfaded at the seam

export const WALLPAPERS = [
  { id: 'cozy-room', name: 'Cozy Room', kind: 'pixel', scene: 'room', blurb: 'Rain on the window, string lights and a desk lamp glowing in the corner.' },
  { id: 'cozy-room-mochi', name: 'Cozy Room with Mochi', kind: 'pixel', scene: 'room', pet: { species: 'cat', coat: 'ginger', mode: 'sleep', x: 89, bottom: 138 }, blurb: 'Same room, with Mochi asleep on the rug.' },
  { id: 'pixel-sunset', name: 'Pixel Sunset', kind: 'pixel', scene: 'sunset', blurb: 'A retro sun sinking into the sea, with a palm tree swaying and birds passing.' },
  { id: 'pixel-sunset-biscuit', name: 'Pixel Sunset with Biscuit', kind: 'pixel', scene: 'sunset', pet: { species: 'dog', coat: 'shiba', mode: 'walk', x0: 12, x1: 176, bottom: 142 }, blurb: 'Biscuit the shiba trotting up and down the beach.' },
  { id: 'night-city', name: 'Lo-fi Night City', kind: 'canvas', scene: 'city', blurb: 'Windows flicking on across a purple skyline, stars, and a train passing over the rail.' },
  { id: 'rain-window', name: 'Rain on Window', kind: 'canvas', scene: 'rain', blurb: 'Drops sliding down the glass over soft city bokeh.' },
]

const ENTRY = `
import { PW, PH, roomSetup, roomDraw, sunsetSetup, sunsetDraw } from './src/wallpapers/pixelScenes.js'
import { cityLayers, cityFrame, rainSetup, rainFrame } from './src/wallpapers/canvasScenes.js'
import { SPECIES } from './src/pets/sprites.js'
window.WP = { PW, PH, roomSetup, roomDraw, sunsetSetup, sunsetDraw, cityLayers, cityFrame, rainSetup, rainFrame, SPECIES }
`

// Runs in the page: builds a renderer for one wallpaper and returns a frame(i) -> dataURL function.
function pageSetup({ w, fps, loopMs }) {
  const WP = window.WP
  const Z = [['####', '..#.', '.#..', '####'], ['###', '.#.', '###']]
  const drawRows = (g, rows, pal, x, y, flip, s = 1) => {
    const W = Math.max(...rows.map((r) => r.length))
    rows.forEach((row, ry) => [...row].forEach((c, rx) => {
      if (c === '.') return
      g.fillStyle = pal[c] || pal.b
      g.fillRect((flip ? x + (W - 1 - rx) * s : x + rx * s), y + ry * s, s, s)
    }))
  }
  const closeEyes = (rows) => { let f = -1; return rows.map((r, i) => (!/[ew]/.test(r) ? r : f < 0 ? ((f = i), r.replace(/[ew]/g, 'b')) : r.replace(/[ew]/g, 'o'))) }
  const drawPet = (g, p, t) => {
    const sp = WP.SPECIES[p.species]
    const pal = sp.coats[p.coat]
    if (p.mode === 'sleep') {
      let rows = sp.sleep || closeEyes(sp.sit)
      const inhale = (t % 3000) / 3000 < 0.5
      if (inhale) rows = [...rows.slice(0, 5), rows[5], ...rows.slice(5)]
      g.fillStyle = 'rgba(0,0,0,.28)'
      g.fillRect(p.x + 2, p.bottom, (rows[0].length - 1) * 2, 1)
      drawRows(g, rows, pal, p.x, p.bottom - rows.length * 2, false, 2)
      // two z's drifting up on a 3s cycle
      ;[0, 1500].forEach((off, k) => {
        const u = ((t + off) % 3000) / 3000
        const glyph = Z[k]
        g.globalAlpha = Math.max(0, Math.sin(u * Math.PI))
        drawRows(g, glyph, { '#': '#ffb48f' }, p.x + 30 + k * 6 + Math.round(u * 4), p.bottom - rows.length * 2 - 6 - Math.round(u * 12), false)
        g.globalAlpha = 1
      })
    } else {
      // walk right for half the loop, back for the other half; hops every 400ms
      const u = (t % loopMs) / loopMs
      const right = u < 0.5
      const x = Math.round(right ? p.x0 + (p.x1 - p.x0) * (u * 2) : p.x1 - (p.x1 - p.x0) * ((u - 0.5) * 2))
      const hop = Math.round(Math.abs(Math.sin((Math.PI * (t % 400)) / 400)) * 5)
      const rows = sp.sit
      g.fillStyle = 'rgba(0,0,0,.25)'
      g.fillRect(x + 6, p.bottom, (rows[0].length - 6) * 2, 1)
      drawRows(g, rows, pal, x, p.bottom - rows.length * 2 - hop, !right, 2)
    }
  }

  const c = document.createElement('canvas')
  document.body.appendChild(c)
  const dt = 1000 / fps
  if (w.kind === 'pixel') {
    c.width = WP.PW
    c.height = WP.PH
    const g = c.getContext('2d')
    const st = w.scene === 'room' ? WP.roomSetup() : WP.sunsetSetup()
    const draw = w.scene === 'room' ? WP.roomDraw : WP.sunsetDraw
    window.frame = (i) => {
      const t = i * dt
      draw(g, st, t, dt)
      if (w.pet) drawPet(g, w.pet, t)
      return c.toDataURL('image/png')
    }
  } else {
    c.width = 1920
    c.height = 1080
    c.style.width = '1920px'
    c.style.height = '1080px'
    const g = c.getContext('2d')
    // drawn at 1280×720 logical size and 1.5× pixel density, like the app on a laptop display
    g.setTransform(1.5, 0, 0, 1.5, 0, 0)
    const st = w.scene === 'city' ? WP.cityLayers(g, 1280, 720) : WP.rainSetup(g, 1280, 720)
    const draw = w.scene === 'city' ? WP.cityFrame : WP.rainFrame
    window.frame = (i) => {
      draw(g, 1280, 720, st, i * dt, dt)
      return c.toDataURL('image/jpeg', 0.95)
    }
  }
}

async function main() {
  const only = process.argv.slice(2)
  const list = WALLPAPERS.filter((w) => !only.length || only.includes(w.id))
  fs.mkdirSync(OUT, { recursive: true })
  const bundle = await build({ stdin: { contents: ENTRY, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'iife', write: false })
  const js = bundle.outputFiles[0].text
  const browser = await chromium.launch()
  for (const w of list) {
    const fps = w.kind === 'pixel' ? 15 : 30 // pixel scenes tick at 15fps in the app too
    const total = Math.round((LOOP + FADE) * fps)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-'))
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    await page.setContent('<body style="margin:0;background:#000"></body>')
    await page.addScriptTag({ content: js })
    await page.evaluate(pageSetup, { w, fps, loopMs: LOOP * 1000 })
    const ext = w.kind === 'pixel' ? 'png' : 'jpg'
    for (let i = 0; i < total; i++) {
      const url = await page.evaluate((i) => window.frame(i), i)
      fs.writeFileSync(path.join(tmp, `f${String(i).padStart(5, '0')}.${ext}`), Buffer.from(url.split(',')[1], 'base64'))
    }
    await page.close()

    // 1) frames -> high-quality intermediate at full size
    const full = path.join(tmp, 'full.mp4')
    const scale = w.kind === 'pixel' ? ['-vf', 'scale=2560:1440:flags=neighbor'] : []
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(tmp, `f%05d.${ext}`), ...scale,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv420p', full])
    // 2) seamless loop: the first FADE seconds blend from the clip's tail into its head
    const out = path.join(OUT, `${w.id}.mp4`)
    const fc = `[0]split=3[a][b][c];` +
      `[a]trim=start=${FADE}:end=${LOOP},setpts=PTS-STARTPTS[mid];` +
      `[b]trim=start=${LOOP}:end=${LOOP + FADE},setpts=PTS-STARTPTS[tail];` +
      `[c]trim=start=0:end=${FADE},setpts=PTS-STARTPTS[head];` +
      `[tail][head]blend=all_expr='A*(1-T/${FADE})+B*(T/${FADE})'[x];[x][mid]concat=n=2:v=1[v]`
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', full, '-filter_complex', fc, '-map', '[v]',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', w.kind === 'pixel' ? '16' : '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out])
    // 3) poster for the gallery card
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '3', '-i', out, '-frames:v', '1', '-vf', `scale=960:-2${w.kind === 'pixel' ? ':flags=neighbor' : ''}`, '-q:v', '3', path.join(OUT, `${w.id}.jpg`)])
    fs.rmSync(tmp, { recursive: true, force: true })
    const mb = (fs.statSync(out).size / 1e6).toFixed(1)
    console.log(`✓ ${w.id}.mp4  ${mb} MB`)
  }
  await browser.close()
  fs.writeFileSync(path.join(OUT, 'wallpapers.json'), JSON.stringify(WALLPAPERS.map((w) => ({
    id: w.id, name: w.name, blurb: w.blurb, file: `${w.id}.mp4`, poster: `${w.id}.jpg`,
    size: fs.existsSync(path.join(OUT, `${w.id}.mp4`)) ? fs.statSync(path.join(OUT, `${w.id}.mp4`)).size : 0,
    resolution: w.kind === 'pixel' ? '2560×1440' : '1920×1080',
  })), null, 2) + '\n')
  // one zip with every loop, for the "Download all" button (stored, since MP4s don't compress further)
  const zip = path.join(OUT, 'study-hub-wallpapers.zip')
  fs.rmSync(zip, { force: true })
  execFileSync('zip', ['-q', '-0', zip, ...WALLPAPERS.map((w) => `${w.id}.mp4`)], { cwd: OUT })
  console.log('✓ study-hub-wallpapers.zip  — now run: node scripts/build-site.mjs')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main().catch((e) => { console.error(e); process.exit(1) })
