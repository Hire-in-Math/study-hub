// Low-resolution pixel-art scenes drawn at 256×144 and scaled up with nearest-neighbour.
export const PW = 256
export const PH = 144

const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) }

// ---------------- Cozy Room ----------------
export function roomSetup() {
  const r = rng(11)
  const stars = Array.from({ length: 26 }, () => ({ x: 44 + r() * 88, y: 22 + r() * 40, p: r() * 6 }))
  const rain = Array.from({ length: 40 }, () => ({ x: 42 + r() * 92, y: 20 + r() * 64, v: 0.6 + r() * 0.5 }))
  const bulbs = Array.from({ length: 22 }, (_, i) => {
    const x = 8 + i * 11
    const t = (x - 128) / 120
    return { x, y: 6 + Math.round(7 * (1 - t * t)), c: ['#ffcf7a', '#ff8fab', '#8fd3ff', '#b8f28f'][i % 4], p: r() * 6 }
  })
  const books = []
  let bx = 164
  while (bx < 232) {
    const w = 3 + Math.floor(r() * 3)
    books.push({ x: bx, w, h: 8 + Math.floor(r() * 6), c: ['#c2675a', '#e0b45c', '#5a8fc2', '#7aa86b', '#a77bc4', '#d98a5c'][Math.floor(r() * 6)] })
    bx += w + (r() < 0.2 ? 2 : 0)
  }
  const cityWin = Array.from({ length: 30 }, () => ({ x: 44 + Math.floor(r() * 88), y: 66 + Math.floor(r() * 16), on: r() < 0.6 }))
  return { stars, rain, bulbs, books, cityWin, r }
}

export function roomDraw(g, st, t) {
  // wall
  R(g, '#231a30', 0, 0, PW, 112)
  for (let y = 0; y < 112; y += 4) R(g, y % 8 ? '#251c33' : '#221a2f', 0, y, PW, 2)
  R(g, '#2e2238', 0, 96, PW, 16) // wainscot
  R(g, '#3a2b40', 0, 95, PW, 1)
  // window frame + sky
  R(g, '#3d2a2c', 38, 16, 100, 74)
  const sky = ['#0c0d26', '#121338', '#1a1844', '#25204f', '#33275a', '#45305f', '#5a3862']
  sky.forEach((c, i) => R(g, c, 42, 20 + i * 10, 92, 10))
  for (const s of st.stars) {
    const a = 0.5 + 0.5 * Math.sin(t / 700 + s.p)
    if (a > 0.35) R(g, a > 0.8 ? '#ffffff' : '#9aa0d0', Math.round(s.x), Math.round(s.y), 1, 1)
  }
  // moon
  g.fillStyle = 'rgba(255,230,190,0.12)'
  g.beginPath(); g.arc(116, 34, 12, 0, 7); g.fill()
  R(g, '#fff1d6', 112, 30, 8, 8); R(g, '#fff1d6', 111, 31, 10, 6); R(g, '#e9d6b8', 114, 32, 2, 2)
  // city in the window
  const city = [[42, 70, 12], [54, 62, 10], [64, 72, 14], [78, 58, 9], [87, 66, 15], [102, 60, 11], [113, 70, 9], [122, 64, 12]]
  city.forEach(([x, y, w]) => R(g, '#0d0b1c', x, y, w, 90 - y))
  for (const c of st.cityWin) if (c.on) R(g, '#ffcf8a', c.x, c.y, 1, 1)
  if (st.r() < 0.03) { const c = st.cityWin[Math.floor(st.r() * st.cityWin.length)]; c.on = !c.on }
  // rain on the glass
  g.fillStyle = 'rgba(170,200,255,0.45)'
  for (const d of st.rain) {
    d.y += d.v * 1.6
    if (d.y > 86) { d.y = 20; d.x = 42 + st.r() * 92 }
    g.fillRect(Math.round(d.x), Math.round(d.y), 1, 3)
  }
  // mullions
  R(g, '#3d2a2c', 87, 20, 2, 70); R(g, '#3d2a2c', 42, 52, 92, 2)
  // curtains
  for (const [x, dir] of [[28, 1], [134, -1]]) {
    R(g, '#6b3a4e', x, 12, 14, 82)
    for (let k = 0; k < 4; k++) R(g, '#5a2f42', x + 2 + k * 3, 12, 1, 82)
    R(g, '#7d4860', x + (dir > 0 ? 12 : 0), 12, 2, 82)
  }
  R(g, '#2b1d20', 24, 10, 128, 3) // rod
  // sill + plant
  R(g, '#4f3833', 34, 88, 108, 4); R(g, '#3a2925', 34, 91, 108, 1)
  R(g, '#b5654a', 120, 81, 8, 7); R(g, '#9a5440', 120, 86, 8, 2)
  R(g, '#6fbf73', 121, 74, 2, 7); R(g, '#5aa660', 124, 72, 2, 9); R(g, '#7fd184', 126, 76, 3, 5); R(g, '#6fbf73', 118, 77, 3, 4)
  // string lights
  g.fillStyle = '#1a1420'
  st.bulbs.forEach((b, i) => { if (i) { const p = st.bulbs[i - 1]; for (let x = p.x; x < b.x; x++) g.fillRect(x, Math.round(p.y + ((b.y - p.y) * (x - p.x)) / (b.x - p.x)), 1, 1) } })
  for (const b of st.bulbs) {
    const on = 0.55 + 0.45 * Math.sin(t / 900 + b.p)
    g.fillStyle = b.c
    g.globalAlpha = 0.18 * on
    g.beginPath(); g.arc(b.x + 0.5, b.y + 2, 4, 0, 7); g.fill()
    g.globalAlpha = 0.6 + 0.4 * on
    g.fillRect(b.x, b.y + 1, 2, 2)
    g.globalAlpha = 1
  }
  // shelf + books + cactus
  R(g, '#4a3430', 160, 44, 82, 3)
  for (const b of st.books) { R(g, b.c, b.x, 44 - b.h, b.w, b.h); R(g, 'rgba(0,0,0,.18)', b.x + b.w - 1, 44 - b.h, 1, b.h) }
  R(g, '#b5654a', 234, 39, 6, 5); R(g, '#7fbf6a', 235, 31, 4, 8); R(g, '#7fbf6a', 233, 34, 2, 3); R(g, '#ff8fab', 236, 30, 2, 1)
  // framed picture
  R(g, '#3d2a2c', 172, 56, 30, 22); R(g, '#f3d9a8', 174, 58, 26, 18); R(g, '#e8a27a', 174, 66, 26, 10)
  R(g, '#7a5a8c', 178, 64, 8, 12); R(g, '#5c466e', 186, 68, 10, 8); R(g, '#fff1d6', 192, 60, 3, 3)
  // lamp glow
  const glow = g.createRadialGradient(232, 86, 2, 232, 98, 60)
  glow.addColorStop(0, 'rgba(255,200,120,0.32)')
  glow.addColorStop(1, 'rgba(255,200,120,0)')
  g.fillStyle = glow
  g.fillRect(160, 50, 96, 94)
  // desk
  R(g, '#5a3d32', 168, 100, 84, 4); R(g, '#47302a', 168, 104, 84, 2)
  R(g, '#47302a', 172, 106, 3, 26); R(g, '#47302a', 246, 106, 3, 26)
  // monitor
  R(g, '#15131c', 186, 76, 38, 24); R(g, '#1c2a48', 188, 78, 34, 18)
  const blink = Math.floor(t / 600) % 2
  R(g, '#8fd3ff', 191, 82, 18, 1); R(g, '#ffb48f', 191, 86, 24, 1); R(g, '#c9b8ff', 191, 90, 12, 1); if (blink) R(g, '#ffffff', 204, 90, 2, 1)
  R(g, '#15131c', 203, 96, 4, 4); R(g, '#15131c', 198, 99, 14, 1)
  // lamp
  R(g, '#2b2230', 236, 98, 8, 2); R(g, '#2b2230', 239, 84, 2, 14); R(g, '#e0b45c', 233, 78, 12, 6); R(g, '#fff1c4', 235, 84, 8, 1)
  // mug + steam
  R(g, '#e8e0d6', 176, 93, 6, 7); R(g, '#e8e0d6', 182, 95, 2, 3); R(g, '#c9b8ff', 176, 95, 6, 1)
  g.fillStyle = 'rgba(255,255,255,0.35)'
  for (let k = 0; k < 3; k++) {
    const ph = (t / 900 + k / 3) % 1
    g.fillRect(178 + Math.round(Math.sin(ph * 6 + k) * 1.5), 92 - Math.round(ph * 10), 1, 2)
  }
  // floor
  R(g, '#33242a', 0, 112, PW, 32)
  for (let y = 114; y < PH; y += 6) R(g, '#2c1f25', 0, y, PW, 1)
  for (let y = 112, k = 0; y < PH; y += 6, k++) for (let x = (k % 2) * 20; x < PW; x += 40) R(g, '#2c1f25', x, y, 1, 6)
  R(g, '#40303a', 0, 112, PW, 1)
  // rug
  R(g, '#4b3460', 52, 124, 112, 16); R(g, '#5d4276', 56, 126, 104, 12); R(g, '#e8b38a', 60, 128, 96, 1); R(g, '#e8b38a', 60, 135, 96, 1)
  for (let x = 54; x < 164; x += 4) { R(g, '#e8b38a', x, 140, 1, 2); R(g, '#e8b38a', x, 122, 1, 2) }
  // warm light pool on the floor
  const pool = g.createRadialGradient(232, 132, 2, 232, 132, 50)
  pool.addColorStop(0, 'rgba(255,190,110,0.18)')
  pool.addColorStop(1, 'rgba(255,190,110,0)')
  g.fillStyle = pool
  g.fillRect(170, 112, 86, 32)
}

// ---------------- Retro Sunset ----------------
export function sunsetSetup() {
  const r = rng(5)
  return {
    clouds: Array.from({ length: 6 }, () => ({ x: r() * PW, y: 12 + r() * 40, w: 18 + r() * 30, v: 0.02 + r() * 0.04 })),
    glints: Array.from({ length: 50 }, () => ({ x: r() * PW, y: 94 + r() * 34, w: 2 + r() * 8, p: r() * 6 })),
    birds: { x: -20, y: 30, next: 3000 },
    r,
  }
}

export function sunsetDraw(g, st, t, dt = 33) {
  const bands = ['#1b1440', '#2a1850', '#3d1c5c', '#561f63', '#712466', '#8f2e63', '#b0405f', '#cf5a57', '#e87a50', '#f59e4c', '#fbc35a']
  bands.forEach((c, i) => R(g, c, 0, i * 8.5, PW, 9))
  // sun with retro cut lines
  const cx = 128, cy = 92, rad = 30
  for (let y = -rad; y < 0; y++) {
    const half = Math.floor(Math.sqrt(rad * rad - y * y))
    const cut = y > -18 && ((y + 18) % 5 === 0 || (y + 18) % 5 === 1 && y > -8)
    if (!cut) R(g, y < -18 ? '#ffe7a3' : '#ffcf7a', cx - half, cy + y, half * 2, 1)
  }
  // clouds
  for (const c of st.clouds) {
    c.x += c.v * dt * 0.06 * 10
    if (c.x > PW + 40) c.x = -c.w - 10
    R(g, 'rgba(255,170,190,0.35)', Math.round(c.x), Math.round(c.y), Math.round(c.w), 2)
    R(g, 'rgba(255,170,190,0.25)', Math.round(c.x + 4), Math.round(c.y - 2), Math.round(c.w * 0.6), 2)
  }
  // birds
  const b = st.birds
  b.next -= dt
  if (b.next < 0) {
    b.x += dt * 0.03
    const f = Math.floor(t / 200) % 2
    for (let k = 0; k < 3; k++) {
      const x = Math.round(b.x - k * 9), y = b.y + k * 3
      R(g, '#2a1540', x, y + f, 2, 1); R(g, '#2a1540', x + 2, y + 1 - f, 1, 1); R(g, '#2a1540', x - 1, y + 1 - f, 1, 1)
    }
    if (b.x > PW + 30) { b.x = -20; b.y = 18 + st.r() * 30; b.next = 12000 + st.r() * 10000 }
  }
  // sea
  const sea = ['#3a2a6a', '#34265f', '#2d2155', '#271c4b', '#211843', '#1c143b']
  sea.forEach((c, i) => R(g, c, 0, 92 + i * 6, PW, 6))
  // sun reflection + glints
  for (let y = 93; y < 128; y += 2) {
    const w = 46 - (y - 93) * 0.9 + Math.sin(t / 400 + y) * 3
    R(g, 'rgba(255,190,110,0.45)', Math.round(cx - w / 2), y, Math.round(w), 1)
  }
  for (const s of st.glints) {
    const a = 0.5 + 0.5 * Math.sin(t / 500 + s.p)
    if (a > 0.6) R(g, 'rgba(255,220,180,0.5)', Math.round(s.x), Math.round(s.y), Math.round(s.w), 1)
  }
  // beach
  R(g, '#e8b38a', 0, 128, PW, 16); R(g, '#d79f78', 0, 128, PW, 2)
  for (let x = 0; x < PW; x += 7) R(g, '#f0c49e', (x * 13) % PW, 132 + (x % 3) * 3, 1, 1)
  // foam
  for (let x = 0; x < PW; x += 1) if (Math.sin(x / 6 + t / 700) > 0.6) R(g, 'rgba(255,255,255,0.55)', x, 127, 1, 1)
  // palm silhouette
  R(g, '#1a0f2a', 220, 70, 3, 58); R(g, '#1a0f2a', 219, 90, 3, 38); R(g, '#1a0f2a', 218, 110, 3, 18)
  const sway = Math.sin(t / 1400) * 1.5
  ;[[-18, 4], [-12, 9], [14, 6], [18, 11], [-4, 12], [6, -2]].forEach(([dx, dy]) => {
    const steps = 14
    for (let k = 0; k < steps; k++) {
      const x = 221 + (dx * k) / steps + sway * (k / steps)
      const y = 70 + (dy * k) / steps + (k * k) / 28
      R(g, '#1a0f2a', Math.round(x), Math.round(y), 2, 1)
    }
  })
}
