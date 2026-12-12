import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store'
import { DEMO_LRC, DEMO_TRACK, demoArt, extractPalette, fetchLyrics, parseLrc } from './media'
import { completeSpotifyLogin, spotifyNowPlaying } from './spotify'

// ?t=seconds starts the demo song partway in (used for the website's layout previews)
const demoStart = Date.now() - (Number(new URLSearchParams(typeof location !== 'undefined' ? location.search : '').get('t')) || 0) * 1000
const demoLines = parseLrc(DEMO_LRC)
const DEMO_ART = demoArt()

const trackKey = (np) => (np ? `${np.title}::${np.artist}` : '')
const artCache = new Map()

// Mounted once in <App/>. Keeps store.nowPlaying / store.lyrics / store.palette current.
export function useNowPlayingEngine() {
  const source = useStore((s) => s.lyric.source)
  const bridgeUrl = useStore((s) => s.lyric.bridgeUrl)
  const lastKey = useRef('')

  // finish a Spotify redirect if we just came back from accounts.spotify.com
  useEffect(() => {
    completeSpotifyLogin()
      .then((ok) => ok && useStore.getState().showToast('Spotify connected'))
      .catch(() => useStore.getState().showToast('Spotify login failed'))
  }, [])

  useEffect(() => {
    const set = useStore.setState
    let alive = true
    let timer = 0
    lastKey.current = ''

    const apply = async (np, lrcText) => {
      if (!alive) return
      if (!np || np.error) {
        set({ nowPlaying: np })
        return
      }
      const k = trackKey(np)
      set({ nowPlaying: { ...np, at: np.sampledAt || Date.now() } })
      if (k !== lastKey.current) {
        lastKey.current = k
        set({ lyrics: { status: 'loading', lines: [] } })
        const artSrc = np.source === 'app' && np.art && !np.art.startsWith('data:') ? window.hub.fetchImage(np.art) : Promise.resolve(np.art)
        artSrc.then((u) => extractPalette(u)).then((p) => alive && set({ palette: p }))
        let res
        if (lrcText) res = { status: 'synced', lines: parseLrc(lrcText) }
        else if (np.source === 'app' && window.hub?.lyrics) {
          const l = await window.hub.lyrics({ id: np.id, title: np.title, mainArtist: np.mainArtist || np.artist, album: np.album, durationMs: np.durationMs })
          res = l?.synced ? { status: 'synced', lines: parseLrc(l.synced) }
            : l?.plain ? { status: 'plain', lines: l.plain.split('\n').map((text) => ({ t: -1, text })) }
            : l?.instrumental ? { status: 'instrumental', lines: [] } : { status: 'none', lines: [] }
        } else res = await fetchLyrics(np)
        if (alive && lastKey.current === k) set({ lyrics: res })
      }
    }

    if (source === 'app' && window.hub?.nowPlaying) {
      // Desktop app: LyricWall's own engine (Spotify / Apple Music on this computer, or a Spotify login)
      const poll = async () => {
        try {
          const t = await window.hub.nowPlaying()
          if (!t || t.idle) return apply(null)
          if (t.error) return apply({ error: t.error === 'permission' ? 'permission' : t.error === 'auth' ? 'not-connected' : 'player', app: t.app })
          const np = {
            id: t.id, title: t.title, artist: t.artist, mainArtist: t.mainArtist, album: t.album,
            art: t.art || null, durationMs: t.durationMs, progressMs: t.progressMs,
            sampledAt: t.fetchedAt, isPlaying: !!t.playing, source: 'app', app: t.app,
          }
          if (np.art && !np.art.startsWith('data:')) {
            const cached = artCache.get(np.art)
            if (cached) np.art = cached
            else window.hub.fetchImage(np.art).then((d) => d && artCache.set(t.art, d))
          }
          apply(np)
        } catch {
          apply({ error: 'player' })
        }
      }
      poll()
      timer = setInterval(poll, 1000)
    } else if (source === 'demo') {
      set({ palette: DEMO_TRACK.palette, lyrics: { status: 'synced', lines: demoLines } })
      lastKey.current = 'demo'
      const tickDemo = () =>
        set({
          nowPlaying: {
            ...DEMO_TRACK,
            art: DEMO_ART,
            progressMs: (Date.now() - demoStart) % DEMO_TRACK.durationMs,
            at: Date.now(),
            isPlaying: true,
            source: 'demo',
          },
        })
      tickDemo()
      timer = setInterval(tickDemo, 5000)
    } else if (source === 'spotify') {
      const poll = async () => {
        try {
          const np = await spotifyNowPlaying()
          apply(np ? { ...np, source: 'spotify' } : null)
        } catch {
          apply({ error: 'network' })
        }
      }
      poll()
      timer = setInterval(poll, 3000)
    } else if (source === 'bridge') {
      const poll = async () => {
        const ac = new AbortController()
        const to = setTimeout(() => ac.abort(), 1500)
        try {
          const r = await fetch(bridgeUrl, { signal: ac.signal, cache: 'no-store' })
          const j = r.ok ? await r.json() : null
          if (!j || !j.title) apply(null)
          else
            apply(
              {
                title: j.title,
                artist: j.artist || '',
                album: j.album || '',
                art: j.artUrl || j.art || null,
                durationMs: j.durationMs || 0,
                progressMs: j.positionMs ?? j.progressMs ?? 0,
                sampledAt: j.sampledAt,
                isPlaying: j.isPlaying !== false,
                source: 'bridge',
              },
              j.lrc,
            )
        } catch {
          apply({ error: 'bridge-offline' })
        } finally {
          clearTimeout(to)
        }
      }
      poll()
      timer = setInterval(poll, 1000)
    } else {
      set({ nowPlaying: null })
    }

    // postMessage bridge: an existing LyricWall page (iframe or opener) can push now-playing here
    const onMsg = (e) => {
      const d = e.data
      if (!d || d.type !== 'lyricwall:nowplaying' || source === 'demo') return
      const p = d.payload || {}
      apply(
        {
          title: p.title, artist: p.artist || '', album: p.album || '', art: p.artUrl || p.art || null,
          durationMs: p.durationMs || 0, progressMs: p.positionMs ?? p.progressMs ?? 0,
          isPlaying: p.isPlaying !== false, source: 'postMessage',
        },
        p.lrc,
      )
    }
    window.addEventListener('message', onMsg)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('message', onMsg)
    }
  }, [source, bridgeUrl])
}

export function positionOf(np, now = Date.now()) {
  if (!np || np.error) return 0
  const p = (np.progressMs || 0) + (np.isPlaying ? now - (np.at || now) : 0)
  if (np.source === 'demo') return p % np.durationMs
  return np.durationMs ? Math.min(p, np.durationMs) : p
}

export function usePosition(interval = 200) {
  const np = useStore((s) => s.nowPlaying)
  const offset = useStore((s) => s.lyric.offsetMs)
  const [, force] = useState(0)
  useEffect(() => {
    const id = setInterval(() => force((x) => x + 1), interval)
    return () => clearInterval(id)
  }, [interval])
  return positionOf(np) + (offset || 0)
}
