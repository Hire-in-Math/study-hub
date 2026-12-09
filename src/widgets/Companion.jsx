import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { RoamingPet, STATUS, PetSprite } from '../pets/Pet'
import { SPECIES, firstCoat } from '../pets/sprites'
import { FieldRow, Section, Toggle } from '../components/ui'
import { useSize } from '../lib/useSize'

const LABEL = { sleep: 'sleeping', vibe: 'vibing', walk: 'wandering', idle: 'idle', stretch: 'stretching', celebrate: 'celebrating', love: 'happy', drink: 'sipping' }

export default function CompanionWidget({ config, size }) {
  const [state, setState] = useState('idle')
  const [i, setI] = useState(0)
  const [box, bs] = useSize()
  const song = useStore((s) => (s.nowPlaying && !s.nowPlaying.error ? s.nowPlaying.title : ''))
  useEffect(() => {
    const id = setInterval(() => setI((x) => x + 1), 12000)
    return () => clearInterval(id)
  }, [])
  const name = config.name || 'Mochi'
  const lines = (STATUS[state] || STATUS.idle)(name, song)
  const wide = size === '2x1' || size === '2x2' || bs.w > bs.h * 1.6
  const h = Math.max(40, Math.min(bs.h * 0.92, bs.w * (wide ? 0.45 : 0.8)))
  return (
    <div className="cq flex h-full flex-col p-4">
      <div className="relative min-h-0 flex-1" ref={box}>
        <RoamingPet species={config.species} coat={config.coat} height={h} roam={config.roam && wide} vibe={config.vibe} onState={setState} />
      </div>
      <div className="mt-2 min-w-0 text-center">
        <span className="font-pixel text-[10.5px] uppercase tracking-wide text-accent">{LABEL[state] || state}</span>
        <p key={state + (i % lines.length)} className="fade-up mt-0.5 truncate text-[12.5px] leading-snug text-white/65">
          {lines[i % lines.length]}
        </p>
      </div>
    </div>
  )
}

export function PetPicker({ species, coat, onChange }) {
  return (
    <>
      <div className="py-1.5">
        <div className="mb-2 text-[13px] text-white/60">Pet</div>
        <div className="grid grid-cols-6 gap-2">
          {Object.entries(SPECIES).map(([k, sp]) => (
            <button
              type="button"
              key={k}
              onClick={() => onChange({ species: k, coat: firstCoat(k) })}
              className={`flex aspect-square flex-col items-center justify-end rounded-2xl border p-1.5 ${species === k ? 'border-accent bg-accent/10' : 'border-white/10 hover:border-white/25'}`}
              title={sp.name}
              aria-label={sp.name}
            >
              <div className="h-[70%] w-[80%]"><PetSprite species={k} /></div>
              <span className="mt-0.5 text-[10.5px] text-white/60">{sp.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="py-1.5">
        <div className="mb-2 text-[13px] text-white/60">Colour</div>
        <div className="flex flex-wrap gap-2">
          {Object.keys((SPECIES[species] || SPECIES.cat).coats).map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => onChange({ species, coat: c })}
              className={`flex h-14 w-14 items-end justify-center rounded-2xl border p-1.5 ${coat === c ? 'border-accent bg-accent/10' : 'border-white/10'}`}
              title={c}
              aria-label={`${c} colour`}
            >
              <PetSprite species={species} coat={c} />
            </button>
          ))}
        </div>
      </div>
    </>
  )
}

export function CompanionSettings({ config, update }) {
  return (
    <Section title="Companion">
      <PetPicker species={config.species || 'cat'} coat={config.coat} onChange={update} />
      <FieldRow label="Name" htmlFor="cp-n">
        <input id="cp-n" className="field" value={config.name} maxLength={20} onChange={(e) => update({ name: e.target.value })} />
      </FieldRow>
      <Toggle id="cp-r" label="Wander around" hint="In wide sizes it walks back and forth when idle" checked={config.roam} onChange={(roam) => update({ roam })} />
      <Toggle id="cp-v" label="Vibe to music" checked={config.vibe} onChange={(vibe) => update({ vibe })} />
      <p className="pt-2 text-[12.5px] leading-relaxed text-white/45">
        Sleeps while the focus timer runs, stretches on breaks, celebrates finished sessions and tasks, sips when you log water. Click to pet.
      </p>
    </Section>
  )
}
