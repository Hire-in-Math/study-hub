import { useCallback, useEffect, useRef } from 'react'
import { X, Trash2, Minimize2 } from 'lucide-react'
import { useStore } from '../store'
import { SIZES, WIDGETS } from '../widgets/registry'
import { useLyricState } from '../widgets/LyricWall'
import { rgb } from '../lib/media'
import { mmss } from '../lib/util'
import { Section, Segmented, Slider, Swatches, Toggle } from './ui'
import { FontPicker } from './Panels'

export function WidgetSettingsModal() {
  const id = useStore((s) => s.settingsFor)
  const w = useStore((s) => s.widgets.find((x) => x.id === s.settingsFor))
  const globalOpacity = useStore((s) => s.settings.cardOpacity)
  const { openWidgetSettings, updateWidget, updateConfig, removeWidget } = useStore.getState()
  const update = useCallback((patch) => updateConfig(id, patch), [id, updateConfig])
  const close = () => openWidgetSettings(null)
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })
  if (!w) return null
  const def = WIDGETS[w.type]
  const S = def.Settings
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-label={`${def.name} settings`}>
      <div className="absolute inset-0 bg-black/45" onClick={close} />
      <div className="glass-strong modal-in relative flex max-h-[min(760px,calc(100vh-32px))] w-[min(460px,100%)] flex-col overflow-hidden rounded-[26px] shadow-[0_30px_100px_rgba(0,0,0,.6)]">
        <div className="flex items-center gap-3 px-6 pb-2 pt-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/[0.08] text-accent">
            <def.icon size={17} />
          </span>
          <h2 className="flex-1 text-[18px] font-medium">{def.name}</h2>
          <button type="button" aria-label="Close" onClick={close} className="grid h-9 w-9 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-6 pb-4">
          <Section title="Appearance">
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[14px]">Size</span>
              <Segmented size="sm" options={SIZES} value={w.size} onChange={(size) => updateWidget(w.id, { size })} />
            </div>
            <div className="py-1.5">
              <div className="mb-2 text-[13px] text-white/60">Accent</div>
              <Swatches allowNone value={w.accent} onChange={(accent) => updateWidget(w.id, { accent })} />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[14px]">Card</span>
              <Segmented size="sm" value={w.style ?? 'auto'} onChange={(v) => updateWidget(w.id, { style: v === 'auto' ? null : v })} options={[{ value: 'auto', label: 'Global' }, { value: 'glass', label: 'Glass' }, { value: 'solid', label: 'Solid' }, { value: 'clear', label: 'None' }]} />
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[14px]">Border</span>
              <Segmented size="sm" value={w.border == null ? 'auto' : w.border ? 'on' : 'off'} onChange={(v) => updateWidget(w.id, { border: v === 'auto' ? null : v === 'on' })} options={[{ value: 'auto', label: 'Global' }, { value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} />
            </div>
            <Toggle id="wm-op" label="Custom glass opacity" checked={w.opacity != null} onChange={(on) => updateWidget(w.id, { opacity: on ? globalOpacity : null })} />
            {w.opacity != null && (
              <Slider id="wm-ops" label="Glass opacity" min={0} max={0.95} step={0.01} value={w.opacity} onChange={(opacity) => updateWidget(w.id, { opacity })} format={(v) => `${Math.round(v * 100)}%`} />
            )}
          </Section>
          {S && <S config={w.config} update={update} />}
          <Section title="Font">
            <FontPicker value={w.font} onChange={(font) => updateWidget(w.id, { font })} allowNone sample="Aa" />
          </Section>
        </div>
        <div className="flex items-center justify-between border-t border-white/10 px-6 py-3.5">
          <button type="button" onClick={() => { removeWidget(w.id); close() }} className="flex items-center gap-2 text-[13px] text-white/50 hover:text-[#ff8a8a]">
            <Trash2 size={14} /> Remove widget
          </button>
          <button type="button" onClick={close} className="rounded-full bg-white px-5 py-2 text-[13px] font-medium text-black">Done</button>
        </div>
      </div>
    </div>
  )
}

export function LyricFocus() {
  const open = useStore((s) => s.lyricFocus)
  if (!open) return null
  return <LyricFocusInner />
}

function LyricFocusInner() {
  const { np, lyrics, pos, idx, source } = useLyricState()
  const palette = useStore((s) => s.palette)
  const glow = useStore((s) => s.lyric.glow)
  const embedUrl = useStore((s) => s.lyric.embedUrl)
  const close = () => useStore.getState().setLyricFocus(false)
  const list = useRef(null)
  const ok = np && !np.error && np.title
  const c = palette || [[255, 180, 143], [150, 130, 255], [90, 200, 220]]

  useEffect(() => {
    const k = (e) => (e.key === 'Escape' || e.key === 'l' || e.key === 'L') && !e.target.closest?.('input,textarea') && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])

  // keep the active line centred
  useEffect(() => {
    const el = list.current?.querySelector(`[data-i="${idx}"]`)
    if (el && list.current) {
      const box = list.current
      const target = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2
      box.scrollTo({ top: target, behavior: 'smooth' })
    }
  }, [idx])

  if (source === 'embed' && embedUrl)
    return (
      <div className="fixed inset-0 z-[55] bg-black">
        <iframe src={embedUrl} title="LyricWall" className="h-full w-full border-0" allow="autoplay; encrypted-media" />
        <button type="button" onClick={close} aria-label="Exit full mode" className="glass-strong absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full text-white/80 hover:text-white">
          <Minimize2 size={17} />
        </button>
      </div>
    )

  const pct = ok && np.durationMs ? (pos / np.durationMs) * 100 : 0
  return (
    <div className="modal-in fixed inset-0 z-[55] overflow-hidden bg-[#050507]">
      {ok && np.art && (
        <img src={np.art} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-40 blur-[70px] saturate-150" />
      )}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,.25),rgba(0,0,0,.75))]" />

      {glow && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, #000 0, transparent 14%, transparent 86%, #000 100%), linear-gradient(to bottom, #000 0, transparent 18%, transparent 82%, #000 100%)',
            maskImage:
              'linear-gradient(to right, #000 0, transparent 14%, transparent 86%, #000 100%), linear-gradient(to bottom, #000 0, transparent 18%, transparent 82%, #000 100%)',
          }}
        >
          <div
            className="absolute left-1/2 top-1/2 h-[160vmax] w-[160vmax]"
            style={{
              background: `conic-gradient(from 0deg, ${rgb(c[0], 0.9)}, ${rgb(c[1], 0.9)}, ${rgb(c[2], 0.9)}, ${rgb(c[0], 0.9)})`,
              animation: 'spin-slow 18s linear infinite',
              transform: 'translate(-50%,-50%)',
              opacity: np?.isPlaying === false ? 0.35 : 0.75,
              transition: 'opacity 1s',
            }}
          />
        </div>
      )}

      <div className="relative flex h-full flex-col" style={{ padding: 'max(28px, 4vh) max(5vw, 20px)' }}>
        <div className="flex items-center gap-4">
          {ok && np.art && <img src={np.art} alt="" className="h-14 w-14 rounded-xl object-cover shadow-2xl" />}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[17px] font-medium text-white">{ok ? np.title : 'LyricWall'}</div>
            <div className="truncate text-[14px] text-white/55">{ok ? `${np.artist}${np.album ? ' · ' + np.album : ''}` : 'Waiting for music'}</div>
          </div>
          <button type="button" onClick={close} title="Exit (Esc)" aria-label="Exit full mode" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white">
            <Minimize2 size={17} />
          </button>
        </div>

        <div
          ref={list}
          className="relative my-6 min-h-0 flex-1 overflow-hidden"
          style={{ WebkitMaskImage: 'linear-gradient(transparent, #000 22%, #000 78%, transparent)', maskImage: 'linear-gradient(transparent, #000 22%, #000 78%, transparent)' }}
        >
          {!ok ? (
            <div className="grid h-full place-items-center text-[clamp(22px,3vw,36px)] font-light text-white/50">Play something to light this up.</div>
          ) : lyrics.status === 'synced' ? (
            <div className="mx-auto max-w-[1100px] py-[40vh]">
              {lyrics.lines.map((l, i) => {
                const d = Math.abs(i - idx)
                return (
                  <p
                    key={i}
                    data-i={i}
                    className="origin-left py-[0.35em] font-semibold leading-[1.12] tracking-[-0.02em] transition-all duration-500"
                    style={{
                      fontSize: 'clamp(26px, 4.4vw, 68px)',
                      color: i === idx ? '#fff' : `rgba(255,255,255,${Math.max(0.12, 0.42 - d * 0.08)})`,
                      transform: i === idx ? 'scale(1)' : 'scale(0.9)',
                      filter: i === idx ? 'none' : `blur(${Math.min(2.5, d * 0.6)}px)`,
                      textShadow: i === idx ? `0 0 40px ${rgb(c[0], 0.45)}` : 'none',
                    }}
                  >
                    {l.text || '♪'}
                  </p>
                )
              })}
            </div>
          ) : (
            <div className="scroll-thin mx-auto h-full max-w-[900px] overflow-y-auto py-10 text-[clamp(20px,2.4vw,32px)] leading-snug text-white/75">
              {lyrics.status === 'loading' && 'Finding lyrics…'}
              {(lyrics.status === 'none' || lyrics.status === 'error') && 'No synced lyrics found for this track.'}
              {lyrics.status === 'instrumental' && 'Instrumental. Enjoy the vibe.'}
              {lyrics.status === 'plain' && lyrics.lines.map((l, i) => <p key={i} className="py-1">{l.text || ' '}</p>)}
            </div>
          )}
        </div>

        {ok && (
          <div className="flex items-center gap-3 text-[13px] text-white/50">
            <span className="tnum">{mmss(pos / 1000)}</span>
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, background: rgb(c[0]) }} />
            </div>
            <span className="tnum">{mmss((np.durationMs || 0) / 1000)}</span>
          </div>
        )}
      </div>
    </div>
  )
}
