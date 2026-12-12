// Full-resolution canvas wallpapers. Shared by the app and scripts/render-wallpapers.mjs.
// seeded random so layouts stay stable between resizes
export const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646


// ---------------- Lo-fi Night City ----------------
export function cityLayers(ctx, w, h) {
  const r = rng(42)
  const bg = document.createElement('canvas')
  const dpr = ctx.getTransform().a
  bg.width = w * dpr
  bg.height = h * dpr
  const g = bg.getContext('2d')
  g.scale(dpr, dpr)
  const sky = g.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#07071a')
  sky.addColorStop(0.45, '#15143a')
  sky.addColorStop(0.72, '#3b2a55')
  sky.addColorStop(0.86, '#7a4a5a')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  // moon
  const mx = w * 0.78, my = h * 0.2, mr = Math.max(26, Math.min(w, h) * 0.05)
  const glow = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5)
  glow.addColorStop(0, 'rgba(255,226,190,.35)')
  glow.addColorStop(1, 'rgba(255,226,190,0)')
  g.fillStyle = glow
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#ffeedd'
  g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(200,180,170,.35)'
  g.beginPath(); g.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, 7); g.fill()
  g.beginPath(); g.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.12, 0, 7); g.fill()

  const windows = []
  const layers = [
    { base: 0.78, minH: 0.16, maxH: 0.42, color: '#231d45', win: 'rgba(255,200,150,', lit: 0.12, bw: [40, 90], wsz: 3 },
    { base: 0.86, minH: 0.14, maxH: 0.5, color: '#16122e', win: 'rgba(255,190,130,', lit: 0.18, bw: [50, 120], wsz: 4 },
    { base: 1.0, minH: 0.18, maxH: 0.45, color: '#09080f', win: 'rgba(255,214,160,', lit: 0.22, bw: [70, 160], wsz: 5 },
  ]
  layers.forEach((L, li) => {
    // haze between layers
    const hz = g.createLinearGradient(0, h * (L.base - 0.25), 0, h * L.base)
    hz.addColorStop(0, 'rgba(120,80,120,0)')
    hz.addColorStop(1, `rgba(120,80,120,${0.12 - li * 0.03})`)
    g.fillStyle = hz
    g.fillRect(0, h * (L.base - 0.25), w, h * 0.25)
    let x = -20
    while (x < w + 20) {
      const bw = L.bw[0] + r() * (L.bw[1] - L.bw[0])
      const bh = h * (L.minH + r() * (L.maxH - L.minH))
      const top = h * L.base - bh
      g.fillStyle = L.color
      g.fillRect(x, top, bw, bh + 2)
      if (r() < 0.3) g.fillRect(x + bw * 0.4, top - 14, 2, 14) // antenna
      if (r() < 0.25) g.fillRect(x + bw * 0.15, top - bh * 0.06, bw * 0.5, bh * 0.06) // roof box
      const s = L.wsz
      const gapX = s * 2.4, gapY = s * 2.8
      for (let wy = top + 10; wy < h * L.base - 8; wy += gapY) {
        for (let wx = x + 7; wx < x + bw - 7; wx += gapX) {
          if (r() < L.lit) windows.push({ x: wx, y: wy, s, c: L.win, on: true, a: 0.55 + r() * 0.45, layer: li })
          else if (r() < 0.12) windows.push({ x: wx, y: wy, s, c: L.win, on: false, a: 0.7, layer: li })
        }
      }
      x += bw + (li === 2 ? 0 : r() * 10)
    }
    if (li === 1) {
      // elevated rail line
      g.fillStyle = '#0d0b18'
      g.fillRect(0, h * 0.885, w, 4)
      for (let px = 0; px < w; px += 90) g.fillRect(px, h * 0.885, 5, h * 0.12)
    }
  })
  const stars = Array.from({ length: Math.round((w * h) / 9000) }, () => ({
    x: r() * w, y: r() * h * 0.5, s: r() < 0.9 ? 1 : 1.6, p: r() * 6.28, sp: 0.5 + r() * 1.5,
  }))
  return { bg, windows, stars, train: { x: -400, next: 4000 }, r }
}

export function cityFrame(ctx, w, h, st, t, dt) {
  ctx.drawImage(st.bg, 0, 0, w, h)
  for (const s of st.stars) {
    const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t / 1000 * s.sp + s.p))
    ctx.fillStyle = `rgba(255,255,255,${a * 0.8})`
    ctx.fillRect(s.x, s.y, s.s, s.s)
  }
  // windows occasionally switch on/off
  if (st.r() < 0.06) {
    const wdw = st.windows[Math.floor(st.r() * st.windows.length)]
    if (wdw) wdw.on = !wdw.on
  }
  for (const wd of st.windows) {
    if (!wd.on) continue
    ctx.fillStyle = wd.c + wd.a + ')'
    ctx.fillRect(wd.x, wd.y, wd.s, wd.s * 1.3)
  }
  // train
  const tr = st.train
  tr.next -= dt
  if (tr.next <= 0) {
    tr.x += dt * 0.12
    const y = h * 0.885 - 13
    const cars = 5, cw = 78
    for (let c = 0; c < cars; c++) {
      const cx = tr.x - c * (cw + 4)
      ctx.fillStyle = '#121022'
      ctx.fillRect(cx, y, cw, 12)
      ctx.fillStyle = 'rgba(255,225,170,.85)'
      for (let k = 6; k < cw - 6; k += 10) ctx.fillRect(cx + k, y + 3, 6, 4)
    }
    if (tr.x - cars * (cw + 4) > w) { tr.x = -40; tr.next = 25000 + st.r() * 20000 }
  }
}

// ---------------- Rain on Window ----------------
export function rainSetup(ctx, w, h) {
  const r = rng(7)
  const bg = document.createElement('canvas')
  const dpr = ctx.getTransform().a
  bg.width = w * dpr
  bg.height = h * dpr
  const g = bg.getContext('2d')
  g.scale(dpr, dpr)
  const base = g.createLinearGradient(0, 0, 0, h)
  base.addColorStop(0, '#0a1020')
  base.addColorStop(1, '#0c0f18')
  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  const cols = ['255,176,104', '255,214,150', '120,170,255', '255,120,120', '160,220,255']
  for (let i = 0; i < 46; i++) {
    const x = r() * w, y = h * 0.25 + r() * h * 0.75, rad = 30 + r() * 110
    const c = cols[Math.floor(r() * cols.length)]
    const rg = g.createRadialGradient(x, y, 0, x, y, rad)
    rg.addColorStop(0, `rgba(${c},${0.18 + r() * 0.25})`)
    rg.addColorStop(0.6, `rgba(${c},${0.05 + r() * 0.06})`)
    rg.addColorStop(1, `rgba(${c},0)`)
    g.fillStyle = rg
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  // fog on the glass
  g.fillStyle = 'rgba(180,200,230,0.05)'
  g.fillRect(0, 0, w, h)
  const statics = Array.from({ length: Math.round((w * h) / 2500) }, () => ({ x: r() * w, y: r() * h, s: 0.6 + r() * 2.2 }))
  return { bg, statics, drops: [], streaks: Array.from({ length: 90 }, () => ({ x: r() * w, y: r() * h, l: 10 + r() * 24, v: 0.6 + r() * 0.6 })), r }
}

export function drawDrop(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(10,14,24,0.35)'
  ctx.beginPath(); ctx.ellipse(x, y, s, s * 1.15, 0, 0, 7); ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'
  ctx.lineWidth = Math.max(0.6, s * 0.25)
  ctx.beginPath(); ctx.arc(x, y, s * 0.75, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.fillRect(x - s * 0.35, y - s * 0.5, Math.max(0.8, s * 0.3), Math.max(0.8, s * 0.3))
}

export function rainFrame(ctx, w, h, st, t, dt) {
  ctx.drawImage(st.bg, 0, 0, w, h)
  // distant rain behind the glass
  ctx.strokeStyle = 'rgba(200,220,255,0.10)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (const s of st.streaks) {
    s.y += s.v * dt * 0.9
    if (s.y > h) { s.y = -30; s.x = st.r() * w }
    ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - 2, s.y + s.l)
  }
  ctx.stroke()
  for (const d of st.statics) drawDrop(ctx, d.x, d.y, d.s)
  if (st.drops.length < 22 && st.r() < 0.05) {
    st.drops.push({ x: st.r() * w, y: -10 + st.r() * h * 0.4, s: 2.5 + st.r() * 3, v: 0, trail: [] })
  }
  for (const d of st.drops) {
    // stick-slip motion
    if (st.r() < 0.08) d.v = 0.05 + st.r() * 0.35
    d.v *= 0.985
    d.y += d.v * dt
    d.x += (st.r() - 0.5) * 0.6
    if (st.r() < 0.25) d.trail.push({ x: d.x, y: d.y - d.s, s: d.s * (0.25 + st.r() * 0.2), a: 1 })
    for (const p of d.trail) {
      p.a -= dt * 0.00012
      if (p.a > 0) drawDrop(ctx, p.x, p.y, p.s)
    }
    d.trail = d.trail.filter((p) => p.a > 0).slice(-60)
    drawDrop(ctx, d.x, d.y, d.s)
  }
  st.drops = st.drops.filter((d) => d.y < h + 20)
}

// ---------------- Dark Grid ----------------
export function gridSetup() {
  return {}
}
export function gridFrame(ctx, w, h, st, t) {
  ctx.fillStyle = '#060608'
  ctx.fillRect(0, 0, w, h)
  const cx = w * (0.5 + 0.3 * Math.sin(t / 9000)), cy = h * (0.45 + 0.25 * Math.cos(t / 11000))
  const spot = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55)
  spot.addColorStop(0, 'rgba(255,255,255,0.07)')
  spot.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = spot
  ctx.fillRect(0, 0, w, h)
  const step = 56
  const off = (t / 120) % step
  for (let x = -step; x < w + step; x += step) {
    for (let y = -step; y < h + step; y += step) {
      const px = x, py = y + off
      const d = Math.hypot(px - cx, py - cy) / Math.max(w, h)
      const a = Math.max(0.05, 0.4 - d * 0.7)
      ctx.fillStyle = `rgba(255,255,255,${a})`
      ctx.fillRect(px - 0.75, py - 0.75, 1.5, 1.5)
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.035)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x < w; x += step) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h) }
  for (let y = -step; y < h + step; y += step) { ctx.moveTo(0, y + off + 0.5); ctx.lineTo(w, y + off + 0.5) }
  ctx.stroke()
}

