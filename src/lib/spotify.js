// Spotify Web API with Authorization Code + PKCE (no client secret, runs fully in the browser).
// Setup: create an app at developer.spotify.com, add this page's exact URL as a Redirect URI
// (e.g. http://127.0.0.1:5173/), paste the Client ID into the LyricWall widget settings.
import { safeStorage } from './util'

const TOKEN_KEY = 'studyhub-spotify-token'
const VERIFIER_KEY = 'studyhub-spotify-verifier'
const CLIENT_KEY = 'studyhub-spotify-client'
const SCOPES = 'user-read-currently-playing user-read-playback-state'

export const redirectUri = () => window.location.origin + window.location.pathname

const b64url = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

export async function connectSpotify(clientId) {
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)))
  const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
  safeStorage.setItem(VERIFIER_KEY, verifier)
  safeStorage.setItem(CLIENT_KEY, clientId)
  const q = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri(),
    code_challenge_method: 'S256',
    code_challenge: challenge,
    scope: SCOPES,
  })
  window.location.href = `https://accounts.spotify.com/authorize?${q}`
}

export function disconnectSpotify() {
  safeStorage.removeItem(TOKEN_KEY)
}

export function hasSpotifyToken() {
  return !!safeStorage.getItem(TOKEN_KEY)
}

async function tokenRequest(body) {
  const r = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  })
  if (!r.ok) throw new Error('token ' + r.status)
  const j = await r.json()
  const prev = JSON.parse(safeStorage.getItem(TOKEN_KEY) || '{}')
  const tok = {
    access: j.access_token,
    refresh: j.refresh_token || prev.refresh,
    expires: Date.now() + (j.expires_in - 60) * 1000,
  }
  safeStorage.setItem(TOKEN_KEY, JSON.stringify(tok))
  return tok
}

// Call once on app load: finishes the redirect flow if ?code= is present.
export async function completeSpotifyLogin() {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  if (!code) return false
  const verifier = safeStorage.getItem(VERIFIER_KEY)
  const clientId = safeStorage.getItem(CLIENT_KEY)
  window.history.replaceState({}, '', redirectUri())
  if (!verifier || !clientId) return false
  await tokenRequest({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri(),
    client_id: clientId,
    code_verifier: verifier,
  })
  return true
}

async function accessToken() {
  let tok = JSON.parse(safeStorage.getItem(TOKEN_KEY) || 'null')
  if (!tok) return null
  if (Date.now() > tok.expires && tok.refresh) {
    tok = await tokenRequest({
      grant_type: 'refresh_token',
      refresh_token: tok.refresh,
      client_id: safeStorage.getItem(CLIENT_KEY),
    })
  }
  return tok.access
}

export async function spotifyNowPlaying() {
  const token = await accessToken()
  if (!token) return { error: 'not-connected' }
  const r = await fetch('https://api.spotify.com/v1/me/player/currently-playing?additional_types=episode', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (r.status === 204) return null
  if (r.status === 401) return { error: 'expired' }
  if (!r.ok) return { error: 'http-' + r.status }
  const j = await r.json()
  const it = j.item
  if (!it) return null
  return {
    id: it.id,
    title: it.name,
    artist: (it.artists || []).map((a) => a.name).join(', ') || it.show?.name || '',
    album: it.album?.name || '',
    art: it.album?.images?.[0]?.url || it.images?.[0]?.url || null,
    durationMs: it.duration_ms,
    progressMs: j.progress_ms,
    isPlaying: j.is_playing,
  }
}
