const { contextBridge, ipcRenderer } = require('electron')
const inv = (ch) => (...a) => ipcRenderer.invoke('hub:' + ch, ...a)
const listen = (ch) => (fn) => {
  const h = (_e, d) => fn(d)
  ipcRenderer.on(ch, h)
  return () => ipcRenderer.removeListener(ch, h)
}

contextBridge.exposeInMainWorld('hub', {
  isApp: true,
  platform: process.platform,
  // music for the LyricWall widget
  nowPlaying: inv('nowPlaying'),
  lyrics: inv('lyrics'),
  fetchImage: inv('fetchImage'),
  control: inv('control'),
  lwStatus: inv('lwStatus'),
  lwSetSource: inv('lwSetSource'),
  lwLogin: inv('lwLogin'),
  openPrivacy: inv('openPrivacy'),
  // activity from other apps + idle
  systemIdle: inv('systemIdle'),
  activity: inv('activity'),
  onActivity: listen('activity'),
  onActivityEvent: listen('activityEvent'),
  activityDismiss: inv('activityDismiss'),
  activityClear: inv('activityClear'),
  setWatch: inv('setWatch'),
  claudeStatus: inv('claudeStatus'),
  claudeConnect: inv('claudeConnect'),
  hookSnippet: inv('hookSnippet'),
  copyText: inv('copyText'),
  // updates
  appInfo: inv('appInfo'),
  updateStatus: inv('updateStatus'),
  checkUpdates: inv('checkUpdates'),
  installUpdate: inv('installUpdate'),
  onUpdate: listen('update'),
  // window + displays
  toggleFullscreen: inv('toggleFullscreen'),
  isFullscreen: inv('isFullscreen'),
  onFullscreen: listen('fullscreen'),
  displays: inv('displays'),
  moveToDisplay: inv('moveToDisplay'),
  getPrefs: inv('getPrefs'),
  setPref: inv('setPref'),
  onMenu: listen('menu'),
})
