// Study Hub desktop app: the hub window, LyricWall running inside it, displays and app settings.
const { app, BrowserWindow, WebContentsView, ipcMain, screen, Menu, shell, clipboard } = require('electron')
const path = require('path')
const fs = require('fs')
const LW = require('../lyricwall/engine.cjs')

const isMac = process.platform === 'darwin'
const ROOT = path.join(__dirname, '..')
const LW_DIR = path.join(ROOT, 'lyricwall')
const prefsFile = () => path.join(app.getPath('userData'), 'studyhub.json')

let win = null
let lwView = null
let prefs = {}
const loadPrefs = () => { try { prefs = JSON.parse(fs.readFileSync(prefsFile(), 'utf8')) } catch { prefs = {} } }
const savePrefs = () => { fs.mkdirSync(path.dirname(prefsFile()), { recursive: true }); fs.writeFileSync(prefsFile(), JSON.stringify(prefs, null, 2)) }
const send = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d) }
const sendLW = (ch, d) => { if (lwView && !lwView.webContents.isDestroyed()) lwView.webContents.send(ch, d) }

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
  win.on('enter-full-screen', () => { send('fullscreen', true); sendLW('fullscreen', true) })
  win.on('leave-full-screen', () => { send('fullscreen', false); sendLW('fullscreen', false) })
  win.on('resize', fitLyricWall)
  win.on('closed', () => { win = null; lwView = null })
  // links open in the browser, never inside the hub
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' } })
}

// ---------- LyricWall inside the hub ----------
const BACK_BUTTON = (mac) => `(() => {
  if (document.getElementById('hub-back')) return;
  const a = document.createElement('a');
  a.id = 'hub-back'; a.href = '#__studyhub_back'; a.textContent = '← Study Hub';
  Object.assign(a.style, { position: 'fixed', left: '${mac ? 90 : 14}px', top: '12px', zIndex: 2147483647, padding: '6px 13px', borderRadius: '999px',
    background: 'rgba(0,0,0,.55)', color: '#fff', font: '500 12px -apple-system, system-ui, sans-serif', textDecoration: 'none',
    backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,.16)', opacity: '0', transition: 'opacity .4s', webkitAppRegion: 'no-drag' });
  document.body.appendChild(a);
  let t; const show = () => { a.style.opacity = '1'; clearTimeout(t); t = setTimeout(() => (a.style.opacity = '0'), 2600); };
  addEventListener('mousemove', show); show();
})()`

function fitLyricWall() {
  if (!lwView || !win) return
  const [w, h] = win.getContentSize()
  lwView.setBounds({ x: 0, y: 0, width: w, height: h })
}
function openLyricWall() {
  if (!win) return
  if (lwView) { lwView.webContents.focus(); return }
  lwView = new WebContentsView({ webPreferences: { preload: path.join(LW_DIR, 'preload.js'), contextIsolation: true } })
  lwView.setBackgroundColor('#000000')
  win.contentView.addChildView(lwView)
  fitLyricWall()
  lwView.webContents.loadFile(path.join(LW_DIR, 'renderer', 'index.html'))
  lwView.webContents.on('did-finish-load', () => lwView?.webContents.executeJavaScript(BACK_BUTTON(isMac)).catch(() => {}))
  lwView.webContents.on('did-navigate-in-page', (_e, url) => { if (url.includes('#__studyhub_back')) closeLyricWall() })
  lwView.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && (input.meta || input.control) && input.key.toLowerCase() === 'b') { e.preventDefault(); closeLyricWall() }
  })
  lwView.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' } })
  lwView.webContents.focus()
  buildMenu()
}
function closeLyricWall() {
  if (!lwView) return
  const v = lwView
  lwView = null
  win?.contentView.removeChildView(v)
  v.webContents.close()
  win?.webContents.focus()
  buildMenu()
}

// ---------- menu ----------
function buildMenu() {
  const hub = (action) => () => { if (lwView && action !== 'lyricwall') closeLyricWall(); send('menu', action) }
  const lw = (action) => () => sendLW('menu', action)
  const displays = displayList()
  const template = [
    ...(isMac ? [{ label: 'Study Hub', submenu: [{ role: 'about' }, { type: 'separator' }, { label: 'Customize…', accelerator: 'Cmd+,', click: hub('settings') }, { type: 'separator' }, { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, { type: 'separator' }, { role: 'quit' }] }]
      : [{ label: 'File', submenu: [{ label: 'Customize…', accelerator: 'Ctrl+,', click: hub('settings') }, { type: 'separator' }, { role: 'quit', label: 'Quit Study Hub' }] }]),
    { role: 'editMenu' },
    { label: 'View', submenu: [
      { label: 'Edit Layout', accelerator: 'CmdOrCtrl+E', click: hub('edit') },
      { label: 'Add Widget', accelerator: 'CmdOrCtrl+Shift+A', click: hub('library') },
      { label: 'Layouts', accelerator: 'CmdOrCtrl+Shift+L', click: hub('layouts') },
      { label: 'Wallpaper', click: hub('wallpaper') },
      { type: 'separator' },
      { label: 'Start / Pause Timer', accelerator: 'CmdOrCtrl+Shift+Space', click: hub('timer') },
      { type: 'separator' },
      { role: 'togglefullscreen' },
      { label: 'Keep Above Other Windows', type: 'checkbox', checked: !!prefs.onTop, click: (m) => { prefs.onTop = m.checked; savePrefs(); win?.setAlwaysOnTop(m.checked, 'floating') } },
    ] },
    { label: 'LyricWall', submenu: lwView
      ? [
          { label: 'Back to Study Hub', accelerator: 'CmdOrCtrl+B', click: () => closeLyricWall() },
          { type: 'separator' },
          { label: 'Lyrics', accelerator: 'CmdOrCtrl+1', click: lw('mode:lyrics') },
          { label: 'Cover', accelerator: 'CmdOrCtrl+2', click: lw('mode:cover') },
          { label: 'Vinyl', accelerator: 'CmdOrCtrl+3', click: lw('mode:vinyl') },
          { label: 'Next Lyric Style', accelerator: 'CmdOrCtrl+L', click: lw('nextStyle') },
          { label: 'LyricWall Settings…', click: lw('settings') },
        ]
      : [{ label: 'Open LyricWall', accelerator: 'CmdOrCtrl+L', click: () => openLyricWall() }] },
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
h('openLyricWall', () => openLyricWall())
h('closeLyricWall', () => closeLyricWall())
h('toggleFullscreen', () => win?.setFullScreen(!win.isFullScreen()))
h('isFullscreen', () => !!win?.isFullScreen())
h('displays', () => displayList())
h('moveToDisplay', (_e, id) => { prefs.displayId = id; savePrefs(); return moveToDisplay(id, true) })
h('getPrefs', () => ({ ...prefs, openAtLogin: app.getLoginItemSettings().openAtLogin }))
h('setPref', (_e, k, v) => {
  if (k === 'openAtLogin') app.setLoginItemSettings({ openAtLogin: !!v })
  else if (['launchFullscreen', 'onTop'].includes(k)) { prefs[k] = !!v; savePrefs(); if (k === 'onTop') win?.setAlwaysOnTop(!!v, 'floating'); buildMenu() }
  return true
})

// ---------- IPC: LyricWall's own renderer (same channels as the standalone LyricWall app) ----------
const SCOPES = LW.SCOPES
ipcMain.handle('status', () => { const s = LW.getStore(); return { source: LW.musicSource(), localSupported: LW.Local.supported, loggedIn: !!s.refreshToken, needsReauth: !!s.refreshToken && s.scopes !== SCOPES, clientId: s.clientId || '' } })
ipcMain.handle('control', async (_e, a, arg) => { try { return LW.musicSource() === 'local' ? await LW.Local.control(a, arg) : await LW.control(a, arg) } catch (e) { return { ok: false, error: e.message } } })
ipcMain.handle('loginItem', (_e, v) => { if (typeof v === 'boolean') app.setLoginItemSettings({ openAtLogin: v }); return app.getLoginItemSettings().openAtLogin })
ipcMain.handle('login', async (_e, cid) => { try { await LW.login(cid); return { ok: true } } catch (e) { return { ok: false, error: e.message } } })
ipcMain.handle('logout', () => { const s = LW.getStore(); LW.setStore({ clientId: s.clientId, source: s.source, launchFullscreen: s.launchFullscreen }); LW.saveStore(); return true })
ipcMain.handle('nowPlaying', () => sharedNowPlaying())
ipcMain.handle('dualInfo', () => ({ on: false, role: 'main', screens: screen.getAllDisplays().length }))
ipcMain.handle('dualSet', () => ({ ok: false, error: 'Dual screen is available in the standalone LyricWall app' }))
ipcMain.handle('dualSwap', () => ({ ok: false }))
ipcMain.on('beat', () => {})
ipcMain.on('peer', () => {})
ipcMain.handle('lyrics', (_e, t) => LW.lyrics(t))
ipcMain.handle('fetchImage', (_e, u) => LW.fetchImage(u))
ipcMain.handle('toggleFullscreen', () => win?.setFullScreen(!win.isFullScreen()))
ipcMain.handle('toggleOnTop', () => { const v = !win.isAlwaysOnTop(); win.setAlwaysOnTop(v, 'floating'); return v })
ipcMain.handle('quit', () => closeLyricWall())
ipcMain.handle('openPrivacy', () => shell.openExternal(isMac ? 'x-apple.systempreferences:com.apple.preference.security?Privacy_Automation' : 'ms-settings:privacy'))
ipcMain.handle('clipboardText', () => clipboard.readText())
ipcMain.handle('openExternal', (_e, url) => { if (/^https:\/\//.test(url)) shell.openExternal(url) })
ipcMain.handle('artistGenres', (_e, id) => LW.artistGenres(id))
ipcMain.handle('placePhoto', (_e, q) => LW.placePhoto(q))
ipcMain.handle('pickImage', () => LW.pickImage())
ipcMain.handle('pickFolder', () => LW.pickFolder())
ipcMain.handle('listImages', (_e, d) => LW.listImages(d))
ipcMain.handle('readImage', (_e, p, w) => LW.readImage(p, w))
ipcMain.handle('setOnTop', (_e, v) => { win.setAlwaysOnTop(!!v, 'floating'); return !!v })
ipcMain.handle('setFullscreen', (_e, v) => win?.setFullScreen(!!v))
ipcMain.handle('isFullscreen', () => !!win?.isFullScreen())
ipcMain.handle('minimize', () => closeLyricWall())
ipcMain.handle('displays', () => displayList())
ipcMain.handle('moveToDisplay', (_e, id, fs) => { prefs.displayId = id; savePrefs(); return moveToDisplay(id, fs !== false) })
ipcMain.handle('getPref', (_e, k) => LW.getStore()[k])
ipcMain.handle('setPref', (_e, k, v) => {
  const s = LW.getStore()
  if (k === 'source' && !['local', 'spotify'].includes(v)) return false
  if (['launchFullscreen', 'source'].includes(k)) { s[k] = v; LW.saveStore() }
  if (k === 'source' && v !== 'local') LW.Local.stop?.()
  return true
})
ipcMain.handle('appInfo', () => ({ version: LW.version, platform: process.platform, packaged: app.isPackaged }))
ipcMain.handle('updateStatus', () => ({ state: 'current', version: LW.version }))
ipcMain.handle('checkUpdates', () => true)
ipcMain.handle('installUpdate', () => shell.openExternal('https://github.com/Hire-in-Math/lyricwall/releases/latest'))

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
    try { LW.setupAudioCapture() } catch {}
    createWindow()
    buildMenu()
    const changed = () => { send('displays', displayList()); buildMenu() }
    screen.on('display-added', changed)
    screen.on('display-removed', changed)
    app.setAboutPanelOptions?.({ applicationName: 'Study Hub', applicationVersion: app.getVersion(), credits: `Includes LyricWall ${LW.version}` })
  })
  app.on('activate', () => { if (!win) createWindow() })
  app.on('will-quit', () => LW.Local.stop?.())
  app.on('window-all-closed', () => app.quit())
}
