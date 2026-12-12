import { useEffect, useState } from 'react'
import { LayoutGrid, LayoutTemplate, Plus, Image as ImageIcon, Music2, Maximize, Minimize, SlidersHorizontal, Check, CloudRain, Headphones, Coffee, Moon } from 'lucide-react'
import { useStore } from '../store'
import { mmss } from '../lib/util'
import { IconBtn } from './ui'

export async function toggleFullscreen() {
  if (window.hub?.toggleFullscreen) return window.hub.toggleFullscreen()
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    useStore.getState().showToast('Fullscreen is blocked here. Press F11 or Ctrl+Cmd+F.')
  }
}

export function useFullscreen() {
  const [fs, setFs] = useState(!!document.fullscreenElement)
  useEffect(() => {
    if (window.hub?.onFullscreen) {
      window.hub.isFullscreen().then(setFs)
      return window.hub.onFullscreen(setFs)
    }
    const on = () => setFs(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  return fs
}

const AMB_ICON = { rain: CloudRain, lofi: Headphones, cafe: Coffee }

function TimerChip() {
  const t = useStore((s) => s.timer)
  const toggle = useStore((s) => s.toggleTimer)
  const live = t.running || t.remaining < t.durations[t.mode] * 60
  const amb = Object.entries(t.ambient).filter(([, v]) => v)
  if (!live && !amb.length) return null
  return (
    <button
      type="button"
      onClick={toggle}
      title={t.running ? 'Pause timer (Space)' : 'Resume timer (Space)'}
      className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[12.5px] text-white/75 backdrop-blur-md hover:text-white"
    >
      {live && (
        <>
          <span className={`h-1.5 w-1.5 rounded-full ${t.running ? 'animate-pulse bg-accent' : 'bg-white/40'}`} />
          <span>{t.mode === 'focus' ? 'Focus' : 'Break'}</span>
          <span className="tnum text-white">{mmss(t.remaining)}</span>
        </>
      )}
      {amb.map(([k]) => {
        const I = AMB_ICON[k]
        return <I key={k} size={13} className="text-accent" />
      })}
    </button>
  )
}

export function TopBar({ visible }) {
  const setDrawer = useStore((s) => s.setDrawer)
  const drawer = useStore((s) => s.drawer)
  const fs = useFullscreen()
  return (
    <header
      className={`chrome chrome-top fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 ${visible ? 'app-drag' : 'hidden-chrome'}`}
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top, 0px))',
        paddingLeft: fs || !(window.hub?.platform === 'darwin') ? 'max(20px, env(safe-area-inset-left, 0px))' : 88,
        paddingRight: window.hub?.platform === 'win32' ? 150 : 'max(16px, env(safe-area-inset-right, 0px))',
        height: 52,
      }}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2 text-[13px] text-white/70">
          <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_12px_rgb(var(--accent))]" />
          <span className="font-medium tracking-tight text-white/85">study hub</span>
        </div>
        <TimerChip />
      </div>
      <div className="flex items-center gap-0.5">
        <IconBtn icon={LayoutTemplate} label="Layouts (S)" active={drawer === 'layouts'} onClick={() => setDrawer(drawer === 'layouts' ? null : 'layouts')} />
        <IconBtn icon={ImageIcon} label="Wallpaper" active={drawer === 'wallpaper'} onClick={() => setDrawer(drawer === 'wallpaper' ? null : 'wallpaper')} />
        <IconBtn icon={SlidersHorizontal} label="Settings" active={drawer === 'settings'} onClick={() => setDrawer(drawer === 'settings' ? null : 'settings')} />
        <IconBtn icon={fs ? Minimize : Maximize} label={fs ? 'Exit fullscreen (F)' : 'Fullscreen (F)'} onClick={toggleFullscreen} />
      </div>
    </header>
  )
}

function DockBtn({ icon: Icon, label, onClick, active, primary }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`flex h-10 items-center gap-2 rounded-full px-3.5 text-[13px] transition-all duration-200 active:scale-95 ${
        primary ? 'bg-accent font-medium text-black hover:brightness-110' : active ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
      }`}
    >
      <Icon size={17} strokeWidth={1.7} />
      <span className="hidden md:inline">{label}</span>
    </button>
  )
}

export function Dock({ visible }) {
  const edit = useStore((s) => s.edit)
  const drawer = useStore((s) => s.drawer)
  const dirty = useStore((s) => s.isLayoutDirty())
  const { setEdit, setDrawer, setLyricFocus, setIdleMode } = useStore.getState()
  const fs = useFullscreen()
  return (
    <nav
      className={`chrome chrome-bottom glass-strong fixed left-1/2 z-30 flex items-center gap-1 rounded-full p-1.5 shadow-[0_20px_60px_rgba(0,0,0,.45)] ${visible ? '' : 'hidden-chrome'}`}
      style={{ bottom: 'max(16px, env(safe-area-inset-bottom, 0px))', transform: 'translateX(-50%)' }}
      aria-label="Dock"
    >
      <DockBtn
        icon={edit ? Check : LayoutGrid}
        label={edit ? 'Done' : 'Edit layout'}
        primary={edit}
        onClick={() => setEdit(!edit)}
      />
      <DockBtn icon={Plus} label="Add widget" active={drawer === 'library'} onClick={() => setDrawer(drawer === 'library' ? null : 'library')} />
      <span className="relative">
        <DockBtn icon={LayoutTemplate} label="Layouts" active={drawer === 'layouts'} onClick={() => setDrawer(drawer === 'layouts' ? null : 'layouts')} />
        {dirty && <span className="pointer-events-none absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#ffc46b] ring-2 ring-black/40" title="Layout has unsaved changes" />}
      </span>
      <span className="mx-1 h-5 w-px bg-white/15" />
      <IconBtn icon={Music2} label="Full-screen lyrics (L)" onClick={() => setLyricFocus(true)} />
      <IconBtn icon={Moon} label="Idle mode (I)" onClick={() => setIdleMode(true)} />
      <IconBtn icon={fs ? Minimize : Maximize} label="Fullscreen (F)" onClick={toggleFullscreen} />
    </nav>
  )
}

export function Toast() {
  const toast = useStore((s) => s.toast)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toast) return
    setShow(true)
    const t = setTimeout(() => setShow(false), 2600)
    return () => clearTimeout(t)
  }, [toast])
  if (!toast) return null
  return (
    <div
      role="status"
      className={`glass-strong pointer-events-none fixed left-1/2 z-[60] -translate-x-1/2 rounded-full px-4 py-2 text-[13px] text-white/90 transition-all duration-300 ${show ? 'opacity-100' : 'translate-y-2 opacity-0'}`}
      style={{ bottom: 88 }}
    >
      {toast.msg}
    </div>
  )
}
