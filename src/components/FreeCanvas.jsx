import { useEffect, useRef, useState } from 'react'
import { GripVertical, Lock } from 'lucide-react'
import { useStore } from '../store'
import { EditBar, WidgetBody, cardClass, widgetVars } from './Grid'

const MIN_W = 120
const MIN_H = 80
const SNAP = 8
const TH = 7

// Snap a rectangle to the screen centre/edges and to other widgets' edges and centres.
function snapRect(r, others, W, H, mode, enabled) {
  if (!enabled) return { r, guides: [] }
  const guides = []
  const xs = [0, W / 2, W]
  const ys = [0, H / 2, H]
  for (const o of others) {
    xs.push(o.x, o.x + o.w / 2, o.x + o.w)
    ys.push(o.y, o.y + o.h / 2, o.y + o.h)
  }
  const out = { ...r }
  const best = (vals, targets) => {
    let hit = null
    for (const v of vals) for (const t of targets) {
      const d = t - v.at
      if (Math.abs(d) <= TH && (!hit || Math.abs(d) < Math.abs(hit.d))) hit = { d, t, key: v.key }
    }
    return hit
  }
  if (mode === 'move') {
    const hx = best([{ at: r.x, key: 'l' }, { at: r.x + r.w / 2, key: 'c' }, { at: r.x + r.w, key: 'r' }], xs)
    if (hx) { out.x += hx.d; guides.push({ v: hx.t }) } else out.x = Math.round(out.x / SNAP) * SNAP
    const hy = best([{ at: r.y, key: 't' }, { at: r.y + r.h / 2, key: 'm' }, { at: r.y + r.h, key: 'b' }], ys)
    if (hy) { out.y += hy.d; guides.push({ h: hy.t }) } else out.y = Math.round(out.y / SNAP) * SNAP
  } else {
    if (mode.includes('e')) {
      const hx = best([{ at: r.x + r.w }], xs)
      if (hx) { out.w += hx.d; guides.push({ v: hx.t }) } else out.w = Math.round((out.x + out.w) / SNAP) * SNAP - out.x
    }
    if (mode.includes('s')) {
      const hy = best([{ at: r.y + r.h }], ys)
      if (hy) { out.h += hy.d; guides.push({ h: hy.t }) } else out.h = Math.round((out.y + out.h) / SNAP) * SNAP - out.y
    }
  }
  return { r: out, guides }
}

export default function FreeCanvas() {
  const widgets = useStore((s) => s.widgets)
  const edit = useStore((s) => s.edit)
  const settings = useStore((s) => s.settings)
  const updateWidget = useStore((s) => s.updateWidget)
  const visible = widgets.filter((w) => !w.hidden)
  const box = useRef(null)
  const [dims, setDims] = useState({ w: window.innerWidth, h: window.innerHeight })
  const [live, setLive] = useState(null) // { id, r }
  const [guides, setGuides] = useState([])
  const drag = useRef(null)

  useEffect(() => {
    const el = box.current
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const W = dims.w, H = dims.h
  const toPx = (f) => ({ x: f.x * W, y: f.y * H, w: f.w * W, h: f.h * H })

  const start = (e, w, mode) => {
    if (!edit || w.locked || e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const others = visible.filter((o) => o.id !== w.id && o.free).map((o) => toPx(o.free))
    drag.current = { id: w.id, mode, sx: e.clientX, sy: e.clientY, orig: toPx(w.free), others, snap: settings.snap && !e.altKey }
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy
    let r = { ...d.orig }
    if (d.mode === 'move') { r.x += dx; r.y += dy }
    else {
      if (d.mode.includes('e')) r.w = Math.max(MIN_W, d.orig.w + dx)
      if (d.mode.includes('s')) r.h = Math.max(MIN_H, d.orig.h + dy)
    }
    const sn = snapRect(r, d.others, W, H, d.mode, d.snap && !e.altKey)
    r = sn.r
    r.w = Math.max(MIN_W, Math.min(r.w, W))
    r.h = Math.max(MIN_H, Math.min(r.h, H))
    r.x = Math.max(0, Math.min(r.x, W - r.w))
    r.y = Math.max(0, Math.min(r.y, H - r.h))
    setLive({ id: d.id, r })
    setGuides(sn.guides)
  }
  const end = () => {
    const d = drag.current
    drag.current = null
    setGuides([])
    if (d && live && live.id === d.id) {
      const r = live.r
      updateWidget(d.id, { free: { x: r.x / W, y: r.y / H, w: r.w / W, h: r.h / H } })
    }
    setLive(null)
  }

  return (
    <div ref={box} className="pointer-events-none absolute inset-0" onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      {edit && (
        <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.12) 1px, transparent 1px)', backgroundSize: `${SNAP * 4}px ${SNAP * 4}px` }} />
      )}
      {visible.map((w, i) => {
        if (!w.free) return null
        const r = live?.id === w.id ? live.r : toPx(w.free)
        const sz = `${r.w > W * 0.3 ? 2 : 1}x${r.h > H * 0.4 ? 2 : 1}`
        return (
          <div
            key={w.id}
            className={`${cardClass(w, settings)} pointer-events-auto absolute overflow-hidden ${edit ? (w.locked ? 'edit-outline' : 'edit-outline cursor-grab touch-none') : ''} ${live?.id === w.id ? 'z-30 shadow-[0_30px_80px_rgba(0,0,0,.5)]' : ''}`}
            style={{ left: r.x, top: r.y, width: r.w, height: r.h, zIndex: live?.id === w.id ? 30 : i + 1, ...widgetVars(w) }}
            onPointerDown={(e) => start(e, w, 'move')}
          >
            <div className={`h-full ${edit ? 'pointer-events-none select-none opacity-50' : ''}`}>
              <WidgetBody w={w} size={sz} />
            </div>
            {edit && (
              <>
                {w.locked ? <Lock size={14} className="absolute left-3 top-3 text-accent" /> : <GripVertical size={16} className="absolute left-2.5 top-3 text-white/45" />}
                <EditBar w={w} free />
                {!w.locked && (
                  <>
                    <div onPointerDown={(e) => start(e, w, 'e')} className="absolute bottom-3 right-0 top-12 w-2 cursor-ew-resize" />
                    <div onPointerDown={(e) => start(e, w, 's')} className="absolute bottom-0 left-3 right-6 h-2 cursor-ns-resize" />
                    <div onPointerDown={(e) => start(e, w, 'se')} className="absolute bottom-0 right-0 h-5 w-5 cursor-nwse-resize" aria-label="Resize">
                      <svg viewBox="0 0 10 10" className="absolute bottom-1 right-1 h-2.5 w-2.5 text-white/60"><path d="M9 3 3 9M9 6 6 9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )
      })}
      {guides.map((g, i) => (g.v != null ? <div key={i} className="guide-v" style={{ left: g.v }} /> : <div key={i} className="guide-h" style={{ top: g.h }} />))}
      {edit && live && (
        <div className="pointer-events-none absolute z-40 rounded-full bg-black/70 px-2 py-0.5 font-mono text-[11px] text-white/80" style={{ left: live.r.x, top: Math.max(0, live.r.y - 24) }}>
          {Math.round(live.r.x)}, {Math.round(live.r.y)} · {Math.round(live.r.w)}×{Math.round(live.r.h)}
        </div>
      )}
    </div>
  )
}
