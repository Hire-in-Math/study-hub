import { memo, useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { SPECIES, frameFor } from './sprites'

const Pixels = memo(function Pixels({ rows, palette }) {
  const w = Math.max(...rows.map((r) => r.length))
  const h = rows.length
  const rects = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      if (ch === '.' || ch === ' ') { x++; continue }
      let len = 1
      while (row[x + len] === ch) len++
      rects.push(<rect key={x + '-' + y} x={x} y={y} width={len} height={1.02} fill={palette[ch] || palette.b} />)
      x += len
    }
  })
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" style={{ display: 'block', overflow: 'visible' }}>
      {rects}
    </svg>
  )
})

export function PetSprite({ species = 'cat', coat, rows }) {
  const sp = SPECIES[species] || SPECIES.cat
  const palette = sp.coats[coat] || Object.values(sp.coats)[0]
  return <Pixels rows={rows || sp.sit} palette={palette} />
}

const PARTICLES = {
  sleep: { glyphs: ['z', 'z', 'Z'], color: 'rgb(var(--accent))', anim: 'floatZ 3.6s ease-out infinite' },
  vibe: { glyphs: ['♪', '♫', '♪'], color: 'rgb(var(--accent))', anim: 'floatZ 2.4s ease-out infinite' },
  love: { glyphs: ['♥', '♥', '♥'], color: '#ff8fab', anim: 'floatZ 1.4s ease-out forwards' },
  celebrate: { glyphs: ['✦', '✧', '✦'], color: '#ffe08a', anim: 'sparkle 1.6s ease-out forwards' },
  drink: { glyphs: ['●', '•', '●'], color: '#7cc8ff', anim: 'floatZ 1.4s ease-out forwards' },
}

const BODY_ANIM = {
  idle: 'breathe 3.4s ease-in-out infinite',
  sleep: 'breathe 3.2s ease-in-out infinite',
  walk: 'hop .42s ease-in-out infinite',
  stretch: 'stretch 1.1s ease',
  celebrate: 'jump 0.55s ease-out 3',
  love: 'squish .5s ease 2',
  vibe: 'bob .62s ease-in-out infinite',
  drink: 'squish .45s ease 3',
}

// One pet, drawn at the size of its box. `state` drives the whole animation set.
export function Pet({ species = 'cat', coat, state = 'idle', flip = false, onClick, title }) {
  const sp = SPECIES[species] || SPECIES.cat
  const palette = sp.coats[coat] || Object.values(sp.coats)[0]
  const [blink, setBlink] = useState(false)
  useEffect(() => {
    if (state === 'sleep') return
    let t1, t2
    const loop = () => {
      t1 = setTimeout(() => {
        setBlink(true)
        t2 = setTimeout(() => { setBlink(false); loop() }, 150)
      }, 2400 + Math.random() * 3000)
    }
    loop()
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [state])

  const rows = frameFor(species, state, blink || state === 'love')
  const sleepWide = state === 'sleep' && sp.sleep
  let anim = BODY_ANIM[state] || BODY_ANIM.idle
  if (sp.floats && (state === 'idle' || state === 'walk' || state === 'vibe')) anim = 'ghostFloat 2.6s ease-in-out infinite'
  const p = PARTICLES[state]

  return (
    <div className="relative h-full w-full" onClick={onClick} title={title} style={{ cursor: onClick ? 'pointer' : undefined }}>
      {!sp.floats && <div className="absolute bottom-0 left-1/2 h-[6%] w-[70%] -translate-x-1/2 rounded-[50%] bg-black/35" style={{ filter: 'blur(2px)' }} />}
      {sp.floats && <div className="absolute bottom-0 left-1/2 h-[5%] w-[50%] -translate-x-1/2 rounded-[50%] bg-black/25" style={{ filter: 'blur(3px)', animation: 'ghostShadow 2.6s ease-in-out infinite' }} />}
      <div className="absolute inset-0 flex items-end justify-center" style={{ transformOrigin: '50% 100%', animation: anim }}>
        <div style={{ width: sleepWide ? '100%' : '100%', height: sleepWide ? '58%' : '100%', transform: flip ? 'scaleX(-1)' : undefined }}>
          <Pixels rows={rows} palette={palette} />
        </div>
      </div>
      {p &&
        p.glyphs.map((g, i) => (
          <span
            key={state + i}
            className="pointer-events-none absolute font-pixel"
            style={{
              left: `${50 + (i - 1) * 16 + (state === 'sleep' ? 12 : 0)}%`,
              top: state === 'sleep' ? '18%' : '4%',
              fontSize: `max(10px, calc(var(--pet-px, 6px) * ${2 + i * 0.6}))`,
              color: p.color,
              opacity: 0,
              animation: p.anim,
              animationDelay: `${i * (state === 'sleep' ? 1.2 : 0.22)}s`,
              textShadow: '0 0 8px rgba(0,0,0,.4)',
            }}
          >
            {g}
          </span>
        ))}
    </div>
  )
}

// What the pet should be doing based on the timer, music and app events.
const EVENT_MS = { celebrate: 1700, stretch: 1200, drink: 1400, love: 1400 }

export function usePetState({ vibe = true } = {}) {
  const running = useStore((s) => s.timer.running)
  const mode = useStore((s) => s.timer.mode)
  const playing = useStore((s) => !!(s.nowPlaying && !s.nowPlaying.error && s.nowPlaying.isPlaying && s.nowPlaying.title))
  const ev = useStore((s) => s.petEvent)
  const [override, setOverride] = useState(null)
  useEffect(() => {
    if (!ev || Date.now() - ev.at > 2000) return
    setOverride(ev.type)
    const t = setTimeout(() => setOverride(null), EVENT_MS[ev.type] || 1400)
    return () => clearTimeout(t)
  }, [ev])
  const base = running && mode === 'focus' ? 'sleep' : vibe && playing ? 'vibe' : 'idle'
  const poke = (type) => {
    setOverride(type)
    setTimeout(() => setOverride(null), EVENT_MS[type] || 1400)
  }
  return { state: override || base, base, override, poke, mode, running }
}

// A pet that wanders left and right inside its parent when it has nothing better to do.
export function RoamingPet({ species, coat, height, roam = true, vibe = true, onState, interactive = true, speed = 1, forceState = null }) {
  const box = useRef(null)
  const petEl = useRef(null)
  const { base: liveBase, override, poke } = usePetState({ vibe })
  const base = forceState || liveBase
  const [walking, setWalking] = useState(false)
  const [flip, setFlip] = useState(false)
  const sim = useRef({ x: 0.5, target: null, wait: performance.now() + 2500, last: performance.now() })
  const shown = override || (walking ? 'walk' : base)

  useEffect(() => {
    onState?.(shown)
  }, [shown]) // eslint-disable-line

  useEffect(() => {
    let raf
    const tick = (t) => {
      raf = requestAnimationFrame(tick)
      const s = sim.current
      const dt = Math.min(64, t - s.last)
      s.last = t
      const W = box.current?.clientWidth || 1
      const petW = petEl.current?.clientWidth || 0
      const free = Math.max(0, W - petW)
      const canRoam = roam && !override && base !== 'sleep' && free > 20
      if (!canRoam) {
        if (s.target != null) { s.target = null; setWalking(false) }
      } else if (s.target == null) {
        if (t > s.wait) {
          s.target = 0.05 + Math.random() * 0.9
          setFlip(s.target < s.x)
          setWalking(true)
        }
      } else {
        const pxPerMs = 0.055 * speed * (height / 120 + 0.4)
        const step = (pxPerMs * dt) / free
        const d = s.target - s.x
        if (Math.abs(d) <= step) {
          s.x = s.target
          s.target = null
          s.wait = t + 2500 + Math.random() * 6000
          setWalking(false)
        } else s.x += Math.sign(d) * step
      }
      if (petEl.current) petEl.current.style.transform = `translateX(${s.x * free}px)`
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [roam, override, base, height, speed])

  const sp = SPECIES[species] || SPECIES.cat
  const rows = sp.sit
  const ratio = Math.max(...rows.map((r) => r.length)) / rows.length
  const sleepWide = shown === 'sleep' && sp.sleep
  const w = height * (sleepWide ? (sp.sleep[0].length / sp.sit.length) * 1.0 : ratio)

  return (
    <div ref={box} className="pointer-events-none relative h-full w-full">
      <div
        ref={petEl}
        className={`absolute bottom-0 left-0 ${interactive ? 'pointer-events-auto' : ''}`}
        style={{ width: w, height, '--pet-px': `${height / rows.length}px` }}
      >
        <Pet species={species} coat={coat} state={shown} flip={flip} onClick={interactive ? () => poke('love') : undefined} title="Pet me" />
      </div>
    </div>
  )
}

export const STATUS = {
  sleep: (n) => [`${n} is napping while you focus`, 'Shh… deep focus', `${n} dreams of finished problem sets`],
  vibe: (n, song) => [song ? `${n} is vibing to ${song}` : `${n} is vibing`, `${n} likes this one`, 'Certified banger, apparently'],
  walk: (n) => [`${n} is stretching their legs`, `${n} is on patrol`],
  idle: (n) => [`${n} is waiting for the next session`, 'Ready when you are', `${n} is keeping your seat warm`],
  stretch: (n) => [`${n} woke up. Stretch with them`, 'Break time. Drink some water'],
  celebrate: (n) => ['Session done. Proud of you', `${n} is doing a victory lap`],
  love: (n) => [`${n} loves you back`, 'Purr…'],
  drink: (n) => ['Hydrated. Nice', `${n} had a sip too`],
}
