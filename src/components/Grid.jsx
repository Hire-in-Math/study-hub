import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, closestCenter, useSensor, useSensors,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable'
import { GripVertical, Settings2, X, Lock, Unlock, BringToFront } from 'lucide-react'
import { useStore } from '../store'
import { SIZES, WIDGETS } from '../widgets/registry'
import { hexToRgb } from '../lib/util'
import { displayWeight, fontStack } from '../lib/fonts'

// gridRects: last measured positions of grid widgets (used when switching to free layout)
export const gridRects = new Map()

export function cardClass(w, settings) {
  const style = w.style || settings.cardStyle
  const border = w.border ?? (style === 'clear' ? false : settings.cardBorder)
  return `card card-${style} ${border ? 'card-border' : 'card-noborder'} ${settings.cardShadow && style !== 'clear' ? 'card-shadow' : ''}`
}

const noStrategy = () => null

const collision = (args) => {
  const hits = pointerWithin(args)
  return hits.length ? hits : closestCenter(args)
}

function effectiveSize(size, cols) {
  const [sw, sh] = size.split('x').map(Number)
  return { sw: Math.min(sw, cols), sh, str: `${Math.min(sw, cols)}x${sh}` }
}

export function widgetVars(w) {
  const v = {}
  if (w.accent) v['--accent'] = hexToRgb(w.accent)
  if (w.opacity != null) v['--card-alpha'] = w.opacity
  if (w.font) {
    v['--font-ui'] = fontStack(w.font)
    v['--font-display'] = fontStack(w.font)
    v['--display-weight'] = displayWeight(w.font)
    v.fontFamily = 'var(--font-ui)'
  }
  return v
}

export function EditBar({ w, free }) {
  const { updateWidget, removeWidget, openWidgetSettings, bringToFront } = useStore.getState()
  return (
    <div
      className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full border border-white/10 bg-black/70 p-1 backdrop-blur-md"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {free && (
        <button type="button" title={w.locked ? 'Unlock position' : 'Lock position'} aria-label="Lock position" onClick={() => updateWidget(w.id, { locked: !w.locked })} className={`grid h-7 w-7 place-items-center rounded-full hover:bg-white/15 ${w.locked ? 'text-accent' : 'text-white/70 hover:text-white'}`}>
          {w.locked ? <Lock size={13} /> : <Unlock size={13} />}
        </button>
      )}
      {free && (
        <button type="button" title="Bring to front" aria-label="Bring to front" onClick={() => bringToFront(w.id)} className="grid h-7 w-7 place-items-center rounded-full text-white/70 hover:bg-white/15 hover:text-white">
          <BringToFront size={13} />
        </button>
      )}
      <div className={`${free ? 'hidden' : 'hidden sm:flex'} items-center`}>
        {SIZES.map((s) => (
          <button
            type="button"
            key={s.value}
            title={s.title}
            onClick={() => updateWidget(w.id, { size: s.value })}
            className={`rounded-full px-2 py-1 text-[11.5px] tnum transition-colors ${w.size === s.value ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}
          >
            {s.label}
          </button>
        ))}
      </div>
      <button type="button" title="Widget settings" aria-label="Widget settings" onClick={() => openWidgetSettings(w.id)} className="grid h-7 w-7 place-items-center rounded-full text-white/70 hover:bg-white/15 hover:text-white">
        <Settings2 size={14} />
      </button>
      <button type="button" title="Remove widget" aria-label="Remove widget" onClick={() => removeWidget(w.id)} className="grid h-7 w-7 place-items-center rounded-full text-white/70 hover:bg-white/15 hover:text-white">
        <X size={14} />
      </button>
    </div>
  )
}

export function WidgetBody({ w, size }) {
  const def = WIDGETS[w.type]
  const updateConfig = useStore((s) => s.updateConfig)
  const update = useCallback((patch) => updateConfig(w.id, patch), [w.id, updateConfig])
  if (!def) return null
  const C = def.Component
  return <C config={w.config} update={update} size={size} widget={w} />
}

function SortableWidget({ w, cols, edit, register, isActive }) {
  const settings = useStore((s) => s.settings)
  const { attributes, listeners, setNodeRef } = useSortable({ id: w.id, disabled: !edit })
  const { sw, sh, str } = effectiveSize(w.size, cols)
  const ref = useCallback(
    (node) => {
      setNodeRef(node)
      register(w.id, node)
    },
    [w.id, setNodeRef, register],
  )
  return (
    <div
      ref={ref}
      style={{ gridColumn: `span ${sw}`, gridRow: `span ${sh}`, ...widgetVars(w) }}
      className={`${cardClass(w, settings)} pointer-events-auto relative min-h-0 min-w-0 overflow-hidden transition-[outline-color,opacity] ${edit ? 'edit-outline cursor-grab touch-none active:cursor-grabbing' : ''} ${isActive ? 'opacity-25' : ''}`}
      {...(edit ? { ...attributes, ...listeners } : {})}
      aria-roledescription={edit ? 'Draggable widget' : undefined}
    >
      <div className={`h-full transition-opacity ${edit ? 'pointer-events-none select-none opacity-50' : ''}`}>
        <WidgetBody w={w} size={str} />
      </div>
      {edit && (
        <>
          <GripVertical size={16} className="absolute left-2.5 top-3 text-white/45" />
          <EditBar w={w} />
        </>
      )}
    </div>
  )
}

export default function Grid() {
  const widgets = useStore((s) => s.widgets)
  const edit = useStore((s) => s.edit)
  const { columns, rows, gap } = useStore((s) => s.settings)
  const moveWidget = useStore((s) => s.moveWidget)
  const petBehind = useStore((s) => s.settings.petBg.enabled && s.settings.petBg.layer === 'behind')
  const visible = widgets.filter((w) => !w.hidden && WIDGETS[w.type])
  const box = useRef(null)
  const [dims, setDims] = useState({ w: 1200, h: 700 })
  const [active, setActive] = useState(null)
  const nodes = useRef(new Map())
  const rects = useRef(new Map())

  useEffect(() => {
    const el = box.current
    const ro = new ResizeObserver(() => setDims({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const cols = dims.w < 640 ? 1 : dims.w < 1000 ? Math.min(2, columns) : columns
  const fit = cols >= 3
  const rowH = fit ? Math.max(120, (dims.h - gap * (rows - 1)) / rows) : 210

  const register = useCallback((id, node) => {
    if (node) nodes.current.set(id, node)
    else nodes.current.delete(id)
  }, [])

  // FLIP: animate widgets sliding into their new grid slots
  const layoutKey = visible.map((w) => w.id + w.size).join('|') + cols + rowH
  useLayoutEffect(() => {
    const next = new Map()
    gridRects.clear()
    nodes.current.forEach((el, id) => {
      const r = el.getBoundingClientRect()
      next.set(id, r)
      gridRects.set(id, r)
      const p = rects.current.get(id)
      if (p && id !== active && (Math.abs(p.left - r.left) > 1 || Math.abs(p.top - r.top) > 1)) {
        el.animate(
          [
            { transform: `translate(${p.left - r.left}px, ${p.top - r.top}px) scale(${p.width / r.width}, ${p.height / r.height})`, transformOrigin: 'top left' },
            { transform: 'none', transformOrigin: 'top left' },
          ],
          { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' },
        )
      }
    })
    rects.current = next
  }, [layoutKey]) // eslint-disable-line

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const activeW = visible.find((w) => w.id === active)

  return (
    <div ref={box} className="scroll-thin pointer-events-auto h-full overflow-y-auto overflow-x-hidden" style={{ pointerEvents: petBehind ? 'none' : undefined }}>
      {visible.length === 0 && (
        <div className="grid h-full place-items-center text-center">
          <div>
            <p className="text-[18px] font-light text-white/80">A clean slate.</p>
            <p className="mt-1 text-[14px] text-white/45">Add a widget from the dock below.</p>
          </div>
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={(e) => setActive(e.active.id)}
        onDragOver={({ active: a, over }) => over && a.id !== over.id && moveWidget(a.id, over.id)}
        onDragEnd={() => setActive(null)}
        onDragCancel={() => setActive(null)}
      >
        <SortableContext items={visible.map((w) => w.id)} strategy={noStrategy}>
          <div
            className="grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
              gridAutoRows: `${rowH}px`,
              gap,
              gridAutoFlow: 'dense',
            }}
          >
            {visible.map((w) => (
              <SortableWidget key={w.id} w={w} cols={cols} edit={edit} register={register} isActive={w.id === active} />
            ))}
          </div>
        </SortableContext>
        <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
          {activeW ? (
            <div className={`${cardClass(activeW, useStore.getState().settings)} h-full w-full scale-[1.02] overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,.55)]`} style={widgetVars(activeW)}>
              <div className="pointer-events-none h-full">
                <WidgetBody w={activeW} size={effectiveSize(activeW.size, cols).str} />
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
