import { useEffect } from 'react'
import { Pause, Play, RotateCcw, SkipForward, CloudRain, Headphones, Coffee } from 'lucide-react'
import { useStore } from '../store'
import { mmss } from '../lib/util'
import { setAmbient, setMasterVolume } from '../lib/audio'
import { Section, Slider, Toggle } from '../components/ui'

const MODES = [
  { id: 'focus', label: 'Focus' },
  { id: 'short', label: 'Short' },
  { id: 'long', label: 'Long' },
]

export const AMBIENTS = [
  { id: 'rain', label: 'Rain', icon: CloudRain },
  { id: 'lofi', label: 'Lo-fi', icon: Headphones },
  { id: 'cafe', label: 'Café', icon: Coffee },
]

export function toggleAmbient(id) {
  const st = useStore.getState()
  const on = !st.timer.ambient[id]
  setAmbient(id, on, 0.55)
  setMasterVolume(st.timer.volume)
  st.setTimer({ ambient: { ...st.timer.ambient, [id]: on } })
}

// mute ambient on breaks if the user wants that
export function useAmbientBreakRule() {
  const mode = useStore((s) => s.timer.mode)
  const mute = useStore((s) => s.timer.muteOnBreak)
  const ambient = useStore((s) => s.timer.ambient)
  useEffect(() => {
    if (!mute) return
    Object.entries(ambient).forEach(([k, on]) => on && setAmbient(k, mode === 'focus', 0.55))
  }, [mode, mute]) // eslint-disable-line
}

function Ring({ progress, label, sub, mode }) {
  const r = 46
  const c = 2 * Math.PI * r
  return (
    <div className="cq grid h-full w-full place-items-center">
    <div className="relative" style={{ width: 'min(100cqw, 100cqh)', height: 'min(100cqw, 100cqh)' }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.09)" strokeWidth="2.2" />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="rgb(var(--accent))"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - progress)}
          style={{ transition: 'stroke-dashoffset .4s linear', opacity: mode === 'focus' ? 1 : 0.75 }}
        />
      </svg>
      <div className="cq absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="font-display tnum tracking-[-0.03em] text-white" style={{ fontSize: '22cqw', lineHeight: 1 }}>
            {label}
          </div>
          <div className="mt-[3cqw] text-white/55" style={{ fontSize: 'max(12px, 6.5cqw)' }}>
            {sub}
          </div>
        </div>
      </div>
    </div>
    </div>
  )
}

export default function PomodoroWidget({ config, size }) {
  const t = useStore((s) => s.timer)
  const { toggleTimer, resetTimer, skipTimer, setMode } = useStore.getState()
  const total = t.durations[t.mode] * 60
  const progress = 1 - t.remaining / total
  const sub = t.mode === 'focus' ? `Session ${t.session}/${t.rounds}` : t.mode === 'short' ? 'Short break' : 'Long break'
  const compact = size === '1x1'
  const wide = size === '2x1'

  const controls = (
    <div className="flex items-center justify-center gap-3">
      <button type="button" onClick={resetTimer} title="Reset" aria-label="Reset" className="grid h-10 w-10 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
        <RotateCcw size={17} strokeWidth={1.7} />
      </button>
      <button
        type="button"
        onClick={toggleTimer}
        title={t.running ? 'Pause (Space)' : 'Start (Space)'}
        aria-label={t.running ? 'Pause' : 'Start'}
        className="grid h-12 w-12 place-items-center rounded-full bg-accent text-black shadow-[0_0_30px_rgb(var(--accent)/0.35)] transition-transform hover:scale-105 active:scale-95"
      >
        {t.running ? <Pause size={20} fill="currentColor" strokeWidth={0} /> : <Play size={20} fill="currentColor" strokeWidth={0} className="translate-x-[1px]" />}
      </button>
      <button type="button" onClick={skipTimer} title="Skip" aria-label="Skip" className="grid h-10 w-10 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white">
        <SkipForward size={17} strokeWidth={1.7} />
      </button>
    </div>
  )

  const tabs = (
    <div className="flex justify-center gap-1">
      {MODES.map((m) => (
        <button
          type="button"
          key={m.id}
          onClick={() => setMode(m.id)}
          className={`rounded-full px-3 py-1 text-[12.5px] transition-colors ${t.mode === m.id ? 'bg-white/15 text-white' : 'text-white/45 hover:text-white/80'}`}
        >
          {m.label}
        </button>
      ))}
    </div>
  )

  const ambient = config.showAmbient && (
    <div className="flex justify-center gap-2">
      {AMBIENTS.map((a) => {
        const on = t.ambient[a.id]
        return (
          <button
            type="button"
            key={a.id}
            onClick={() => toggleAmbient(a.id)}
            title={`${a.label} ambience`}
            aria-pressed={on}
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[12px] transition-colors ${
              on ? 'border-accent/60 bg-accent/15 text-accent' : 'border-white/10 text-white/50 hover:border-white/25 hover:text-white/80'
            }`}
          >
            <a.icon size={14} strokeWidth={1.7} />
            <span className={wide || size === '2x2' ? '' : 'sr-only'}>{a.label}</span>
          </button>
        )
      })}
    </div>
  )

  if (compact)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-3">
        <div className="min-h-0 w-full flex-1 cursor-pointer" onClick={toggleTimer} title="Click to start or pause">
          <Ring progress={progress} label={mmss(t.remaining)} sub={sub} mode={t.mode} />
        </div>
      </div>
    )

  if (wide)
    return (
      <div className="flex h-full items-center gap-5 p-5">
        <div className="aspect-square h-full min-h-0 shrink-0">
          <Ring progress={progress} label={mmss(t.remaining)} sub={sub} mode={t.mode} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-4">
          {tabs}
          {controls}
          {ambient}
        </div>
      </div>
    )

  return (
    <div className="flex h-full flex-col gap-3 p-5">
      {tabs}
      <div className="min-h-0 flex-1">
        <Ring progress={progress} label={mmss(t.remaining)} sub={sub} mode={t.mode} />
      </div>
      {controls}
      {ambient}
    </div>
  )
}

export function PomodoroSettings({ config, update }) {
  const t = useStore((s) => s.timer)
  const { setDuration, setTimer } = useStore.getState()
  return (
    <>
      <Section title="Durations">
        <Slider id="pd-f" label="Focus" min={5} max={90} step={5} value={t.durations.focus} onChange={(v) => setDuration('focus', v)} format={(v) => `${v} min`} />
        <Slider id="pd-s" label="Short break" min={1} max={20} value={t.durations.short} onChange={(v) => setDuration('short', v)} format={(v) => `${v} min`} />
        <Slider id="pd-l" label="Long break" min={5} max={45} step={5} value={t.durations.long} onChange={(v) => setDuration('long', v)} format={(v) => `${v} min`} />
        <Slider id="pd-r" label="Sessions before long break" min={2} max={8} value={t.rounds} onChange={(rounds) => setTimer({ rounds, session: Math.min(t.session, rounds) })} />
      </Section>
      <Section title="Behaviour">
        <Toggle id="pd-auto" label="Auto-start next phase" checked={t.autoStart} onChange={(autoStart) => setTimer({ autoStart })} />
        <Toggle id="pd-chime" label="Chime when a phase ends" checked={t.chime} onChange={(chime) => setTimer({ chime })} />
      </Section>
      <Section title="Ambience">
        <Toggle id="pd-amb" label="Show ambience toggles" checked={config.showAmbient} onChange={(showAmbient) => update({ showAmbient })} />
        <Toggle id="pd-mute" label="Pause ambience during breaks" checked={t.muteOnBreak} onChange={(muteOnBreak) => setTimer({ muteOnBreak })} />
        <Slider
          id="pd-vol"
          label="Volume"
          min={0}
          max={1}
          step={0.05}
          value={t.volume}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(volume) => {
            setTimer({ volume })
            setMasterVolume(volume)
          }}
        />
      </Section>
    </>
  )
}
