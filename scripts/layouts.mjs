// The layout library on the website: 52 downloadable layouts, from barely-there to everything-at-once.
// scripts/build-layouts.mjs turns these into site/layouts/*.json, thumbnails and layouts.html.
// Free placement: free: [x, y, w, h] as fractions of the screen.

const solid = (a, b) => ({ wallpaper: { kind: 'builtin', id: 'solid' }, solidColor: a, solidColor2: b })
const wp = (id, extra = {}) => ({ wallpaper: { kind: 'builtin', id }, ...extra })
const pet = (species, coat, o = {}) => ({
  petBg: { enabled: true, species, coat, name: o.name || 'Mochi', height: o.height || 130, floor: o.floor || 0.93, roam: o.roam ?? true, vibe: o.vibe ?? true, layer: o.layer || 'behind' },
})
const free = { layoutMode: 'free' }
const bare = { cardStyle: 'clear', cardBorder: false }
// widget helper: W('clock', '2x2', { cfg, style, border, accent, font, free })
const W = (type, size, o = {}) => ({ type, size, ...o })
const F = (type, size, rect, o = {}) => ({ type, size, free: rect, ...o })

export const LAYOUTS = [
  // ---------------- Chill ----------------
  {
    slug: 'sunday-morning', name: 'Sunday Morning', vibe: 'Chill',
    desc: 'Latte tones, a slow serif clock and a ginger cat. For the easy days.',
    look: { ...solid('#1d1612', '#3a2a1f'), fontUI: 'Manrope', fontDisplay: 'Fraunces', accent: '#f2c49b', columns: 4, rows: 3, cardOpacity: 0.28, radius: 26, dim: 0, ...pet('cat', 'ginger', { name: 'Toast', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x2', { cfg: { style: 'classic', caption: 'No rush today.' } }), W('lyricwall', '2x1', { cfg: { style: 'card' } }), W('habit', '1x1', { cfg: { label: 'Coffee', icon: 'glass', goal: 2 } }), W('spark', '1x1'), W('tasks', '2x1'), W('countdown', '2x1', { cfg: { label: 'Brunch' } })],
  },
  {
    slug: 'rainy-window', name: 'Rainy Window', vibe: 'Chill',
    desc: 'Rain on the glass, a quiet clock up top and the song in the corner.',
    look: { ...wp('rain'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Instrument Serif', accent: '#a9c7ff', dim: 0.1 },
    widgets: [F('clock', '2x1', [0.05, 0.08, 0.34, 0.22], { cfg: { style: 'minimal', weather: true } }), F('lyricwall', '2x1', [0.63, 0.74, 0.33, 0.16], { cfg: { style: 'player' }, style: 'glass' })],
  },
  {
    slug: 'night-drive', name: 'Night Drive', vibe: 'Chill',
    desc: 'Neon skyline, chat-bubble lyrics and a stacked clock in Orbitron.',
    look: { ...wp('city'), ...free, ...bare, fontUI: 'Space Grotesk', fontDisplay: 'Orbitron', accent: '#ff6ad5', dim: 0.2 },
    widgets: [F('clock', '1x2', [0.05, 0.12, 0.2, 0.56], { cfg: { style: 'stacked', weather: false } }), F('lyricwall', '2x2', [0.58, 0.3, 0.37, 0.5], { cfg: { style: 'bubbles' } })],
  },
  {
    slug: 'ocean-breeze', name: 'Ocean Breeze', vibe: 'Chill',
    desc: 'Deep teal and seafoam, with world clocks for friends far away.',
    look: { ...solid('#06202a', '#0d3b4a'), fontUI: 'Outfit', fontDisplay: 'Outfit', accent: '#7fe7dc', columns: 5, rows: 3, cardOpacity: 0.22, radius: 24, dim: 0 },
    widgets: [W('clock', '2x2', { cfg: { style: 'minimal' } }), W('lyricwall', '2x1'), W('worldclock', '1x2'), W('habit', '1x1', { cfg: { label: 'Water', icon: 'glass', goal: 8 } }), W('tasks', '2x1'), W('spark', '1x1'), W('companion', '1x1', { cfg: { species: 'duck', coat: 'mint', name: 'Bubbles' } }), W('countdown', '2x1', { cfg: { label: 'Beach day' } })],
  },
  {
    slug: 'slow-evening', name: 'Slow Evening', vibe: 'Chill',
    desc: 'A pixel sunset, a centered serif clock and a duck vibing to your music.',
    look: { ...wp('sunset'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Playfair Display', accent: '#ffd0a1', dim: 0.05, ...pet('duck', 'sunny', { name: 'Sunny', height: 110 }) },
    widgets: [F('clock', '2x2', [0.25, 0.12, 0.5, 0.32], { cfg: { style: 'minimal', align: 'center', weather: false } }), F('lyricwall', '2x1', [0.2, 0.46, 0.6, 0.12], { cfg: { style: 'line' } })],
  },
  {
    slug: 'lazy-cat', name: 'Lazy Cat', vibe: 'Chill',
    desc: 'A big black cat owns the room. You get a tiny clock and the song.',
    look: { ...wp('room'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Pixelify Sans', accent: '#ffcf8f', dim: 0, ...pet('cat', 'black', { name: 'Shadow', height: 175, floor: 0.96 }) },
    widgets: [F('clock', '1x1', [0.04, 0.06, 0.18, 0.16], { cfg: { style: 'minimal', weather: false } }), F('lyricwall', '2x1', [0.66, 0.07, 0.3, 0.16], { cfg: { style: 'player' }, style: 'glass', border: false })],
  },
  {
    slug: 'cloud-nine', name: 'Cloud Nine', vibe: 'Chill',
    desc: 'Periwinkle haze, handwritten type and a little lilac ghost floating by.',
    look: { ...solid('#1b1f3a', '#3b3f73'), ...free, ...bare, fontUI: 'Outfit', fontDisplay: 'Caveat', accent: '#c7d2ff', dim: 0, ...pet('ghost', 'lilac', { name: 'Boo', height: 110 }) },
    widgets: [F('clock', '2x2', [0.07, 0.14, 0.42, 0.42], { cfg: { style: 'minimal', caption: 'head in the clouds' } }), F('spark', '1x1', [0.62, 0.16, 0.3, 0.22], { style: 'glass' }), F('lyricwall', '2x1', [0.62, 0.42, 0.3, 0.16], { cfg: { style: 'card' }, style: 'glass' })],
  },
  {
    slug: 'tea-time', name: 'Tea Time', vibe: 'Chill',
    desc: 'Matcha greens and a gentle timer. Tea counter included.',
    look: { ...solid('#16201a', '#2b3a2c'), fontUI: 'Manrope', fontDisplay: 'Fraunces', accent: '#b8e0a8', columns: 4, rows: 3, cardOpacity: 0.25, radius: 22, dim: 0 },
    widgets: [W('clock', '2x1', { cfg: { style: 'minimal' } }), W('pomodoro', '1x2'), W('habit', '1x1', { cfg: { label: 'Cups of tea', icon: 'glass', goal: 3 } }), W('tasks', '2x1'), W('notes', '1x2'), W('lyricwall', '2x1', { cfg: { style: 'card' } }), W('spark', '1x1')],
  },
  {
    slug: 'moonlight', name: 'Moonlight', vibe: 'Chill',
    desc: 'Midnight blue, a ghost on patrol and just the essentials.',
    look: { ...solid('#070b1c', '#141c3d'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'DM Serif Display', accent: '#dbe4ff', dim: 0, ...pet('ghost', 'boo', { name: 'Luna', height: 100 }) },
    widgets: [F('clock', '2x1', [0.06, 0.62, 0.4, 0.24], { cfg: { style: 'minimal', weather: true } }), F('lyricwall', '2x1', [0.62, 0.68, 0.33, 0.14], { cfg: { style: 'line' } })],
  },

  // ---------------- Minimal ----------------
  {
    slug: 'just-time', name: 'Just Time', vibe: 'Minimal',
    desc: 'Nothing but a huge, thin clock on black.',
    look: { ...solid('#000000', '#08080a'), ...free, ...bare, fontUI: 'Geist', fontDisplay: 'Geist', accent: '#ffffff', dim: 0 },
    widgets: [F('clock', '2x2', [0.12, 0.25, 0.76, 0.46], { cfg: { style: 'minimal', align: 'center', weather: false } })],
  },
  {
    slug: 'monochrome-serif', name: 'Monochrome Serif', vibe: 'Minimal',
    desc: 'Black and white, a classic serif clock and a scratchpad. Very editorial.',
    look: { ...solid('#0e0e0e', '#161616'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'DM Serif Display', accent: '#f4f1ea', dim: 0 },
    widgets: [F('clock', '2x2', [0.06, 0.16, 0.46, 0.6], { cfg: { style: 'classic', caption: 'Less, but better.' } }), F('notes', '1x2', [0.62, 0.18, 0.3, 0.56], { border: true })],
  },
  {
    slug: 'mono', name: 'Mono', vibe: 'Minimal',
    desc: 'Everything in Geist Mono, no cards, no color. Clock, timer, list.',
    look: { ...solid('#0a0a0a', '#121212'), ...bare, fontUI: 'Geist Mono', fontDisplay: 'Geist Mono', accent: '#e6e6e6', columns: 4, rows: 3, gap: 22, dim: 0 },
    widgets: [W('clock', '2x2', { cfg: { style: 'minimal', h24: true } }), W('pomodoro', '1x2'), W('tasks', '1x2'), W('lyricwall', '2x1', { cfg: { style: 'line' } }), W('stats', '2x1')],
  },
  {
    slug: 'one-thing', name: 'One Thing', vibe: 'Minimal',
    desc: 'A single list in the middle of the screen. Do the first item.',
    look: { ...wp('orbs'), ...free, fontUI: 'Outfit', fontDisplay: 'Outfit', accent: '#ffb48f', cardStyle: 'glass', cardBorder: false, radius: 28, dim: 0.15 },
    widgets: [F('clock', '1x1', [0.43, 0.08, 0.14, 0.12], { cfg: { style: 'minimal', align: 'center', weather: false }, style: 'clear' }), F('tasks', '2x2', [0.31, 0.26, 0.38, 0.5], { cfg: { title: 'One thing today' } })],
  },
  {
    slug: 'breathing-room', name: 'Breathing Room', vibe: 'Minimal',
    desc: 'Slow blue light and a clock. Room to think.',
    look: { ...wp('orbs'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Inter', accent: '#9fb4ff', dim: 0 },
    widgets: [F('clock', '2x2', [0.2, 0.28, 0.6, 0.36], { cfg: { style: 'minimal', align: 'center', caption: '' } })],
  },
  {
    slug: 'swiss', name: 'Swiss', vibe: 'Minimal',
    desc: 'A strict six-column grid, hairline borders and one red.',
    look: { ...solid('#0b0b0b', '#111111'), fontUI: 'Archivo', fontDisplay: 'Archivo', accent: '#ff3b30', columns: 6, rows: 4, gap: 8, radius: 4, cardStyle: 'clear', cardBorder: true, dim: 0 },
    widgets: [W('clock', '2x2', { cfg: { style: 'stacked', h24: true } }), W('countdown', '2x1'), W('stats', '2x1'), W('worldclock', '1x2'), W('tasks', '1x2'), W('pomodoro', '2x2'), W('lyricwall', '2x1', { cfg: { style: 'line' } }), W('spark', '1x1'), W('habit', '1x1'), W('notes', '2x2')],
  },
  {
    slug: 'corner-clock', name: 'Corner Clock', vibe: 'Minimal',
    desc: 'The city at night, with the time and the song tucked into the corners.',
    look: { ...wp('city'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Geist', accent: '#ffd7a8', dim: 0.35 },
    widgets: [F('clock', '1x1', [0.78, 0.74, 0.19, 0.18], { cfg: { style: 'minimal', align: 'left', weather: false } }), F('lyricwall', '2x1', [0.03, 0.78, 0.4, 0.12], { cfg: { style: 'line' } })],
  },
  {
    slug: 'dot-grid', name: 'Dot Grid', vibe: 'Minimal',
    desc: 'Glowing dot type over a moving grid. Acid yellow accent.',
    look: { ...wp('grid'), ...free, ...bare, fontUI: 'Space Mono', fontDisplay: 'Doto', accent: '#e9ff70', dim: 0.2 },
    widgets: [F('clock', '2x2', [0.06, 0.14, 0.44, 0.66], { cfg: { style: 'stacked', weather: false } }), F('pomodoro', '1x2', [0.66, 0.16, 0.22, 0.58])],
  },

  // ---------------- Focus ----------------
  {
    slug: 'pomodoro-only', name: 'Pomodoro Only', vibe: 'Focus',
    desc: 'A big timer, your list beside it, and nothing to fiddle with.',
    look: { ...wp('orbs'), ...free, fontUI: 'Outfit', fontDisplay: 'Outfit', accent: '#ff8f6b', cardStyle: 'glass', cardBorder: false, radius: 30, dim: 0.1 },
    widgets: [F('pomodoro', '2x2', [0.14, 0.18, 0.38, 0.62]), F('tasks', '1x2', [0.56, 0.18, 0.28, 0.62])],
  },
  {
    slug: 'exam-countdown', name: 'Exam Countdown', vibe: 'Focus',
    desc: 'The days left, loud, in Bebas Neue. Timer and list to close the gap.',
    look: { ...solid('#121008', '#211b0c'), fontUI: 'Inter', fontDisplay: 'Bebas Neue', accent: '#ffd166', columns: 4, rows: 3, cardOpacity: 0.3, radius: 18, dim: 0 },
    widgets: [W('countdown', '2x1', { cfg: { label: 'Final exam' } }), W('pomodoro', '1x2'), W('tasks', '1x2', { cfg: { title: 'Study plan' } }), W('stats', '2x1'), W('clock', '2x1', { cfg: { style: 'minimal' } }), W('habit', '1x1', { cfg: { label: 'Practice sets', icon: 'book', goal: 4 } }), W('spark', '1x1')],
  },
  {
    slug: 'library', name: 'Library', vibe: 'Focus',
    desc: 'Dark wood, brass accents and a big page of notes.',
    look: { ...solid('#17120c', '#251c12'), fontUI: 'Manrope', fontDisplay: 'Playfair Display', accent: '#e0b872', columns: 5, rows: 3, cardStyle: 'solid', cardBorder: true, radius: 14, dim: 0 },
    widgets: [W('notes', '2x2', { cfg: { title: 'Reading notes' } }), W('clock', '1x1', { cfg: { style: 'classic', weather: false } }), W('pomodoro', '1x2'), W('tasks', '1x2'), W('habit', '1x1', { cfg: { label: 'Pages read', icon: 'book', goal: 30 } }), W('lyricwall', '2x1', { cfg: { style: 'line' } }), W('spark', '1x1'), W('countdown', '2x1', { cfg: { label: 'Paper due' } })],
  },
  {
    slug: 'lecture-day', name: 'Lecture Day', vibe: 'Focus',
    desc: 'Notes front and center, a countdown to the next class and your to-dos.',
    look: { ...wp('city'), fontUI: 'Inter', fontDisplay: 'Space Grotesk', accent: '#8fd3ff', columns: 4, rows: 3, cardOpacity: 0.4, dim: 0.3 },
    widgets: [W('notes', '2x2', { cfg: { title: 'Lecture notes' } }), W('clock', '2x1', { cfg: { style: 'minimal' } }), W('countdown', '1x1', { cfg: { label: 'Next class' } }), W('habit', '1x1', { cfg: { label: 'Coffee', goal: 2 } }), W('tasks', '2x1'), W('lyricwall', '2x1', { cfg: { style: 'card' } })],
  },
  {
    slug: 'night-owl', name: 'Night Owl', vibe: 'Focus',
    desc: 'Late-night city, a warm amber timer and a sleep tracker to keep you honest.',
    look: { ...wp('city'), fontUI: 'Manrope', fontDisplay: 'Manrope', accent: '#ffd28f', columns: 4, rows: 3, cardOpacity: 0.45, dim: 0.45, ...pet('ghost', 'peach', { name: 'Hoot', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x2', { cfg: { style: 'stacked' } }), W('pomodoro', '1x2'), W('tasks', '1x2'), W('habit', '1x1', { cfg: { label: 'Hours slept', icon: 'sleep', goal: 8 } }), W('lyricwall', '2x1', { cfg: { style: 'card' } }), W('spark', '1x1')],
  },
  {
    slug: 'flow-state', name: 'Flow State', vibe: 'Focus',
    desc: 'Timer on the left, lyrics on the right, cyan light in between.',
    look: { ...wp('orbs'), ...free, ...bare, fontUI: 'Outfit', fontDisplay: 'Unbounded', accent: '#7cf0ff', dim: 0.1 },
    widgets: [F('pomodoro', '2x2', [0.06, 0.18, 0.36, 0.6]), F('lyricwall', '2x2', [0.56, 0.24, 0.38, 0.48], { cfg: { style: 'bubbles' } })],
  },
  {
    slug: 'sprint-board', name: 'Sprint Board', vibe: 'Focus',
    desc: 'A big task list with a timer, stats and a deadline. Twelve cells, zero waste.',
    look: { ...solid('#0d1117', '#161b22'), fontUI: 'Space Grotesk', fontDisplay: 'Space Grotesk', accent: '#58a6ff', columns: 4, rows: 3, gap: 10, radius: 14, cardStyle: 'solid', cardBorder: true, dim: 0 },
    widgets: [W('tasks', '2x2', { cfg: { title: 'This sprint' } }), W('pomodoro', '1x2'), W('clock', '1x1', { cfg: { style: 'minimal', h24: true, weather: false } }), W('habit', '1x1', { cfg: { label: 'Commits', icon: 'book', goal: 5 } }), W('stats', '2x1'), W('countdown', '2x1', { cfg: { label: 'Sprint ends' } })],
  },
  {
    slug: 'agent-watch', name: 'Agent Watch', vibe: 'Focus',
    desc: 'For when Claude is working: activity front and center, a timer and your music.',
    look: { ...solid('#14100d', '#221a14'), fontUI: 'Space Grotesk', fontDisplay: 'Space Grotesk', accent: '#e8956b', columns: 4, rows: 3, cardOpacity: 0.3, radius: 20, dim: 0, ...pet('cat', 'cream', { name: 'Biscuit', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('activity', '2x2'), W('clock', '2x1', { cfg: { style: 'minimal', weather: false } }), W('pomodoro', '1x1'), W('tasks', '1x1'), W('lyricwall', '2x1', { cfg: { style: 'card' } }), W('notes', '2x1', { cfg: { title: 'Prompts to try' } })],
  },
  {
    slug: 'build-station', name: 'Build Station', vibe: 'Focus',
    desc: 'Watch long builds and renders finish while you knock out the list.',
    look: { ...wp('grid'), fontUI: 'JetBrains Mono', fontDisplay: 'JetBrains Mono', accent: '#7ee787', columns: 5, rows: 3, gap: 10, radius: 10, cardOpacity: 0.55, dim: 0.35 },
    widgets: [W('activity', '1x2'), W('tasks', '2x2', { cfg: { title: 'Backlog' } }), W('clock', '2x1', { cfg: { style: 'minimal', h24: true, weather: false } }), W('pomodoro', '1x1'), W('stats', '2x1'), W('notes', '1x1', { cfg: { title: 'Scratch' } }), W('spark', '1x1'), W('lyricwall', '2x1', { cfg: { style: 'line' } })],
  },

  // ---------------- Music ----------------
  {
    slug: 'karaoke-night', name: 'Karaoke Night', vibe: 'Music',
    desc: 'Giant chat-bubble lyrics over a pixel sunset. Sing along.',
    look: { ...wp('sunset'), ...free, ...bare, fontUI: 'Syne', fontDisplay: 'Unbounded', accent: '#ff7ab6', dim: 0.15 },
    widgets: [F('lyricwall', '2x2', [0.2, 0.14, 0.6, 0.68], { cfg: { style: 'bubbles', showNext: true } }), F('clock', '1x1', [0.82, 0.05, 0.15, 0.12], { cfg: { style: 'minimal', weather: false } })],
  },
  {
    slug: 'vinyl-lounge', name: 'Vinyl Lounge', vibe: 'Music',
    desc: 'Warm leather tones, a player card and a shiba nodding along.',
    look: { ...solid('#1a0f0a', '#3a1d12'), ...free, fontUI: 'Manrope', fontDisplay: 'DM Serif Display', accent: '#ffb070', cardStyle: 'glass', cardBorder: false, radius: 24, dim: 0, ...pet('dog', 'shiba', { name: 'Kobe', height: 120 }) },
    widgets: [F('lyricwall', '2x1', [0.28, 0.3, 0.44, 0.22], { cfg: { style: 'player' } }), F('clock', '1x1', [0.05, 0.08, 0.2, 0.18], { cfg: { style: 'classic', weather: false }, style: 'clear' })],
  },
  {
    slug: 'concert-lights', name: 'Concert Lights', vibe: 'Music',
    desc: 'One huge lyric line across the bottom like a stage screen.',
    look: { ...wp('city'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Bebas Neue', accent: '#ffe066', dim: 0.3 },
    widgets: [F('lyricwall', '2x1', [0.05, 0.62, 0.9, 0.24], { cfg: { style: 'line', showNext: false } }), F('clock', '1x1', [0.8, 0.06, 0.16, 0.16], { cfg: { style: 'minimal', weather: false } })],
  },
  {
    slug: 'lyrics-only', name: 'Lyrics Only', vibe: 'Music',
    desc: 'Rain, and the words of whatever you’re playing. That’s it.',
    look: { ...wp('rain'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Instrument Serif', accent: '#dfe8ff', dim: 0.2 },
    widgets: [F('lyricwall', '2x2', [0.12, 0.26, 0.76, 0.46], { cfg: { style: 'line', showNext: true } })],
  },
  {
    slug: 'bedroom-pop', name: 'Bedroom Pop', vibe: 'Music',
    desc: 'Pink and purple, pixel type, a bunny bopping to the beat.',
    look: { ...solid('#2a1630', '#4a2148'), ...free, fontUI: 'Outfit', fontDisplay: 'Pixelify Sans', accent: '#ff9fe5', cardStyle: 'glass', cardBorder: false, radius: 26, dim: 0, ...pet('bunny', 'snow', { name: 'Mallow', height: 120 }) },
    widgets: [F('lyricwall', '2x2', [0.52, 0.12, 0.42, 0.56], { cfg: { style: 'bubbles' } }), F('clock', '2x1', [0.06, 0.12, 0.36, 0.22], { cfg: { style: 'minimal' }, style: 'clear' }), F('habit', '1x1', [0.06, 0.4, 0.18, 0.2], { cfg: { label: 'Water', goal: 6 } })],
  },
  {
    slug: 'synthwave', name: 'Synthwave', vibe: 'Music',
    desc: 'Neon grid, a Monoton clock and hot pink everything.',
    look: { ...wp('grid'), ...free, fontUI: 'Space Grotesk', fontDisplay: 'Monoton', accent: '#ff2fd6', cardStyle: 'clear', cardBorder: false, dim: 0.1 },
    widgets: [F('clock', '2x1', [0.08, 0.1, 0.5, 0.28], { cfg: { style: 'minimal', weather: false } }), F('lyricwall', '2x1', [0.56, 0.66, 0.38, 0.18], { cfg: { style: 'player' }, style: 'glass' })],
  },

  // ---------------- Retro ----------------
  {
    slug: 'game-boy', name: 'Game Boy', vibe: 'Retro',
    desc: 'Four shades of green, VT323 type and a pixel frog.',
    look: { ...solid('#0f380f', '#306230'), fontUI: 'VT323', fontDisplay: 'VT323', accent: '#9bbc0f', columns: 4, rows: 3, gap: 12, radius: 4, cardStyle: 'clear', cardBorder: true, dim: 0, ...pet('frog', 'leaf', { name: 'Pixel', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x2', { cfg: { style: 'stacked', weather: false } }), W('pomodoro', '1x2'), W('tasks', '1x2', { cfg: { title: 'Quests' } }), W('habit', '1x1', { cfg: { label: 'Potions', icon: 'pill', goal: 3 } }), W('spark', '1x1'), W('lyricwall', '2x1', { cfg: { style: 'line' } })],
  },
  {
    slug: 'arcade', name: 'Arcade', vibe: 'Retro',
    desc: 'Cyan on a scrolling grid, Silkscreen type, high scores optional.',
    look: { ...wp('grid'), fontUI: 'Silkscreen', fontDisplay: 'Silkscreen', accent: '#00e5ff', columns: 5, rows: 3, gap: 10, radius: 6, cardOpacity: 0.5, dim: 0.25 },
    widgets: [W('clock', '2x1', { cfg: { style: 'minimal', weather: false } }), W('pomodoro', '1x2'), W('stats', '2x1'), W('tasks', '2x1', { cfg: { title: 'Level goals' } }), W('companion', '1x1', { cfg: { species: 'ghost', coat: 'mint', name: 'Blinky' } }), W('habit', '1x1', { cfg: { label: 'Coins', goal: 10 } }), W('lyricwall', '2x1', { cfg: { style: 'player' } }), W('spark', '1x1'), W('countdown', '2x1', { cfg: { label: 'Boss fight' } })],
  },
  {
    slug: 'pixel-cafe', name: 'Pixel Café', vibe: 'Retro',
    desc: 'The cozy pixel room with glass cards and a gray cat out front.',
    look: { ...wp('room'), fontUI: 'Pixelify Sans', fontDisplay: 'Pixelify Sans', accent: '#ffcf8f', columns: 4, rows: 3, cardOpacity: 0.35, radius: 14, dim: 0.15, ...pet('cat', 'gray', { name: 'Latte', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x1', { cfg: { style: 'minimal' } }), W('lyricwall', '2x1', { cfg: { style: 'player' } }), W('tasks', '1x2'), W('pomodoro', '1x2'), W('habit', '1x1', { cfg: { label: 'Coffee', goal: 3 } }), W('spark', '1x1'), W('notes', '2x1', { cfg: { title: 'Menu' } })],
  },
  {
    slug: 'dos-prompt', name: 'DOS Prompt', vibe: 'Retro',
    desc: 'C:\\> blue screen nostalgia with yellow text and solid boxes.',
    look: { ...solid('#0000a8', '#000080'), fontUI: 'VT323', fontDisplay: 'VT323', accent: '#ffff55', columns: 4, rows: 3, gap: 8, radius: 0, cardStyle: 'solid', cardBorder: true, dim: 0 },
    widgets: [W('clock', '2x1', { cfg: { style: 'minimal', h24: true, weather: false } }), W('tasks', '2x2', { cfg: { title: 'TODO.TXT' } }), W('pomodoro', '1x1'), W('stats', '1x1'), W('notes', '2x1', { cfg: { title: 'README' } }), W('lyricwall', '2x1', { cfg: { style: 'line' } })],
  },
  {
    slug: 'y2k', name: 'Y2K', vibe: 'Retro',
    desc: 'Chrome-blue gradients, Orbitron and that early-internet optimism.',
    look: { ...solid('#0a1a3a', '#2a5aa0'), fontUI: 'Outfit', fontDisplay: 'Orbitron', accent: '#7df9ff', columns: 4, rows: 3, cardOpacity: 0.25, radius: 30, dim: 0, ...pet('bunny', 'smoke', { name: 'Bit', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x2', { cfg: { style: 'stacked' } }), W('lyricwall', '2x1', { cfg: { style: 'bubbles' } }), W('worldclock', '1x2'), W('spark', '1x1'), W('habit', '1x1'), W('countdown', '1x1', { cfg: { label: 'New Year' } }), W('tasks', '1x1')],
  },
  {
    slug: 'eight-bit-sunset', name: '8-bit Sunset', vibe: 'Retro',
    desc: 'Pixel sun, Silkscreen clock and a duck waddling along the shore.',
    look: { ...wp('sunset'), ...free, ...bare, fontUI: 'Silkscreen', fontDisplay: 'Silkscreen', accent: '#ffd36e', dim: 0, ...pet('duck', 'cloud', { name: 'Quackers', height: 100, floor: 0.95 }) },
    widgets: [F('clock', '2x1', [0.05, 0.07, 0.38, 0.2], { cfg: { style: 'minimal', weather: false } }), F('pomodoro', '1x1', [0.8, 0.07, 0.16, 0.24], { style: 'glass' })],
  },

  // ---------------- Cozy ----------------
  {
    slug: 'fireplace', name: 'Fireplace', vibe: 'Cozy',
    desc: 'Ember reds, a classic clock and a sleepy chocolate pup by the fire.',
    look: { ...solid('#1a0a05', '#3d1408'), fontUI: 'Manrope', fontDisplay: 'Fraunces', accent: '#ff8a3d', columns: 4, rows: 3, cardOpacity: 0.25, radius: 22, dim: 0, ...pet('dog', 'choco', { name: 'Cocoa', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x2', { cfg: { style: 'classic', caption: 'Stay warm.' } }), W('lyricwall', '2x1', { cfg: { style: 'card' } }), W('tasks', '1x1'), W('habit', '1x1', { cfg: { label: 'Cocoa', goal: 2 } }), W('pomodoro', '2x1'), W('countdown', '2x1', { cfg: { label: 'Holidays' } })],
  },
  {
    slug: 'cabin', name: 'Cabin', vibe: 'Cozy',
    desc: 'The pixel room, handwritten Caveat type and a full desk of widgets.',
    look: { ...wp('room'), fontUI: 'Manrope', fontDisplay: 'Caveat', accent: '#ffcf8f', columns: 5, rows: 3, cardOpacity: 0.4, radius: 20, dim: 0.2 },
    widgets: [W('clock', '2x2', { cfg: { style: 'classic' } }), W('notes', '1x2', { cfg: { title: 'Cabin notes' } }), W('pomodoro', '1x2'), W('tasks', '1x2'), W('lyricwall', '2x1'), W('companion', '1x1', { cfg: { species: 'cat', coat: 'ginger', name: 'Maple' } }), W('habit', '1x1', { cfg: { label: 'Walks', icon: 'walk', goal: 2 } }), W('spark', '1x1')],
  },
  {
    slug: 'rainy-library', name: 'Rainy Library', vibe: 'Cozy',
    desc: 'Rain outside, solid paper-like cards inside. Long reading sessions.',
    look: { ...wp('rain'), fontUI: 'Manrope', fontDisplay: 'Playfair Display', accent: '#e7c9a0', columns: 4, rows: 3, cardStyle: 'solid', cardBorder: false, cardShadow: true, radius: 16, dim: 0.2 },
    widgets: [W('notes', '2x2', { cfg: { title: 'Chapter notes' } }), W('clock', '1x1', { cfg: { style: 'classic', weather: true } }), W('pomodoro', '1x2'), W('habit', '1x1', { cfg: { label: 'Chapters', icon: 'book', goal: 3 } }), W('lyricwall', '2x1', { cfg: { style: 'line' } }), W('tasks', '2x1')],
  },
  {
    slug: 'blanket-fort', name: 'Blanket Fort', vibe: 'Cozy',
    desc: 'Dusky plum, scribbly Caveat and a mocha bunny keeping you company.',
    look: { ...solid('#1d1a2e', '#2f2340'), ...free, fontUI: 'Outfit', fontDisplay: 'Caveat', accent: '#ffc7a6', cardStyle: 'glass', cardBorder: false, radius: 28, dim: 0, ...pet('bunny', 'mocha', { name: 'Pudding', height: 120 }) },
    widgets: [F('clock', '2x1', [0.06, 0.1, 0.38, 0.24], { cfg: { style: 'minimal', caption: '' }, style: 'clear' }), F('lyricwall', '2x1', [0.58, 0.1, 0.36, 0.18], { cfg: { style: 'player' } }), F('habit', '1x1', [0.58, 0.32, 0.17, 0.22], { cfg: { label: 'Water', goal: 6 } }), F('tasks', '1x1', [0.77, 0.32, 0.17, 0.22])],
  },
  {
    slug: 'snow-day', name: 'Snow Day', vibe: 'Cozy',
    desc: 'Icy blues, a snow-white bunny and a countdown to winter break.',
    look: { ...solid('#0e1624', '#24324a'), fontUI: 'Inter', fontDisplay: 'DM Serif Display', accent: '#dfefff', columns: 4, rows: 3, cardOpacity: 0.2, radius: 24, dim: 0, ...pet('bunny', 'snow', { name: 'Flurry', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('countdown', '2x1', { cfg: { label: 'Winter break' } }), W('clock', '2x1', { cfg: { style: 'minimal' } }), W('lyricwall', '2x1'), W('habit', '1x1', { cfg: { label: 'Hot drinks', goal: 3 } }), W('spark', '1x1'), W('tasks', '2x1'), W('pomodoro', '2x1')],
  },
  {
    slug: 'autumn-desk', name: 'Autumn Desk', vibe: 'Cozy',
    desc: 'Pumpkin orange, Fraunces and a reading tracker for sweater weather.',
    look: { ...solid('#1f140a', '#3a2410'), fontUI: 'Manrope', fontDisplay: 'Fraunces', accent: '#ff9b3d', columns: 4, rows: 3, cardOpacity: 0.25, radius: 20, dim: 0 },
    widgets: [W('clock', '2x1', { cfg: { style: 'classic' } }), W('pomodoro', '1x2'), W('habit', '1x1', { cfg: { label: 'Pages read', icon: 'book', goal: 20 } }), W('tasks', '2x1'), W('notes', '1x2'), W('lyricwall', '2x1', { cfg: { style: 'card' } }), W('spark', '1x1')],
  },

  // ---------------- Aesthetic ----------------
  {
    slug: 'peach', name: 'Peach', vibe: 'Aesthetic',
    desc: 'Soft peach on rose-brown, no cards at all, lyrics as bubbles.',
    look: { ...solid('#2b1a1f', '#4a2a30'), ...free, ...bare, fontUI: 'Syne', fontDisplay: 'Syne', accent: '#ffb48f', dim: 0 },
    widgets: [F('clock', '2x2', [0.06, 0.16, 0.42, 0.5], { cfg: { style: 'stacked' } }), F('lyricwall', '2x2', [0.56, 0.2, 0.38, 0.5], { cfg: { style: 'bubbles' } })],
  },
  {
    slug: 'lavender-haze', name: 'Lavender Haze', vibe: 'Aesthetic',
    desc: 'Purple light, a serif clock and a lilac ghost drifting past.',
    look: { ...wp('orbs'), ...free, ...bare, fontUI: 'Inter', fontDisplay: 'Instrument Serif', accent: '#c9a7ff', dim: 0, ...pet('ghost', 'lilac', { name: 'Haze', height: 110 }) },
    widgets: [F('clock', '2x2', [0.22, 0.14, 0.56, 0.38], { cfg: { style: 'minimal', align: 'center' } }), F('lyricwall', '2x1', [0.2, 0.54, 0.6, 0.12], { cfg: { style: 'line' } })],
  },
  {
    slug: 'mint', name: 'Mint', vibe: 'Aesthetic',
    desc: 'Fresh green glass with extra-round corners.',
    look: { ...solid('#0d1f1a', '#123a30'), fontUI: 'Outfit', fontDisplay: 'Outfit', accent: '#8ff0c4', columns: 4, rows: 3, cardOpacity: 0.2, radius: 32, gap: 16, dim: 0 },
    widgets: [W('clock', '2x2', { cfg: { style: 'minimal' } }), W('pomodoro', '1x2'), W('lyricwall', '1x2', { cfg: { style: 'player' } }), W('habit', '1x1', { cfg: { label: 'Water', goal: 8 } }), W('companion', '1x1', { cfg: { species: 'frog', coat: 'pond', name: 'Basil' } }), W('tasks', '2x1')],
  },
  {
    slug: 'sakura', name: 'Sakura', vibe: 'Aesthetic',
    desc: 'Cherry blossom pinks, DM Serif and a cream cat.',
    look: { ...solid('#2a121c', '#4a1f33'), ...free, fontUI: 'Manrope', fontDisplay: 'DM Serif Display', accent: '#ffb7d0', cardStyle: 'glass', cardBorder: false, radius: 26, dim: 0, ...pet('cat', 'cream', { name: 'Hana', height: 115 }) },
    widgets: [F('clock', '2x1', [0.06, 0.1, 0.4, 0.26], { cfg: { style: 'classic' }, style: 'clear' }), F('spark', '1x1', [0.06, 0.42, 0.2, 0.2]), F('lyricwall', '2x1', [0.56, 0.1, 0.38, 0.18], { cfg: { style: 'card' } }), F('tasks', '1x2', [0.7, 0.32, 0.24, 0.36])],
  },
  {
    slug: 'magazine', name: 'Magazine', vibe: 'Aesthetic',
    desc: 'Big Bebas numerals, Instrument Serif text and a red-orange kicker.',
    look: { ...solid('#111111', '#161616'), fontUI: 'Instrument Serif', fontDisplay: 'Bebas Neue', accent: '#ff4d2e', columns: 5, rows: 3, gap: 6, radius: 2, cardStyle: 'clear', cardBorder: true, dim: 0 },
    widgets: [W('clock', '2x2', { cfg: { style: 'stacked' } }), W('spark', '2x1'), W('worldclock', '1x2'), W('countdown', '2x1', { cfg: { label: 'Deadline' } }), W('notes', '1x1', { cfg: { title: 'Ideas' } }), W('lyricwall', '2x1', { cfg: { style: 'line' } }), W('stats', '2x1')],
  },
  {
    slug: 'golden-hour', name: 'Golden Hour', vibe: 'Aesthetic',
    desc: 'The pixel sunset in warm gold glass, with everything you need in a row.',
    look: { ...wp('sunset'), fontUI: 'Outfit', fontDisplay: 'Fraunces', accent: '#ffc46b', columns: 5, rows: 3, cardOpacity: 0.22, radius: 24, dim: 0.1 },
    widgets: [W('clock', '2x1', { cfg: { style: 'classic' } }), W('lyricwall', '2x1', { cfg: { style: 'player' } }), W('pomodoro', '1x1'), W('tasks', '2x1'), W('habit', '1x1'), W('spark', '1x1'), W('countdown', '1x1'), W('stats', '2x1'), W('notes', '2x1', { cfg: { title: 'Today' } }), W('companion', '1x1', { cfg: { species: 'cat', coat: 'ginger', name: 'Honey' } })],
  },

  // ---------------- Busy ----------------
  {
    slug: 'mission-control', name: 'Mission Control', vibe: 'Busy',
    desc: 'Every widget, a six-by-four grid, nothing hidden. For maximalists.',
    look: { ...wp('city'), fontUI: 'Space Grotesk', fontDisplay: 'JetBrains Mono', accent: '#8fd3ff', columns: 6, rows: 4, gap: 8, radius: 12, cardOpacity: 0.5, dim: 0.35 },
    widgets: [W('clock', '2x2'), W('pomodoro', '1x2'), W('lyricwall', '2x1'), W('activity', '1x2'), W('tasks', '1x2'), W('worldclock', '1x2'), W('stats', '2x1'), W('countdown', '2x1'), W('notes', '1x2'), W('habit', '1x1'), W('habit', '1x1', { cfg: { label: 'Workouts', icon: 'gym', goal: 1 } }), W('spark', '1x1'), W('companion', '1x1')],
  },
  {
    slug: 'dense-dashboard', name: 'Dense Dashboard', vibe: 'Busy',
    desc: 'Fifteen cells, fifteen things to look at. Glass on deep navy.',
    look: { ...solid('#0a0f1f', '#121a33'), fontUI: 'Inter', fontDisplay: 'Inter', accent: '#7aa2ff', columns: 5, rows: 3, gap: 8, radius: 14, cardOpacity: 0.3, dim: 0 },
    widgets: [W('clock', '2x1', { cfg: { style: 'minimal' } }), W('pomodoro', '1x1'), W('lyricwall', '2x1'), W('tasks', '1x2'), W('habit', '1x1'), W('habit', '1x1', { cfg: { label: 'Steps (k)', icon: 'walk', goal: 8 } }), W('spark', '1x1'), W('stats', '2x1'), W('countdown', '1x1'), W('worldclock', '1x1'), W('companion', '1x1', { cfg: { species: 'dog', coat: 'golden', name: 'Sunny' } })],
  },
  {
    slug: 'newsroom', name: 'Newsroom', vibe: 'Busy',
    desc: 'Three time-zone columns, a big clock and a deadline. Very on-air.',
    look: { ...solid('#0c0c0e', '#17171c'), fontUI: 'Archivo', fontDisplay: 'Archivo', accent: '#ff5f5f', columns: 6, rows: 3, gap: 8, radius: 8, cardStyle: 'solid', cardBorder: true, dim: 0 },
    widgets: [
      W('clock', '2x2', { cfg: { style: 'classic', h24: true } }),
      W('worldclock', '1x2', { cfg: { zones: [{ label: 'New York', tz: 'America/New_York' }, { label: 'Chicago', tz: 'America/Chicago' }, { label: 'Denver', tz: 'America/Denver' }, { label: 'Los Angeles', tz: 'America/Los_Angeles' }] } }),
      W('worldclock', '1x2', { cfg: { zones: [{ label: 'London', tz: 'Europe/London' }, { label: 'Paris', tz: 'Europe/Paris' }, { label: 'Berlin', tz: 'Europe/Berlin' }, { label: 'Dubai', tz: 'Asia/Dubai' }] } }),
      W('worldclock', '1x2', { cfg: { zones: [{ label: 'Mumbai', tz: 'Asia/Kolkata' }, { label: 'Singapore', tz: 'Asia/Singapore' }, { label: 'Tokyo', tz: 'Asia/Tokyo' }, { label: 'Sydney', tz: 'Australia/Sydney' }] } }),
      W('countdown', '1x1', { cfg: { label: 'On air' } }), W('spark', '1x1'), W('tasks', '2x1', { cfg: { title: 'Rundown' } }), W('notes', '2x1', { cfg: { title: 'Wire' } }), W('stats', '2x1'),
    ],
  },
  {
    slug: 'everything-bagel', name: 'Everything Bagel', vibe: 'Busy',
    desc: 'Pets, timers, lyrics, habits. All of it, at once, on the orbs.',
    look: { ...wp('orbs'), fontUI: 'Outfit', fontDisplay: 'Unbounded', accent: '#ffb48f', columns: 5, rows: 4, gap: 10, radius: 20, cardOpacity: 0.3, dim: 0.1, ...pet('dog', 'snow', { name: 'Bagel', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('clock', '2x2'), W('lyricwall', '2x1', { cfg: { style: 'bubbles' } }), W('pomodoro', '1x2'), W('companion', '1x1', { cfg: { species: 'frog', coat: 'berry', name: 'Jam' } }), W('tasks', '1x2'), W('habit', '1x1'), W('spark', '1x1'), W('stats', '2x1'), W('countdown', '2x1'), W('notes', '1x1'), W('habit', '1x1', { cfg: { label: 'Stretch', icon: 'gym', goal: 3 } }), W('worldclock', '1x1')],
  },
  {
    slug: 'command-deck', name: 'Command Deck', vibe: 'Busy',
    desc: 'Free-floating panels with hairline borders, like a cockpit HUD.',
    look: { ...wp('grid'), ...free, fontUI: 'Space Mono', fontDisplay: 'Orbitron', accent: '#5cf2ff', cardStyle: 'glass', cardBorder: true, radius: 6, cardOpacity: 0.3, dim: 0.3 },
    widgets: [
      F('clock', '2x1', [0.03, 0.06, 0.3, 0.2], { cfg: { style: 'minimal', h24: true, weather: false } }),
      F('activity', '1x2', [0.03, 0.29, 0.22, 0.56]),
      F('pomodoro', '1x2', [0.27, 0.29, 0.18, 0.56]),
      F('lyricwall', '2x1', [0.47, 0.06, 0.3, 0.2], { cfg: { style: 'player' } }),
      F('tasks', '1x2', [0.47, 0.29, 0.22, 0.56]),
      F('stats', '2x1', [0.79, 0.06, 0.18, 0.2]),
      F('worldclock', '1x2', [0.71, 0.29, 0.26, 0.56]),
    ],
  },
  {
    slug: 'pet-party', name: 'Pet Party', vibe: 'Busy',
    desc: 'Three companions, a dog on the floor and enough widgets to keep them busy.',
    look: { ...wp('room'), fontUI: 'Pixelify Sans', fontDisplay: 'Pixelify Sans', accent: '#ffcf8f', columns: 5, rows: 3, cardOpacity: 0.35, radius: 16, dim: 0.2, ...pet('dog', 'golden', { name: 'Goldie', height: 76, floor: 0.995, layer: 'front' }) },
    widgets: [W('companion', '1x1', { cfg: { species: 'cat', coat: 'ginger', name: 'Mochi' } }), W('companion', '1x1', { cfg: { species: 'bunny', coat: 'night', name: 'Inky' } }), W('companion', '1x1', { cfg: { species: 'duck', coat: 'sunny', name: 'Pancake' } }), W('clock', '2x1', { cfg: { style: 'minimal' } }), W('pomodoro', '1x2'), W('tasks', '2x2'), W('lyricwall', '2x1', { cfg: { style: 'player' } }), W('habit', '1x1', { cfg: { label: 'Treats', goal: 3 } }), W('spark', '1x1')],
  },
]
