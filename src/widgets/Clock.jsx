import { useEffect, useRef, useState } from 'react'
import { Pencil } from 'lucide-react'
import { CONDITIONS, codeToCondition, conditionIcon, getWeather } from '../lib/weather'
import { FieldRow, Section, Segmented, Toggle } from '../components/ui'

function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

function WeatherPill({ config, bare }) {
  const [w, setW] = useState(null)
  const [err, setErr] = useState(false)
  useEffect(() => {
    if (!config.weather || config.manual) return
    let alive = true
    const load = () =>
      getWeather(config.city, config.unit)
        .then((d) => alive && (setW(d), setErr(false)))
        .catch(() => alive && setErr(true))
    load()
    const id = setInterval(load, 15 * 60 * 1000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [config.city, config.unit, config.weather, config.manual])

  if (!config.weather) return null
  const hour = new Date().getHours()
  const data = config.manual || err || !w
    ? { temp: config.manualTemp, cond: config.manualCond, isDay: hour >= 6 && hour < 19, place: config.city, manual: true }
    : { temp: w.temp, cond: codeToCondition(w.code), isDay: w.isDay, place: w.place }
  const Icon = conditionIcon(data.cond, data.isDay)
  return (
    <div
      className={bare ? 'inline-flex max-w-full items-center gap-1.5 text-white/70' : 'inline-flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/[0.07] py-1.5 pl-2.5 pr-3.5 text-[13px] text-white/80'}
      title={!config.manual && err ? 'Live weather unavailable, showing your manual values' : undefined}
    >
      <Icon size={16} strokeWidth={1.7} className="shrink-0 text-accent" />
      <span className="tnum font-medium text-white">{data.temp}°</span>
      <span className="truncate text-white/55">
        {CONDITIONS[data.cond]} · {data.place}
      </span>
    </div>
  )
}

function Caption({ value, onChange }) {
  const [editing, setEditing] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (editing) ref.current?.focus()
  }, [editing])
  if (editing)
    return (
      <input
        ref={ref}
        defaultValue={value}
        maxLength={80}
        className="w-full border-b border-white/25 bg-transparent pb-0.5 text-white/80 outline-none"
        style={{ fontSize: 'clamp(13px, 3.6cqw, 18px)' }}
        onBlur={(e) => {
          onChange(e.target.value.trim())
          setEditing(false)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setEditing(false)
        }}
      />
    )
  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="group flex max-w-full items-center gap-2 text-left text-white/60 hover:text-white/85"
      style={{ fontSize: 'clamp(13px, 3.6cqw, 18px)' }}
      title="Edit caption"
    >
      <span className="truncate">{value || 'Add a caption'}</span>
      <Pencil size={13} className="shrink-0 opacity-0 transition-opacity group-hover:opacity-60" />
    </button>
  )
}

function Analog({ now, seconds }) {
  const h = now.getHours() % 12, m = now.getMinutes(), sec = now.getSeconds()
  const ha = (h + m / 60) * 30, ma = (m + sec / 60) * 6, sa = sec * 6
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="50" y1="6" x2="50" y2={i % 3 ? 9 : 12} stroke={i % 3 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.8)'} strokeWidth={i % 3 ? 0.8 : 1.4} transform={`rotate(${i * 30} 50 50)`} strokeLinecap="round" />
      ))}
      <line x1="50" y1="50" x2="50" y2="26" stroke="#fff" strokeWidth="3" strokeLinecap="round" transform={`rotate(${ha} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="14" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${ma} 50 50)`} />
      {seconds && <line x1="50" y1="56" x2="50" y2="10" stroke="rgb(var(--accent))" strokeWidth="0.8" strokeLinecap="round" transform={`rotate(${sa} 50 50)`} />}
      <circle cx="50" cy="50" r="2.2" fill="rgb(var(--accent))" />
    </svg>
  )
}

export default function ClockWidget({ config, update, size }) {
  const style = config.style || 'classic'
  const now = useNow(config.seconds ? 250 : 1000)
  let h = now.getHours()
  const m = String(now.getMinutes()).padStart(2, '0')
  const s = String(now.getSeconds()).padStart(2, '0')
  const ampm = h >= 12 ? 'PM' : 'AM'
  if (!config.h24) h = h % 12 || 12
  const hh = config.h24 ? String(h).padStart(2, '0') : String(h)
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const center = config.align === 'center'

  if (style === 'analog')
    return (
      <div className="cq flex h-full items-center gap-[5cqw] p-[clamp(14px,4cqw,28px)]">
        <div className="aspect-square h-full max-h-full shrink-0"><Analog now={now} seconds={config.seconds} /></div>
        {size !== '1x1' && size !== '1x2' && (
          <div className="min-w-0 space-y-2">
            <div className="font-display text-white" style={{ fontSize: 'clamp(18px, 6cqw, 40px)', lineHeight: 1 }}>{hh}:{m}{!config.h24 && <span className="ml-1 text-[0.5em] text-white/55">{ampm}</span>}</div>
            <div className="text-white/55" style={{ fontSize: 'clamp(12px, 2.8cqw, 15px)' }}>{date}</div>
            <WeatherPill config={config} />
          </div>
        )}
      </div>
    )

  if (style === 'stacked')
    return (
      <div className={`cq flex h-full flex-col justify-center p-[clamp(14px,5cqw,34px)] ${center ? 'items-center text-center' : ''}`}>
        <div className="font-display tnum leading-[0.86] tracking-[-0.04em] text-white" style={{ fontSize: 'min(34cqw, 30cqh)' }}>{hh.padStart(2, '0')}</div>
        <div className="font-display tnum leading-[0.86] tracking-[-0.04em] text-accent" style={{ fontSize: 'min(34cqw, 30cqh)' }}>{m}</div>
        <div className="mt-[3cqh] flex flex-wrap items-center gap-3 text-white/55" style={{ fontSize: 'clamp(12px, 3cqw, 16px)' }}>
          <span>{date}{!config.h24 && ` · ${ampm}`}</span>
          {config.weather && <WeatherPill config={config} />}
        </div>
      </div>
    )

  if (style === 'minimal')
    return (
      <div className={`cq flex h-full flex-col justify-center gap-[2cqh] p-[clamp(10px,3cqw,24px)] ${center ? 'items-center text-center' : ''}`}>
        <div className="font-display tnum leading-none tracking-[-0.035em] text-white" style={{ fontSize: 'min(26cqw, 62cqh)' }}>
          {hh}:{m}
          {!config.h24 && <span className="ml-[0.12em] text-[0.32em] tracking-normal text-white/50">{ampm}</span>}
        </div>
        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-white/60 ${center ? 'justify-center' : ''}`} style={{ fontSize: 'clamp(12px, 3.2cqw, 17px)' }}>
          <span>{date}</span>
          {config.weather && <WeatherPill config={config} bare />}
        </div>
      </div>
    )

  const timeSize = size === '1x1' || size === '1x2' ? 'min(30cqw, 30cqh)' : size === '2x1' ? 'min(20cqw, 52cqh)' : 'min(24cqw, 40cqh)'
  return (
    <div className={`cq flex h-full flex-col justify-between p-[clamp(16px,5cqw,34px)] ${center ? 'items-center text-center' : ''}`}>
      <div className="text-white/60" style={{ fontSize: 'clamp(13px, 3.4cqw, 17px)' }}>
        {date}
      </div>
      <div className="flex items-baseline gap-[2cqw] leading-none">
        <span className="font-display tnum tracking-[-0.045em] text-white" style={{ fontSize: timeSize, lineHeight: 0.92 }}>
          {hh}
          <span className="opacity-80">:</span>
          {m}
        </span>
        <span className="flex flex-col gap-1">
          {config.seconds && (
            <span className="font-display tnum text-accent" style={{ fontSize: 'max(14px, calc(' + timeSize + ' * 0.18))' }}>
              {s}
            </span>
          )}
          {!config.h24 && (
            <span className="text-white/55" style={{ fontSize: 'max(13px, calc(' + timeSize + ' * 0.16))' }}>
              {ampm}
            </span>
          )}
        </span>
      </div>
      <div className={`flex w-full min-w-0 flex-wrap items-end gap-x-4 gap-y-2 ${center ? 'justify-center' : 'justify-between'}`}>
        {size !== '1x1' && (
          <div className={`min-w-0 ${center ? '' : 'flex-1'}`}>
            <Caption value={config.caption} onChange={(caption) => update({ caption })} />
          </div>
        )}
        <WeatherPill config={config} />
      </div>
    </div>
  )
}

export function ClockSettings({ config, update }) {
  return (
    <>
      <Section title="Style">
        <div className="grid grid-cols-4 gap-2">
          {[['classic', 'Classic'], ['minimal', 'Minimal'], ['stacked', 'Stacked'], ['analog', 'Analog']].map(([v, l]) => (
            <button
              type="button"
              key={v}
              onClick={() => update({ style: v })}
              className={`rounded-xl border px-2 py-2.5 text-[13px] ${config.style === v ? 'border-accent bg-accent/10 text-white' : 'border-white/10 text-white/60 hover:border-white/25'}`}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between pt-3">
          <span className="text-[14px]">Alignment</span>
          <Segmented options={[{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }]} value={config.align || 'left'} onChange={(align) => update({ align })} />
        </div>
      </Section>
      <Section title="Time">
        <div className="flex items-center justify-between py-1.5">
          <span className="text-[14px]">Format</span>
          <Segmented
            options={[{ value: false, label: '12h' }, { value: true, label: '24h' }]}
            value={config.h24}
            onChange={(h24) => update({ h24 })}
          />
        </div>
        <Toggle id="clk-sec" label="Show seconds" checked={config.seconds} onChange={(seconds) => update({ seconds })} />
        <FieldRow label="Caption" htmlFor="clk-cap">
          <input id="clk-cap" className="field" value={config.caption} maxLength={80} onChange={(e) => update({ caption: e.target.value })} />
        </FieldRow>
      </Section>
      <Section title="Weather">
        <Toggle id="clk-w" label="Show weather pill" checked={config.weather} onChange={(weather) => update({ weather })} />
        <FieldRow label="City" htmlFor="clk-city">
          <input id="clk-city" className="field" value={config.city} onChange={(e) => update({ city: e.target.value })} />
        </FieldRow>
        <div className="flex items-center justify-between py-1.5">
          <span className="text-[14px]">Units</span>
          <Segmented
            options={[{ value: 'fahrenheit', label: '°F' }, { value: 'celsius', label: '°C' }]}
            value={config.unit}
            onChange={(unit) => update({ unit })}
          />
        </div>
        <Toggle
          id="clk-man"
          label="Manual override"
          hint="Use your own values instead of live weather (also the offline fallback)"
          checked={config.manual}
          onChange={(manual) => update({ manual })}
        />
        <div className="grid grid-cols-2 gap-3">
          <FieldRow label="Temperature" htmlFor="clk-mt">
            <input id="clk-mt" type="number" className="field" value={config.manualTemp} onChange={(e) => update({ manualTemp: Number(e.target.value) })} />
          </FieldRow>
          <FieldRow label="Condition" htmlFor="clk-mc">
            <select id="clk-mc" className="field" value={config.manualCond} onChange={(e) => update({ manualCond: e.target.value })}>
              {Object.entries(CONDITIONS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </FieldRow>
        </div>
      </Section>
    </>
  )
}
