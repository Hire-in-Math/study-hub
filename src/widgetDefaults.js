import { addDays, dateKey } from './lib/util'

const localIso = (d) => {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export const DEFAULT_SIZE = {
  clock: '2x2',
  pomodoro: '1x2',
  lyricwall: '2x1',
  tasks: '2x1',
  companion: '1x1',
  spark: '1x1',
  habit: '1x1',
  notes: '1x2',
  countdown: '2x1',
  worldclock: '1x2',
  stats: '2x1',
  activity: '1x2',
}

export const DEFAULT_CONFIG = {
  clock: () => ({
    style: 'classic',
    align: 'left',
    h24: false,
    seconds: false,
    caption: 'Small steps, every day.',
    weather: true,
    city: 'Los Angeles',
    unit: 'fahrenheit',
    manual: false,
    manualTemp: 68,
    manualCond: 'clear',
  }),
  pomodoro: () => ({ showAmbient: true }),
  lyricwall: () => ({ showNext: true, style: 'card', controls: true }),
  tasks: () => ({
    title: 'Focus list',
    items: [
      { id: 't1', text: 'Practice final #2, problems 1–6', done: true },
      { id: 't2', text: 'Redo the Lagrange multiplier set', done: false },
      { id: 't3', text: 'Rewrite notes on the gradient from scratch', done: false },
      { id: 't4', text: 'Email a professor about research', done: false },
    ],
  }),
  companion: () => ({ name: 'Mochi', species: 'cat', coat: 'ginger', roam: true, vibe: true }),
  spark: () => ({ cats: ['fact', 'break', 'code', 'math'], idx: null }),
  habit: () => ({
    label: 'Water',
    icon: 'glass',
    goal: 6,
    log: { [dateKey()]: 3 },
    streakMin: 25,
  }),
  notes: () => ({
    title: 'Scratchpad',
    preview: false,
    text: '# Quick notes\n- ∇f ⟂ level curves\n- **Lagrange:** ∇f = λ∇g\n- [ ] ask TA about #4\n\n`Shift+Enter` for new lines, toggle preview with the eye.',
  }),
  countdown: () => {
    const d = addDays(new Date(), 3)
    d.setHours(9, 0, 0, 0)
    return { label: 'Next exam', target: localIso(d) }
  },
  worldclock: () => ({
    zones: [
      { label: 'Los Angeles', tz: 'America/Los_Angeles' },
      { label: 'New York', tz: 'America/New_York' },
      { label: 'London', tz: 'Europe/London' },
      { label: 'Tokyo', tz: 'Asia/Tokyo' },
    ],
  }),
  stats: () => ({ goal: 120 }),
  activity: () => ({}),
}
