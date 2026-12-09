import { useState } from 'react'
import { Check, ListTodo, Plus, X } from 'lucide-react'
import { uid } from '../lib/util'
import { useStore } from '../store'
import { FieldRow, Section, WidgetHeader } from '../components/ui'

export default function TasksWidget({ config, update }) {
  const [text, setText] = useState('')
  const items = config.items || []
  const done = items.filter((i) => i.done).length
  const setItems = (fn) => update((c) => ({ items: fn(c.items || []) }))

  const add = (e) => {
    e.preventDefault()
    const v = text.trim()
    if (!v) return
    setItems((list) => [...list, { id: uid(), text: v, done: false }])
    setText('')
  }

  return (
    <div className="flex h-full flex-col gap-3 p-5">
      <WidgetHeader
        icon={ListTodo}
        title={config.title}
        right={<span className="tnum text-[12.5px] text-white/45">{done}/{items.length}</span>}
      />
      <form onSubmit={add} className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 focus-within:border-accent/60">
        <Plus size={15} className="shrink-0 text-white/40" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a task, press Enter"
          aria-label="New task"
          className="min-w-0 flex-1 bg-transparent py-2 text-[14px] text-white outline-none placeholder:text-white/30"
        />
      </form>
      <ul className="scroll-thin -mr-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-2">
        {items.length === 0 && <li className="py-3 text-center text-[13px] text-white/35">All clear. Add the next small step.</li>}
        {items.map((it) => (
          <li key={it.id} className={`group flex items-center gap-3 rounded-lg px-1 py-1.5 ${it.done ? 'is-done' : ''}`}>
            <button
              type="button"
              onClick={() => {
                if (!it.done) useStore.getState().petPoke('celebrate')
                setItems((l) => l.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))
              }}
              aria-label={it.done ? 'Mark not done' : 'Mark done'}
              className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition-colors ${
                it.done ? 'border-accent bg-accent text-black' : 'border-white/30 hover:border-accent'
              }`}
            >
              {it.done && <Check size={12} strokeWidth={3} className="pop" />}
            </button>
            <span className="min-w-0 flex-1 truncate text-[14px] text-white/85"><span className="strike">{it.text}</span></span>
            <button
              type="button"
              onClick={() => setItems((l) => l.filter((x) => x.id !== it.id))}
              aria-label="Delete task"
              className="shrink-0 text-white/30 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
            >
              <X size={14} />
            </button>
          </li>
        ))}
      </ul>
      {done > 0 && (
        <button
          type="button"
          onClick={() => setItems((l) => l.filter((x) => !x.done))}
          className="self-start text-[12.5px] text-white/45 transition-colors hover:text-accent"
        >
          Clear completed ({done})
        </button>
      )}
    </div>
  )
}

export function TasksSettings({ config, update }) {
  return (
    <Section title="List">
      <FieldRow label="Title" htmlFor="tk-t">
        <input id="tk-t" className="field" value={config.title} onChange={(e) => update({ title: e.target.value })} />
      </FieldRow>
      <button type="button" onClick={() => update({ items: [] })} className="mt-2 text-[13px] text-white/55 hover:text-white">
        Remove all tasks
      </button>
    </Section>
  )
}
