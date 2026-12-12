import { useEffect } from 'react'
import { isApp, isEmbed, useStore } from '../store'
import { chime } from './audio'

// Example items for the browser and the website demo, where nothing can report in.
const min = 60000
export const sampleActivity = () => {
  const t = Date.now()
  return [
    { id: 's1', name: 'Claude Code', source: 'claude', project: 'study-hub', state: 'done', detail: 'Added the idle screen and wired up the activity widget.', startedAt: t - 9 * min, endedAt: t - 2 * min, updatedAt: t - 2 * min, sample: true },
    { id: 's2', name: 'Claude Code', source: 'claude', project: 'portfolio', state: 'running', detail: 'Update the projects page with the new screenshots', startedAt: t - 4 * min, updatedAt: t - 1 * min, sample: true },
    { id: 's3', name: 'Export video', source: 'watch', state: 'running', detail: 'Running', startedAt: t - 12 * min, updatedAt: t - 12 * min, sample: true },
    { id: 's4', name: 'Claude Code', source: 'claude', project: 'lyricwall', state: 'waiting', detail: 'Claude needs your permission to run npm test', startedAt: t - 6 * min, updatedAt: t - 30000, sample: true },
  ]
}

// Mounted once in <App/>. Keeps store.activity current and reacts when something finishes.
export function useActivityEngine() {
  const watch = useStore((s) => s.settings.watch)
  const notify = useStore((s) => s.settings.notify)

  useEffect(() => {
    if (!isApp || !window.hub?.activity) {
      if (isEmbed) useStore.getState().setActivity({ items: sampleActivity(), server: 'web' })
      return
    }
    const set = (a) => useStore.getState().setActivity(a)
    window.hub.activity().then(set).catch(() => {})
    const offList = window.hub.onActivity(set)
    const offEvent = window.hub.onActivityEvent((it) => {
      const s = useStore.getState()
      if (it.state === 'done') s.petPoke('celebrate')
      else if (it.state === 'waiting') s.petPoke('stretch')
      if (s.settings.notify !== false && s.timer.chime) chime()
    })
    return () => { offList?.(); offEvent?.() }
  }, [])

  useEffect(() => {
    if (isApp) window.hub?.setWatch?.(watch || [])
  }, [watch])

  useEffect(() => {
    if (isApp) window.hub?.setPref?.('notify', notify !== false)
  }, [notify])
}

export const ago = (ts) => {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000))
  if (s < 45) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  return h < 24 ? `${h}h ago` : `${Math.floor(h / 24)}d ago`
}
export const elapsed = (ts) => {
  const m = Math.max(0, Math.floor((Date.now() - ts) / 60000))
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`
}

export const STATE_LABEL = { running: 'Working', waiting: 'Needs you', done: 'Done', error: 'Stopped' }
export const STATE_COLOR = { running: 'rgb(var(--accent))', waiting: '#ffc46b', done: '#8ff0c4', error: '#ff8f8f' }

// Order: needs-you first, then running, then most recently finished
export const sortActivity = (items) => {
  const rank = { waiting: 0, running: 1, error: 2, done: 3 }
  return [...items].sort((a, b) => rank[a.state] - rank[b.state] || b.updatedAt - a.updatedAt)
}
