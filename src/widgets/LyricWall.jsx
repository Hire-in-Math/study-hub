import { Maximize2, Music2, Pause, Play, SkipBack, SkipForward, Unplug } from 'lucide-react'
import { useEffect, useState } from 'react'
import { isApp, useStore } from '../store'
import { usePosition } from '../lib/nowPlaying'
import { activeIndex, rgb } from '../lib/media'
import { connectSpotify, disconnectSpotify, hasSpotifyToken, redirectUri } from '../lib/spotify'
import { FieldRow, Section, Segmented, Slider, Toggle } from '../components/ui'
import { mmss } from '../lib/util'

const WEB_SOURCES = [
  { value: 'demo', label: 'Demo', hint: 'A built-in sample track with synced lyrics.' },
  { value: 'bridge', label: 'Desktop bridge', hint: 'Reads Spotify or Apple Music on this computer via npm run bridge.' },
  { value: 'spotify', label: 'Spotify API', hint: 'Spotify Web API with your own Client ID.' },
  { value: 'embed', label: 'LyricWall URL', hint: 'Embed a LyricWall page in full mode.' },
]
const APP_SOURCES = [
  { value: 'app', label: 'LyricWall engine', hint: 'Whatever Spotify or Apple Music is playing, read by LyricWall’s own code.' },
  { value: 'demo', label: 'Demo', hint: 'A built-in sample track with synced lyrics.' },
]

export function useLyricState() {
  const np = useStore((s) => s.nowPlaying)
  const lyrics = useStore((s) => s.lyrics)
  const source = useStore((s) => s.lyric.source)
  const pos = usePosition(200)
  const idx = lyrics.status === 'synced' ? activeIndex(lyrics.lines, pos) : -1
  return { np, lyrics, pos, idx, source }
}

function EmptyState({ np, source, center }) {
  let title = 'Nothing playing'
  let hint = 'Start a song and it will show up here.'
  let action = null
  if (source === 'embed') { title = 'LyricWall embed'; hint = 'Open full mode to see your LyricWall page.' }
  else if (np?.error === 'permission') {
    title = 'Needs permission'
    hint = `Allow Study Hub to control ${np.app === 'Music' ? 'Music' : 'Spotify'} in Privacy & Security › Automation.`
    if (window.hub?.openPrivacy) action = <button type="button" onClick={() => window.hub.openPrivacy()} className="mt-1 text-[12.5px] text-accent underline underline-offset-2">Open settings</button>
  }
  else if (np?.error === 'bridge-offline') { title = 'Bridge offline'; hint = 'Run npm run bridge on this computer, then play a song.' }
  else if (np?.error === 'not-connected' || np?.error === 'expired') { title = 'Not connected'; hint = 'Pick a music source in this widget’s settings.' }
  else if (np?.error) { title = 'Can’t reach the player'; hint = 'Open Spotify or Apple Music, or switch sources in settings.' }
  return (
    <div className={`flex min-w-0 flex-col justify-center gap-1 ${center ? 'items-center text-center' : ''}`}>
      <div className="flex items-center gap-2 text-[15px] text-white/85">
        {np?.error ? <Unplug size={16} className="text-accent" /> : <Music2 size={16} className="text-accent" />}
        {title}
      </div>
      <p className="text-[13px] leading-snug text-white/50">{hint}</p>
      {action}
    </div>
  )
}

function Controls({ np, small }) {
  const [busy, setBusy] = useState(false)
  if (!isApp || !np || np.error || np.source !== 'app') return null
  const go = async (a) => {
    setBusy(true)
    const r = await window.hub.control(a).catch(() => null)
    if (r && r.ok === false && r.error) useStore.getState().showToast(r.error)
    setBusy(false)
  }
  const b = 'grid place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-40'
  return (
    <div className="flex items-center gap-1">
      <button type="button" disabled={busy} onClick={() => go('previous')} aria-label="Previous" className={`${b} h-8 w-8`}><SkipBack size={15} fill="currentColor" /></button>
      <button type="button" disabled={busy} onClick={() => go(np.isPlaying ? 'pause' : 'play')} aria-label={np.isPlaying ? 'Pause' : 'Play'} className={`${b} ${small ? 'h-8 w-8' : 'h-9 w-9'} bg-white/10`}>
        {np.isPlaying ? <Pause size={15} fill="currentColor" strokeWidth={0} /> : <Play size={15} fill="currentColor" strokeWidth={0} />}
      </button>
      <button type="button" disabled={busy} onClick={() => go('next')} aria-label="Next" className={`${b} h-8 w-8`}><SkipForward size={15} fill="currentColor" /></button>
    </div>
  )
}

function Bubbles({ lines, idx, palette }) {
  const from = Math.max(0, idx - 3)
  const shown = idx < 0 ? [] : lines.slice(from, idx + 1)
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end gap-2 overflow-hidden">
      {shown.map((l, i) => {
        const cur = from + i === idx
        const mine = (from + i) % 2 === 0
        return (
          <div key={from + i} className={`flex ${mine ? 'justify-start' : 'justify-end'}`}>
            <div
              className={`max-w-[85%] rounded-[20px] px-4 py-2 leading-snug transition-all duration-500 ${cur ? 'bubble-in' : ''} ${mine ? 'rounded-bl-md' : 'rounded-br-md'}`}
              style={{
                fontSize: cur ? 'clamp(15px, 3.6cqw, 24px)' : 'clamp(13px, 2.6cqw, 16px)',
                background: cur ? (palette ? rgb(palette[0], 0.9) : 'rgb(var(--accent))') : 'rgba(255,255,255,.1)',
                color: cur ? '#111' : 'rgba(255,255,255,.6)',
                boxShadow: cur ? `0 0 30px ${palette ? rgb(palette[0], 0.45) : 'rgb(var(--accent) / .4)'}` : 'none',
                fontWeight: cur ? 600 : 400,
              }}
            >
              {l.text || '♪'}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function LyricWallWidget({ config, size }) {
  const { np, lyrics, pos, idx, source } = useLyricState()
  const palette = useStore((s) => s.palette)
  const setLyricFocus = useStore((s) => s.setLyricFocus)
  const ok = np && !np.error && np.title
  const style = config.style || 'card'
  const line = idx >= 0 ? lyrics.lines[idx]?.text : lyrics.status === 'synced' ? '♪' : ''
  const next = idx + 1 < lyrics.lines.length ? lyrics.lines[idx + 1]?.text : ''
  const msg =
    lyrics.status === 'loading' ? 'Finding lyrics…'
    : lyrics.status === 'none' || lyrics.status === 'error' ? 'No synced lyrics for this one'
    : lyrics.status === 'instrumental' ? 'Instrumental'
    : lyrics.status === 'plain' ? lyrics.lines.find((l) => l.text)?.text || ''
    : null
  const pct = ok && np.durationMs ? (pos / np.durationMs) * 100 : 0
  const big = size === '2x2' || size === '1x2'
  const compact = size === '1x1'
  const glow = palette ? rgb(palette[0], 0.22) : 'rgb(var(--accent) / 0.18)'

  const expand = (
    <button
      type="button"
      onClick={() => setLyricFocus(true)}
      title={isApp ? 'Open LyricWall (L)' : 'Full LyricWall mode (L)'}
      aria-label="Open full LyricWall mode"
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/75 transition hover:bg-white/20 hover:text-white"
    >
      <Maximize2 size={15} strokeWidth={1.8} />
    </button>
  )
  const art = ok && np.art && <img src={np.art} alt="" className="h-full w-full rounded-[14px] object-cover shadow-[0_10px_40px_rgba(0,0,0,.45)]" />
  const meta = ok && (
    <div className="min-w-0">
      <div className="truncate text-[14px] font-medium text-white/90">{np.title}</div>
      <div className="truncate text-[13px] text-white/50">{np.artist}</div>
    </div>
  )
  const bar = ok && (
    <div className="flex items-center gap-2 text-[11.5px] text-white/40">
      <span className="tnum w-8">{mmss(pos / 1000)}</span>
      <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>
      <span className="tnum w-8 text-right">{mmss((np.durationMs || 0) / 1000)}</span>
    </div>
  )
  const lyricBlock = ok && (
    <div className="min-w-0">
      <p
        key={idx + (msg || '')}
        className="fade-up font-display leading-tight tracking-[-0.01em] text-white"
        style={{ fontSize: big ? 'clamp(18px, 6.5cqw, 34px)' : compact ? 'clamp(14px, 9cqw, 20px)' : 'clamp(16px, 4.2cqw, 24px)', fontWeight: 'max(500, var(--display-weight))' }}
      >
        {msg ?? line}
      </p>
      {config.showNext && !msg && next && !compact && (
        <p className="mt-1.5 truncate text-white/40" style={{ fontSize: big ? 'clamp(14px, 4cqw, 20px)' : 'clamp(13px, 2.8cqw, 16px)' }}>{next}</p>
      )}
    </div>
  )

  // ---- just the line: for minimal layouts
  if (style === 'line')
    return (
      <div className="cq group relative flex h-full flex-col items-center justify-center px-4 text-center">
        {ok ? (
          <>
            <p key={idx + (msg || '')} className="fade-up font-display leading-tight text-white" style={{ fontSize: 'min(7cqw, 38cqh)' }}>{msg ?? line}</p>
            {config.showNext && !msg && next && <p className="mt-[3cqh] truncate text-white/35" style={{ fontSize: 'min(3cqw, 18cqh)' }}>{next}</p>}
            <p className="mt-[3cqh] text-[12px] text-white/30">{np.title} · {np.artist}</p>
          </>
        ) : (
          <EmptyState np={np} source={source} center />
        )}
        <div className="absolute right-2 top-2 opacity-0 transition-opacity group-hover:opacity-100">{expand}</div>
      </div>
    )

  // ---- chat bubbles, LyricWall's signature look
  if (style === 'bubbles')
    return (
      <div className="cq relative flex h-full flex-col gap-3 overflow-hidden p-4">
        {ok && <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(120% 90% at 100% 0%, ${glow}, transparent 60%)` }} />}
        <div className="relative flex items-center gap-3">
          {ok && <div className="h-10 w-10 shrink-0">{art}</div>}
          <div className="min-w-0 flex-1">{ok ? meta : <div className="text-[13px] text-white/55">LyricWall</div>}</div>
          <Controls np={np} small />
          {expand}
        </div>
        {ok ? (lyrics.status === 'synced' ? <Bubbles lines={lyrics.lines} idx={idx} palette={palette} /> : <div className="flex flex-1 items-end">{lyricBlock}</div>) : <div className="flex flex-1 items-center"><EmptyState np={np} source={source} /></div>}
        {bar}
      </div>
    )

  // ---- player / card
  return (
    <div className="cq relative h-full overflow-hidden rounded-[inherit]">
      {ok && <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(120% 90% at 0% 100%, ${glow}, transparent 60%)` }} />}
      {compact ? (
        <div className="relative flex h-full flex-col justify-between gap-2 p-4">
          <div className="flex items-start justify-between gap-2">
            {ok ? <div className="h-11 w-11 shrink-0">{art}</div> : <Music2 size={18} className="text-accent" />}
            {expand}
          </div>
          {ok ? lyricBlock : <EmptyState np={np} source={source} />}
          {ok && bar}
        </div>
      ) : big ? (
        <div className="relative flex h-full flex-col gap-4 p-5">
          <div className="flex items-center gap-3">
            {ok && <div className="h-14 w-14 shrink-0">{art}</div>}
            <div className="min-w-0 flex-1">{ok ? meta : <div className="text-[13px] text-white/55">LyricWall</div>}</div>
            {expand}
          </div>
          <div className="flex min-h-0 flex-1 flex-col justify-center">{ok ? lyricBlock : <EmptyState np={np} source={source} />}</div>
          <div className="flex items-center gap-3"><div className="flex-1">{bar}</div><Controls np={np} /></div>
        </div>
      ) : (
        <div className="relative flex h-full gap-4 p-4">
          {ok && <div className="aspect-square h-full shrink-0">{art}</div>}
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            <div className="flex items-start justify-between gap-2">
              {ok ? meta : <div className="text-[13px] text-white/55">LyricWall</div>}
              <div className="flex items-center gap-1">{style === 'player' && <Controls np={np} small />}{expand}</div>
            </div>
            {ok ? lyricBlock : <EmptyState np={np} source={source} />}
            {bar}
          </div>
        </div>
      )}
    </div>
  )
}

function AppMusicSource() {
  const [st, setSt] = useState(null)
  const [cid, setCid] = useState('')
  const refresh = () => window.hub.lwStatus().then((s) => { setSt(s); setCid(s.clientId || '') })
  useEffect(() => { refresh() }, [])
  if (!st) return null
  return (
    <div className="mt-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[14px]">Music from</span>
        <Segmented
          size="sm"
          value={st.source || 'local'}
          options={[{ value: 'local', label: 'This computer' }, { value: 'spotify', label: 'Spotify account' }]}
          onChange={async (v) => { await window.hub.lwSetSource(v); refresh() }}
        />
      </div>
      {(st.source || 'local') === 'local' ? (
        <p className="text-[12.5px] leading-relaxed text-white/50">Reads the Spotify or Apple Music app on this computer. No account needed. macOS asks once for permission to read the player.</p>
      ) : (
        <>
          <FieldRow label="Spotify Client ID (same one LyricWall uses)" htmlFor="lw-ac">
            <input id="lw-ac" className="field font-mono" value={cid} onChange={(e) => setCid(e.target.value.trim())} />
          </FieldRow>
          <button type="button" disabled={!cid} onClick={async () => { const r = await window.hub.lwLogin(cid); useStore.getState().showToast(r.ok ? 'Spotify connected' : r.error || 'Login failed'); refresh() }} className="rounded-full bg-accent px-4 py-2 text-[13px] font-medium text-black disabled:opacity-40">
            {st.loggedIn ? 'Reconnect Spotify' : 'Connect Spotify'}
          </button>
        </>
      )}
    </div>
  )
}

export function LyricWallSettings({ config, update }) {
  const lyric = useStore((s) => s.lyric)
  const setLyric = useStore((s) => s.setLyric)
  const connected = hasSpotifyToken()
  const sources = isApp ? APP_SOURCES : WEB_SOURCES
  return (
    <>
      <Section title="Style">
        <div className="grid grid-cols-4 gap-2">
          {[['card', 'Card'], ['player', 'Player'], ['bubbles', 'Bubbles'], ['line', 'Just lyrics']].map(([v, l]) => (
            <button type="button" key={v} onClick={() => update({ style: v })} className={`rounded-xl border px-2 py-2.5 text-[13px] ${config.style === v ? 'border-accent bg-accent/10 text-white' : 'border-white/10 text-white/60 hover:border-white/25'}`}>
              {l}
            </button>
          ))}
        </div>
        <Toggle id="lw-n" label="Show next line" checked={config.showNext} onChange={(showNext) => update({ showNext })} />
      </Section>
      <Section title="Source">
        <div className="grid grid-cols-2 gap-2">
          {sources.map((s) => (
            <button
              type="button"
              key={s.value}
              onClick={() => setLyric({ source: s.value })}
              className={`rounded-2xl border p-3 text-left transition-colors ${lyric.source === s.value ? 'border-accent/70 bg-accent/10' : 'border-white/10 hover:border-white/25'}`}
            >
              <div className="text-[14px] text-white">{s.label}</div>
              <div className="mt-0.5 text-[12px] leading-snug text-white/50">{s.hint}</div>
            </button>
          ))}
        </div>
        {isApp && lyric.source === 'app' && <AppMusicSource />}
        {lyric.source === 'bridge' && (
          <div className="mt-3 space-y-2">
            <FieldRow label="Bridge URL" htmlFor="lw-b">
              <input id="lw-b" className="field font-mono" value={lyric.bridgeUrl} onChange={(e) => setLyric({ bridgeUrl: e.target.value })} />
            </FieldRow>
            <p className="text-[12.5px] leading-relaxed text-white/50">
              In the project folder run <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono">npm run bridge</code>. Or just use the desktop app, which has this built in.
            </p>
          </div>
        )}
        {lyric.source === 'spotify' && (
          <div className="mt-3 space-y-2">
            <FieldRow label="Spotify Client ID" htmlFor="lw-c">
              <input id="lw-c" className="field font-mono" placeholder="from developer.spotify.com" value={lyric.clientId} onChange={(e) => setLyric({ clientId: e.target.value.trim() })} />
            </FieldRow>
            <p className="text-[12.5px] leading-relaxed text-white/50">
              Add this exact Redirect URI to your Spotify app: <code className="break-all rounded bg-white/10 px-1.5 py-0.5 font-mono">{redirectUri()}</code>
            </p>
            <div className="flex gap-2 pt-1">
              <button type="button" disabled={!lyric.clientId} onClick={() => connectSpotify(lyric.clientId)} className="rounded-full bg-accent px-4 py-2 text-[13px] font-medium text-black disabled:opacity-40">
                {connected ? 'Reconnect Spotify' : 'Connect Spotify'}
              </button>
              {connected && (
                <button type="button" onClick={() => { disconnectSpotify(); useStore.getState().showToast('Spotify disconnected') }} className="rounded-full border border-white/15 px-4 py-2 text-[13px] text-white/75">
                  Disconnect
                </button>
              )}
            </div>
          </div>
        )}
        {lyric.source === 'embed' && (
          <div className="mt-3 space-y-2">
            <FieldRow label="LyricWall page URL" htmlFor="lw-e">
              <input id="lw-e" className="field font-mono" placeholder="https://…" value={lyric.embedUrl} onChange={(e) => setLyric({ embedUrl: e.target.value.trim() })} />
            </FieldRow>
          </div>
        )}
      </Section>
      <Section title="Full mode">
        {isApp && (
          <div className="flex items-center justify-between py-1.5">
            <span className="text-[14px]">L opens</span>
            <Segmented size="sm" value={lyric.fullMode} onChange={(fullMode) => setLyric({ fullMode })} options={[{ value: 'lyricwall', label: 'LyricWall' }, { value: 'builtin', label: 'Hub lyrics view' }]} />
          </div>
        )}
        <Toggle id="lw-g" label="Ambient edge lighting (hub view)" checked={lyric.glow} onChange={(glow) => setLyric({ glow })} />
        <Slider id="lw-o" label="Lyric timing offset" min={-2000} max={2000} step={100} value={lyric.offsetMs} onChange={(offsetMs) => setLyric({ offsetMs })} format={(v) => `${v > 0 ? '+' : ''}${(v / 1000).toFixed(1)}s`} />
      </Section>
    </>
  )
}
