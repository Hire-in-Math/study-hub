// Study Hub desktop app: the hub window, music for the LyricWall widget, activity from other apps, displays and app settings.
const { app, BrowserWindow, ipcMain, screen, Menu, shell, clipboard, powerMonitor, Notification } = require('electron')
const path = require('path')
const fs = require('fs')
const LW = require('./music.cjs')
const Activity = require('./activity.cjs')
const Updater = require('./updater.cjs')

const isMac = process.platform === 'darwin'
const ROOT = path.join(__dirname, '..')
const prefsFile = () => path.join(app.getPath('userData'), 'studyhub.json')

let win = null
let prefs = {}
const loadPrefs = () => { try { prefs = JSON.parse(fs.readFileSync(prefsFile(), 'utf8')) } catch { prefs = {} } }
const savePrefs = () => { fs.mkdirSync(path.dirname(prefsFile()), { recursive: true }); fs.writeFileSync(prefsFile(), JSON.stringify(prefs, null, 2)) }
const send = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d) }

// ---------- displays ----------
function displayList() {
  const primary = screen.getPrimaryDisplay().id
  const cur = win ? screen.getDisplayMatching(win.getBounds()).id : primary
  return screen.getAllDisplays().map((d, i) => ({
    id: d.id,
    name: d.label || (d.internal ? 'Built-in display' : `Display ${i + 1}`),
    size: `${d.size.width}×${d.size.height}`,
    primary: d.id === primary,
    current: d.id === cur,
  }))
}
function moveToDisplay(id, fullscreen = true) {
  const d = screen.getAllDisplays().find((x) => x.id === id)
  if (!d || !win) return false
  const go = () => {
    const wa = d.workArea
    const w = Math.min(1400, wa.width - 80), h = Math.min(860, wa.height - 80)
    win.setBounds({ x: Math.round(wa.x + (wa.width - w) / 2), y: Math.round(wa.y + (wa.height - h) / 2), width: w, height: h })
    if (fullscreen) setTimeout(() => win.setFullScreen(true), 150)
  }
  if (win.isFullScreen()) { win.once('leave-full-screen', () => setTimeout(go, 250)); win.setFullScreen(false) } else go()
  return true
}
function savedBounds() {
  const b = prefs.bounds
  const ok = b && screen.getAllDisplays().some((d) => b.x >= d.bounds.x - 50 && b.y >= d.bounds.y - 50 && b.x < d.bounds.x + d.bounds.width && b.y < d.bounds.y + d.bounds.height)
  return ok ? b : { width: 1400, height: 860 }
}

// ---------- window ----------
function createWindow() {
  win = new BrowserWindow({
    ...savedBounds(),
    minWidth: 640,
    minHeight: 420,
    backgroundColor: '#07070a',
    title: 'Study Hub',
    show: false,
    titleBarStyle: 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 18, y: 18 } } : { titleBarOverlay: { color: '#07070a', symbolColor: '#e8e6ee', height: 40 } }),
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true },
  })
  LW.setWindow(win)
  if (process.env.HUB_DEV_URL) win.loadURL(process.env.HUB_DEV_URL)
  else win.loadFile(path.join(ROOT, 'dist', 'index.html'))
  win.once('ready-to-show', () => {
    win.show()
    if (prefs.displayId != null && screen.getAllDisplays().some((d) => d.id === prefs.displayId)) moveToDisplay(prefs.displayId, !!prefs.launchFullscreen)
    else if (prefs.launchFullscreen) win.setFullScreen(true)
    if (prefs.onTop) win.setAlwaysOnTop(true, 'floating')
  })
  const remember = () => { if (!win.isFullScreen() && !win.isMaximized() && !win.isMinimized()) { prefs.bounds = win.getBounds(); savePrefs() } }
  win.on('resized', remember)
  win.on('moved', remember)
  win.on('enter-full-screen', () => send('fullscreen', true))
  win.on('leave-full-screen', () => send('fullscreen', false))
  win.on('closed', () => { win = null })
  // links open in the browser, never inside the hub
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' } })
}

// ---------- menu ----------
function buildMenu() {
  const hub = (action) => () => send('menu', action)
  const displays = displayList()
  const template = [
    ...(isMac ? [{ label: 'Study Hub', submenu: [{ role: 'about' }, { label: 'Check for Updates…', click: () => { Updater.check(true); send('menu', 'updates') } }, { type: 'separator' }, { label: 'Customize…', accelerator: 'Cmd+,', click: hub('settings') }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }]
      : [{ label: 'File', submenu: [{ label: 'Customize…', accelerator: 'Ctrl+,', click: hub('settings') }, { label: 'Check for Updates…', click: () => { Updater.check(true); send('menu', 'updates') } }, { type: 'separator' }, { role: 'quit', label: 'Quit Study Hub' }] }]),
    { role: 'editMenu' },
    { label: 'View', submenu: [
      { label: 'Edit Layout', accelerator: 'CmdOrCtrl+E', click: hub('edit') },
      { label: 'Add Widget', accelerator: 'CmdOrCtrl+Shift+A', click: hub('library') },
      { label: 'Layouts', accelerator: 'CmdOrCtrl+Shift+L', click: hub('layouts') },
      { label: 'Wallpaper', click: hub('wallpaper') },
      { type: 'separator' },
      { label: 'Start / Pause Timer', accelerator: 'CmdOrCtrl+Shift+Space', click: hub('timer') },
      { label: 'Idle Mode', accelerator: 'CmdOrCtrl+I', click: hub('idle') },
      { type: 'separator' },
      { role: 'togglefullscreen' },
      { label: 'Keep Above Other Windows', type: 'checkbox', checked: !!prefs.onTop, click: (m) => { prefs.onTop = m.checked; savePrefs(); win?.setAlwaysOnTop(m.checked, 'floating') } },
    ] },
    { label: 'Music', submenu: [
      { label: 'Full-Screen Lyrics', accelerator: 'CmdOrCtrl+L', click: hub('lyrics') },
      { label: 'Play / Pause', click: hub('playpause') },
      { label: 'Next Song', click: hub('next') },
    ] },
    { label: 'Display', submenu: displays.length > 1
      ? displays.map((d) => ({ label: `Move to ${d.name} (${d.size})${d.primary ? ' — main' : ''}`, click: () => { prefs.displayId = d.id; savePrefs(); moveToDisplay(d.id, true) } }))
      : [{ label: 'Only one display connected', enabled: false }] },
    { role: 'windowMenu' },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

// ---------- IPC: the hub ----------
const h = (ch, fn) => ipcMain.handle('hub:' + ch, fn)
let npShared = null
const sharedNowPlaying = () => {
  if (npShared && Date.now() - npShared.at < 700) return npShared.p
  const p = (async () => { try { return LW.musicSource() === 'spotify' || !LW.Local.supported ? await LW.nowPlaying() : await LW.Local.nowPlaying() } catch (e) { return { error: e.message } } })()
  npShared = { at: Date.now(), p }
  return p
}
h('nowPlaying', () => sharedNowPlaying())
h('lyrics', (_e, t) => LW.lyrics(t))
h('fetchImage', (_e, u) => LW.fetchImage(u))
h('control', async (_e, a, arg) => { try { return LW.musicSource() === 'spotify' ? await LW.control(a, arg) : await LW.Local.control(a, arg) } catch (e) { return { ok: false, error: e.message } } })
h('lwStatus', () => { const s = LW.getStore(); return { source: LW.musicSource() || 'local', loggedIn: !!s.refreshToken, clientId: s.clientId || '' } })
h('lwSetSource', (_e, v) => { const s = LW.getStore(); s.source = v === 'spotify' ? 'spotify' : 'local'; LW.saveStore(); if (s.source !== 'local') LW.Local.stop?.(); return true })
h('lwLogin', async (_e, cid) => { try { await LW.login(cid); const s = LW.getStore(); s.source = 'spotify'; LW.saveStore(); return { ok: true } } catch (e) { return { ok: false, error: e.message } } })
h('openPrivacy', () => shell.openExternal(isMac ? 'x-apple.systempreferences:com.apple.preference.security?Privacy_Automation' : 'ms-settings:privacy'))
h('toggleFullscreen', () => win?.setFullScreen(!win.isFullScreen()))
h('isFullscreen', () => !!win?.isFullScreen())
h('displays', () => displayList())
h('moveToDisplay', (_e, id) => { prefs.displayId = id; savePrefs(); return moveToDisplay(id, true) })
h('getPrefs', () => ({ notify: true, ...prefs, openAtLogin: app.getLoginItemSettings().openAtLogin }))
h('setPref', (_e, k, v) => {
  if (k === 'openAtLogin') app.setLoginItemSettings({ openAtLogin: !!v })
  else if (k === 'notify') { prefs.notify = !!v; savePrefs() }
  else if (['launchFullscreen', 'onTop'].includes(k)) { prefs[k] = !!v; savePrefs(); if (k === 'onTop') win?.setAlwaysOnTop(!!v, 'floating'); buildMenu() }
  return true
})

// ---------- IPC: updates ----------
h('appInfo', () => ({ version: app.getVersion(), platform: process.platform, packaged: app.isPackaged }))
h('updateStatus', () => Updater.status())
h('checkUpdates', () => { Updater.check(true); return true })
h('installUpdate', () => Updater.install())

// ---------- IPC: activity + idle ----------
h('systemIdle', () => powerMonitor.getSystemIdleTime())
h('activity', () => ({ items: Activity.list(), server: Activity.serverState(), port: Activity.PORT }))
h('activityDismiss', (_e, id) => { Activity.remove(id); return true })
h('activityClear', () => { Activity.clearFinished(); return true })
h('setWatch', (_e, list) => { Activity.setWatch(list); return true })
h('claudeStatus', () => Activity.claudeStatus())
h('claudeConnect', (_e, on) => Activity.claudeConnect(on !== false))
h('copyText', (_e, t) => { clipboard.writeText(String(t)); return true })
h('hookSnippet', () => Activity.hookSnippet())

function notifyFinished(it) {
  send('activityEvent', it)
  if (prefs.notify === false || !Notification.isSupported()) return
  const title = it.state === 'waiting' ? `${it.name} needs you` : it.state === 'error' ? `${it.name} stopped` : `${it.name} finished`
  const body = [it.project, it.detail].filter(Boolean).join(' · ')
  const n = new Notification({ title, body, silent: false })
  n.on('click', () => { if (win) { win.show(); win.focus() } })
  n.show()
}

// ---------- lifecycle ----------
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus() } })
  app.whenReady().then(() => {
    loadPrefs()
    LW.loadStore()
    // the hub reads the player on this computer by default (no Spotify account needed)
    const s = LW.getStore()
    if (!s.source && LW.Local.supported) { s.source = 'local'; LW.saveStore() }
    Activity.onChange((items) => send('activity', { items, server: Activity.serverState(), port: Activity.PORT }))
    Activity.onFinish(notifyFinished)
    Activity.start()
    Updater.init((st) => send('update', st))
    createWindow()
    buildMenu()
    const changed = () => { send('displays', displayList()); buildMenu() }
    screen.on('display-added', changed)
    screen.on('display-removed', changed)
    app.setAboutPanelOptions?.({ applicationName: 'Study Hub', applicationVersion: app.getVersion(), credits: 'Lyrics from LRCLIB. Made by Nihal Hiremath.' })
  })
  app.on('activate', () => { if (!win) createWindow() })
  app.on('will-quit', () => LW.Local.stop?.())
  app.on('window-all-closed', () => app.quit())
}
