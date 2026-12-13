import { useEffect, useState } from 'react'
import { isApp, isEmbed, useStore } from './store'
import { SCENES } from './scenes'
import Wallpaper from './wallpapers/Wallpaper'
import Grid from './components/Grid'
import FreeCanvas from './components/FreeCanvas'
import { Dock, Toast, TopBar, toggleFullscreen } from './components/Chrome'
import { LibraryDrawer, WallpaperDrawer } from './components/Drawers'
import { LayoutsDrawer, SettingsDrawer } from './components/Panels'
import { LyricFocus, WidgetSettingsModal } from './components/Overlays'
import UnsavedPrompt from './components/UnsavedPrompt'
import { UpdateNotice } from './components/Updates'
import IdleScreen, { useIdleMode } from './components/IdleScreen'
import { useActivityEngine } from './lib/activity'
import { RoamingPet } from './pets/Pet'
import { useNowPlayingEngine } from './lib/nowPlaying'
import { useAmbientBreakRule } from './widgets/Pomodoro'
import { hexToRgb, isTyping } from './lib/util'
import { displayWeight, fontStack, registerFonts } from './lib/fonts'

registerFonts()

function useIdle(delayMs) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let t
    const wake = () => {
      setIdle(false)
      clearTimeout(t)
      t = setTimeout(() => setIdle(true), delayMs)
    }
    const evs = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'pointerdown']
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    wake()
    return () => {
      clearTimeout(t)
      evs.forEach((e) => window.removeEventListener(e, wake))
    }
  }, [delayMs])
  return idle
}

function BackgroundPet() {
  const pb = useStore((s) => s.settings.petBg)
  const idleMode = useStore((s) => s.idleMode)
  if (!pb.enabled || idleMode) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0" style={{ height: `${pb.floor * 100}%`, zIndex: pb.layer === 'front' ? 25 : 5 }}>
      <div className="absolute bottom-0 left-[2%] right-[2%]" style={{ height: pb.height }}>
        <RoamingPet species={pb.species} coat={pb.coat} height={pb.height} roam={pb.roam} vibe={pb.vibe} speed={1.2} />
      </div>
    </div>
  )
}

export default function App() {
  const settings = useStore((s) => s.settings)
  const edit = useStore((s) => s.edit)
  const drawer = useStore((s) => s.drawer)
  const settingsFor = useStore((s) => s.settingsFor)
  const lyricFocus = useStore((s) => s.lyricFocus)
  const idleMode = useStore((s) => s.idleMode)
  const idle = useIdle(settings.autoHideDelay * 1000)
  const busy = edit || !!drawer || !!settingsFor
  const chromeVisible = !idleMode && (!settings.autoHide || !idle || busy)
  const free = settings.layoutMode === 'free'

  useNowPlayingEngine()
  useAmbientBreakRule()
  useActivityEngine()
  useIdleMode()

  // Landing-page demo: ?scene=… on load, and postMessage to switch layouts, pets, fonts and cards
  useEffect(() => {
    if (!isEmbed) return
    const st = useStore.getState()
    const q = new URLSearchParams(window.location.search)
    const scene = q.get('scene')
    if (scene && SCENES[scene]) st.applyScene(scene)
    if (q.get('lyrics')) st.setLyricFocus(true)
    if (q.get('idle')) setTimeout(() => useStore.getState().setIdleMode(true), 300)
    st.setSettings({ hideCursor: false, autoHide: false })
    const onMsg = (e) => {
      const d = e.data || {}
      const s = useStore.getState()
      if (d.type === 'sh-scene' && SCENES[d.key]) s.applyScene(d.key)
      else if (d.type === 'sh-pet') s.setPetBg({ enabled: true, ...(d.species ? { species: d.species, coat: d.coat } : {}), ...(d.height ? { height: d.height } : {}) })
      else if (d.type === 'sh-poke') s.petPoke(d.what)
      else if (d.type === 'sh-timer') d.run ? s.startTimer() : s.pauseTimer()
      else if (d.type === 'sh-look') s.setSettings(d.settings || {})
      else if (d.type === 'sh-idle') s.setIdleMode(!!d.on)
      else if (d.type === 'sh-lyrics') s.setLyricFocus(!!d.on)
      else if (d.type === 'sh-layout' && d.layout) {
        // apply a layout file directly (used to preview and photograph layouts for the website)
        const [id] = s.importLayouts([d.layout])
        if (id) { s.applyLayout(id); useStore.setState({ savedLayouts: [] }) }
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [])

  // ?layout=slug: "Try it" on the website's layouts page opens that layout here
  useEffect(() => {
    if (isEmbed) return
    const q = new URLSearchParams(window.location.search)
    const slug = q.get('layout')
    if (!slug || !/^[a-z0-9-]{1,60}$/.test(slug)) return
    q.delete('layout')
    history.replaceState(null, '', window.location.pathname + (q.toString() ? '?' + q : '') + window.location.hash)
    fetch(`../layouts/${slug}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => {
        const s = useStore.getState()
        const list = Array.isArray(j) ? j : j.layouts || []
        const existing = s.savedLayouts.find((l) => l.name === list[0]?.name)
        const id = existing?.id || s.importLayouts(list.slice(0, 1))[0]
        if (id) { s.requestLayout('saved', id); if (!existing) s.showToast(`Added “${list[0].name}” to your layouts`) }
      })
      .catch(() => useStore.getState().showToast('Couldn’t load that layout'))
  }, [])

  useEffect(() => {
    const id = setInterval(() => useStore.getState().tick(), 500)
    return () => clearInterval(id)
  }, [])

  // theme tokens
  useEffect(() => {
    const r = document.documentElement.style
    r.setProperty('--accent', hexToRgb(settings.accent))
    r.setProperty('--card-alpha', settings.cardOpacity)
    r.setProperty('--glass-blur', `${settings.blur}px`)
    r.setProperty('--radius', `${settings.radius}px`)
    r.setProperty('--font-ui', fontStack(settings.fontUI))
    r.setProperty('--font-display', fontStack(settings.fontDisplay))
    r.setProperty('--display-weight', displayWeight(settings.fontDisplay))
    document.body.classList.toggle('reduce-motion', settings.reduceMotion)
    document.body.classList.toggle('is-app', isApp)
    document.body.classList.toggle('is-mac', isApp && window.hub.platform === 'darwin')
  }, [settings.accent, settings.cardOpacity, settings.blur, settings.radius, settings.reduceMotion, settings.fontUI, settings.fontDisplay])

  useEffect(() => {
    document.body.classList.toggle('idle-cursor', settings.hideCursor && idle && !busy && (settings.autoHide || lyricFocus))
  }, [idle, busy, settings.hideCursor, settings.autoHide, lyricFocus])

  // keyboard shortcuts + desktop menu
  useEffect(() => {
    const act = (k) => {
      const s = useStore.getState()
      if (k === 'timer') s.toggleTimer()
      else if (k === 'edit') s.setEdit(!s.edit)
      else if (k === 'library') s.setDrawer(s.drawer === 'library' ? null : 'library')
      else if (k === 'layouts') s.setDrawer(s.drawer === 'layouts' ? null : 'layouts')
      else if (k === 'settings') s.setDrawer(s.drawer === 'settings' ? null : 'settings')
      else if (k === 'wallpaper') s.setDrawer(s.drawer === 'wallpaper' ? null : 'wallpaper')
      else if (k === 'lyrics' || k === 'lyricwall') s.setLyricFocus(true)
      else if (k === 'idle') s.setIdleMode(!s.idleMode)
      else if (k === 'playpause' || k === 'next') {
        const np = s.nowPlaying
        window.hub?.control?.(k === 'next' ? 'next' : np?.isPlaying ? 'pause' : 'play')
      }
      else if (k === 'fullscreen') toggleFullscreen()
      else if (k === 'updates') s.setDrawer('settings')
    }
    const onKey = (e) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return
      const s = useStore.getState()
      const k = e.key.toLowerCase()
      if (e.code === 'Space' && !s.settingsFor && !s.drawer) {
        e.preventDefault()
        act('timer')
      } else if (k === 'e' && !s.lyricFocus) act('edit')
      else if (k === 'a' && !s.lyricFocus) act('library')
      else if (k === 's' && !s.lyricFocus) act('layouts')
      else if (k === 'f') act('fullscreen')
      else if (k === 'l' && !s.lyricFocus && !s.settingsFor) act('lyrics')
      else if (k === 'i' && !s.settingsFor && !s.drawer) act('idle')
      else if (k === 'escape' && s.edit && !s.drawer && !s.settingsFor) s.setEdit(false)
    }
    window.addEventListener('keydown', onKey)
    window.hub?.onMenu?.(act)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="relative h-full w-full">
      <Wallpaper />
      <BackgroundPet />
      <main
        className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-700 ${idleMode ? 'opacity-0' : ''}`}
        style={
          free
            ? {}
            : isEmbed
            ? { padding: 28 }
            : {
                paddingTop: 'calc(56px + env(safe-area-inset-top, 0px))',
                paddingBottom: 'calc(84px + env(safe-area-inset-bottom, 0px))',
                paddingLeft: 'max(min(3vw, 32px), 16px, env(safe-area-inset-left, 0px))',
                paddingRight: 'max(min(3vw, 32px), 16px, env(safe-area-inset-right, 0px))',
              }
        }
      >
        {free ? <FreeCanvas /> : <Grid />}
      </main>
      {!isEmbed && <TopBar visible={chromeVisible} />}
      {!isEmbed && <Dock visible={chromeVisible} />}
      {drawer === 'library' && <LibraryDrawer />}
      {drawer === 'layouts' && <LayoutsDrawer />}
      {drawer === 'wallpaper' && <WallpaperDrawer />}
      {drawer === 'settings' && <SettingsDrawer />}
      <WidgetSettingsModal />
      <LyricFocus />
      <IdleScreen />
      <UnsavedPrompt />
      {isApp && !idleMode && <UpdateNotice />}
      <Toast />
    </div>
  )
}
