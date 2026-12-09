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
  // music, through LyricWall's engine
  nowPlaying: inv('nowPlaying'),
  lyrics: inv('lyrics'),
  fetchImage: inv('fetchImage'),
  control: inv('control'),
  lwStatus: inv('lwStatus'),
  lwSetSource: inv('lwSetSource'),
  lwLogin: inv('lwLogin'),
  openPrivacy: inv('openPrivacy'),
  openLyricWall: inv('openLyricWall'),
  closeLyricWall: inv('closeLyricWall'),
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
