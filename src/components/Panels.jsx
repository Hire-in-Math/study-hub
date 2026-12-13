import { useEffect, useRef, useState } from 'react'
import { Check, Download, Pencil, RotateCcw, Save, Trash2, Upload, RefreshCw, Monitor, ArrowUpRight, Loader2 } from 'lucide-react'
import { isApp, useStore } from '../store'
import { SCENES, SCENE_ORDER, DEFAULT_LOOK } from '../scenes'
import { BUILTIN_WALLPAPERS } from '../wallpapers/Wallpaper'
import { FONTS, FONT_CATS, fontStack, displayWeight } from '../lib/fonts'
import { PetSprite } from '../pets/Pet'
import { PetPicker } from '../widgets/Companion'
import { gridRects } from './Grid'
import { Drawer } from './Drawers'
import { UpdateSettings } from './Updates'
import { FieldRow, Section, Segmented, Slider, Swatches, Toggle } from './ui'

// ---------- thumbnails ----------
function wallPreview(look) {
  const wp = look.wallpaper || DEFAULT_LOOK.wallpaper
  if (wp.kind !== 'builtin') return '#111'
  if (wp.id === 'solid') return `linear-gradient(160deg, ${look.solidColor || DEFAULT_LOOK.solidColor}, ${look.solidColor2 || DEFAULT_LOOK.solidColor2})`
  return BUILTIN_WALLPAPERS.find((b) => b.id === wp.id)?.preview || '#111'
}

export function LayoutThumb({ look, widgets }) {
  const L = { ...DEFAULT_LOOK, ...look }
  const free = L.layoutMode === 'free'
  const boxStyle = (st) => {
    const style = st || L.cardStyle
    if (style === 'clear') return { border: '1px dashed rgba(255,255,255,.35)' }
    return { background: style === 'solid' ? 'rgba(16,16,21,.9)' : 'rgba(255,255,255,.16)', border: L.cardBorder ? '1px solid rgba(255,255,255,.25)' : 'none' }
  }
  return (
    <div className="relative aspect-video overflow-hidden rounded-xl" style={{ background: wallPreview(L) }}>
      {free ? (
        widgets.map((w, i) =>
          w.free ? (
            <div key={i} className="absolute rounded-[4px]" style={{ left: `${w.free.x * 100}%`, top: `${w.free.y * 100}%`, width: `${w.free.w * 100}%`, height: `${w.free.h * 100}%`, ...boxStyle(w.style), ...(i === 0 ? { background: L.accent + '55' } : {}) }} />
          ) : null,
        )
      ) : (
        <div className="absolute inset-[9%_5%_14%] grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${L.columns},1fr)`, gridTemplateRows: `repeat(${L.rows},1fr)`, gridAutoFlow: 'dense' }}>
          {widgets.map((w, i) => {
            const [a, b] = w.size.split('x').map(Number)
            return <div key={i} className="rounded-[4px]" style={{ gridColumn: `span ${a}`, gridRow: `span ${b}`, ...boxStyle(w.style), ...(i === 0 ? { background: L.accent + '66' } : {}) }} />
          })}
        </div>
      )}
      {L.petBg?.enabled && (
        <div className="absolute w-[14%]" style={{ left: '40%', bottom: `${(1 - L.petBg.floor) * 100}%`, height: '22%' }}>
          <PetSprite species={L.petBg.species} coat={L.petBg.coat} />
        </div>
      )}
      <span className="absolute bottom-1.5 left-2 text-[10px] text-white/80" style={{ fontFamily: fontStack(L.fontDisplay), fontWeight: displayWeight(L.fontDisplay) }}>
        12:34
      </span>
    </div>
  )
}

const sceneWidgetsForThumb = (sc) => sc.widgets.map(([type, size, ex = {}]) => ({ type, size, free: ex.free, style: ex.style }))

// ---------- Layouts drawer ----------
export function LayoutsDrawer() {
  const saved = useStore((s) => s.savedLayouts)
  const active = useStore((s) => s.activeLayout)
  const dirty = useStore((s) => s.isLayoutDirty())
  const { setDrawer, requestLayout, saveLayout, overwriteLayout, renameLayout, deleteLayout, importLayouts, showToast } = useStore.getState()
  const [filter, setFilter] = useState('All')
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null)
  const [confirmDel, setConfirmDel] = useState(null)
  const file = useRef(null)
  const vibes = ['All', ...new Set(SCENE_ORDER.map((k) => SCENES[k].vibe))]

  const exportAll = () => {
    const blob = new Blob([JSON.stringify({ app: 'study-hub', version: 2, layouts: saved }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'study-hub-layouts.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const onImport = async (f) => {
    try {
      const j = JSON.parse(await f.text())
      const list = Array.isArray(j) ? j : j.layouts || (j.widgets ? [j] : [])
      const ids = importLayouts(list || [])
      showToast(ids.length ? `Imported ${ids.length} layout${ids.length > 1 ? 's' : ''}` : 'No layouts in that file')
      if (ids.length === 1) requestLayout('saved', ids[0])
    } catch {
      showToast('That file isn’t a Study Hub layout export')
    }
  }

  return (
    <Drawer title="Layouts" onClose={() => setDrawer(null)}>
      <div className={`mb-5 flex items-center gap-3 rounded-2xl border px-3.5 py-3 ${dirty ? 'border-[#ffc46b]/30 bg-[#ffc46b]/[0.07]' : 'border-white/10 bg-white/[0.04]'}`}>
        <span className={`h-2 w-2 shrink-0 rounded-full ${dirty ? 'bg-[#ffc46b]' : 'bg-[#8ff0c4]'}`} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] text-white/90">{active?.kind === 'scene' || active?.kind === 'saved' ? active.name : 'Your setup'}</span>
          <span className="block text-[12px] text-white/45">{dirty ? 'Edited. Save it so switching layouts won’t lose it.' : 'Saved. Nothing to lose.'}</span>
        </span>
        {dirty && active?.kind === 'saved' && (
          <button type="button" onClick={() => { overwriteLayout(active.id); showToast(`Updated “${active.name}”`) }} className="shrink-0 rounded-full bg-white/[0.1] px-3 py-1.5 text-[12.5px] text-white hover:bg-white/[0.16]">Update</button>
        )}
      </div>
      <Section title="Save this setup">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            saveLayout(name.trim())
            setName('')
          }}
        >
          <input className="field" placeholder="Name it, e.g. Finals week" value={name} onChange={(e) => setName(e.target.value)} aria-label="Layout name" />
          <button type="submit" className="flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13px] font-medium text-black">
            <Save size={14} /> Save
          </button>
        </form>
        <p className="mt-2 text-[12px] text-white/40">Saves widget positions, sizes, styles, wallpaper, fonts and pet. Your tasks and notes stay as they are.</p>
      </Section>

      {saved.length > 0 && (
        <Section title="My layouts">
          <div className="grid grid-cols-2 gap-3">
            {saved.map((l) => (
              <div key={l.id} className="group">
                <button type="button" onClick={() => requestLayout('saved', l.id)} className={`block w-full rounded-xl ring-accent/60 transition ${active?.id === l.id ? 'ring-2 ring-accent' : 'hover:ring-2'}`}>
                  <LayoutThumb look={l.look} widgets={l.widgets.filter((w) => !w.hidden)} />
                </button>
                <div className="mt-1.5 flex items-center gap-1">
                  {editing === l.id ? (
                    <input
                      autoFocus
                      className="min-w-0 flex-1 rounded-md bg-white/10 px-1.5 py-0.5 text-[13px] outline-none"
                      defaultValue={l.name}
                      onBlur={(e) => { renameLayout(l.id, e.target.value.trim() || l.name); setEditing(null) }}
                      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                    />
                  ) : (
                    <span className="min-w-0 flex-1 truncate text-[13px] text-white/80">{l.name}{active?.id === l.id && dirty && <span className="ml-1 text-[#ffc46b]">•</span>}</span>
                  )}
                  <button type="button" title="Rename" aria-label="Rename" onClick={() => setEditing(l.id)} className="grid h-6 w-6 place-items-center rounded text-white/40 hover:text-white"><Pencil size={12} /></button>
                  <button type="button" title="Update with current setup" aria-label="Update" onClick={() => { overwriteLayout(l.id); showToast(`Updated “${l.name}”`) }} className="grid h-6 w-6 place-items-center rounded text-white/40 hover:text-white"><RefreshCw size={12} /></button>
                  {confirmDel === l.id ? (
                    <button type="button" onClick={() => { deleteLayout(l.id); setConfirmDel(null) }} className="rounded bg-[#ff7a7a] px-1.5 text-[11px] font-medium text-black">Delete</button>
                  ) : (
                    <button type="button" title="Delete" aria-label="Delete" onClick={() => setConfirmDel(l.id)} className="grid h-6 w-6 place-items-center rounded text-white/40 hover:text-white"><Trash2 size={12} /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="Pre-made">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {vibes.map((v) => (
            <button type="button" key={v} onClick={() => setFilter(v)} className={`rounded-full px-3 py-1 text-[12.5px] ${filter === v ? 'bg-white text-black' : 'bg-white/[0.07] text-white/60 hover:text-white'}`}>
              {v}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {SCENE_ORDER.filter((k) => filter === 'All' || SCENES[k].vibe === filter).map((k) => {
            const sc = SCENES[k]
            return (
              <button type="button" key={k} onClick={() => requestLayout('scene', k)} className="text-left">
                <div className={`rounded-xl transition ${active?.kind === 'scene' && active.id === k ? 'ring-2 ring-accent' : 'hover:ring-2 hover:ring-white/30'}`}>
                  <LayoutThumb look={sc.look} widgets={sceneWidgetsForThumb(sc)} />
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-[13px] text-white/85">{sc.name}</span>
                  {active?.kind === 'scene' && active.id === k ? (dirty ? <span className="text-[11px] text-[#ffc46b]">Edited</span> : <Check size={13} className="text-accent" />) : <span className="text-[11px] text-white/35">{sc.vibe}</span>}
                </div>
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-[12px] text-white/40">Pre-made layouts keep your data. Widgets they don’t use are hidden, not deleted. If you’ve changed the current layout, you’ll be asked to save it before switching.</p>
      </Section>

      <MoreLayouts />

      <Section title="Share">
        <div className="flex gap-2">
          <button type="button" onClick={exportAll} disabled={!saved.length} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[13px] text-white/75 hover:text-white disabled:opacity-40">
            <Download size={14} /> Export
          </button>
          <button type="button" onClick={() => file.current?.click()} className="flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[13px] text-white/75 hover:text-white">
            <Upload size={14} /> Import
          </button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files[0]; if (f) onImport(f); e.target.value = '' }} />
        </div>
      </Section>
    </Drawer>
  )
}

// ---------- layouts from the website ----------
export const SITE = 'https://studyhub-n.netlify.app'
let catalogCache = null
export function useLayoutCatalog() {
  const [state, setState] = useState(catalogCache ? { status: 'ok', list: catalogCache } : { status: 'loading', list: [] })
  useEffect(() => {
    if (catalogCache) return
    let off = false
    // the web app is served from the site, so a relative path works there; the desktop app asks the site
    const urls = location.protocol.startsWith('http') && location.pathname.includes('/app/') ? ['../layouts/index.json', `${SITE}/layouts/index.json`] : [`${SITE}/layouts/index.json`]
    ;(async () => {
      for (const u of urls) {
        try {
          const r = await fetch(u, { cache: 'no-cache' })
          if (!r.ok) continue
          const j = await r.json()
          catalogCache = (j.layouts || []).map((l) => ({ ...l, thumbUrl: l.thumb ? new URL(l.thumb, new URL(u, location.href)).href : null }))
          if (!off) setState({ status: 'ok', list: catalogCache })
          return
        } catch {}
      }
      if (!off) setState({ status: 'error', list: [] })
    })()
    return () => { off = true }
  }, [])
  return state
}

function MoreLayouts() {
  const { status, list } = useLayoutCatalog()
  const [vibe, setVibe] = useState('All')
  const [shown, setShown] = useState(12)
  const { importLayouts, requestLayout, showToast } = useStore.getState()
  const vibes = ['All', ...new Set(list.map((l) => l.vibe))]
  const items = list.filter((l) => vibe === 'All' || l.vibe === vibe)
  const add = (l) => {
    const [id] = importLayouts([l])
    if (!id) return
    showToast(`Added “${l.name}” to My layouts`)
    requestLayout('saved', id)
  }
  return (
    <Section title={`More layouts${list.length ? ` · ${list.length}` : ''}`}>
      {status === 'loading' && <div className="flex items-center gap-2 py-4 text-[13px] text-white/45"><Loader2 size={14} className="animate-spin" /> Loading layouts from the website…</div>}
      {status === 'error' && <p className="py-2 text-[13px] text-white/45">Couldn’t reach the layout library. Check your connection, or grab layouts from the website and import them below.</p>}
      {status === 'ok' && (
        <>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {vibes.map((v) => (
              <button type="button" key={v} onClick={() => { setVibe(v); setShown(12) }} className={`rounded-full px-3 py-1 text-[12.5px] ${vibe === v ? 'bg-white text-black' : 'bg-white/[0.07] text-white/60 hover:text-white'}`}>{v}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {items.slice(0, shown).map((l) => (
              <button type="button" key={l.slug} onClick={() => add(l)} className="group text-left" title={l.desc}>
                <div className="overflow-hidden rounded-xl transition group-hover:ring-2 group-hover:ring-white/30">
                  {l.thumbUrl ? <img src={l.thumbUrl} alt="" loading="lazy" className="aspect-video w-full object-cover" /> : <LayoutThumb look={l.look} widgets={l.widgets.filter((w) => !w.hidden)} />}
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="truncate text-[13px] text-white/85">{l.name}</span>
                  <span className="shrink-0 text-[11px] text-white/35">{l.vibe}</span>
                </div>
              </button>
            ))}
          </div>
          {items.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + 12)} className="mt-3 w-full rounded-xl border border-white/10 py-2 text-[13px] text-white/70 hover:text-white">Show more ({items.length - shown})</button>
          )}
          <p className="mt-3 text-[12px] text-white/40">Clicking one adds it to My layouts and switches to it.</p>
        </>
      )}
      <a href={`${SITE}/layouts.html`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[12.5px] text-accent hover:underline">
        Browse them on the website <ArrowUpRight size={13} />
      </a>
    </Section>
  )
}

// ---------- font picker ----------
export function FontPicker({ value, onChange, sample = '3:24', allowNone }) {
  return (
    <div className="space-y-3">
      {allowNone && (
        <button type="button" onClick={() => onChange(null)} className={`w-full rounded-xl border px-3 py-2 text-left text-[13px] ${value == null ? 'border-accent bg-accent/10' : 'border-white/10 text-white/60'}`}>
          Use the global fonts
        </button>
      )}
      {Object.entries(FONT_CATS).map(([cat, label]) => (
        <div key={cat}>
          <div className="mb-1.5 text-[11.5px] text-white/40">{label}</div>
          <div className="grid grid-cols-3 gap-1.5">
            {FONTS.filter((f) => f.cat === cat).map((f) => (
              <button
                type="button"
                key={f.name}
                onClick={() => onChange(f.name)}
                title={f.name}
                className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors ${value === f.name ? 'border-accent bg-accent/10' : 'border-white/10 hover:border-white/25'}`}
              >
                <span className="text-[22px] leading-none text-white" style={{ fontFamily: fontStack(f.name), fontWeight: f.display }}>{sample}</span>
                <span className="mt-1 w-full truncate text-[11px] text-white/50">{f.name}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function Collapse({ title, children, open: initial = false }) {
  const [open, setOpen] = useState(initial)
  return (
    <div className="rounded-2xl border border-white/10">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-3.5 py-2.5 text-[14px]">
        {title}
        <span className="text-white/40">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="px-3.5 pb-3.5">{children}</div>}
    </div>
  )
}

function DisplaySettings() {
  const [displays, setDisplays] = useState([])
  const [prefs, setPrefs] = useState({})
  const load = () => Promise.all([window.hub.displays(), window.hub.getPrefs()]).then(([d, p]) => { setDisplays(d); setPrefs(p) })
  useEffect(() => { load() }, [])
  return (
    <Section title="Desktop app">
      <div className="space-y-1.5">
        {displays.map((d) => (
          <button
            type="button"
            key={d.id}
            onClick={async () => { await window.hub.moveToDisplay(d.id); load() }}
            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left ${d.current ? 'border-accent bg-accent/10' : 'border-white/10 hover:border-white/25'}`}
          >
            <Monitor size={16} className={d.current ? 'text-accent' : 'text-white/50'} />
            <span className="flex-1 text-[13.5px]">{d.name}</span>
            <span className="text-[12px] text-white/40">{d.size}{d.primary ? ' · main' : ''}</span>
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[12px] text-white/40">Click a display to move the hub there in fullscreen. It reopens on that display next time.</p>
      <Toggle id="app-fs" label="Open in fullscreen" checked={!!prefs.launchFullscreen} onChange={async (v) => { await window.hub.setPref('launchFullscreen', v); load() }} />
      <Toggle id="app-login" label="Open when I log in" checked={!!prefs.openAtLogin} onChange={async (v) => { await window.hub.setPref('openAtLogin', v); load() }} />
      <Toggle id="app-top" label="Keep above other windows" checked={!!prefs.onTop} onChange={async (v) => { await window.hub.setPref('onTop', v); load() }} />
      <UpdateSettings />
    </Section>
  )
}

// ---------- Settings drawer ----------
export function SettingsDrawer() {
  const s = useStore((st) => st.settings)
  const { setDrawer, setSettings, setPetBg, setLayoutMode, resetAll, setIdle } = useStore.getState()
  const [confirm, setConfirm] = useState(false)
  const pb = s.petBg
  return (
    <Drawer title="Customize" onClose={() => setDrawer(null)}>
      {isApp && <DisplaySettings />}
      <Section title="Accent">
        <Swatches value={s.accent} onChange={(accent) => accent && setSettings({ accent })} />
      </Section>

      <Section title="Fonts">
        <div className="space-y-2">
          <Collapse title={<span>Big numbers & lyrics <span className="ml-1 text-white/50" style={{ fontFamily: fontStack(s.fontDisplay) }}>{s.fontDisplay}</span></span>} open>
            <FontPicker value={s.fontDisplay} onChange={(fontDisplay) => setSettings({ fontDisplay })} />
          </Collapse>
          <Collapse title={<span>Interface text <span className="ml-1 text-white/50" style={{ fontFamily: fontStack(s.fontUI) }}>{s.fontUI}</span></span>}>
            <FontPicker value={s.fontUI} onChange={(fontUI) => setSettings({ fontUI })} sample="Aa" />
          </Collapse>
        </div>
      </Section>

      <Section title="Cards">
        <div className="grid grid-cols-3 gap-2">
          {[['glass', 'Glass'], ['solid', 'Solid'], ['clear', 'No card']].map(([v, l]) => (
            <button type="button" key={v} onClick={() => setSettings({ cardStyle: v })} className={`rounded-xl border p-2 text-left ${s.cardStyle === v ? 'border-accent bg-accent/10' : 'border-white/10 hover:border-white/25'}`}>
              <div className={`card card-${v} ${s.cardBorder && v !== 'clear' ? 'card-border' : 'card-noborder'} relative mb-1.5 grid h-10 place-items-center text-[12px]`} style={{ borderRadius: 10, background: v === 'glass' ? 'rgba(255,255,255,.1)' : undefined }}>
                12:34
              </div>
              <span className="text-[12.5px] text-white/75">{l}</span>
            </button>
          ))}
        </div>
        <Toggle id="cs-b" label="Borders" hint="Turn off for a cleaner, borderless look" checked={s.cardBorder} onChange={(cardBorder) => setSettings({ cardBorder })} />
        <Toggle id="cs-s" label="Soft shadows" checked={s.cardShadow} onChange={(cardShadow) => setSettings({ cardShadow })} />
        <Slider id="cs-r" label="Corner radius" min={0} max={36} value={s.radius} onChange={(radius) => setSettings({ radius })} format={(v) => `${v}px`} />
        <p className="text-[12px] text-white/40">Each widget can override these from its gear in Edit layout.</p>
      </Section>

      <Section title="Placement">
        <div className="flex items-center justify-between py-1.5">
          <span className="text-[14px]">Layout</span>
          <Segmented value={s.layoutMode} onChange={(m) => setLayoutMode(m, gridRects)} options={[{ value: 'grid', label: 'Bento grid' }, { value: 'free', label: 'Anywhere' }]} />
        </div>
        {s.layoutMode === 'free' ? (
          <>
            <Toggle id="pl-snap" label="Snap to edges and guides" hint="Hold Alt while dragging to place freely" checked={s.snap} onChange={(snap) => setSettings({ snap })} />
            <p className="text-[12px] leading-relaxed text-white/40">In Edit layout, drag widgets anywhere, resize from the edges and corner, and lock them in place with the padlock. Positions scale with the screen.</p>
          </>
        ) : (
          <>
            <Slider id="st-cols" label="Columns" min={3} max={6} value={s.columns} onChange={(columns) => setSettings({ columns })} />
            <Slider id="st-rows" label="Rows on screen" min={2} max={4} value={s.rows} onChange={(rows) => setSettings({ rows })} />
            <Slider id="st-gap" label="Gap" min={6} max={28} value={s.gap} onChange={(gap) => setSettings({ gap })} format={(v) => `${v}px`} />
          </>
        )}
      </Section>

      <Section title="Desktop pet">
        <Toggle id="pb-on" label="Pet on the wallpaper" hint="Roams along the bottom of the screen, behind or in front of widgets" checked={pb.enabled} onChange={(enabled) => setPetBg({ enabled })} />
        {pb.enabled && (
          <>
            <PetPicker species={pb.species} coat={pb.coat} onChange={setPetBg} />
            <Slider id="pb-h" label="Size" min={60} max={320} step={5} value={pb.height} onChange={(height) => setPetBg({ height })} format={(v) => `${v}px`} />
            <Slider id="pb-f" label="Floor height" min={0.5} max={1} step={0.005} value={pb.floor} onChange={(floor) => setPetBg({ floor })} format={(v) => `${Math.round(v * 100)}%`} />
            <Toggle id="pb-r" label="Wander around" checked={pb.roam} onChange={(roam) => setPetBg({ roam })} />
            <Toggle id="pb-v" label="Vibe to music" checked={pb.vibe} onChange={(vibe) => setPetBg({ vibe })} />
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[14px]">Layer</span>
              <Segmented size="sm" value={pb.layer} onChange={(layer) => setPetBg({ layer })} options={[{ value: 'behind', label: 'Behind widgets' }, { value: 'front', label: 'In front' }]} />
            </div>
          </>
        )}
      </Section>

      <Section title="Distraction-free">
        <Toggle id="st-ah" label="Auto-hide header and dock" hint="Fades out when the mouse is still" checked={s.autoHide} onChange={(autoHide) => setSettings({ autoHide })} />
        <div className="flex items-center justify-between py-1.5">
          <span className="text-[14px]">Hide after</span>
          <Segmented size="sm" value={s.autoHideDelay} onChange={(autoHideDelay) => setSettings({ autoHideDelay })} options={[3, 5, 10, 30].map((v) => ({ value: v, label: `${v}s` }))} />
        </div>
        <Toggle id="st-cur" label="Hide cursor too" checked={s.hideCursor} onChange={(hideCursor) => setSettings({ hideCursor })} />
        <Toggle id="st-rm" label="Reduce motion" checked={s.reduceMotion} onChange={(reduceMotion) => setSettings({ reduceMotion })} />
      </Section>

      <Section title="Idle mode">
        <p className="mb-1 text-[12.5px] leading-relaxed text-white/45">
          {isApp ? 'When you step away from your computer, the hub switches to a calm screen with the time, what’s playing, what’s running and a sleeping pet. Use your computer again and it comes back.' : 'When you leave this page alone, the hub switches to a calm screen with the time, what’s playing and a sleeping pet. Press I to turn it on yourself.'}
        </p>
        <Toggle id="st-id" label="Turn on by itself" checked={s.idle.enabled} onChange={(enabled) => setIdle({ enabled })} />
        {s.idle.enabled && (
          <div className="flex items-center justify-between py-1.5">
            <span className="text-[14px]">After</span>
            <Segmented size="sm" value={s.idle.after} onChange={(after) => setIdle({ after })} options={[2, 5, 10, 20].map((v) => ({ value: v, label: `${v} min` }))} />
          </div>
        )}
        <Toggle id="st-idc" label="Big clock" checked={s.idle.clock} onChange={(clock) => setIdle({ clock })} />
        <Toggle id="st-idm" label="What’s playing" checked={s.idle.music} onChange={(music) => setIdle({ music })} />
        <Toggle id="st-ida" label="Activity" hint="Claude Code and watched apps" checked={s.idle.activity} onChange={(activity) => setIdle({ activity })} />
        <Toggle id="st-ids" label="Focus time today" checked={s.idle.stats} onChange={(stats) => setIdle({ stats })} />
        <Toggle id="st-idp" label="Sleeping pet" checked={s.idle.pet} onChange={(pet) => setIdle({ pet })} />
        <Toggle id="st-idd" label="Drift slowly" hint="Moves everything a little over time, easy on OLED screens" checked={s.idle.drift} onChange={(drift) => setIdle({ drift })} />
        <button type="button" onClick={() => useStore.getState().setIdleMode(true)} className="mt-2 rounded-full border border-white/15 px-3.5 py-1.5 text-[13px] text-white/75 hover:text-white">Try it now</button>
      </Section>

      <Section title="Shortcuts">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
          {[['Space', 'Start / pause timer'], ['E', 'Edit layout'], ['A', 'Add widget'], ['S', 'Layouts'], ['L', 'Full-screen lyrics'], ['I', 'Idle mode'], ['F', 'Fullscreen'], ['Esc', 'Close panels']].map(([k, v]) => (
            <div key={k} className="contents">
              <dt><kbd className="rounded-md border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[12px]">{k}</kbd></dt>
              <dd className="text-white/60">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Reset">
        {confirm ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => { resetAll(); setConfirm(false) }} className="rounded-full bg-[#ff7a7a] px-4 py-2 text-[13px] font-medium text-black">Reset everything</button>
            <button type="button" onClick={() => setConfirm(false)} className="rounded-full px-4 py-2 text-[13px] text-white/65 hover:text-white">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="flex items-center gap-2 text-[13px] text-white/55 hover:text-white">
            <RotateCcw size={14} /> Restore default layout and settings
          </button>
        )}
        <p className="mt-2 text-[12px] text-white/40">Everything saves automatically. Saved layouts and uploaded wallpapers stay.</p>
      </Section>
    </Drawer>
  )
}
