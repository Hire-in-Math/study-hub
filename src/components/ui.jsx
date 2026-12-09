import { ACCENTS } from '../lib/util'

export function IconBtn({ icon: Icon, label, onClick, active, size = 18, className = '', ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-white/10 active:scale-95 focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent ${
        active ? 'bg-white/15 text-accent' : 'text-white/70 hover:text-white'
      } ${className}`}
      {...rest}
    >
      <Icon size={size} strokeWidth={1.6} />
    </button>
  )
}

export function Toggle({ checked, onChange, label, hint, id }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 py-1.5">
      <span className="min-w-0">
        <span className="block text-[14px] text-white/90">{label}</span>
        {hint && <span className="block text-[12.5px] text-white/45">{hint}</span>}
      </span>
      <span className="relative shrink-0">
        <input id={id} type="checkbox" className="peer sr-only" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block h-[22px] w-[38px] rounded-full bg-white/15 transition-colors peer-checked:bg-accent peer-focus-visible:ring-1 peer-focus-visible:ring-white" />
        <span className="absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  )
}

export function Slider({ label, value, min, max, step = 1, onChange, format = (v) => v, id }) {
  const fill = ((value - min) / (max - min)) * 100
  return (
    <div className="py-1.5">
      <div className="mb-1 flex items-center justify-between text-[14px]">
        <label htmlFor={id} className="text-white/90">{label}</label>
        <span className="tnum text-white/50">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': `${fill}%` }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  )
}

export function Segmented({ options, value, onChange, size = 'md' }) {
  return (
    <div className="inline-flex rounded-full bg-white/[0.07] p-1">
      {options.map((o) => (
        <button
          type="button"
          key={o.value}
          onClick={() => onChange(o.value)}
          title={o.title || o.label}
          className={`rounded-full transition-colors ${size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3.5 py-1.5 text-[13px]'} ${
            value === o.value ? 'bg-white text-black' : 'text-white/65 hover:text-white'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Section({ title, children }) {
  return (
    <section className="border-t border-white/10 py-4 first:border-t-0 first:pt-1">
      {title && <h3 className="mb-2 text-[13px] font-medium text-white/50">{title}</h3>}
      {children}
    </section>
  )
}

export function FieldRow({ label, children, htmlFor }) {
  return (
    <div className="py-1.5">
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] text-white/60">{label}</label>
      {children}
    </div>
  )
}

export function Swatches({ value, onChange, allowNone, noneLabel = 'Global' }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {allowNone && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className={`h-8 rounded-full border px-3 text-[12px] ${value == null ? 'border-white bg-white text-black' : 'border-white/20 text-white/70'}`}
        >
          {noneLabel}
        </button>
      )}
      {ACCENTS.map((a) => (
        <button
          key={a.hex}
          type="button"
          title={a.name}
          aria-label={a.name}
          onClick={() => onChange(a.hex)}
          className={`h-8 w-8 rounded-full transition-transform hover:scale-110 ${value === a.hex ? 'ring-2 ring-white ring-offset-2 ring-offset-[#121217]' : ''}`}
          style={{ background: a.hex }}
        />
      ))}
      <label className="relative h-8 w-8 cursor-pointer overflow-hidden rounded-full border border-dashed border-white/30" title="Custom colour">
        <input
          type="color"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          value={value || '#ffffff'}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className="grid h-full w-full place-items-center text-[14px] text-white/60">+</span>
      </label>
    </div>
  )
}

export function WidgetHeader({ icon: Icon, title, right }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2 text-[13px] text-white/60">
        {Icon && <Icon size={15} strokeWidth={1.7} className="shrink-0 text-accent" />}
        <span className="truncate">{title}</span>
      </div>
      {right}
    </div>
  )
}
