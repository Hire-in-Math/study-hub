import { useEffect, useRef, useState } from 'react'
import { Music2 } from 'lucide-react'
import { isApp, isEmbed, useStore } from '../store'
import { RoamingPet } from '../pets/Pet'
import { StateMark, useActivityItems } from '../widgets/Activity'
import { STATE_COLOR, STATE_LABEL, ago, elapsed } from '../lib/activity'
import { dateKey, fmtMinutes } from '../lib/util'

// Idle mode: when you step away, the hub turns into a calm screen with the time, what's playing,
// what's running elsewhere and a sleeping pet. Moving the mouse or pressing a key brings everything back.

function useClock() {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return now
}

// slow drift so nothing sits on the same pixels for hours
function useDrift(on) {
  const [d, setD] = useState({ x: 0, y: 0 })
  useEffect(() => {
    if (!on) return setD({ x: 0, y: 0 })
    const id = setInterval(() => setD({ x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 4 }), 45000)
    return () => clearInterval(id)
  }, [on])
  return d
}

// Auto-enter after the set minutes without input, and leave when you're back.
// In the desktop app this uses the whole computer's idle time, so typing on your main screen counts.
export function useIdleMode() {
  useEffect(() => {
    if (isEmbed) return
    let last = Date.now()
    let armed = false
    const bump = () => { last = Date.now() }
    const evs = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart']
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }))
    const id = setInterval(async () => {
      const s = useStore.getState()
      const cfg = s.settings.idle
      let idleSec = (Date.now() - last) / 1000
      if (isApp && window.hub?.systemIdle) {
        try { idleSec = await window.hub.systemIdle() } catch {}
      }
      if (!s.idleMode) {
        armed = false
        if (cfg.enabled && idleSec >= cfg.after * 60 && !s.edit && !s.drawer && !s.settingsFor && !s.pendingLayout) s.setIdleMode(true)
      } else if (isApp) {
        // once you've been away a little, any input anywhere on the computer wakes the hub
        if (idleSec >= 8) armed = true
        else if (armed && idleSec < 2) s.setIdleMode(false)
      }
    }, 2000)
    return () => {
      clearInterval(id)
      evs.forEach((e) => window.removeEventListener(e, bump))
    }
  }, [])
}

export default function IdleScreen() {
  const on = useStore((s) => s.idleMode)
  const since = useStore((s) => s.idleSince)
  const cfg = useStore((s) => s.settings.idle)
  const petBg = useStore((s) => s.settings.petBg)
  const companion = useStore((s) => s.widgets.find((w) => w.type === 'companion' && !w.hidden))
  const np = useStore((s) => s.nowPlaying)
  const today = useStore((s) => s.stats.days[dateKey()])
  const { items } = useActivityItems()
  const setIdleMode = useStore((s) => s.setIdleMode)
  const now = useClock()
  const drift = useDrift(on && cfg.drift)
  const [hint, setHint] = useState(true)
  const opened = useRef(0)

  useEffect(() => {
    if (!on) return
    opened.current = Date.now()
    setHint(true)
    const t = setTimeout(() => setHint(false), 5000)
    if (isEmbed) return () => clearTimeout(t) // the website demo switches it with messages
    let start = null
    const wake = (e) => {
      if (Date.now() - opened.current < 1200) return
      if (e.type === 'mousemove') {
        if (!start) { start = [e.clientX, e.clientY]; return }
        if (Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 14) return
      }
      setIdleMode(false)
    }
    const evs = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart']
    evs.forEach((e) => window.addEventListener(e, wake, { passive: true }))
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, wake)) }
  }, [on, setIdleMode])

  if (!on) return null

  let h = now.getHours()
  const m = String(now.getMinutes()).padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const away = new Date(since || Date.now()).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const playing = cfg.music && np && !np.error && np.title
  const acts = cfg.activity ? items.filter((x) => !x.sample || isEmbed).slice(0, 4) : []
  // the newest thing that finished or needs you while you were away gets the spotlight
  const news = acts.find((x) => (x.state === 'done' || x.state === 'waiting' || x.state === 'error') && (x.endedAt || x.updatedAt) >= (since || 0) - 60000 && !x.sample)
  const pet = companion ? { species: companion.config.species, coat: companion.config.coat } : { species: petBg.species, coat: petBg.coat }
  const focusMin = (today?.focusSec || 0) / 60

  return (
    <div className="idle-in fixed inset-0 z-40 cursor-none select-none" role="dialog" aria-label="Idle screen. Move the mouse or press a key to come back.">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 45%, rgba(0,0,0,.25), rgba(0,0,0,.62))' }} />
      <div
        className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center transition-transform"
        style={{ transform: `translate(${drift.x}vw, ${drift.y}vh)`, transitionDuration: '9s' }}
      >
        {news && (
          <div className="mb-8 flex max-w-[min(640px,90vw)] items-center gap-3 rounded-full border px-5 py-2.5 backdrop-blur-xl" style={{ borderColor: STATE_COLOR[news.state] + '66', background: 'rgba(10,10,14,.45)' }}>
            <StateMark state={news.state} size={18} />
            <span className="truncate text-[15px] text-white">
              {news.name} {news.state === 'done' ? 'finished' : news.state === 'waiting' ? 'needs you' : 'stopped'}
              {news.project && <span className="text-white/50"> · {news.project}</span>}
            </span>
            <span className="tnum shrink-0 text-[13px]" style={{ color: STATE_COLOR[news.state] }}>{ago(news.endedAt || news.updatedAt)}</span>
          </div>
        )}
        {cfg.clock && (
          <>
            <div className="font-display tnum leading-[0.86] tracking-[-0.045em] text-white" style={{ fontSize: 'clamp(96px, 17vw, 260px)', textShadow: '0 10px 60px rgba(0,0,0,.35)' }}>
              {h}<span className="opacity-70">:</span>{m}
              <span className="ml-[0.1em] align-top text-[0.22em] tracking-normal text-white/55">{ampm}</span>
            </div>
            <div className="mt-4 text-white/70" style={{ fontSize: 'clamp(16px, 1.7vw, 24px)' }}>{date}</div>
          </>
        )}
        <div className="mt-3 flex items-center gap-2 text-[13px] text-white/40">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" style={{ animation: 'breathe 3s ease-in-out infinite' }} />
          Away since {away}
          {cfg.stats && focusMin >= 1 && <span> · {fmtMinutes(focusMin)} focused today</span>}
        </div>

        {(playing || acts.length > 0) && (
          <div className="mt-10 flex max-w-[min(980px,92vw)] flex-wrap items-stretch justify-center gap-3">
            {playing && (
              <div className="flex min-w-0 max-w-[340px] items-center gap-3 rounded-2xl border border-white/10 bg-black/30 p-2.5 pr-4 text-left backdrop-blur-xl">
                {np.art ? <img src={np.art} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10"><Music2 size={18} className="text-white/60" /></span>}
                <span className="min-w-0">
                  <span className="block truncate text-[14.5px] text-white">{np.title}</span>
                  <span className="block truncate text-[12.5px] text-white/50">{np.artist}</span>
                </span>
              </div>
            )}
            {acts.filter((x) => x !== news).map((it) => (
              <div key={it.id} className="flex min-w-0 max-w-[300px] items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-left backdrop-blur-xl">
                <StateMark state={it.state} size={16} />
                <span className="min-w-0">
                  <span className="block truncate text-[14px] text-white">{it.name}{it.project && <span className="text-white/45"> · {it.project}</span>}</span>
                  <span className="block truncate text-[12px]" style={{ color: it.state === 'running' ? 'rgba(255,255,255,.45)' : STATE_COLOR[it.state] }}>
                    {STATE_LABEL[it.state]} · {it.state === 'running' ? elapsed(it.startedAt) : ago(it.endedAt || it.updatedAt)}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {cfg.pet && (
        <div className="pointer-events-none absolute inset-x-[4%] bottom-[9%] h-[110px]">
          <RoamingPet species={pet.species} coat={pet.coat} height={96} roam={false} vibe={false} forceState="sleep" interactive={false} />
        </div>
      )}
      <p className={`absolute inset-x-0 bottom-6 text-center text-[12.5px] text-white/40 transition-opacity duration-1000 ${hint ? 'opacity-100' : 'opacity-0'}`}>
        Move the mouse or press any key to come back
      </p>
    </div>
  )
}
