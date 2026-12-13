# Study Hub

![Study Hub](site/assets/og.png)

**[Website](https://studyhub-n.netlify.app/)** · **[Download for Mac](https://github.com/Hire-in-Math/study-hub/releases/latest/download/Study-Hub-Mac.dmg)** · **[Download for Windows](https://github.com/Hire-in-Math/study-hub/releases/latest/download/Study-Hub-Windows-Setup.exe)** · **[Try it in your browser](https://studyhub-n.netlify.app/app/)** · **[Layouts](https://studyhub-n.netlify.app/layouts.html)** · **[Live wallpapers](https://studyhub-n.netlify.app/wallpapers.html)**

A minimalist, deeply customizable second-monitor study hub. It's a desktop app for Mac and Windows, built the same way as LyricWall, with LyricWall's synced lyrics in a widget, an idle mode for when you step away, and an Activity widget that shows when Claude Code (or anything else) finishes.

## Run the app on your Mac

```bash
npm install
npm run app          # builds the hub and opens the desktop app
```

Build a real `.app` / `.dmg` you can drag into Applications:

```bash
npm run dist:mac     # → release/Study-Hub-Mac.dmg (signed ad-hoc so Apple Silicon opens it)
npm run dist:win     # on Windows → release/Study-Hub-Windows-Setup.exe
```

First launch of a self-built app: right-click Study Hub → Open (macOS asks once because it isn't notarized).

### Releasing an update

Bump `"version"` in `package.json` and push to `main`. The **Release** workflow notices the new version, builds the Mac and Windows apps on GitHub's machines and publishes them as a GitHub release. Installed copies check for updates when they open and every few hours, download the new version and ask to restart (Customize › Desktop app › Updates, or the pill at the top). You can still run **Actions › Release** by hand to rebuild a version.

Optional: add `MAC_CERT_P12` and `MAC_CERT_PASSWORD` repo secrets (LyricWall's self-signed certificate works) so every Mac version is signed the same way and macOS keeps the Music/Spotify permission across updates.

### In the app

- **Customize › Desktop app**: pick which display the hub opens on, open fullscreen, open at login, keep above other windows.
- **Display menu**: move the hub to any connected screen.
- **L**: full-screen lyrics with edge lighting from the album art.
- **I**: idle mode. It also turns on by itself after a few minutes away from the computer (Customize › Idle mode) and turns off when you use the computer again.
- The LyricWall widget gets now-playing, synced lyrics (LRCLIB) and play/pause/skip from `electron/music.cjs`, reading Spotify or Apple Music on this computer (no account needed) or your Spotify login. For the full LyricWall experience there's the standalone LyricWall app.

### Activity widget

Shows things running elsewhere on the computer and pings you (notification, chime, happy pet) when they finish or need you. Three ways in:

- **Claude Code**: in the widget's settings, click **Connect**. It adds http hooks for `UserPromptSubmit`, `Notification`, `Stop`, `StopFailure` and `SessionEnd` to `~/.claude/settings.json` (backup saved as `settings.json.studyhub-backup`) that post to Study Hub on `127.0.0.1:47823`. Disconnect removes only those hooks.
- **Watched apps**: add a process name (e.g. `ffmpeg`, `HandBrake`, `blender`). It's marked done when that process exits.
- **Any script**: `curl -d '{"name":"Train model","state":"done"}' http://127.0.0.1:47823/activity` (states: running, waiting, done, error).

The server only listens on localhost and refuses requests sent from web pages.

## Run in a browser instead

```bash
npm run dev          # http://127.0.0.1:5173
npm run build        # static site in dist/ (Netlify-ready)
npm run build:single # one self-contained HTML file in dist-single/
```

In a browser, music sources are Demo, the desktop bridge (`npm run bridge`), Spotify Web API (PKCE), or an embedded LyricWall URL. The Activity widget shows example items, since a web page can't see other apps.

## What's customizable

- **Layouts**: 13 pre-made layouts (Lo-fi Night, Cat Room, Zen, Dot Matrix, Deep Focus, Music Stage, Rainy Café, Pixel Pals, Neon Arcade, Terminal, Exam Cram, Editorial, Command Center), filterable by vibe, plus **56 more** on the [Layouts page](https://studyhub-n.netlify.app/layouts.html), also listed in the app under Layouts › More layouts. **Save your own** with a name, update, rename, delete, export/import as JSON. If you've changed the current layout, switching asks you to save it first. Applying a layout never deletes your tasks or notes.
- **Placement**: bento grid (drag to reorder, 1×1 / 2×1 / 1×2 / 2×2) or **Anywhere** mode: drag widgets to any spot, resize from edges/corner, snap to edges and centre guides (hold Alt to place freely), lock widgets in place.
- **Fonts**: 24 bundled fonts (works offline), separate fonts for big numbers/lyrics and interface text, plus a per-widget font.
- **Cards**: Glass, Solid or No card; borders on/off; soft shadows; corner radius; opacity and blur. Every widget can override all of these.
- **Pets**: Cat, Dog, Bunny, Frog, Duck and Ghost, 3–4 colours each. They sleep during focus, stretch on breaks, vibe to music, celebrate finished sessions and tasks, sip when you log water, wander around and love being clicked. Use the Zen Companion widget, or turn on **Desktop pet** to have one roam along the bottom of your wallpaper.
- **Wallpapers**: Cozy Room and Pixel Sunset (pixel art), Lo-fi Night City, Rain on Window, Ambient Orbs, Dark Grid, Solid colour, or your own images/videos. Free looping wallpapers made for the app are on the [Wallpapers page](https://studyhub-n.netlify.app/wallpapers.html); `node scripts/render-wallpapers.mjs` renders them.
- **Clock styles**: Classic, Minimal, Stacked, Analog. **LyricWall widget styles**: Card, Player, Bubbles (LyricWall's chat-bubble look), Just lyrics.

## Shortcuts

| Key | Action |
| --- | --- |
| Space | Start / pause focus timer |
| E | Edit layout |
| A | Add widget |
| S | Layouts |
| L | Full-screen lyrics |
| I | Idle mode |
| F | Fullscreen |
| Esc | Close panels |

## Landing page

`site/` is the website (Netlify publishes it, see `netlify.toml`). It's built like LyricWall's site, with anime.js. `npm run build:site` regenerates `site/index.html`, `layouts.html` and `wallpapers.html` from their templates (the animated icon and pixel pets come from the app's own sprites) and builds the live demo into `site/app/`.

The layout library lives in `scripts/layouts.mjs`. `node scripts/build-layouts.mjs` writes `site/layouts/*.json`, `index.json` (which the app reads) and a thumbnail of each, photographed from the real app.

## Project map

```
electron/main.cjs        desktop window, displays, menus, IPC
electron/music.cjs       now playing, lyrics and controls (from LyricWall's engine)
electron/sources.cjs     reads Apple Music / Spotify on this computer
electron/activity.cjs    Activity widget: localhost server, Claude Code hooks, watched apps
electron/preload.cjs     window.hub API for the React app
src/store.js             all state, layouts, scenes, timer (localStorage)
src/scenes.js            pre-made layouts
scripts/layouts.mjs      the 56 layouts on the website
src/components/          grid, free canvas, drawers, panels
src/widgets/             widgets + their settings
src/pets/                pixel pets and their animations
src/wallpapers/          live and pixel-art wallpapers
src/lib/fonts.js         bundled fonts
```
