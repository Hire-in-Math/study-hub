#!/usr/bin/env node
// Now-playing bridge for Study Hub's LyricWall widget.
// Reads what's playing on THIS computer and serves it at http://127.0.0.1:4848/now-playing
//   macOS: Spotify desktop app or Apple Music (via AppleScript; first run asks for Automation permission)
//   Windows: any app that uses the system media controls (Spotify, Apple Music, browsers…)
// No dependencies. Node 18+.  Run:  npm run bridge   (or: node bridge/now-playing-bridge.mjs --port 4848)
import http from 'node:http'
import { execFile, spawn } from 'node:child_process'
import os from 'node:os'

const PORT = Number(process.argv.includes('--port') ? process.argv[process.argv.indexOf('--port') + 1] : 4848)
let latest = { title: null }
const artCache = new Map()

async function lookupArt(title, artist) {
  const key = `${title}::${artist}`
  if (artCache.has(key)) return artCache.get(key)
  let url = null
  try {
    const r = await fetch(`https://itunes.apple.com/search?entity=song&limit=1&term=${encodeURIComponent(`${artist} ${title}`)}`)
    const j = await r.json()
    url = j.results?.[0]?.artworkUrl100?.replace('100x100', '600x600') || null
  } catch {}
  artCache.set(key, url)
  return url
}

// ---------------- macOS ----------------
const MAC_SCRIPT = `
set sp to ""
set mu to ""
if application "Spotify" is running then
  tell application "Spotify"
    if player state is not stopped then
      set t to current track
      set sp to "spotify" & tab & (name of t) & tab & (artist of t) & tab & (album of t) & tab & (duration of t) & tab & (player position) & tab & (player state as string) & tab & (artwork url of t)
    end if
  end tell
end if
if application "Music" is running then
  tell application "Music"
    if player state is not stopped then
      set t to current track
      set mu to "music" & tab & (name of t) & tab & (artist of t) & tab & (album of t) & tab & ((duration of t) * 1000) & tab & (player position) & tab & (player state as string) & tab & ""
    end if
  end tell
end if
if sp contains (tab & "playing" & tab) then return sp
if mu contains (tab & "playing" & tab) then return mu
if sp is not "" then return sp
return mu
`
const num = (s) => parseFloat(String(s).replace(',', '.')) || 0

function pollMac() {
  execFile('osascript', ['-e', MAC_SCRIPT], { timeout: 3000 }, async (err, stdout) => {
    if (err) {
      if (!pollMac.warned) {
        console.warn('osascript failed. Allow your terminal to control Spotify/Music in System Settings › Privacy & Security › Automation.')
        pollMac.warned = true
      }
      return
    }
    const line = stdout.trim()
    if (!line) return void (latest = { title: null })
    const [app, title, artist, album, dur, pos, state, art] = line.split('\t')
    latest = {
      app,
      title,
      artist,
      album,
      durationMs: Math.round(num(dur)),
      positionMs: Math.round(num(pos) * 1000),
      sampledAt: Date.now(),
      isPlaying: state === 'playing',
      artUrl: art || (await lookupArt(title, artist)),
    }
  })
}

// ---------------- Windows (System Media Transport Controls) ----------------
const WIN_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | ? { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Await($op, $type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime] | Out-Null
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
while ($true) {
  $s = $mgr.GetCurrentSession()
  if ($s) {
    $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $tl = $s.GetTimelineProperties()
    $pb = $s.GetPlaybackInfo()
    [pscustomobject]@{
      app = $s.SourceAppUserModelId; title = $p.Title; artist = $p.Artist; album = $p.AlbumTitle
      positionMs = [int64]$tl.Position.TotalMilliseconds; durationMs = [int64]$tl.EndTime.TotalMilliseconds
      sampledAt = $tl.LastUpdatedTime.ToUnixTimeMilliseconds(); isPlaying = ($pb.PlaybackStatus -eq 'Playing')
    } | ConvertTo-Json -Compress
  } else { '{"title":null}' }
  Start-Sleep -Milliseconds 1000
}
`
function startWindows() {
  const ps = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', WIN_SCRIPT], { windowsHide: true })
  let buf = ''
  ps.stdout.on('data', async (d) => {
    buf += d.toString()
    const lines = buf.split(/\r?\n/)
    buf = lines.pop()
    for (const l of lines) {
      try {
        const j = JSON.parse(l)
        if (!j.title) { latest = { title: null }; continue }
        // Windows only updates position on play/pause/seek; sampledAt lets the hub interpolate
        latest = { ...j, artUrl: await lookupArt(j.title, j.artist) }
      } catch {}
    }
  })
  ps.on('exit', (c) => {
    console.warn('PowerShell exited (' + c + '), restarting in 3s')
    setTimeout(startWindows, 3000)
  })
}

const platform = os.platform()
if (platform === 'darwin') setInterval(pollMac, 1000)
else if (platform === 'win32') startWindows()
else console.warn('This bridge supports macOS and Windows. On Linux, POST JSON to /now-playing yourself (e.g. from playerctl).')

// ---------------- HTTP ----------------
const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Private-Network', 'true')
  if (req.method === 'OPTIONS') return res.writeHead(204).end()
  if (req.url.startsWith('/now-playing')) {
    if (req.method === 'POST') {
      let body = ''
      req.on('data', (c) => (body += c))
      req.on('end', () => {
        try { latest = { ...JSON.parse(body), sampledAt: Date.now() } } catch {}
        res.writeHead(204).end()
      })
      return
    }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(JSON.stringify(latest))
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' })
  res.end('Study Hub now-playing bridge. GET /now-playing')
})
server.listen(PORT, '127.0.0.1', () => {
  console.log(`♪ Now-playing bridge on http://127.0.0.1:${PORT}/now-playing  (${platform})`)
  console.log('  In Study Hub: LyricWall widget › settings › Source › Desktop bridge')
})
