export const uid = () => Math.random().toString(36).slice(2, 9)

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// Local calendar day, never UTC
export const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const addDays = (d, n) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const hexToRgb = (hex) => {
  const h = hex.replace('#', '')
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

export const mmss = (sec) => {
  sec = Math.max(0, Math.ceil(sec))
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export const fmtMinutes = (min) => {
  min = Math.round(min)
  if (min < 60) return `${min}m`
  const h = Math.floor(min / 60)
  const m = min % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

export const isTyping = (el) =>
  el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)

// Safe storage: localStorage can throw in private windows or sandboxes
export const safeStorage = {
  getItem: (k) => {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  setItem: (k, v) => {
    try {
      localStorage.setItem(k, v)
    } catch {}
  },
  removeItem: (k) => {
    try {
      localStorage.removeItem(k)
    } catch {}
  },
}

export const ACCENTS = [
  { name: 'Peach', hex: '#ffb48f' },
  { name: 'Lilac', hex: '#c9b8ff' },
  { name: 'Mint', hex: '#8ff0c4' },
  { name: 'Sky', hex: '#8fd3ff' },
  { name: 'Rose', hex: '#ff9fbd' },
  { name: 'Butter', hex: '#ffe08a' },
  { name: 'Ice', hex: '#e8eef7' },
]
