// LRC parsing, LRCLIB lyrics lookup, album-art palette extraction, demo track.

export function parseLrc(text) {
  if (!text) return []
  let offset = 0
  const out = []
  for (const raw of text.split(/\r?\n/)) {
    const off = raw.match(/^\[offset:([+-]?\d+)\]/i)
    if (off) { offset = parseInt(off[1], 10); continue }
    const stamps = [...raw.matchAll(/\[(\d{1,2}):(\d{1,2}(?:[.:]\d{1,3})?)\]/g)]
    if (!stamps.length) continue
    const line = raw.replace(/\[[^\]]*\]/g, '').trim()
    for (const s of stamps) {
      const t = (parseInt(s[1], 10) * 60 + parseFloat(s[2].replace(':', '.'))) * 1000 - offset
      out.push({ t, text: line })
    }
  }
  return out.sort((a, b) => a.t - b.t)
}

export function activeIndex(lines, ms) {
  let lo = 0, hi = lines.length - 1, ans = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lines[mid].t <= ms) { ans = mid; lo = mid + 1 } else hi = mid - 1
  }
  return ans
}

const lyricCache = new Map()
export async function fetchLyrics({ title, artist, album, durationMs }) {
  const key = `${title}::${artist}`.toLowerCase()
  if (lyricCache.has(key)) return lyricCache.get(key)
  const q = new URLSearchParams({ track_name: title, artist_name: artist })
  if (album) q.set('album_name', album)
  if (durationMs) q.set('duration', String(Math.round(durationMs / 1000)))
  let result = { status: 'none', lines: [] }
  try {
    let r = await fetch(`https://lrclib.net/api/get?${q}`)
    let data = r.ok ? await r.json() : null
    if (!data) {
      // fuzzy fallback
      const s = await fetch(`https://lrclib.net/api/search?${new URLSearchParams({ track_name: title, artist_name: artist })}`)
      const list = s.ok ? await s.json() : []
      data = list.find((x) => x.syncedLyrics) || list[0]
    }
    if (data?.syncedLyrics) result = { status: 'synced', lines: parseLrc(data.syncedLyrics) }
    else if (data?.plainLyrics)
      result = { status: 'plain', lines: data.plainLyrics.split('\n').map((text) => ({ t: -1, text })) }
    else if (data?.instrumental) result = { status: 'instrumental', lines: [] }
  } catch {
    result = { status: 'error', lines: [] }
  }
  if (result.status !== 'error') lyricCache.set(key, result)
  return result
}

// Dominant, reasonably vivid colours from an image URL. Falls back if CORS taints the canvas.
const paletteCache = new Map()
export function extractPalette(url) {
  if (!url) return Promise.resolve(null)
  if (paletteCache.has(url)) return Promise.resolve(paletteCache.get(url))
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = c.height = 40
        const g = c.getContext('2d', { willReadFrequently: true })
        g.drawImage(img, 0, 0, 40, 40)
        const { data } = g.getImageData(0, 0, 40, 40)
        const buckets = new Map()
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], gg = data[i + 1], b = data[i + 2]
          const max = Math.max(r, gg, b), min = Math.min(r, gg, b)
          const sat = max ? (max - min) / max : 0
          const lum = (max + min) / 510
          if (lum < 0.08 || lum > 0.95) continue
          const k = ((r >> 5) << 6) | ((gg >> 5) << 3) | (b >> 5)
          const e = buckets.get(k) || { r: 0, g: 0, b: 0, n: 0, w: 0 }
          e.r += r; e.g += gg; e.b += b; e.n++; e.w += 0.3 + sat * 1.7
          buckets.set(k, e)
        }
        const sorted = [...buckets.values()].sort((a, b) => b.w - a.w)
        const picks = []
        for (const e of sorted) {
          const col = [e.r / e.n, e.g / e.n, e.b / e.n].map(Math.round)
          if (picks.every((p) => Math.hypot(p[0] - col[0], p[1] - col[1], p[2] - col[2]) > 70)) picks.push(col)
          if (picks.length === 3) break
        }
        while (picks.length && picks.length < 3) picks.push(picks[picks.length - 1])
        const res = picks.length ? picks.map(boost) : null
        paletteCache.set(url, res)
        resolve(res)
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
}

// push colours toward vivid so the edge glow reads as light
function boost([r, g, b]) {
  const max = Math.max(r, g, b) || 1
  const k = 235 / max
  const avg = (r + g + b) / 3
  return [r, g, b].map((v) => Math.round(Math.min(255, (avg + (v - avg) * 1.35) * k)))
}

export const rgb = (c, a = 1) => (c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : `rgba(255,255,255,${a})`)

// ---- Demo track (original lyrics written for this app) ----
export const DEMO_TRACK = {
  id: 'demo',
  title: 'Desk Lamp',
  artist: 'Study Hub demo',
  album: 'Second Screen Sessions',
  durationMs: 98000,
  art: null,
  palette: [[255, 160, 122], [150, 120, 255], [80, 200, 220]],
}

export const DEMO_LRC = `[00:00.50](soft keys)
[00:04.00]Desk lamp humming, quarter after two
[00:09.00]Coffee's cold but the notes feel new
[00:14.00]Every line I write, I'm a little more sure
[00:19.00]Tabs all closed, just me and the work
[00:25.00]Slow it down, let the minutes fall
[00:30.00]One more page and I'll have it all
[00:35.00]Rain on the window keeps the time
[00:40.00]Every problem's just a step I climb
[00:46.00](breathe)
[00:50.00]Pencil tapping on a steady beat
[00:55.00]Second screen glowing soft and neat
[01:00.00]Hold the thought, don't let it drift
[01:05.00]Focus is a quiet kind of gift
[01:11.00]Slow it down, let the minutes fall
[01:16.00]One more page and I'll have it all
[01:21.00]Rain on the window keeps the time
[01:26.00]Every problem's just a step I climb
[01:32.00](fade out)`

export function demoArt() {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'>
  <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#ff9f7a'/><stop offset='.55' stop-color='#9a7bff'/><stop offset='1' stop-color='#3fc6dc'/></linearGradient></defs>
  <rect width='200' height='200' fill='url(#g)'/>
  <circle cx='140' cy='62' r='26' fill='#fff3e4' opacity='.9'/>
  <path d='M0 150 L30 150 L30 118 L52 118 L52 136 L70 136 L70 96 L96 96 L96 140 L118 140 L118 110 L140 110 L140 150 L168 150 L168 124 L200 124 L200 200 L0 200Z' fill='#151226' opacity='.85'/>
  <g fill='#ffd9a8'><rect x='76' y='104' width='5' height='6'/><rect x='86' y='118' width='5' height='6'/><rect x='38' y='126' width='5' height='6'/><rect x='124' y='120' width='5' height='6'/><rect x='176' y='134' width='5' height='6'/></g>
  </svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
