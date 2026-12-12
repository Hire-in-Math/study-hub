# Study Hub

![Study Hub](site/assets/og.png)

**[Website](https://studyhub-n.netlify.app/)** · **[Download for Mac](https://github.com/Hire-in-Math/study-hub/releases/latest/download/Study-Hub-Mac.dmg)** · **[Download for Windows](https://github.com/Hire-in-Math/study-hub/releases/latest/download/Study-Hub-Windows-Setup.exe)** · **[Try it in your browser](https://studyhub-n.netlify.app/app/)** · **[Live wallpapers](https://studyhub-n.netlify.app/wallpapers.html)**

A minimalist, deeply customizable second-monitor study hub. It's a desktop app for Mac and Windows, built the same way as LyricWall, and it has **LyricWall built in**.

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

Or push the repo to GitHub and run **Actions › Release** (or push a tag like `v2.0.0`). It builds the Mac and Windows apps on GitHub's machines and attaches them to a release, exactly like LyricWall's release workflow.

### In the app

- **Customize › Desktop app**: pick which display the hub opens on, open fullscreen, open at login, keep above other windows.
- **Display menu**: move the hub to any connected screen.
- **L** (or LyricWall › Open LyricWall): opens the real LyricWall inside the hub, with all its styles, Cover/Vinyl modes and beat visuals. Back with the **← Study Hub** button or ⌘B.
- The LyricWall widget gets now-playing, synced lyrics and play/pause/skip from LyricWall's own engine, reading Spotify or Apple Music on this computer (no account needed) or your Spotify login.

## LyricWall inside the hub

`lyricwall/` is a copy of your LyricWall repo's `renderer/`, `sources.js` and `preload.js`, plus `engine.cjs`, which is generated from the non-window parts of LyricWall's `main.js` (Spotify login, now playing, LRCLIB lyrics, images). When LyricWall changes:

```bash
npm run sync-lyricwall -- ../lyricwall   # path to your LyricWall checkout
```

Dual-screen mode and auto-updates stay in the standalone LyricWall app; everything else runs inside the hub.

## Run in a browser instead

```bash
npm run dev          # http://127.0.0.1:5173
npm run build        # static site in dist/ (Netlify-ready)
npm run build:single # one self-contained HTML file in dist-single/
```

In a browser, LyricWall sources are Demo, the desktop bridge (`npm run bridge`), Spotify Web API (PKCE), or an embedded LyricWall URL.

## What's customizable

- **Layouts**: 13 pre-made layouts (Lo-fi Night, Cat Room, Zen, Dot Matrix, Deep Focus, Music Stage, Rainy Café, Pixel Pals, Neon Arcade, Terminal, Exam Cram, Editorial, Command Center), filterable by vibe. **Save your own** with a name, update, rename, delete, export/import as JSON. Applying a layout never deletes your tasks or notes.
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
| L | LyricWall |
| F | Fullscreen |
| Esc | Close panels |

## Landing page

`site/` is the website (Netlify publishes it, see `netlify.toml`). It's built like LyricWall's site, with anime.js. `npm run build:site` regenerates `site/index.html` from `site/index.template.html` (the animated icon and pixel pets come from the app's own sprites) and builds the live demo into `site/app/`.

## Project map

```
electron/main.cjs        desktop window, displays, LyricWall view, IPC
electron/preload.cjs     window.hub API for the React app
lyricwall/               LyricWall (synced from its repo)
src/store.js             all state, layouts, scenes, timer (localStorage)
src/scenes.js            pre-made layouts
src/components/          grid, free canvas, drawers, panels
src/widgets/             widgets + their settings
src/pets/                pixel pets and their animations
src/wallpapers/          live and pixel-art wallpapers
src/lib/fonts.js         bundled fonts
```
