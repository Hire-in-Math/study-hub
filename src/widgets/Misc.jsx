import { useEffect, useMemo, useState } from 'react'
import { Dices, Sparkles, GlassWater, Flame, Minus, Plus, Eye, PenLine, NotebookPen, Hourglass, Globe2, BarChart3, BookOpen, Dumbbell, Pill, Footprints, Moon, Sun, X } from 'lucide-react'
import { useStore } from '../store'
import { SPARKS, SPARK_CATEGORIES } from '../lib/sparks'
import { renderMarkdown } from '../lib/markdown'
import { addDays, dateKey, fmtMinutes } from '../lib/util'
import { FieldRow, Section, Slider, WidgetHeader } from '../components/ui'

// ---------------- Daily Spark ----------------
export function SparkWidget({ config, update, size }) {
  const pool = useMemo(() => SPARKS.map((s, i) => ({ i, cat: s[0], text: s[1] })).filter((s) => config.cats.includes(s.cat)), [config.cats])
  const daySeed = Number(dateKey().replace(/-/g, ''))
  const current = pool.find((p) => p.i === config.idx) || pool[daySeed % Math.max(1, pool.length)]
  const roll = () => {
    if (pool.length < 2) return
    let n = current
    while (n === current) n = pool[Math.floor(Math.random() * pool.length)]
    update({ idx: n.i })
  }
  const compact = size === '1x1'
  return (
    <div className="cq flex h-full flex-col justify-between gap-3 p-5">
      <WidgetHeader
        icon={Sparkles}
        title={current ? SPARK_CATEGORIES[current.cat] : 'Daily spark'}
        right={
          <button
            type="button"
            onClick={roll}
            title="Roll new"
            aria-label="Roll a new spark"
            className="group grid h-8 w-8 place-items-center rounded-full bg-white/10 text-white/70 hover:bg-white/20 hover:text-white"
          >
            <Dices size={15} className="transition-transform duration-500 group-active:rotate-180" />
          </button>
        }
      />
      <p
        key={current?.i}
        className="fade-up scroll-thin min-h-0 overflow-y-auto leading-snug text-white/90"
        style={{ fontSize: compact ? 'clamp(14px, 7.2cqw, 17px)' : 'clamp(15px, 4.6cqw, 22px)' }}
      >
        {current ? current.text : 'Pick at least one category in settings.'}
      </p>
      {!compact && <span className="text-[12px] text-white/35">Roll for another</span>}
    </div>
  )
}

export function SparkSettings({ config, update }) {
  return (
    <Section title="Categories">
      <div className="flex flex-wrap gap-2">
        {Object.entries(SPARK_CATEGORIES).map(([k, v]) => {
          const on = config.cats.includes(k)
          return (
            <button
              type="button"
              key={k}
              onClick={() => update({ cats: on ? config.cats.filter((c) => c !== k) : [...config.cats, k], idx: null })}
              className={`rounded-full border px-3.5 py-1.5 text-[13px] ${on ? 'border-accent/70 bg-accent/15 text-accent' : 'border-white/15 text-white/60'}`}
            >
              {v}
            </button>
          )
        })}
      </div>
    </Section>
  )
}

// ---------------- Habit / Hydration ----------------
const HABIT_ICONS = { glass: GlassWater, book: BookOpen, gym: Dumbbell, pill: Pill, walk: Footprints, sleep: Moon }

export function useStreak(minMinutes = 25) {
  const days = useStore((s) => s.stats.days)
  let streak = 0
  let d = new Date()
  const ok = (k) => days[k] && (days[k].checkin || days[k].focusSec >= minMinutes * 60)
  if (!ok(dateKey(d))) d = addDays(d, -1) // today still in progress
  while (ok(dateKey(d))) {
    streak++
    d = addDays(d, -1)
  }
  const today = ok(dateKey())
  return { streak, today }
}

export function HabitWidget({ config, update, size }) {
  const k = dateKey()
  const count = config.log?.[k] || 0
  const petPoke = useStore((s) => s.petPoke)
  const set = (n) => {
    if (n > count && n <= config.goal) petPoke('drink')
    update((c) => ({ log: { ...(c.log || {}), [k]: Math.max(0, Math.min(c.goal, n)) } }))
  }
  const Icon = HABIT_ICONS[config.icon] || GlassWater
  const { streak, today } = useStreak(config.streakMin)
  const checkIn = useStore((s) => s.checkIn)
  const compact = size === '1x1'
  return (
    <div className="flex h-full flex-col justify-between gap-3 p-5">
      <WidgetHeader
        icon={Icon}
        title={config.label}
        right={<span className="tnum text-[13px] text-white/80">{count}<span className="text-white/40">/{config.goal}</span></span>}
      />
      <div className="flex flex-wrap items-center gap-[7px]">
        {Array.from({ length: config.goal }, (_, i) => (
          <button
            type="button"
            key={i}
            onClick={() => set(i < count ? i : i + 1)}
            aria-label={`${config.label} ${i + 1}`}
            className={`h-[15px] w-[15px] rounded-full border transition-all duration-300 ${
              i < count ? 'border-accent bg-accent shadow-[0_0_10px_rgb(var(--accent)/0.5)]' : 'border-white/25 hover:border-white/60'
            }`}
          />
        ))}
        {!compact && (
          <span className="ml-auto flex gap-1">
            <button type="button" aria-label="Less" onClick={() => set(count - 1)} className="grid h-7 w-7 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"><Minus size={14} /></button>
            <button type="button" aria-label="More" onClick={() => set(count + 1)} className="grid h-7 w-7 place-items-center rounded-full text-white/50 hover:bg-white/10 hover:text-white"><Plus size={14} /></button>
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-3">
        <div className="flex items-center gap-1.5 text-[13px] text-white/75">
          <Flame size={15} className={streak ? 'text-accent' : 'text-white/30'} />
          <span className="tnum font-medium text-white">{streak}</span>
          <span className="text-white/45">day streak</span>
        </div>
        {!today && (
          <button type="button" onClick={checkIn} className="text-[12px] text-white/45 hover:text-accent" title="Count today without the timer">
            Check in
          </button>
        )}
      </div>
    </div>
  )
}

export function HabitSettings({ config, update }) {
  return (
    <Section title="Habit">
      <FieldRow label="Label" htmlFor="hb-l">
        <input id="hb-l" className="field" value={config.label} onChange={(e) => update({ label: e.target.value })} />
      </FieldRow>
      <div className="py-1.5">
        <div className="mb-2 text-[13px] text-white/60">Icon</div>
        <div className="flex gap-2">
          {Object.entries(HABIT_ICONS).map(([k, I]) => (
            <button type="button" key={k} onClick={() => update({ icon: k })} aria-label={k} className={`grid h-10 w-10 place-items-center rounded-xl border ${config.icon === k ? 'border-accent text-accent' : 'border-white/10 text-white/60'}`}>
              <I size={17} />
            </button>
          ))}
        </div>
      </div>
      <Slider id="hb-g" label="Daily goal" min={1} max={12} value={config.goal} onChange={(goal) => update({ goal })} />
      <Slider id="hb-s" label="Streak counts a day after" min={5} max={180} step={5} value={config.streakMin} onChange={(streakMin) => update({ streakMin })} format={(v) => `${v} focus min`} />
    </Section>
  )
}

// ---------------- Scratchpad ----------------
export function NotesWidget({ config, update }) {
  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <WidgetHeader
        icon={NotebookPen}
        title={config.title}
        right={
          <button
            type="button"
            onClick={() => update({ preview: !config.preview })}
            title={config.preview ? 'Edit' : 'Preview markdown'}
            aria-label={config.preview ? 'Edit' : 'Preview markdown'}
            className="grid h-8 w-8 place-items-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
          >
            {config.preview ? <PenLine size={15} /> : <Eye size={15} />}
          </button>
        }
      />
      {config.preview ? (
        <div
          className="md scroll-thin min-h-0 flex-1 overflow-y-auto text-[14px] leading-relaxed text-white/85"
          onDoubleClick={() => update({ preview: false })}
          dangerouslySetInnerHTML={{ __html: renderMarkdown(config.text) }}
        />
      ) : (
        <textarea
          value={config.text}
          onChange={(e) => update({ text: e.target.value })}
          placeholder="Jot it down…"
          aria-label="Scratchpad"
          spellCheck={false}
          className="scroll-thin min-h-0 flex-1 resize-none bg-transparent font-mono text-[13.5px] leading-relaxed text-white/85 outline-none placeholder:text-white/30"
        />
      )}
    </div>
  )
}

export function NotesSettings({ config, update }) {
  return (
    <Section title="Scratchpad">
      <FieldRow label="Title" htmlFor="nt-t">
        <input id="nt-t" className="field" value={config.title} onChange={(e) => update({ title: e.target.value })} />
      </FieldRow>
      <p className="pt-1 text-[12.5px] text-white/45">Supports # headings, **bold**, *italic*, `code`, lists, - [ ] checkboxes, &gt; quotes and links.</p>
    </Section>
  )
}

// ---------------- Countdown ----------------
function useTick(ms) {
  const [, f] = useState(0)
  useEffect(() => {
    const id = setInterval(() => f((x) => x + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

export function CountdownWidget({ config, size }) {
  useTick(1000)
  const target = new Date(config.target) // datetime-local string parses as local time
  const diff = target - new Date()
  const past = diff <= 0
  const d = Math.floor(Math.max(0, diff) / 86400000)
  const h = Math.floor((Math.max(0, diff) % 86400000) / 3600000)
  const m = Math.floor((Math.max(0, diff) % 3600000) / 60000)
  const s = Math.floor((Math.max(0, diff) % 60000) / 1000)
  const units = d > 0 ? [[d, 'days'], [h, 'hrs'], [m, 'min']] : [[h, 'hrs'], [m, 'min'], [s, 'sec']]
  const valid = !isNaN(target)
  return (
    <div className="cq flex h-full flex-col justify-between gap-2 p-5">
      <WidgetHeader icon={Hourglass} title={config.label} />
      {!valid ? (
        <p className="text-[13px] text-white/50">Set a date in settings.</p>
      ) : past ? (
        <p className="font-light text-white" style={{ fontSize: 'clamp(22px, 9cqw, 40px)' }}>It’s time. Good luck.</p>
      ) : (
        <div className="flex items-end gap-[5cqw]">
          {units.map(([v, l]) => (
            <div key={l} className="min-w-0">
              <div className="font-display tnum leading-none tracking-[-0.03em] text-white" style={{ fontSize: size === '1x1' ? 'clamp(24px, 17cqw, 44px)' : 'clamp(28px, 11cqw, 60px)' }}>
                {String(v).padStart(2, '0')}
              </div>
              <div className="mt-1 text-[12px] text-white/45">{l}</div>
            </div>
          ))}
        </div>
      )}
      {valid && (
        <div className="truncate text-[12.5px] text-white/45">
          {target.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ·{' '}
          {target.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
        </div>
      )}
    </div>
  )
}

export function CountdownSettings({ config, update }) {
  return (
    <Section title="Countdown">
      <FieldRow label="Label" htmlFor="cd-l">
        <input id="cd-l" className="field" value={config.label} onChange={(e) => update({ label: e.target.value })} />
      </FieldRow>
      <FieldRow label="Date and time" htmlFor="cd-t">
        <input id="cd-t" type="datetime-local" className="field" value={config.target} onChange={(e) => update({ target: e.target.value })} />
      </FieldRow>
    </Section>
  )
}

// ---------------- World Clock ----------------
const ZONES = [
  ['Los Angeles', 'America/Los_Angeles'], ['Denver', 'America/Denver'], ['Chicago', 'America/Chicago'], ['New York', 'America/New_York'],
  ['São Paulo', 'America/Sao_Paulo'], ['London', 'Europe/London'], ['Paris', 'Europe/Paris'], ['Berlin', 'Europe/Berlin'],
  ['Dubai', 'Asia/Dubai'], ['Mumbai', 'Asia/Kolkata'], ['Singapore', 'Asia/Singapore'], ['Shanghai', 'Asia/Shanghai'],
  ['Seoul', 'Asia/Seoul'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney'], ['Auckland', 'Pacific/Auckland'], ['Honolulu', 'Pacific/Honolulu'],
]

function zoneParts(tz, now) {
  const time = now.toLocaleTimeString(undefined, { timeZone: tz, hour: 'numeric', minute: '2-digit' })
  const hour = Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(now))
  const dayThere = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now)
  const diff = Math.round((new Date(dayThere) - new Date(dateKey(now))) / 86400000)
  return { time, hour, diff }
}

export function WorldClockWidget({ config }) {
  useTick(15000)
  const now = new Date()
  return (
    <div className="flex h-full flex-col gap-2 p-5">
      <WidgetHeader icon={Globe2} title="World clock" />
      <ul className="scroll-thin min-h-0 flex-1 divide-y divide-white/[0.07] overflow-y-auto">
        {config.zones.map((z) => {
          const p = zoneParts(z.tz, now)
          const day = p.hour >= 6 && p.hour < 19
          return (
            <li key={z.tz + z.label} className="flex items-center gap-3 py-2.5">
              {day ? <Sun size={14} className="shrink-0 text-accent" /> : <Moon size={14} className="shrink-0 text-white/40" />}
              <span className="min-w-0 flex-1 truncate text-[14px] text-white/80">{z.label}</span>
              {p.diff !== 0 && <span className="text-[11.5px] text-white/40">{p.diff > 0 ? '+1' : '−1'}</span>}
              <span className="font-display tnum whitespace-nowrap text-[15px] text-white">{p.time}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function WorldClockSettings({ config, update }) {
  const [pick, setPick] = useState(ZONES[0][1])
  return (
    <Section title="Cities">
      <ul className="mb-3 space-y-1">
        {config.zones.map((z) => (
          <li key={z.tz + z.label} className="flex items-center justify-between rounded-xl bg-white/[0.05] px-3 py-2 text-[14px]">
            {z.label}
            <button type="button" aria-label={`Remove ${z.label}`} onClick={() => update({ zones: config.zones.filter((x) => x !== z) })} className="text-white/40 hover:text-white">
              <X size={15} />
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <select className="field" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="City to add">
          {ZONES.map(([l, tz]) => (
            <option key={tz} value={tz}>{l}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            const z = ZONES.find((x) => x[1] === pick)
            if (!config.zones.some((x) => x.tz === pick)) update({ zones: [...config.zones, { label: z[0], tz: z[1] }] })
          }}
          className="shrink-0 rounded-xl bg-accent px-4 text-[13px] font-medium text-black"
        >
          Add
        </button>
      </div>
    </Section>
  )
}

// ---------------- Focus Stats ----------------
export function StatsWidget({ config, size }) {
  const days = useStore((s) => s.stats.days)
  const sample = useStore((s) => s.stats.sample)
  const clearSample = useStore((s) => s.clearSampleStats)
  const today = days[dateKey()] || { focusSec: 0, sessions: 0 }
  const mins = today.focusSec / 60
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(new Date(), i - 6)
    return { label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), min: (days[dateKey(d)]?.focusSec || 0) / 60, today: i === 6 }
  })
  const max = Math.max(config.goal, ...week.map((w) => w.min))
  const { streak } = useStreak(25)
  const pct = Math.min(1, mins / config.goal)
  const showChart = size !== '1x1'
  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <WidgetHeader
        icon={BarChart3}
        title="Focus today"
        right={sample ? <button type="button" onClick={clearSample} className="text-[11.5px] text-white/35 hover:text-white/70" title="The bars include sample history">sample · clear</button> : null}
      />
      <div className={`flex min-h-0 flex-1 gap-5 ${showChart ? 'items-end' : 'flex-col justify-end'}`}>
        <div className="shrink-0">
          <div className="font-display tnum text-[clamp(26px,3vw,40px)] leading-none tracking-[-0.03em] text-white">{fmtMinutes(mins)}</div>
          <div className="mt-2 h-[3px] w-28 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct * 100}%` }} />
          </div>
          <div className="mt-2 text-[12.5px] text-white/50">
            {today.sessions} sessions · goal {fmtMinutes(config.goal)} · {streak}d streak
          </div>
        </div>
        {showChart && (
          <div className="flex h-full min-h-[60px] flex-1 items-end gap-[6px]">
            {week.map((w, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" title={`${fmtMinutes(w.min)}`}>
                <div
                  className={`w-full max-w-[22px] rounded-[5px] ${w.today ? 'bg-accent' : 'bg-white/20'}`}
                  style={{ height: `${Math.max(3, (w.min / max) * 100)}%` }}
                />
                <span className={`text-[11px] ${w.today ? 'text-white' : 'text-white/40'}`}>{w.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function StatsSettings({ config, update }) {
  const clear = useStore((s) => s.clearSampleStats)
  return (
    <Section title="Goal">
      <Slider id="st-g" label="Daily focus goal" min={15} max={480} step={15} value={config.goal} onChange={(goal) => update({ goal })} format={fmtMinutes} />
      <button type="button" onClick={clear} className="mt-2 text-[13px] text-white/55 hover:text-white">Clear all focus history</button>
    </Section>
  )
}
