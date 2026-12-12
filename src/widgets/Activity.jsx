import { useEffect, useState } from 'react'
import { Activity as ActivityIcon, Check, X, Loader2, Bell, Sparkles, AppWindow, Terminal, Copy, Plus, Trash2 } from 'lucide-react'
import { isApp, isEmbed, useStore } from '../store'
import { WidgetHeader, Section, Toggle } from '../components/ui'
import { STATE_COLOR, STATE_LABEL, ago, elapsed, sampleActivity, sortActivity } from '../lib/activity'
import { uid } from '../lib/util'

function useNow(ms = 15000) {
  const [, f] = useState(0)
  useEffect(() => {
    const id = setInterval(() => f((x) => x + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

export function useActivityItems() {
  const activity = useStore((s) => s.activity)
  const live = isApp && window.hub?.activity
  const items = live || activity.items.length ? activity.items : sampleActivity()
  return { items: sortActivity(items), sample: !live && !activity.items.length ? true : items.some((x) => x.sample), server: activity.server }
}

export function StateMark({ state, size = 16 }) {
  const c = STATE_COLOR[state]
  if (state === 'running') return <Loader2 size={size} strokeWidth={2} className="shrink-0 animate-spin" style={{ color: c }} aria-label="Working" />
  if (state === 'done') return <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: c }} aria-label="Done"><Check size={size * 0.68} strokeWidth={3} className="text-black" /></span>
  if (state === 'error') return <span className="grid shrink-0 place-items-center rounded-full" style={{ width: size, height: size, background: c }} aria-label="Stopped"><X size={size * 0.68} strokeWidth={3} className="text-black" /></span>
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-label="Needs you">
      <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: c }} />
      <span className="relative rounded-full" style={{ width: size * 0.62, height: size * 0.62, background: c }} />
    </span>
  )
}

const SourceIcon = ({ source }) => {
  const I = source === 'claude' ? Sparkles : source === 'watch' ? AppWindow : Terminal
  return <I size={11} strokeWidth={1.8} className="shrink-0 text-white/35" />
}

const when = (it) => (it.state === 'running' ? elapsed(it.startedAt) : it.state === 'waiting' ? ago(it.updatedAt) : ago(it.endedAt || it.updatedAt))

export default function ActivityWidget({ size }) {
  useNow()
  const { items, sample } = useActivityItems()
  const dismiss = (id) => window.hub?.activityDismiss?.(id)
  const open = useStore.getState().openWidgetSettings
  const busy = items.filter((x) => x.state === 'running' || x.state === 'waiting').length
  const compact = size === '1x1'
  const top = items[0]

  if (compact) {
    return (
      <div className="cq flex h-full flex-col justify-between gap-2 p-4">
        <WidgetHeader icon={ActivityIcon} title="Activity" right={busy ? <span className="tnum text-[12px] text-white/45">{busy} live</span> : null} />
        {top ? (
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-2"><StateMark state={top.state} size={18} /><span className="text-[12.5px]" style={{ color: STATE_COLOR[top.state] }}>{STATE_LABEL[top.state]}</span></div>
            <div className="truncate text-[15px] font-medium text-white">{top.name}</div>
            <div className="truncate text-[12px] text-white/45">{top.project || top.detail} · {when(top)}</div>
          </div>
        ) : (
          <div className="text-[13px] text-white/45">All quiet</div>
        )}
      </div>
    )
  }

  const max = size === '2x2' ? 7 : size === '1x2' ? 6 : 3
  return (
    <div className="cq flex h-full flex-col gap-3 p-5">
      <WidgetHeader icon={ActivityIcon} title="Activity" right={<span className="tnum text-[12px] text-white/45">{busy ? `${busy} live` : sample ? 'Example' : ''}</span>} />
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col justify-center gap-1.5">
          <div className="text-[15px] text-white/80">All quiet</div>
          <p className="text-[12.5px] leading-snug text-white/45">Connect Claude Code or pick an app to watch, and you’ll see here when it’s working, needs you, or finishes.</p>
          <button type="button" onClick={() => open(useStore.getState().widgets.find((w) => w.type === 'activity')?.id)} className="mt-1 self-start text-[12.5px] text-accent underline underline-offset-2">Set it up</button>
        </div>
      ) : (
        <ul className="min-h-0 flex-1 space-y-2.5 overflow-hidden">
          {items.slice(0, max).map((it) => (
            <li key={it.id} className="group flex min-w-0 items-start gap-2.5">
              <span className="mt-[3px]"><StateMark state={it.state} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 items-center gap-1.5">
                  <SourceIcon source={it.source} />
                  <span className="truncate text-[14px] font-medium text-white">{it.name}</span>
                  {it.project && <span className="shrink-0 truncate rounded-full bg-white/[0.08] px-1.5 py-px text-[11px] text-white/55">{it.project}</span>}
                </div>
                <div className="truncate text-[12.5px] text-white/50">{it.detail || STATE_LABEL[it.state]}</div>
              </div>
              <span className="tnum mt-0.5 shrink-0 text-[11.5px]" style={{ color: it.state === 'running' ? 'rgba(255,255,255,.45)' : STATE_COLOR[it.state] }}>{when(it)}</span>
              {!it.sample && (it.state === 'done' || it.state === 'error') && (
                <button type="button" aria-label={`Dismiss ${it.name}`} onClick={() => dismiss(it.id)} className="mt-0.5 hidden shrink-0 text-white/35 hover:text-white group-hover:block"><X size={13} /></button>
              )}
            </li>
          ))}
        </ul>
      )}
      {sample && items.length > 0 && !isApp && !isEmbed && <p className="text-[11px] text-white/35">Example items. Live in the desktop app.</p>}
    </div>
  )
}

// ---------- settings ----------
const SUGGEST = [
  ['Video export', 'ffmpeg'],
  ['HandBrake', 'HandBrake'],
  ['OBS recording', 'obs'],
  ['Blender render', 'blender'],
  ['Python script', 'python'],
  ['Xcode build', 'xcodebuild'],
  ['Unity', 'Unity'],
  ['Steam download', 'steam'],
]

function CodeBox({ text, label }) {
  const copy = () => {
    const done = () => useStore.getState().showToast('Copied')
    if (window.hub?.copyText) window.hub.copyText(text).then(done)
    else navigator.clipboard?.writeText(text).then(done).catch(() => {})
  }
  return (
    <div className="relative mt-2">
      <pre className="scroll-thin overflow-x-auto rounded-xl bg-black/40 p-3 pr-10 font-mono text-[11.5px] leading-relaxed text-white/75">{text}</pre>
      <button type="button" onClick={copy} aria-label={label || 'Copy'} title="Copy" className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg bg-white/10 text-white/70 hover:text-white"><Copy size={13} /></button>
    </div>
  )
}

function ClaudeSection() {
  const [st, setSt] = useState(null)
  const [busy, setBusy] = useState(false)
  const [snippet, setSnippet] = useState('')
  const [manual, setManual] = useState(false)
  const refresh = () => window.hub.claudeStatus().then(setSt)
  useEffect(() => { refresh(); window.hub.hookSnippet().then(setSnippet) }, [])
  const toggle = async () => {
    setBusy(true)
    const r = await window.hub.claudeConnect(!st?.connected)
    setBusy(false)
    if (!r.ok) useStore.getState().showToast(r.error || 'Couldn’t change Claude Code settings')
    else useStore.getState().showToast(r.connected ? 'Claude Code connected' : 'Claude Code disconnected')
    refresh()
  }
  return (
    <Section title="Claude Code">
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
        <Sparkles size={16} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] text-white/90">{st?.connected ? 'Connected' : 'Not connected'}</span>
          <span className="block text-[12px] leading-snug text-white/45">{st?.connected ? 'You’ll see when Claude is working, needs you, or is done.' : 'Shows when Claude starts a task, needs your OK, and finishes.'}</span>
        </span>
        <button type="button" disabled={busy || !st} onClick={toggle} className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium disabled:opacity-40 ${st?.connected ? 'border border-white/15 text-white/75' : 'bg-accent text-black'}`}>
          {st?.connected ? 'Disconnect' : 'Connect'}
        </button>
      </div>
      {st?.error && <p className="mt-2 text-[12px] text-[#ff9a9a]">{st.error}</p>}
      {st?.server === 'port-busy' && <p className="mt-2 text-[12px] text-[#ff9a9a]">Another app is using port 47823, so Study Hub can’t listen for updates. Quit it and restart Study Hub.</p>}
      <p className="mt-2 text-[12px] leading-relaxed text-white/45">
        Connect adds a few hooks to <code className="rounded bg-white/10 px-1 font-mono">~/.claude/settings.json</code> (a backup is saved next to it). They only talk to Study Hub on this computer, and Claude Code carries on normally when Study Hub is closed. New Claude Code sessions pick them up.
      </p>
      <button type="button" onClick={() => setManual(!manual)} className="mt-1 text-[12px] text-accent underline underline-offset-2">{manual ? 'Hide' : 'Set it up by hand instead'}</button>
      {manual && snippet && <CodeBox text={snippet} label="Copy hook settings" />}
    </Section>
  )
}

export function ActivitySettings() {
  const watch = useStore((s) => s.settings.watch) || []
  const notify = useStore((s) => s.settings.notify)
  const setSettings = useStore((s) => s.setSettings)
  const [label, setLabel] = useState('')
  const [match, setMatch] = useState('')
  const add = (l, m) => {
    const name = (m || '').trim()
    if (!name || watch.some((w) => w.match.toLowerCase() === name.toLowerCase())) return
    setSettings({ watch: [...watch, { id: uid(), label: (l || name).trim(), match: name }] })
    setLabel(''); setMatch('')
  }
  if (!isApp) {
    return (
      <Section title="Desktop app only">
        <p className="text-[13px] leading-relaxed text-white/55">
          A web page can’t see other apps, so this widget shows example items here. In the Study Hub desktop app it shows Claude Code sessions, apps you choose to watch, and anything a script reports.
        </p>
      </Section>
    )
  }
  return (
    <>
      <ClaudeSection />
      <Section title="Watch apps">
        <p className="mb-2 text-[12.5px] leading-relaxed text-white/45">Study Hub checks every few seconds. When a watched app stops running, it’s marked done and you get a ping. Use the name it has in Activity Monitor or Task Manager.</p>
        {watch.length > 0 && (
          <ul className="mb-2 space-y-1.5">
            {watch.map((w) => (
              <li key={w.id} className="flex items-center gap-2 rounded-xl bg-white/[0.05] px-3 py-2">
                <AppWindow size={14} className="shrink-0 text-white/45" />
                <span className="min-w-0 flex-1 truncate text-[13.5px]">{w.label}</span>
                <code className="shrink-0 truncate font-mono text-[11.5px] text-white/40">{w.match}</code>
                <button type="button" aria-label={`Stop watching ${w.label}`} onClick={() => setSettings({ watch: watch.filter((x) => x.id !== w.id) })} className="text-white/35 hover:text-white"><Trash2 size={13} /></button>
              </li>
            ))}
          </ul>
        )}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); add(label, match) }}>
          <input className="field" placeholder="Name (Render)" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Display name" />
          <input className="field font-mono" placeholder="Process (ffmpeg)" value={match} onChange={(e) => setMatch(e.target.value)} aria-label="Process name" />
          <button type="submit" aria-label="Add" className="grid w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-white hover:bg-white/15"><Plus size={16} /></button>
        </form>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {SUGGEST.filter(([, m]) => !watch.some((w) => w.match === m)).map(([l, m]) => (
            <button type="button" key={m} onClick={() => add(l, m)} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[12px] text-white/60 hover:text-white">+ {l}</button>
          ))}
        </div>
      </Section>
      <Section title="From any script">
        <p className="text-[12.5px] leading-relaxed text-white/45">Anything that can make a web request can show up here. Send <code className="font-mono">running</code>, <code className="font-mono">waiting</code>, <code className="font-mono">done</code> or <code className="font-mono">error</code>:</p>
        <CodeBox text={`curl -d '{"name":"Train model","state":"done"}' http://127.0.0.1:47823/activity`} label="Copy example command" />
      </Section>
      <Section title="Alerts">
        <Toggle id="ac-n" label="Notify me" hint="A system notification and a chime when something finishes or needs you" checked={notify !== false} onChange={(v) => setSettings({ notify: v })} />
        <button type="button" onClick={() => window.hub.activityClear()} className="mt-1 flex items-center gap-1.5 text-[12.5px] text-white/55 hover:text-white"><Bell size={13} /> Clear finished items</button>
      </Section>
    </>
  )
}
