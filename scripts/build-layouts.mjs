#!/usr/bin/env node
// Builds the layout library in site/layouts/ from scripts/layouts.mjs:
//   - one importable .json per layout, plus all of them in one file
//   - index.json (read by the website and by the app's "More layouts" list)
//   - a thumbnail of each layout, photographed from the real app in demo mode
// Usage: node scripts/build-layouts.mjs [--no-thumbs] [slug ...]
// Thumbnails need Playwright's Chromium and a built app in site/app (npm run build:site).
import { createRequire } from 'module'
import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { LAYOUTS } from './layouts.mjs'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(ROOT, 'site', 'layouts')
const THUMBS = path.join(OUT, 'thumbs')
const args = process.argv.slice(2)
const noThumbs = args.includes('--no-thumbs')
const only = args.filter((a) => !a.startsWith('--'))

// a layout as the app's Import button expects it
const toLayout = (l) => ({
  name: l.name,
  vibe: l.vibe,
  desc: l.desc,
  look: l.look,
  widgets: l.widgets.map((w) => ({
    type: w.type,
    size: w.size,
    hidden: false,
    style: w.style ?? null,
    border: w.border ?? null,
    accent: w.accent ?? null,
    font: w.font ?? null,
    opacity: null,
    locked: false,
    free: w.free ? { x: w.free[0], y: w.free[1], w: w.free[2], h: w.free[3] } : null,
    config: w.cfg || {},
  })),
})
const file = (data) => JSON.stringify({ app: 'study-hub', version: 2, layouts: Array.isArray(data) ? data : [data] }, null, 2) + '\n'

fs.mkdirSync(THUMBS, { recursive: true })
for (const l of LAYOUTS) fs.writeFileSync(path.join(OUT, `${l.slug}.json`), file(toLayout(l)))
fs.writeFileSync(path.join(OUT, 'study-hub-layouts-all.json'), file(LAYOUTS.map(toLayout)))
const index = {
  app: 'study-hub',
  version: 2,
  count: LAYOUTS.length,
  layouts: LAYOUTS.map((l) => ({ slug: l.slug, file: `${l.slug}.json`, thumb: `thumbs/${l.slug}.jpg`, ...toLayout(l) })),
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index) + '\n')
console.log(`Wrote ${LAYOUTS.length} layouts to site/layouts/`)

if (!noThumbs) await thumbs(only.length ? LAYOUTS.filter((l) => only.includes(l.slug)) : LAYOUTS)

async function thumbs(list) {
  const appDir = path.join(ROOT, 'site', 'app')
  if (!fs.existsSync(path.join(appDir, 'index.html'))) throw new Error('Build the app first: npm run build:site')
  const { chromium } = createRequire(import.meta.url)('playwright')
  const port = 4791
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: path.join(ROOT, 'site'), stdio: 'ignore' })
  await new Promise((r) => setTimeout(r, 900))
  const browser = await chromium.launch()
  try {
    for (const l of list) {
      const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
      await page.goto(`http://127.0.0.1:${port}/app/index.html?embed=1&t=21`, { waitUntil: 'networkidle' })
      await page.evaluate((layout) => window.postMessage({ type: 'sh-layout', layout }, '*'), toLayout(l))
      await page.waitForTimeout(2200)
      const png = await page.screenshot({ type: 'jpeg', quality: 82 })
      // downscale to 800×450 in the page itself, so there's no image tool to install
      const small = await page.evaluate(async (b64) => {
        const img = new Image()
        img.src = 'data:image/jpeg;base64,' + b64
        await img.decode()
        const c = document.createElement('canvas')
        c.width = 800; c.height = 450
        const g = c.getContext('2d')
        g.imageSmoothingQuality = 'high'
        g.drawImage(img, 0, 0, 800, 450)
        return c.toDataURL('image/jpeg', 0.84).split(',')[1]
      }, png.toString('base64'))
      fs.writeFileSync(path.join(THUMBS, `${l.slug}.jpg`), Buffer.from(small, 'base64'))
      await page.close()
      process.stdout.write('.')
    }
    console.log(`\nPhotographed ${list.length} layouts`)
  } finally {
    await browser.close()
    server.kill()
  }
}
