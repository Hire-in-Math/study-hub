import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { arrayMove } from '@dnd-kit/sortable'
import { uid, dateKey, safeStorage, addDays } from './lib/util'
import { DEFAULT_CONFIG, DEFAULT_SIZE } from './widgetDefaults'
import { chime, setAmbient } from './lib/audio'
import { DATA_KEYS, DEFAULT_LOOK, SCENES } from './scenes'

export const isApp = typeof window !== 'undefined' && !!window.hub?.isApp
// ?embed=1: the live demo on the landing page. Uses its own storage so it never touches a real setup.
export const isEmbed = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('embed')

export const makeWidget = (type, size, extra = {}) => ({
  id: uid(),
  type,
  size: size || DEFAULT_SIZE[type],
  hidden: false,
  accent: null,
  opacity: null,
  font: null,
  style: null, // card style override: glass | solid | clear
  border: null, // border override: true | false
  locked: false,
  free: null, // { x, y, w, h } as fractions of the screen, for free layout
  ...extra,
  config: { ...DEFAULT_CONFIG[type](), ...(extra.config || {}) },
})

// Default free-layout rectangle for a widget of a given size
export const freeRectFor = (size, i = 0) => {
  const [sw, sh] = size.split('x').map(Number)
  const w = Math.min(0.9, sw * 0.19)
  const h = Math.min(0.85, sh * 0.27)
  const off = (i % 6) * 0.03
  return { x: Math.min(1 - w, 0.5 - w / 2 + off), y: Math.min(1 - h, 0.36 - h / 2 + off), w, h }
}

const DEFAULT_SETTINGS = {
  ...DEFAULT_LOOK,
  snap: true,
  autoHide: true,
  autoHideDelay: 5,
  hideCursor: true,
  reduceMotion: false,
  scene: 'lofi',
  idle: { enabled: true, after: 5, clock: true, music: true, activity: true, stats: true, pet: true, drift: true },
  watch: [], // apps the Activity widget watches: [{ id, label, match }]
  notify: true,
}

export const LOOK_KEYS = Object.keys(DEFAULT_LOOK)

const DEFAULT_LYRIC = {
  source: isApp ? 'app' : 'demo', // app | demo | bridge | spotify | embed
  clientId: '',
  bridgeUrl: 'http://127.0.0.1:4848/now-playing',
  embedUrl: '',
  offsetMs: 0,
  glow: true,
}

const DEFAULT_TIMER = {
  mode: 'focus',
  durations: { focus: 25, short: 5, long: 15 },
  rounds: 4,
  session: 2,
  running: false,
  endsAt: null,
  lastTick: null,
  remaining: 25 * 60,
  autoStart: true,
  chime: true,
  ambient: { rain: false, lofi: false, cafe: false },
  volume: 0.5,
  muteOnBreak: false,
}

// Sample history so the stats widgets open mid-use (replaced by real data as you study)
const seedStats = () => {
  const days = {}
  const mins = [95, 140, 60, 180, 120, 75, 45]
  mins.forEach((m, i) => {
    const k = dateKey(addDays(new Date(), i - 6))
    days[k] = { focusSec: m * 60, sessions: Math.round(m / 25), checkin: m >= 25 }
  })
  return { days, sample: true }
}

// What makes a layout a layout: look settings, which widgets are shown, where, how big and how styled.
// The user's own data (tasks, notes, labels, cities) is left out, so typing a task never counts as a change.
const STYLE_CFG = ['style', 'align', 'h24', 'seconds', 'weather', 'showNext', 'controls', 'showAmbient', 'species', 'coat', 'roam', 'vibe']
const r3 = (n) => Math.round(n * 1000) / 1000
export const layoutSignature = (settings, widgets) => {
  const look = Object.fromEntries(LOOK_KEYS.map((k) => [k, settings[k]]))
  let vis = widgets.filter((w) => !w.hidden).map((w) => ({
    t: w.type, s: w.size, st: w.style || null, b: w.border ?? null, a: w.accent || null, f: w.font || null, o: w.opacity ?? null,
    fr: settings.layoutMode === 'free' && w.free ? [r3(w.free.x), r3(w.free.y), r3(w.free.w), r3(w.free.h)] : null,
    c: Object.fromEntries(STYLE_CFG.filter((k) => w.config && k in w.config).map((k) => [k, w.config[k]])),
  }))
  // in free placement, stacking order isn't part of the layout
  if (settings.layoutMode === 'free') vis = vis.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  return JSON.stringify({ look, vis })
}

// style-ish config keys that a scene resets to defaults (so one scene's look doesn't leak into the next)
const SCENE_RESET = { clock: ['style', 'align', 'h24', 'seconds', 'weather'], lyricwall: ['style', 'showNext'], companion: ['species', 'coat'], spark: ['cats'] }

const sceneWidgets = (key, pool = []) => {
  const sc = SCENES[key]
  const used = new Set()
  const next = sc.widgets.map(([type, size, ex = {}], i) => {
    const existing = pool.find((w) => w.type === type && !used.has(w.id))
    const look = {
      size,
      hidden: false,
      free: ex.free || null,
      style: ex.style ?? null,
      border: ex.border ?? null,
      accent: ex.accent ?? null,
      font: ex.font ?? null,
      opacity: null,
      locked: false,
    }
    const fresh = DEFAULT_CONFIG[type]()
    const reset = Object.fromEntries((SCENE_RESET[type] || []).map((k) => [k, fresh[k]]))
    const w = existing
      ? { ...existing, ...look, config: { ...existing.config, ...reset, ...(ex.cfg || {}) } }
      : { ...makeWidget(type, size), ...look, config: { ...DEFAULT_CONFIG[type](), ...(ex.cfg || {}) } }
    if (!w.free && (sc.look.layoutMode === 'free')) w.free = freeRectFor(size, i)
    used.add(w.id)
    return w
  })
  const rest = pool.filter((w) => !used.has(w.id)).map((w) => ({ ...w, hidden: true }))
  return [...next, ...rest]
}

const bumpDay = (stats, patch) => {
  const k = dateKey()
  const cur = stats.days[k] || { focusSec: 0, sessions: 0, checkin: false }
  return { ...stats, days: { ...stats.days, [k]: { ...cur, ...patch(cur) } } }
}

export const useStore = create(
  persist(
    (set, get) => ({
      widgets: sceneWidgets('lofi'),
      settings: DEFAULT_SETTINGS,
      lyric: DEFAULT_LYRIC,
      customWallpapers: [],
      savedLayouts: [],
      timer: DEFAULT_TIMER,
      stats: seedStats(),
      // the layout the screen started from, and its signature then; anything different is unsaved
      activeLayout: null, // { kind: 'scene' | 'saved', id, name, sig }

      // transient UI state
      idleMode: false,
      idleSince: null,
      activity: { items: [], server: isApp ? 'starting' : 'web' },
      pendingLayout: null, // { kind, id, name } waiting on the unsaved-changes prompt
      edit: false,
      drawer: null, // 'library' | 'layouts' | 'wallpaper' | 'settings'
      settingsFor: null,
      lyricFocus: false,
      toast: null,
      nowPlaying: null,
      lyrics: { status: 'idle', lines: [] },
      palette: null,
      petEvent: null,

      // ---- UI
      setEdit: (edit) => set({ edit }),
      setDrawer: (drawer) => set({ drawer }),
      openWidgetSettings: (id) => set({ settingsFor: id }),
      setLyricFocus: (lyricFocus) => set({ lyricFocus }),
      setIdleMode: (idleMode) => set({ idleMode, ...(idleMode ? { idleSince: Date.now(), drawer: null, edit: false, settingsFor: null, lyricFocus: false } : {}) }),
      setIdle: (patch) => set((s) => ({ settings: { ...s.settings, idle: { ...s.settings.idle, ...patch } } })),
      setActivity: (activity) => set({ activity }),
      showToast: (msg) => set({ toast: { msg, id: Date.now() } }),
      petPoke: (type) => set({ petEvent: { type, at: Date.now() } }),
      setSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setPetBg: (patch) => set((s) => ({ settings: { ...s.settings, petBg: { ...s.settings.petBg, ...patch } } })),
      setLyric: (patch) => set((s) => ({ lyric: { ...s.lyric, ...patch } })),

      // ---- widgets
      addWidget: (type) => {
        const s = get()
        const w = makeWidget(type)
        if (s.settings.layoutMode === 'free') w.free = freeRectFor(w.size, s.widgets.length)
        set({ widgets: [...s.widgets, w] })
        get().showToast('Widget added')
        return w.id
      },
      removeWidget: (id) => set((s) => ({ widgets: s.widgets.filter((w) => w.id !== id) })),
      updateWidget: (id, patch) =>
        set((s) => ({ widgets: s.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
      updateConfig: (id, patch) =>
        set((s) => ({
          widgets: s.widgets.map((w) =>
            w.id === id ? { ...w, config: { ...w.config, ...(typeof patch === 'function' ? patch(w.config) : patch) } } : w,
          ),
        })),
      moveWidget: (from, to) =>
        set((s) => {
          const a = s.widgets.findIndex((w) => w.id === from)
          const b = s.widgets.findIndex((w) => w.id === to)
          if (a < 0 || b < 0 || a === b) return {}
          return { widgets: arrayMove(s.widgets, a, b) }
        }),
      bringToFront: (id) =>
        set((s) => {
          const w = s.widgets.find((x) => x.id === id)
          if (!w || s.widgets[s.widgets.length - 1].id === id) return {}
          return { widgets: [...s.widgets.filter((x) => x.id !== id), w] }
        }),
      // switch between bento grid and free placement; rects = measured grid positions (px) to start from
      setLayoutMode: (mode, rects) =>
        set((s) => {
          if (mode === s.settings.layoutMode) return {}
          let widgets = s.widgets
          if (mode === 'free') {
            const W = window.innerWidth, H = window.innerHeight
            widgets = widgets.map((w, i) => {
              if (w.free) return w
              const r = rects?.get(w.id)
              return { ...w, free: r ? { x: r.left / W, y: r.top / H, w: r.width / W, h: r.height / H } : freeRectFor(w.size, i) }
            })
          }
          return { widgets, settings: { ...s.settings, layoutMode: mode } }
        }),

      // ---- unsaved layout changes
      isLayoutDirty: () => {
        const s = get()
        if (!s.activeLayout) return false
        return layoutSignature(s.settings, s.widgets) !== s.activeLayout.sig
      },
      markLayoutClean: (kind, id, name) => {
        const s = get()
        set({ activeLayout: { kind, id, name, sig: layoutSignature(s.settings, s.widgets) } })
      },
      // every layout switch goes through here: asks first when the current setup has unsaved changes
      requestLayout: (kind, id) => {
        const s = get()
        const name = kind === 'scene' ? SCENES[id]?.name : s.savedLayouts.find((l) => l.id === id)?.name
        if (!name) return
        if (s.isLayoutDirty()) set({ pendingLayout: { kind, id, name } })
        else kind === 'scene' ? s.applyScene(id) : s.applyLayout(id)
      },
      cancelPendingLayout: () => set({ pendingLayout: null }),
      resolvePendingLayout: (how, saveName) => {
        const s = get()
        const p = s.pendingLayout
        if (!p) return
        if (how === 'save') s.saveLayout(saveName)
        else if (how === 'update' && s.activeLayout?.kind === 'saved') { s.overwriteLayout(s.activeLayout.id); s.showToast(`Updated “${s.activeLayout.name}”`) }
        set({ pendingLayout: null })
        p.kind === 'scene' ? get().applyScene(p.id) : get().applyLayout(p.id)
      },

      // ---- pre-made scenes
      applyScene: (key) => {
        set((s) => ({
          widgets: sceneWidgets(key, s.widgets),
          settings: { ...s.settings, ...DEFAULT_LOOK, ...SCENES[key].look, scene: key },
          drawer: null,
        }))
        get().markLayoutClean('scene', key, SCENES[key].name)
      },

      // ---- saved layouts
      saveLayout: (name) => {
        const s = get()
        const look = Object.fromEntries(LOOK_KEYS.map((k) => [k, s.settings[k]]))
        const layout = { id: uid(), name: name || `Layout ${s.savedLayouts.length + 1}`, at: Date.now(), look, widgets: s.widgets }
        set({ savedLayouts: [layout, ...s.savedLayouts] })
        get().markLayoutClean('saved', layout.id, layout.name)
        s.showToast(`Saved “${layout.name}”`)
        return layout.id
      },
      overwriteLayout: (id) => {
        set((s) => {
          const look = Object.fromEntries(LOOK_KEYS.map((k) => [k, s.settings[k]]))
          return { savedLayouts: s.savedLayouts.map((l) => (l.id === id ? { ...l, look, widgets: s.widgets, at: Date.now() } : l)) }
        })
        const l = get().savedLayouts.find((x) => x.id === id)
        if (l) get().markLayoutClean('saved', id, l.name)
      },
      renameLayout: (id, name) =>
        set((s) => ({
          savedLayouts: s.savedLayouts.map((l) => (l.id === id ? { ...l, name } : l)),
          activeLayout: s.activeLayout?.id === id ? { ...s.activeLayout, name } : s.activeLayout,
        })),
      deleteLayout: (id) =>
        set((s) => ({
          savedLayouts: s.savedLayouts.filter((l) => l.id !== id),
          // the screen keeps its widgets; with its layout gone it now counts as unsaved
          activeLayout: s.activeLayout?.id === id ? { ...s.activeLayout, kind: 'deleted', sig: '' } : s.activeLayout,
        })),
      applyLayout: (id) => {
        const name = get().savedLayouts.find((x) => x.id === id)?.name
        get()._applyLayout(id)
        if (name) get().markLayoutClean('saved', id, name)
      },
      _applyLayout: (id) =>
        set((s) => {
          const l = s.savedLayouts.find((x) => x.id === id)
          if (!l) return {}
          const cur = new Map(s.widgets.map((w) => [w.id, w]))
          const used = new Set()
          // a widget the layout knows by id keeps its data; otherwise it takes over the user's own widget
          // of the same type (so a downloaded layout shows your tasks, not sample ones)
          l.widgets.forEach((sw) => { if (cur.has(sw.id)) used.add(sw.id) })
          const widgets = l.widgets.map((sw) => {
            let c = cur.get(sw.id)
            if (!c) {
              c = s.widgets.find((w) => w.type === sw.type && !used.has(w.id) && !l.widgets.some((x) => x.id === w.id))
              if (c) used.add(c.id)
            }
            if (!c) return sw
            const config = { ...sw.config }
            DATA_KEYS.forEach((k) => { if (k in c.config) config[k] = c.config[k] })
            return { ...sw, id: c.id, config }
          })
          const ids = new Set(widgets.map((w) => w.id))
          const rest = s.widgets.filter((w) => !ids.has(w.id)).map((w) => ({ ...w, hidden: true }))
          return { widgets: [...widgets, ...rest], settings: { ...s.settings, ...DEFAULT_LOOK, ...l.look, scene: null }, drawer: null }
        }),
      // imported layouts get fresh widget ids, so two imports of the same file never share widgets
      importLayouts: (list) => {
        const fresh = (list || [])
          .filter((l) => l && Array.isArray(l.widgets) && l.look)
          .map((l) => ({
            id: uid(),
            name: String(l.name || 'Imported layout').slice(0, 60),
            vibe: l.vibe,
            at: Date.now(),
            look: { ...l.look },
            widgets: l.widgets
              .filter((w) => w && DEFAULT_CONFIG[w.type])
              .map((w) => ({ ...makeWidget(w.type, w.size), ...w, id: uid(), config: { ...DEFAULT_CONFIG[w.type](), ...(w.config || {}) } })),
          }))
        set((s) => ({ savedLayouts: [...fresh, ...s.savedLayouts] }))
        return fresh.map((l) => l.id)
      },

      resetAll: () => {
        Object.keys(DEFAULT_TIMER.ambient).forEach((k) => setAmbient(k, false))
        set({
          widgets: sceneWidgets('lofi'),
          settings: DEFAULT_SETTINGS,
          lyric: DEFAULT_LYRIC,
          timer: DEFAULT_TIMER,
          stats: seedStats(),
          drawer: null,
          edit: false,
        })
        get().markLayoutClean('scene', 'lofi', SCENES.lofi.name)
      },

      // ---- stats
      checkIn: () => set((s) => ({ stats: bumpDay(s.stats, () => ({ checkin: true })) })),
      clearSampleStats: () => set({ stats: { days: {}, sample: false } }),

      // ---- timer
      setTimer: (patch) => set((s) => ({ timer: { ...s.timer, ...patch } })),
      startTimer: () => {
        const t = get().timer
        if (t.running) return
        const now = Date.now()
        set({ timer: { ...t, running: true, endsAt: now + t.remaining * 1000, lastTick: now } })
      },
      pauseTimer: () => {
        get().tick()
        const t = get().timer
        if (!t.running) return
        set({ timer: { ...t, running: false, endsAt: null, remaining: Math.max(0, (t.endsAt - Date.now()) / 1000) } })
      },
      toggleTimer: () => (get().timer.running ? get().pauseTimer() : get().startTimer()),
      resetTimer: () =>
        set((s) => ({ timer: { ...s.timer, running: false, endsAt: null, remaining: s.timer.durations[s.timer.mode] * 60 } })),
      setMode: (mode) =>
        set((s) => ({ timer: { ...s.timer, mode, running: false, endsAt: null, remaining: s.timer.durations[mode] * 60 } })),
      setDuration: (mode, min) =>
        set((s) => {
          const durations = { ...s.timer.durations, [mode]: min }
          const t = { ...s.timer, durations }
          if (s.timer.mode === mode && !s.timer.running) t.remaining = min * 60
          return { timer: t }
        }),
      skipTimer: () => get().advance(false),
      advance: (completed) => {
        const s = get()
        const t = s.timer
        let stats = s.stats
        let next, session = t.session
        if (t.mode === 'focus') {
          if (completed) stats = bumpDay(stats, (d) => ({ sessions: d.sessions + 1 }))
          next = t.session % t.rounds === 0 ? 'long' : 'short'
        } else {
          session = t.mode === 'long' ? 1 : t.session + 1
          next = 'focus'
        }
        if (completed && t.chime) chime()
        const remaining = t.durations[next] * 60
        const run = completed ? t.autoStart : t.running
        const now = Date.now()
        set({
          stats,
          timer: { ...t, mode: next, session, remaining, running: run, endsAt: run ? now + remaining * 1000 : null, lastTick: now },
          petEvent: { type: next === 'focus' ? 'stretch' : completed ? 'celebrate' : 'stretch', at: now },
        })
        if (completed) s.showToast(next === 'focus' ? 'Break over. Back to it.' : 'Focus session done. Take a breather.')
      },
      tick: () => {
        const s = get()
        const t = s.timer
        if (!t.running) return
        const now = Date.now()
        const until = Math.min(now, t.endsAt)
        let stats = s.stats
        if (t.mode === 'focus' && t.lastTick && until > t.lastTick) {
          const add = (until - t.lastTick) / 1000
          stats = bumpDay(stats, (d) => ({ focusSec: d.focusSec + add }))
        }
        const remaining = (t.endsAt - now) / 1000
        set({ stats, timer: { ...t, remaining: Math.max(0, remaining), lastTick: now } })
        if (remaining <= 0) get().advance(true)
      },
    }),
    {
      name: isEmbed ? 'studyhub-embed' : 'studyhub-v1',
      version: 2,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({
        widgets: s.widgets,
        settings: s.settings,
        lyric: s.lyric,
        customWallpapers: s.customWallpapers,
        savedLayouts: s.savedLayouts,
        timer: { ...s.timer, ambient: { rain: false, lofi: false, cafe: false } },
        stats: s.stats,
        activeLayout: s.activeLayout,
      }),
      migrate: (state) => {
        // v1 -> v2: new widget fields and look settings are filled in by merge()
        if (state?.widgets) state.widgets = state.widgets.map((w) => ({ font: null, style: null, border: null, locked: false, free: null, ...w }))
        return state
      },
      merge: (persisted, current) => ({
        ...current,
        ...persisted,
        settings: {
          ...current.settings,
          ...(persisted?.settings || {}),
          petBg: { ...current.settings.petBg, ...(persisted?.settings?.petBg || {}) },
          idle: { ...current.settings.idle, ...(persisted?.settings?.idle || {}) },
        },
        lyric: (({ fullMode, ...l }) => l)({ ...current.lyric, ...(persisted?.lyric || {}) }),
        timer: { ...current.timer, ...(persisted?.timer || {}) },
      }),
    },
  ),
)

// Setups from before 2.1 (or a first launch) have no baseline yet: take the screen as it is now.
// If it came from a pre-made layout, compare against that layout as it was, so earlier edits still count.
if (!useStore.getState().activeLayout) {
  const s = useStore.getState()
  const sc = s.settings.scene
  if (sc && SCENES[sc]) {
    const sig = layoutSignature({ ...s.settings, ...DEFAULT_LOOK, ...SCENES[sc].look }, sceneWidgets(sc, s.widgets))
    useStore.setState({ activeLayout: { kind: 'scene', id: sc, name: SCENES[sc].name, sig } })
  } else s.markLayoutClean('unsaved', null, 'Current setup')
}
