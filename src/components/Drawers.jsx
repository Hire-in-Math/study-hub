import { useEffect, useRef, useState } from 'react'
import { X, Plus, Eye, EyeOff, Trash2, Upload, Film, RotateCcw, Download, ArrowUpRight } from 'lucide-react'
import { set as idbSet, get as idbGet, del as idbDel } from 'idb-keyval'
import { isApp, useStore } from '../store'
import { WIDGETS } from '../widgets/registry'
import { BUILTIN_WALLPAPERS } from '../wallpapers/Wallpaper'
import { uid } from '../lib/util'
import { Section, Segmented, Slider, Swatches, Toggle } from './ui'

export function Drawer({ title, children, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-label={title}>
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <aside
        className="glass-strong drawer-in absolute bottom-3 right-3 top-3 flex w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-[26px] shadow-[0_30px_90px_rgba(0,0,0,.6)]"
      >
        <div className="flex items-center justify-between px-6 pb-2 pt-5">
          <h2 className="text-[20px] font-medium tracking-[-0.01em]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
      </aside>
    </div>
  )
}

export function LibraryDrawer() {
  const widgets = useStore((s) => s.widgets)
  const { setDrawer, addWidget, updateWidget, removeWidget, setEdit } = useStore.getState()
  return (
    <Drawer title="Widgets" onClose={() => setDrawer(null)}>
      <Section title="On your hub">
        <ul className="space-y-1">
          {widgets.map((w) => {
            const def = WIDGETS[w.type]
            if (!def) return null
            return (
              <li key={w.id} className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${w.hidden ? 'opacity-50' : 'bg-white/[0.04]'}`}>
                <def.icon size={16} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1 truncate text-[14px]">{def.name}</span>
                <span className="tnum text-[12px] text-white/40">{w.size.replace('x', '×')}</span>
                <button type="button" title={w.hidden ? 'Show' : 'Hide'} aria-label={w.hidden ? 'Show widget' : 'Hide widget'} onClick={() => updateWidget(w.id, { hidden: !w.hidden })} className="grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
                  {w.hidden ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button type="button" title="Delete" aria-label="Delete widget" onClick={() => removeWidget(w.id)} className="grid h-8 w-8 place-items-center rounded-full text-white/40 hover:bg-white/10 hover:text-white">
                  <Trash2 size={15} />
                </button>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section title="Add">
        <div className="space-y-2">
          {Object.entries(WIDGETS).map(([type, def]) => (
            <button
              type="button"
              key={type}
              onClick={() => {
                addWidget(type)
                setEdit(true)
              }}
              className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 p-3 text-left transition-colors hover:border-accent/50 hover:bg-white/[0.04]"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.07] text-accent">
                <def.icon size={18} strokeWidth={1.7} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[14px] text-white">
                  {def.name}
                  {def.extra && <span className="rounded-full bg-white/10 px-1.5 py-px text-[10.5px] text-white/55">extra</span>}
                </span>
                <span className="block text-[12.5px] leading-snug text-white/50">{def.desc}</span>
              </span>
              <Plus size={17} className="shrink-0 text-white/40 transition-colors group-hover:text-accent" />
            </button>
          ))}
        </div>
      </Section>
    </Drawer>
  )
}

function CustomThumb({ item }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    let u
    idbGet(`wp:${item.id}`).then((b) => b && setUrl((u = URL.createObjectURL(b)))).catch(() => {})
    return () => u && URL.revokeObjectURL(u)
  }, [item.id])
  if (!url) return <div className="h-full w-full bg-white/5" />
  return item.type === 'video' ? (
    <video src={url} muted playsInline preload="metadata" className="h-full w-full object-cover" />
  ) : (
    <img src={url} alt="" className="h-full w-full object-cover" />
  )
}

export function WallpaperDrawer() {
  const settings = useStore((s) => s.settings)
  const customs = useStore((s) => s.customWallpapers)
  const { setDrawer, setSettings, showToast } = useStore.getState()
  const input = useRef(null)
  const wp = settings.wallpaper

  const onFiles = async (files) => {
    for (const f of files) {
      const isVideo = f.type.startsWith('video/')
      if (!isVideo && !f.type.startsWith('image/')) continue
      const id = uid()
      try {
        await idbSet(`wp:${id}`, f)
        useStore.setState((s) => ({ customWallpapers: [...s.customWallpapers, { id, name: f.name, type: isVideo ? 'video' : 'image' }] }))
        setSettings({ wallpaper: { kind: 'custom', id } })
        showToast('Wallpaper saved')
      } catch {
        showToast('Couldn’t save that file in this browser')
      }
    }
  }

  const remove = async (id) => {
    await idbDel(`wp:${id}`).catch(() => {})
    useStore.setState((s) => ({ customWallpapers: s.customWallpapers.filter((c) => c.id !== id) }))
    if (wp.kind === 'custom' && wp.id === id) setSettings({ wallpaper: { kind: 'builtin', id: 'city' } })
  }

  const tile = (selected) =>
    `relative aspect-video overflow-hidden rounded-2xl border transition-all ${selected ? 'border-accent ring-2 ring-accent/40' : 'border-white/10 hover:border-white/30'}`

  return (
    <Drawer title="Wallpaper" onClose={() => setDrawer(null)}>
      <Section title="Live wallpapers">
        <div className="grid grid-cols-2 gap-3">
          {BUILTIN_WALLPAPERS.map((b) => (
            <button type="button" key={b.id} onClick={() => setSettings({ wallpaper: { kind: 'builtin', id: b.id } })} className="text-left">
              <div className={tile(wp.kind === 'builtin' && wp.id === b.id)} style={{ background: b.preview }} />
              <div className="mt-1.5 text-[13px] text-white/75">{b.name}</div>
            </button>
          ))}
        </div>
        {wp.kind === 'builtin' && wp.id === 'solid' && (
          <div className="mt-3 flex items-center gap-3">
            <span className="text-[13px] text-white/60">Colours</span>
            {['solidColor', 'solidColor2'].map((k) => (
              <label key={k} className="relative h-8 w-12 cursor-pointer overflow-hidden rounded-lg border border-white/15" style={{ background: settings[k] }}>
                <input type="color" value={settings[k]} onChange={(e) => setSettings({ [k]: e.target.value })} className="absolute inset-0 cursor-pointer opacity-0" aria-label={k === 'solidColor' ? 'Top colour' : 'Bottom colour'} />
              </label>
            ))}
          </div>
        )}
        <div className="mt-2">
          <Toggle id="wp-motion" label="Animate wallpaper" checked={settings.wallpaperMotion} onChange={(wallpaperMotion) => setSettings({ wallpaperMotion })} />
        </div>
      </Section>

      <Section title="Your uploads">
        <div
          className="grid grid-cols-2 gap-3"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            onFiles([...e.dataTransfer.files])
          }}
        >
          {customs.map((c) => (
            <div key={c.id} className="group relative">
              <button type="button" className={tile(wp.kind === 'custom' && wp.id === c.id) + ' block w-full'} onClick={() => setSettings({ wallpaper: { kind: 'custom', id: c.id } })}>
                <CustomThumb item={c} />
                {c.type === 'video' && <Film size={14} className="absolute bottom-2 left-2 text-white drop-shadow" />}
              </button>
              <button type="button" aria-label="Delete wallpaper" onClick={() => remove(c.id)} className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white/80 opacity-0 transition-opacity hover:text-white group-hover:opacity-100">
                <X size={14} />
              </button>
              <div className="mt-1.5 truncate text-[12.5px] text-white/55">{c.name}</div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="flex aspect-video flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/20 text-white/55 transition-colors hover:border-accent/60 hover:text-white"
          >
            <Upload size={18} />
            <span className="text-[12.5px]">Image or video</span>
          </button>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
          className="hidden"
          onChange={(e) => {
            onFiles([...e.target.files])
            e.target.value = ''
          }}
        />
        <p className="mt-2 text-[12px] text-white/40">JPG, PNG, WebP, MP4 or WebM. Saved in this browser, videos loop silently. You can also drop files here.</p>
        <a
          href="https://studyhub-n.netlify.app/wallpapers.html"
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3 transition-colors hover:border-accent/60 hover:bg-white/[0.07]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
            <Download size={16} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] text-white">Get more live wallpapers</span>
            <span className="block text-[12px] text-white/45">Free loops made for Study Hub, plus sites with thousands more</span>
          </span>
          <ArrowUpRight size={16} className="shrink-0 text-white/40 transition-colors group-hover:text-accent" />
        </a>
      </Section>

      <Section title="Legibility">
        <Slider id="wp-dim" label="Background dim" min={0} max={0.85} step={0.01} value={settings.dim} onChange={(dim) => setSettings({ dim })} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider id="wp-blur" label="Glass blur" min={0} max={40} value={settings.blur} onChange={(blur) => setSettings({ blur })} format={(v) => `${v}px`} />
        <Slider id="wp-op" label="Card opacity" min={0} max={0.9} step={0.01} value={settings.cardOpacity} onChange={(cardOpacity) => setSettings({ cardOpacity })} format={(v) => `${Math.round(v * 100)}%`} />
      </Section>
    </Drawer>
  )
}

