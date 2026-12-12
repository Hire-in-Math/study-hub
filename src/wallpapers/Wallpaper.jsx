import { useEffect, useRef, useState } from 'react'
import { get as idbGet } from 'idb-keyval'
import { useStore } from '../store'
import { PW, PH, roomSetup, roomDraw, sunsetSetup, sunsetDraw } from './pixelScenes'
import { cityLayers, cityFrame, rainSetup, rainFrame, gridSetup, gridFrame } from './canvasScenes'

export const BUILTIN_WALLPAPERS = [
  {
    id: 'room',
    name: 'Cozy Room',
    preview: 'linear-gradient(180deg,#231a30 0 64%,#33242a 64%),radial-gradient(circle at 30% 30%,#1a1844 0 20%,transparent 21%)',
  },
  {
    id: 'sunset',
    name: 'Pixel Sunset',
    preview: 'linear-gradient(180deg,#1b1440,#712466 35%,#f59e4c 60%,#2d2155 62%,#1c143b 88%,#e8b38a 89%)',
  },
  {
    id: 'solid',
    name: 'Solid colour',
    preview: 'linear-gradient(160deg,#0b0b10,#17131f)',
  },
  {
    id: 'city',
    name: 'Lo-fi Night City',
    preview: 'linear-gradient(180deg,#0b0b22 0%,#1d1a44 55%,#5b3550 78%,#0a0912 79%)',
  },
  {
    id: 'rain',
    name: 'Rain on Window',
    preview:
      'radial-gradient(circle at 25% 60%,rgba(255,170,90,.55),transparent 22%),radial-gradient(circle at 70% 40%,rgba(90,160,255,.45),transparent 25%),linear-gradient(#0b1220,#0a0f1a)',
  },
  {
    id: 'orbs',
    name: 'Ambient Orbs',
    preview:
      'radial-gradient(circle at 30% 35%,rgba(255,170,130,.7),transparent 35%),radial-gradient(circle at 70% 65%,rgba(110,140,255,.6),transparent 40%),#08080c',
  },
  {
    id: 'grid',
    name: 'Dark Grid',
    preview:
      'radial-gradient(circle at 50% 40%,rgba(255,255,255,.12),transparent 50%),repeating-linear-gradient(0deg,rgba(255,255,255,.08) 0 1px,transparent 1px 14px),repeating-linear-gradient(90deg,rgba(255,255,255,.08) 0 1px,transparent 1px 14px),#060608',
  },
]

function useCanvasLoop(setup, frame, motion) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let state = null
    let raf = 0
    let last = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const resize = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      state = setup(ctx, w, h)
      frame(ctx, w, h, state, performance.now(), 16)
    }
    const loop = (t) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      const dt = t - last
      if (dt < 30) return // ~30fps is plenty for ambience
      last = t
      frame(ctx, canvas.clientWidth, canvas.clientHeight, state, t, Math.min(dt, 100))
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    if (motion) raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [motion])
  return ref
}

function CanvasWall({ setup, frame, motion }) {
  const ref = useCanvasLoop(setup, frame, motion)
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />
}

// pixel scenes: drawn small, scaled up crisp, cropped to cover the screen
function PixelWall({ setup, draw, motion }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    const low = document.createElement('canvas')
    low.width = PW
    low.height = PH
    const g = low.getContext('2d')
    const st = setup()
    let raf = 0, last = 0
    const paint = (t, dt) => {
      draw(g, st, t, dt)
      const W = canvas.width, H = canvas.height
      const sc = Math.max(W / PW, H / PH)
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(low, (W - PW * sc) / 2, (H - PH * sc) / 2, PW * sc, PH * sc)
    }
    const resize = () => {
      canvas.width = canvas.clientWidth
      canvas.height = canvas.clientHeight
      paint(performance.now(), 33)
    }
    const loop = (t) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden || t - last < 60) return
      const dt = Math.min(120, t - last)
      last = t
      paint(t, dt)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    resize()
    if (motion) raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [motion, setup, draw])
  return <canvas ref={ref} className="absolute inset-0 h-full w-full" style={{ imageRendering: 'pixelated' }} />
}

function Orbs({ motion, accent }) {
  const orbs = [
    { c: accent, x: '18%', y: '30%', s: '55vmax', d: '38s' },
    { c: '#6f86ff', x: '72%', y: '64%', s: '60vmax', d: '46s' },
    { c: '#ff7aa8', x: '60%', y: '18%', s: '40vmax', d: '52s' },
    { c: '#4fd1c5', x: '30%', y: '82%', s: '45vmax', d: '44s' },
  ]
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#08080c]">
      <style>{`@keyframes orbDrift{0%{transform:translate(-50%,-50%) translate(0,0)}33%{transform:translate(-50%,-50%) translate(6vw,-5vh)}66%{transform:translate(-50%,-50%) translate(-5vw,6vh)}100%{transform:translate(-50%,-50%) translate(0,0)}}`}</style>
      {orbs.map((o, i) => (
        <div
          key={i}
          className="absolute rounded-full"
          style={{
            left: o.x,
            top: o.y,
            width: o.s,
            height: o.s,
            transform: 'translate(-50%,-50%)',
            background: `radial-gradient(circle, ${o.c}66 0%, ${o.c}22 35%, transparent 68%)`,
            animation: motion ? `orbDrift ${o.d} ease-in-out infinite` : 'none',
            animationDelay: `${-i * 7}s`,
            mixBlendMode: 'screen',
          }}
        />
      ))}
    </div>
  )
}

function CustomWall({ item }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let u = null
    idbGet(`wp:${item.id}`)
      .then((blob) => {
        if (blob) {
          u = URL.createObjectURL(blob)
          setUrl(u)
        }
      })
      .catch(() => {})
    return () => u && URL.revokeObjectURL(u)
  }, [item.id])
  if (!url) return <div className="absolute inset-0 bg-[#08080c]" />
  return item.type === 'video' ? (
    <video key={url} src={url} className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline />
  ) : (
    <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />
  )
}

export default function Wallpaper() {
  const wp = useStore((s) => s.settings.wallpaper)
  const motionSetting = useStore((s) => s.settings.wallpaperMotion)
  const reduce = useStore((s) => s.settings.reduceMotion)
  const dim = useStore((s) => s.settings.dim)
  const accent = useStore((s) => s.settings.accent)
  const customs = useStore((s) => s.customWallpapers)
  const solid1 = useStore((s) => s.settings.solidColor)
  const solid2 = useStore((s) => s.settings.solidColor2)
  const motion = motionSetting && !reduce && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  let content
  if (wp.kind === 'custom') {
    const item = customs.find((c) => c.id === wp.id)
    content = item ? <CustomWall item={item} /> : <Orbs motion={motion} accent={accent} />
  } else if (wp.id === 'rain') content = <CanvasWall key="rain" setup={rainSetup} frame={rainFrame} motion={motion} />
  else if (wp.id === 'room') content = <PixelWall key="room" setup={roomSetup} draw={roomDraw} motion={motion} />
  else if (wp.id === 'sunset') content = <PixelWall key="sunset" setup={sunsetSetup} draw={sunsetDraw} motion={motion} />
  else if (wp.id === 'solid') content = <div className="absolute inset-0" style={{ background: `linear-gradient(160deg, ${solid1}, ${solid2})` }} />
  else if (wp.id === 'orbs') content = <Orbs motion={motion} accent={accent} />
  else if (wp.id === 'grid') content = <CanvasWall key="grid" setup={gridSetup} frame={gridFrame} motion={motion} />
  else content = <CanvasWall key="city" setup={cityLayers} frame={cityFrame} motion={motion} />

  return (
    <div className="fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {content}
      <div className="absolute inset-0 bg-black transition-opacity duration-500" style={{ opacity: dim }} />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.45) 100%)' }}
      />
    </div>
  )
}
