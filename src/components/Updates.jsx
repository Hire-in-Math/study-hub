import { useEffect, useState } from 'react'
import { Download, RefreshCw, Loader2, Check, ArrowUpRight, X } from 'lucide-react'
import { isApp } from '../store'

// Desktop app updates. The main process checks GitHub Releases on launch and every few hours.
export function useUpdateState() {
  const [st, setSt] = useState(null)
  const [info, setInfo] = useState(null)
  useEffect(() => {
    if (!isApp || !window.hub?.updateStatus) return
    window.hub.appInfo?.().then(setInfo)
    window.hub.updateStatus().then(setSt)
    return window.hub.onUpdate?.(setSt)
  }, [])
  return { st, info }
}

const WHY = {
  dmg: 'Study Hub is running from the disk image. Drag it into Applications, open it from there, and it can update itself.',
  translocated: 'macOS is running Study Hub from a temporary copy. Move it to Applications and open it again so it can update itself.',
  readonly: 'Study Hub can’t write to the folder it’s in. Move it to Applications so it can update itself.',
  'not-app': 'This copy can’t update itself.',
  failed: 'The automatic update didn’t finish.',
}

export function UpdateSettings() {
  const { st, info } = useUpdateState()
  if (!st) return null
  const version = info?.version || st.current
  let line = `You’re on ${version}.`
  let action = null
  const btn = 'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium'
  if (st.state === 'checking') line = 'Checking for updates…'
  else if (st.state === 'current') line = `You’re on the latest version (${version}).`
  else if (st.state === 'downloading') line = `Downloading ${st.version}… ${st.percent || 0}%`
  else if (st.state === 'ready') {
    line = `Version ${st.version} is ready.`
    action = <button type="button" onClick={() => window.hub.installUpdate()} className={`${btn} bg-accent text-black`}><RefreshCw size={13} /> Restart to update</button>
  } else if (st.state === 'available') {
    line = `Version ${st.version} is out. ${WHY[st.manual] || ''}`
    action = <button type="button" onClick={() => window.hub.installUpdate()} className={`${btn} bg-accent text-black`}><Download size={13} /> Download</button>
  } else if (st.state === 'error') line = `Couldn’t check for updates. ${st.message ? `(${st.message})` : ''}`
  else if (st.state === 'dev') line = `Development build (${version}). Updates only run in the installed app.`
  if (!action) {
    action = (
      <button type="button" disabled={st.state === 'checking' || st.state === 'downloading'} onClick={() => window.hub.checkUpdates()} className={`${btn} border border-white/15 text-white/80 hover:text-white disabled:opacity-40`}>
        {st.state === 'checking' || st.state === 'downloading' ? <Loader2 size={13} className="animate-spin" /> : st.state === 'current' ? <Check size={13} /> : <RefreshCw size={13} />}
        Check now
      </button>
    )
  }
  return (
    <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
      <div className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] text-white/90">Updates</span>
          <span className="block text-[12.5px] leading-snug text-white/50">{line}</span>
        </span>
        {action}
      </div>
      {st.state === 'downloading' && (
        <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${st.percent || 0}%` }} /></div>
      )}
      <p className="mt-2 text-[11.5px] text-white/35">Study Hub checks by itself when it opens and every few hours. Your layouts and data stay as they are.</p>
    </div>
  )
}

// A small pill at the top when a new version is ready to install
export function UpdateNotice() {
  const { st } = useUpdateState()
  const [hidden, setHidden] = useState(null)
  if (!st || (st.state !== 'ready' && st.state !== 'available') || hidden === st.version) return null
  return (
    <div className="glass-strong modal-in fixed left-1/2 top-3 z-[45] flex -translate-x-1/2 items-center gap-3 rounded-full py-1.5 pl-4 pr-1.5 text-[13px] shadow-[0_10px_40px_rgba(0,0,0,.4)]" role="status">
      <span className="text-white/85">Study Hub {st.version} {st.state === 'ready' ? 'is ready' : 'is out'}</span>
      <button type="button" onClick={() => window.hub.installUpdate()} className="flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-[12.5px] font-medium text-black">
        {st.state === 'ready' ? <>Restart <RefreshCw size={12} /></> : <>Download <ArrowUpRight size={12} /></>}
      </button>
      <button type="button" aria-label="Later" title="Later" onClick={() => setHidden(st.version)} className="grid h-6 w-6 place-items-center rounded-full text-white/45 hover:text-white"><X size={13} /></button>
    </div>
  )
}
