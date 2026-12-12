// Music for the LyricWall widget: what's playing (this computer's player or a Spotify login),
// synced lyrics from LRCLIB, play/pause/skip, and album art. Started from LyricWall's engine.
const Local = require('./sources.cjs');
const { app, shell } = require('electron');
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const REDIRECT_URI = 'http://127.0.0.1:8888/callback';
const SCOPES = 'user-read-currently-playing user-read-playback-state user-modify-playback-state';
const storeFile = () => path.join(app.getPath('userData'), 'music.json');
const oldStoreFile = () => path.join(app.getPath('userData'), 'lyricwall.json'); // before 2.1

let win;
let store = {};

function loadStore() {
  for (const f of [storeFile(), oldStoreFile()]) {
    try { store = JSON.parse(fs.readFileSync(f, 'utf8')); return; } catch { store = {}; }
  }
}
function saveStore() {
  fs.mkdirSync(path.dirname(storeFile()), { recursive: true });
  fs.writeFileSync(storeFile(), JSON.stringify(store, null, 2));
}


// ---------- Spotify auth (PKCE, no client secret needed) ----------
const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function tokenRequest(params) {
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    // the saved login no longer works (revoked, or the Spotify app changed): ask the user to reconnect
    if (params.grant_type === 'refresh_token' && /invalid_grant|invalid_client/.test(json.error || '')) {
      store = { clientId: store.clientId, scopes: store.scopes, source: store.source, launchFullscreen: store.launchFullscreen }; saveStore();
      const e = new Error('auth'); e.auth = true; throw e;
    }
    throw new Error(json.error_description || json.error || 'Token request failed');
  }
  store.accessToken = json.access_token;
  store.expiresAt = Date.now() + (json.expires_in - 60) * 1000;
  if (json.refresh_token) store.refreshToken = json.refresh_token;
  saveStore();
}

function login(clientId) {
  return new Promise((resolve, reject) => {
    store.clientId = clientId.trim();
    saveStore();
    const verifier = b64url(crypto.randomBytes(48));
    const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
    const state = b64url(crypto.randomBytes(12));

    const server = http.createServer(async (req, res) => {
      const url = new URL(req.url, REDIRECT_URI);
      if (url.pathname !== '/callback') { res.writeHead(404); return res.end(); }
      const code = url.searchParams.get('code');
      const err = url.searchParams.get('error');
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<body style="background:#000;color:#fff;font-family:sans-serif;display:grid;place-items:center;height:100vh"><h2>You\'re in. Go back to Study Hub ✨</h2></body>');
      server.close();
      if (err || url.searchParams.get('state') !== state) return reject(new Error(err || 'State mismatch'));
      try {
        store.scopes = SCOPES;
        await tokenRequest({ grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI, client_id: store.clientId, code_verifier: verifier });
        if (win) { win.show(); win.focus(); }
        resolve(true);
      } catch (e) { reject(e); }
    });
    server.on('error', reject);
    server.listen(8888, '127.0.0.1', () => {
      const q = new URLSearchParams({
        client_id: store.clientId, response_type: 'code', redirect_uri: REDIRECT_URI,
        code_challenge_method: 'S256', code_challenge: challenge, scope: SCOPES, state,
      });
      shell.openExternal('https://accounts.spotify.com/authorize?' + q.toString());
    });
  });
}

// ---------- Playback controls (Spotify Premium required) ----------
async function control(action, arg) {
  const token = await accessToken();
  if (!token) return { ok: false, error: 'Not logged in' };
  const map = {
    play: ['PUT', '/me/player/play'], pause: ['PUT', '/me/player/pause'],
    next: ['POST', '/me/player/next'], previous: ['POST', '/me/player/previous'],
    seek: ['PUT', '/me/player/seek?position_ms=' + Math.max(0, Math.round(+arg || 0))],
    volume: ['PUT', '/me/player/volume?volume_percent=' + Math.max(0, Math.min(100, Math.round(+arg || 0)))],
  };
  const [method, p] = map[action] || [];
  if (!method) return { ok: false, error: 'Unknown action' };
  const res = await fetch('https://api.spotify.com/v1' + p, { method, headers: { Authorization: 'Bearer ' + token } });
  if (res.ok || res.status === 204) return { ok: true };
  if (res.status === 403) return { ok: false, error: 'Controls need Spotify Premium' };
  if (res.status === 404) return { ok: false, error: 'No active Spotify device' };
  if (res.status === 401) return { ok: false, error: 'Reconnect Spotify to enable controls (Shift+L)' };
  return { ok: false, error: 'Spotify error ' + res.status };
}

// Only one refresh at a time: Spotify replaces the refresh token on every use,
// so two parallel refreshes would make the second one fail.
let refreshing = null;
async function accessToken() {
  if (!store.refreshToken) return null;
  if (!store.accessToken || Date.now() > store.expiresAt) {
    refreshing ||= tokenRequest({ grant_type: 'refresh_token', refresh_token: store.refreshToken, client_id: store.clientId })
      .finally(() => { refreshing = null; });
    try { await refreshing; } catch (e) { if (e.auth) return null; throw e; }
  }
  return store.accessToken;
}
let retryUntil = 0; // Spotify rate limit backoff

// ---------- Music source ----------
// 'local'   = whatever's playing in Apple Music / the Spotify app on this computer (no account needed)
// 'spotify' = Spotify Web API (Premium, follows any device). People who set up Spotify before 1.3 keep it.
function musicSource() {
  if (store.source) return store.source;
  return store.refreshToken ? 'spotify' : null;
}

// ---------- Now playing ----------
async function nowPlaying() {
  if (Date.now() < retryUntil) return { error: 'ratelimit' };
  const token = await accessToken();
  if (!token) return { error: 'auth' };
  let res;
  try {
    res = await fetch('https://api.spotify.com/v1/me/player?additional_types=episode', { headers: { Authorization: 'Bearer ' + token } });
  } catch { return { error: 'offline' }; }
  if (res.status === 204) return { idle: true, reason: 'nothing' };
  if (res.status === 401) { store.expiresAt = 0; return { error: 'retry' }; }
  if (res.status === 429) { retryUntil = Date.now() + (+res.headers.get('retry-after') || 5) * 1000; return { error: 'ratelimit' }; }
  if (!res.ok) return { error: 'http ' + res.status };
  const j = await res.json();
  const t = j.item;
  const device = j.device ? { name: j.device.name, type: j.device.type, volume: j.device.volume_percent, canVolume: j.device.supports_volume !== false } : null;
  if (j.currently_playing_type === 'episode') return { idle: true, reason: 'podcast', device };
  if (j.currently_playing_type === 'ad') return { idle: true, reason: 'ad', device };
  if (!t || j.currently_playing_type !== 'track') return { idle: true, reason: 'nothing', device };
  return {
    id: t.id,
    title: t.name,
    artist: t.artists.map((a) => a.name).join(', '),
    mainArtist: t.artists[0]?.name || '',
    artistId: t.artists[0]?.id || '',
    explicit: !!t.explicit,
    album: t.album?.name || '',
    art: t.album?.images?.[0]?.url || '',
    durationMs: t.duration_ms,
    progressMs: j.progress_ms,
    playing: j.is_playing,
    device,
    fetchedAt: Date.now(),
  };
}

// ---------- Lyrics (LRCLIB, free synced lyrics) ----------
const lyricCache = new Map();
async function lyrics({ id, title, mainArtist, album, durationMs }) {
  if (lyricCache.has(id)) return lyricCache.get(id);
  const headers = { 'User-Agent': 'StudyHub/2.1 (personal desktop app)' };
  let result = null;
  try {
    const q = new URLSearchParams({ track_name: title, artist_name: mainArtist, album_name: album, duration: Math.round(durationMs / 1000) });
    let r = await fetch('https://lrclib.net/api/get?' + q, { headers });
    if (r.ok) result = await r.json();
    // fallbacks: a cleaned-up title ("Song - 2011 Remaster (feat. X)" -> "Song"), then a free-text search
    const clean = title.replace(/\s*[\(\[].*?(feat|with|remaster|version|edit|live|mono|stereo|remix).*?[\)\]]/gi, '').replace(/\s+-\s+.*$/, '').trim();
    const near = (x) => Math.abs((x.duration || 0) - durationMs / 1000) < 8;
    for (const sq of [{ track_name: clean, artist_name: mainArtist }, { q: `${clean} ${mainArtist}` }]) {
      if (result && result.syncedLyrics) break;
      r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams(sq), { headers });
      if (r.ok) {
        const list = await r.json();
        result = list.find((x) => x.syncedLyrics && near(x)) || list.find((x) => x.syncedLyrics) || result || list[0];
      }
    }
  } catch (e) { /* offline etc. */ }
  const out = { synced: result?.syncedLyrics || null, plain: result?.plainLyrics || null, instrumental: !!result?.instrumental };
  lyricCache.set(id, out);
  if (!out.synced) setTimeout(() => { if (lyricCache.get(id) === out) lyricCache.delete(id); }, 5 * 60 * 1000);
  return out;
}

// ---------- Album art as data URL (lets the renderer read colors without CORS issues) ----------
const imgCache = new Map();
async function fetchImage(url) {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  if (imgCache.has(url)) return imgCache.get(url);
  try {
    const r = await fetch(url);
    const buf = Buffer.from(await r.arrayBuffer());
    const data = `data:${r.headers.get('content-type') || 'image/jpeg'};base64,${buf.toString('base64')}`;
    imgCache.set(url, data);
    if (imgCache.size > 30) imgCache.delete(imgCache.keys().next().value);
    return data;
  } catch { return url; }
}

module.exports = {
  setWindow: (w) => { win = w; },
  loadStore, saveStore,
  getStore: () => store,
  musicSource, nowPlaying, lyrics, fetchImage, control, login, Local, SCOPES,
};
