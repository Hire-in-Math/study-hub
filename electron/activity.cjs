// Activity: things running elsewhere on this computer, shown in the hub's Activity widget and idle screen.
//   - Claude Code reports through its hooks (an http hook posts to /claude)
//   - any script can post to /activity:  curl -d '{"name":"Render","state":"done"}' http://127.0.0.1:47823/activity
//   - watched apps: a process name the hub looks for, marked done when it exits
// The server only listens on 127.0.0.1 and refuses requests that come from a web page.
const http = require('http')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { execFile } = require('child_process')

const PORT = 47823
const HOOK_URL = `http://127.0.0.1:${PORT}/claude`
const STATES = ['running', 'waiting', 'done', 'error']
const MAX_ITEMS = 40

let items = []
let onChange = () => {}
let onFinish = () => {}
let serverState = 'starting'

const now = () => Date.now()
const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1) + '…' : t
}
const emit = () => onChange(list())
const list = () => [...items].sort((a, b) => b.updatedAt - a.updatedAt)

function upsert(id, patch) {
  const prev = items.find((x) => x.id === id)
  const t = now()
  let next
  if (prev) {
    next = { ...prev, ...patch, updatedAt: t }
    if (patch.state === 'running' && prev.state !== 'running') { next.startedAt = t; next.endedAt = null }
    if ((patch.state === 'done' || patch.state === 'error') && prev.state !== patch.state) next.endedAt = t
    items = items.map((x) => (x.id === id ? next : x))
  } else {
    next = { id, name: 'Task', detail: '', source: 'api', startedAt: t, endedAt: null, ...patch, updatedAt: t }
    if (next.state === 'done' || next.state === 'error') next.endedAt = t
    items = [next, ...items]
  }
  if (items.length > MAX_ITEMS) {
    // drop the oldest finished ones first
    const keep = list()
    items = keep.filter((x, i) => i < MAX_ITEMS || x.state === 'running' || x.state === 'waiting').slice(0, MAX_ITEMS)
  }
  if (patch.state && prev?.state !== patch.state && patch.state !== 'running') onFinish(next)
  emit()
  return next
}
function remove(id) { items = items.filter((x) => x.id !== id); emit() }
function clearFinished() { items = items.filter((x) => x.state === 'running' || x.state === 'waiting'); emit() }

// ---------- Claude Code hooks ----------
const project = (cwd) => (cwd ? path.basename(cwd) : '')
function claudeEvent(e) {
  const sid = String(e.session_id || 'claude').slice(0, 64)
  const id = 'claude:' + sid
  const where = project(e.cwd)
  const base = { name: 'Claude Code', source: 'claude', project: where }
  switch (e.hook_event_name) {
    case 'UserPromptSubmit':
      return upsert(id, { ...base, state: 'running', detail: clip(e.prompt, 90) })
    case 'Notification':
      // permission prompts and "waiting for your input" both mean: come back
      return upsert(id, { ...base, state: 'waiting', detail: clip(e.message || 'Claude needs your input', 90) })
    case 'Stop':
      return upsert(id, { ...base, state: 'done', detail: clip((e.last_assistant_message || 'Finished').split('\n').find((l) => l.trim()) || 'Finished', 110) })
    case 'StopFailure':
      return upsert(id, { ...base, state: 'error', detail: clip(e.error_details || e.error || 'Stopped with an error', 90) })
    case 'SessionEnd':
      return remove(id)
    default:
      return null
  }
}

// ---------- server ----------
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []
    req.on('data', (c) => {
      size += c.length
      if (size > 256 * 1024) { reject(new Error('too large')); req.destroy() } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}
const fromBrowser = (req) => !!(req.headers.origin || req.headers['sec-fetch-mode'] || req.headers['sec-fetch-site'])

function start() {
  const server = http.createServer(async (req, res) => {
    const reply = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(obj ? JSON.stringify(obj) : '') }
    if (fromBrowser(req)) return reply(403, { error: 'not allowed from a web page' })
    const url = new URL(req.url, 'http://127.0.0.1')
    try {
      if (req.method === 'GET' && url.pathname === '/ping') return reply(200, { app: 'study-hub', ok: true })
      if (req.method === 'GET' && url.pathname === '/activity') return reply(200, { items: list() })
      if (req.method !== 'POST') return reply(405, { error: 'POST only' })
      const raw = await readBody(req)
      let body = {}
      try { body = raw ? JSON.parse(raw) : {} } catch { return reply(400, { error: 'send JSON' }) }
      if (url.pathname === '/claude') { claudeEvent(body); return reply(200) }
      if (url.pathname === '/activity') {
        const name = clip(body.name || body.title, 60)
        if (!name) return reply(400, { error: 'name is required' })
        const state = STATES.includes(body.state) ? body.state : 'running'
        const id = 'api:' + clip(body.id || name, 60).toLowerCase()
        if (body.remove) { remove(id); return reply(200, { ok: true }) }
        const it = upsert(id, { name, state, detail: clip(body.detail || body.message, 110), source: 'api' })
        return reply(200, { ok: true, id: it.id })
      }
      return reply(404, { error: 'unknown path' })
    } catch (e) { return reply(500, { error: e.message }) }
  })
  server.on('error', (e) => { serverState = e.code === 'EADDRINUSE' ? 'port-busy' : 'error'; emit() })
  server.listen(PORT, '127.0.0.1', () => { serverState = 'on'; emit() })
  return server
}

// ---------- watched apps ----------
let watch = [] // [{ id, label, match }]
const seen = new Map() // watch id -> startedAt while running
let timer = null

function processNames() {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      execFile('tasklist', ['/fo', 'csv', '/nh'], { windowsHide: true, maxBuffer: 8 * 1024 * 1024, timeout: 5000 }, (err, out) => {
        if (err) return resolve(null)
        resolve(String(out).split(/\r?\n/).map((l) => (l.match(/^"([^"]+)"/) || [])[1]).filter(Boolean).map((n) => n.replace(/\.exe$/i, '').toLowerCase()))
      })
    } else {
      execFile('ps', ['-axo', 'comm='], { maxBuffer: 8 * 1024 * 1024, timeout: 5000 }, (err, out) => {
        if (err) return resolve(null)
        resolve(String(out).split('\n').map((l) => path.basename(l.trim())).filter(Boolean).map((n) => n.toLowerCase()))
      })
    }
  })
}
async function poll() {
  if (!watch.length) return
  const names = await processNames()
  if (!names) return
  for (const w of watch) {
    const m = String(w.match || '').toLowerCase().replace(/\.exe$/, '').trim()
    if (!m) continue
    const running = names.some((n) => n === m || n.startsWith(m))
    const id = 'watch:' + w.id
    if (running && !seen.has(w.id)) {
      seen.set(w.id, now())
      upsert(id, { name: w.label || w.match, state: 'running', detail: 'Running', source: 'watch' })
    } else if (!running && seen.has(w.id)) {
      const secs = Math.round((now() - seen.get(w.id)) / 1000)
      seen.delete(w.id)
      const took = secs < 60 ? `${secs}s` : secs < 3600 ? `${Math.round(secs / 60)} min` : `${Math.floor(secs / 3600)}h ${Math.round((secs % 3600) / 60)}m`
      upsert(id, { name: w.label || w.match, state: 'done', detail: `Finished after ${took}`, source: 'watch' })
    }
  }
}
function setWatch(next) {
  watch = (Array.isArray(next) ? next : []).filter((w) => w && w.id && w.match).slice(0, 20)
  const ids = new Set(watch.map((w) => w.id))
  for (const id of [...seen.keys()]) if (!ids.has(id)) { seen.delete(id); remove('watch:' + id) }
  clearInterval(timer)
  timer = watch.length ? setInterval(poll, 4000) : null
  poll()
}

// ---------- Claude Code settings (~/.claude/settings.json) ----------
const settingsFile = () => path.join(os.homedir(), '.claude', 'settings.json')
const HOOK_EVENTS = { UserPromptSubmit: 3, Notification: 3, Stop: 3, StopFailure: 3, SessionEnd: 1 }
const isOurs = (h) => h && h.type === 'http' && typeof h.url === 'string' && h.url.includes(`127.0.0.1:${PORT}`)

function readSettings() {
  const f = settingsFile()
  if (!fs.existsSync(f)) return { data: {}, exists: false }
  const raw = fs.readFileSync(f, 'utf8')
  if (!raw.trim()) return { data: {}, exists: true }
  return { data: JSON.parse(raw), exists: true, raw }
}
function claudeStatus() {
  try {
    const { data } = readSettings()
    const hooks = data.hooks || {}
    const on = Object.keys(HOOK_EVENTS).every((ev) => (hooks[ev] || []).some((g) => (g.hooks || []).some(isOurs)))
    return { connected: on, file: settingsFile(), server: serverState }
  } catch (e) { return { connected: false, error: 'Could not read ' + settingsFile() + ': ' + e.message, file: settingsFile(), server: serverState } }
}
function stripOurs(hooks) {
  const out = {}
  for (const [ev, groups] of Object.entries(hooks || {})) {
    const kept = (groups || []).map((g) => ({ ...g, hooks: (g.hooks || []).filter((h) => !isOurs(h)) })).filter((g) => g.hooks.length)
    if (kept.length) out[ev] = kept
  }
  return out
}
function claudeConnect(on) {
  let cur
  try { cur = readSettings() } catch (e) { return { ok: false, error: `Your Claude Code settings file isn't valid JSON, so Study Hub left it alone (${e.message}).` } }
  const f = settingsFile()
  try {
    fs.mkdirSync(path.dirname(f), { recursive: true })
    if (cur.raw && !fs.existsSync(f + '.studyhub-backup')) fs.writeFileSync(f + '.studyhub-backup', cur.raw)
    const data = { ...cur.data }
    const hooks = stripOurs(data.hooks)
    if (on) for (const [ev, timeout] of Object.entries(HOOK_EVENTS)) hooks[ev] = [...(hooks[ev] || []), { hooks: [{ type: 'http', url: HOOK_URL, timeout }] }]
    if (Object.keys(hooks).length) data.hooks = hooks
    else delete data.hooks
    fs.writeFileSync(f, JSON.stringify(data, null, 2) + '\n')
    return { ok: true, ...claudeStatus() }
  } catch (e) { return { ok: false, error: e.message } }
}
const hookSnippet = () => JSON.stringify({ hooks: Object.fromEntries(Object.entries(HOOK_EVENTS).map(([ev, timeout]) => [ev, [{ hooks: [{ type: 'http', url: HOOK_URL, timeout }] }]])) }, null, 2)

module.exports = {
  PORT,
  start,
  list,
  remove,
  clearFinished,
  setWatch,
  claudeStatus,
  claudeConnect,
  hookSnippet,
  serverState: () => serverState,
  onChange: (fn) => { onChange = fn },
  onFinish: (fn) => { onFinish = fn },
  _claudeEvent: claudeEvent, // for tests
}
