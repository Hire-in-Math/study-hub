// Auto-updates from GitHub Releases (same approach as LyricWall).
// Windows: electron-updater downloads in the background and installs when you restart.
// Mac: Apple only allows silent updates for paid-signed apps, so Study Hub downloads the new zip
// itself (mac-update.cjs), and swaps it in on restart. If it can't (running from the disk image,
// for example), it offers the download link instead.
const { app, shell } = require('electron')
const MacUpdate = require('./mac-update.cjs')

const isMac = process.platform === 'darwin'
const DMG = 'https://github.com/Hire-in-Math/study-hub/releases/latest/download/Study-Hub-Mac.dmg'
const EXE = 'https://github.com/Hire-in-Math/study-hub/releases/latest/download/Study-Hub-Windows-Setup.exe'

let autoUpdater = null
let state = { state: 'idle' }
let send = () => {}
let macReady = null
let macBusy = false

const set = (st) => { state = { current: app.getVersion(), ...st }; send(state) }
const errText = (e) => String(e?.message || e).split('\n')[0].slice(0, 160)

async function macDownload(info) {
  const why = MacUpdate.blocker()
  if (why) return set({ state: 'available', version: info.version, manual: why })
  if (macBusy || macReady?.version === info.version) return
  macBusy = true
  try {
    set({ state: 'downloading', version: info.version, percent: 0 })
    const { zip, dir } = await MacUpdate.download(info, (pct) => set({ state: 'downloading', version: info.version, percent: pct }))
    const newApp = await MacUpdate.unpack(zip, dir)
    await MacUpdate.verify(newApp)
    macReady = { version: info.version, newApp }
    set({ state: 'ready', version: info.version })
  } catch (e) {
    set({ state: 'available', version: info.version, manual: 'failed', message: errText(e) })
  } finally { macBusy = false }
}

function init(sendFn) {
  send = sendFn
  state = { state: 'idle', current: app.getVersion() }
  if (!app.isPackaged) return
  try { ({ autoUpdater } = require('electron-updater')) } catch { return }
  autoUpdater.autoDownload = !isMac
  autoUpdater.autoInstallOnAppQuit = !isMac
  autoUpdater.on('checking-for-update', () => { if (state.state !== 'ready' && state.state !== 'downloading') set({ state: 'checking' }) })
  autoUpdater.on('update-not-available', () => set({ state: 'current' }))
  autoUpdater.on('update-available', (i) => (isMac ? macDownload(i) : set({ state: 'downloading', version: i.version, percent: 0 })))
  autoUpdater.on('download-progress', (p) => set({ state: 'downloading', version: state.version, percent: Math.round(p.percent) }))
  autoUpdater.on('update-downloaded', (i) => set({ state: 'ready', version: i.version }))
  autoUpdater.on('error', (e) => { if (state.state !== 'ready') set({ state: 'error', message: errText(e) }) })
  setTimeout(() => check(false), 8000)
  setInterval(() => check(false), 4 * 60 * 60 * 1000)
}

function check(manual) {
  if (!autoUpdater) { if (manual) set({ state: 'dev' }); return }
  if (state.state === 'ready' || state.state === 'downloading') return
  autoUpdater.checkForUpdates().catch((e) => set({ state: 'error', message: errText(e) }))
}

// returns true if the app is about to quit and relaunch
function install() {
  if (isMac) {
    if (macReady) { MacUpdate.installAndRelaunch(macReady.newApp); app.quit(); return true }
    shell.openExternal(DMG)
    return false
  }
  if (autoUpdater && state.state === 'ready') { autoUpdater.quitAndInstall(false, true); return true }
  shell.openExternal(EXE)
  return false
}

module.exports = { init, check, install, status: () => state }
