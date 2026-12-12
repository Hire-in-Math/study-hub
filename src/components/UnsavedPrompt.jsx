import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Save, RefreshCw } from 'lucide-react'
import { useStore } from '../store'

// Shown when switching layouts while the screen has changes that aren't saved anywhere.
export default function UnsavedPrompt() {
  const pending = useStore((s) => s.pendingLayout)
  const active = useStore((s) => s.activeLayout)
  const { cancelPendingLayout, resolvePendingLayout } = useStore.getState()
  const [name, setName] = useState('')
  const input = useRef(null)
  useEffect(() => {
    if (!pending) return
    setName(active?.kind === 'saved' || active?.kind === 'scene' ? `${active.name} (my version)` : '')
    setTimeout(() => input.current?.select(), 60)
    const k = (e) => e.key === 'Escape' && cancelPendingLayout()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [pending]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!pending) return null
  const same = active && pending.kind === active.kind && pending.id === active.id
  const from = active?.kind === 'scene' || active?.kind === 'saved' ? `“${active.name}”` : 'this setup'
  const body = same
    ? `Opening “${pending.name}” again puts it back the way it was, so the changes you made to it will be lost.`
    : `You changed ${from}. Switching to “${pending.name}” replaces what’s on screen, so those changes will be lost unless you save them.`
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="unsaved-title" aria-describedby="unsaved-body">
      <div className="absolute inset-0 bg-black/55" onClick={cancelPendingLayout} />
      <div className="glass-strong modal-in relative w-[min(440px,100%)] rounded-[26px] p-6 shadow-[0_30px_100px_rgba(0,0,0,.6)]">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ffc46b]/15 text-[#ffc46b]"><AlertTriangle size={18} /></span>
          <div className="min-w-0">
            <h2 id="unsaved-title" className="text-[18px] font-medium leading-tight">Save your layout first?</h2>
            <p id="unsaved-body" className="mt-1.5 text-[13.5px] leading-relaxed text-white/60">{body}</p>
          </div>
        </div>

        <form
          className="mt-5 flex gap-2"
          onSubmit={(e) => { e.preventDefault(); resolvePendingLayout('save', name.trim()) }}
        >
          <input ref={input} className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Name it, e.g. My lo-fi setup" aria-label="Name for the saved layout" />
          <button type="submit" className="flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-[13px] font-medium text-black">
            <Save size={14} /> Save & switch
          </button>
        </form>
        {active?.kind === 'saved' && (
          <button type="button" onClick={() => resolvePendingLayout('update')} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 py-2.5 text-[13px] text-white/80 hover:bg-white/[0.06] hover:text-white">
            <RefreshCw size={13} /> Update “{active.name}” & switch
          </button>
        )}
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
          <button type="button" onClick={() => resolvePendingLayout('discard')} className="rounded-full px-1 text-[13px] text-[#ff9a9a] hover:text-[#ffb8b8]">
            Switch without saving
          </button>
          <button type="button" onClick={cancelPendingLayout} className="rounded-full bg-white/[0.08] px-4 py-2 text-[13px] text-white/85 hover:bg-white/[0.14]">
            Keep editing
          </button>
        </div>
        <p className="mt-3 text-[11.5px] text-white/35">Your tasks, notes and habits are kept either way.</p>
      </div>
    </div>
  )
}
