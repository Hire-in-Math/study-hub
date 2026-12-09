// Bundled fonts (latin subset) so the app works offline. Registered once at startup.
import geist from '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'
import inter from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'
import manrope from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'
import outfit from '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2'
import space_grotesk from '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2'
import syne from '@fontsource-variable/syne/files/syne-latin-wght-normal.woff2'
import unbounded from '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2'
import archivo from '@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2'
import fraunces from '@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2'
import playfair_display from '@fontsource-variable/playfair-display/files/playfair-display-latin-wght-normal.woff2'
import geist_mono from '@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2'
import jetbrains_mono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2'
import orbitron from '@fontsource-variable/orbitron/files/orbitron-latin-wght-normal.woff2'
import doto from '@fontsource-variable/doto/files/doto-latin-wght-normal.woff2'
import pixelify_sans from '@fontsource-variable/pixelify-sans/files/pixelify-sans-latin-wght-normal.woff2'
import caveat from '@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2'
import instrument_serif_400 from '@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2'
import dm_serif_display_400 from '@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2'
import space_mono_400 from '@fontsource/space-mono/files/space-mono-latin-400-normal.woff2'
import space_mono_700 from '@fontsource/space-mono/files/space-mono-latin-700-normal.woff2'
import bebas_neue_400 from '@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2'
import vt323_400 from '@fontsource/vt323/files/vt323-latin-400-normal.woff2'
import silkscreen_400 from '@fontsource/silkscreen/files/silkscreen-latin-400-normal.woff2'
import silkscreen_700 from '@fontsource/silkscreen/files/silkscreen-latin-700-normal.woff2'
import monoton_400 from '@fontsource/monoton/files/monoton-latin-400-normal.woff2'
import major_mono_display_400 from '@fontsource/major-mono-display/files/major-mono-display-latin-400-normal.woff2'

const FACES = [
  ['Geist', geist, '100 900'],
  ['Inter', inter, '100 900'],
  ['Manrope', manrope, '100 900'],
  ['Outfit', outfit, '100 900'],
  ['Space Grotesk', space_grotesk, '100 900'],
  ['Syne', syne, '100 900'],
  ['Unbounded', unbounded, '100 900'],
  ['Archivo', archivo, '100 900'],
  ['Fraunces', fraunces, '100 900'],
  ['Playfair Display', playfair_display, '100 900'],
  ['Geist Mono', geist_mono, '100 900'],
  ['JetBrains Mono', jetbrains_mono, '100 900'],
  ['Orbitron', orbitron, '100 900'],
  ['Doto', doto, '100 900'],
  ['Pixelify Sans', pixelify_sans, '100 900'],
  ['Caveat', caveat, '100 900'],
  ['Instrument Serif', instrument_serif_400, '400'],
  ['DM Serif Display', dm_serif_display_400, '400'],
  ['Space Mono', space_mono_400, '400'],
  ['Space Mono', space_mono_700, '700'],
  ['Bebas Neue', bebas_neue_400, '400'],
  ['VT323', vt323_400, '400'],
  ['Silkscreen', silkscreen_400, '400'],
  ['Silkscreen', silkscreen_700, '700'],
  ['Monoton', monoton_400, '400'],
  ['Major Mono Display', major_mono_display_400, '400'],
]

export const FONTS = [
  { name: 'Geist', cat: 'sans', display: 200 },
  { name: 'Inter', cat: 'sans', display: 200 },
  { name: 'Manrope', cat: 'sans', display: 200 },
  { name: 'Outfit', cat: 'sans', display: 200 },
  { name: 'Space Grotesk', cat: 'sans', display: 300 },
  { name: 'Syne', cat: 'sans', display: 400 },
  { name: 'Unbounded', cat: 'sans', display: 300 },
  { name: 'Archivo', cat: 'sans', display: 200 },
  { name: 'Instrument Serif', cat: 'serif', display: 400 },
  { name: 'Fraunces', cat: 'serif', display: 300 },
  { name: 'Playfair Display', cat: 'serif', display: 400 },
  { name: 'DM Serif Display', cat: 'serif', display: 400 },
  { name: 'Geist Mono', cat: 'mono', display: 200 },
  { name: 'JetBrains Mono', cat: 'mono', display: 200 },
  { name: 'Space Mono', cat: 'mono', display: 400 },
  { name: 'Bebas Neue', cat: 'display', display: 400 },
  { name: 'Orbitron', cat: 'display', display: 400 },
  { name: 'Doto', cat: 'display', display: 500 },
  { name: 'Pixelify Sans', cat: 'display', display: 400 },
  { name: 'VT323', cat: 'display', display: 400 },
  { name: 'Silkscreen', cat: 'display', display: 400 },
  { name: 'Caveat', cat: 'display', display: 500 },
  { name: 'Monoton', cat: 'display', display: 400 },
  { name: 'Major Mono Display', cat: 'display', display: 400 },
]

export const FONT_CATS = { sans: 'Sans', serif: 'Serif', mono: 'Mono', display: 'Display' }

const FALLBACK = { sans: 'ui-sans-serif, system-ui, sans-serif', serif: 'ui-serif, Georgia, serif', mono: 'ui-monospace, monospace', display: 'ui-sans-serif, system-ui, sans-serif' }

export const fontStack = (name) => {
  const f = FONTS.find((x) => x.name === name) || FONTS[0]
  return `'${f.name}', ${FALLBACK[f.cat]}`
}
export const displayWeight = (name) => (FONTS.find((x) => x.name === name) || FONTS[0]).display

export function registerFonts() {
  if (document.getElementById('hub-fonts')) return
  const css = FACES.map(([fam, url, w]) => `@font-face{font-family:'${fam}';src:url(${url}) format('woff2');font-weight:${w};font-style:normal;font-display:swap}`).join('\n')
  const el = document.createElement('style')
  el.id = 'hub-fonts'
  el.textContent = css
  document.head.appendChild(el)
}
