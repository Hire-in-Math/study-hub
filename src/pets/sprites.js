// Original pixel-art pets. Each sprite is rows of characters mapped through a coat palette:
// o outline · b body · d darker · l light · p pink · e eye · w eye shine · r collar · y beak/feet
// Only the sitting pose is drawn by hand; blinking, sleeping and happy faces are derived from it.

const CAT = [
  '..o.......o......',
  '.obo.....obo.....',
  '.obpo...opbo.....',
  '.obbbooobbbo.....',
  'obbdbbbbbdbbo....',
  'obbewbbbewbbo....',
  'obbeebbbeebbo....',
  'obbbbbpbbbbbo....',
  '.obbblllbbbo.....',
  '..obbbbbbbo......',
  '.obbbbbbbbbo...o.',
  'obbbllllbbbbo.obo',
  'obbbllllbbbbo.obo',
  'obbblllbbbbboodbo',
  'obbllbbbllbbbbbo.',
  '.ooooooooooooooo.',
]
const CAT_SLEEP = [
  '..o...o............',
  '.obo.obo...........',
  '.opbobpo...........',
  '.obbbbbbbooooooo...',
  'obbbbbbbbbdbbbbbo..',
  'obddbddbbbbdbbbbbo.',
  'obbbpbbbbbbbdbbbbbo',
  'obllllbddddddddbbbo',
  '.oooooooooooooooooo',
]

const DOG = [
  '.....ooooooo.....',
  '...oobbbbbbboo...',
  '..oddbbbbbbbddo..',
  '.odddbbbbbbbdddo.',
  '.odddbewbewbdddo.',
  '.odddbeebeebdddo.',
  '..oddlllllllddo..',
  '...odllooolldo...',
  '....olllplllo....',
  '...orrrrrrrrro...',
  '..obbbbbbbbbbbo.o',
  '..obbblllllbbbobo',
  '..obbblllllbbboo.',
  '..obbblllllbbbo..',
  '..obllbbbbbllbo..',
  '...ooooooooooo...',
]

const BUNNY = [
  '...oo.....oo.....',
  '..obbo...obbo....',
  '..obpo...opbo....',
  '..obpo...opbo....',
  '..obpo...opbo....',
  '..obbo...obbo....',
  '.obbbbooobbbbo...',
  'obbbbbbbbbbbbbo..',
  'obbewbbbbbewbbo..',
  'obbeebbbbbeebbo..',
  'obpbbbbpbbbbpbo..',
  '.obbbbbbbbbbbo...',
  '..obbblllbbbo....',
  '.obbblllllbbbo...',
  '.obbblllllbbbooo.',
  '.obbblllllbbbollo',
  '.obllbbbbbllbollo',
  '..ooooooooooo.oo.',
]

const FROG = [
  '..ooo.....ooo....',
  '.owwwo...owwwo...',
  '.owewo...owewo...',
  '.obbbooooobbbo...',
  'obbbbbbbbbbbbbo..',
  'obpbbbbbbbbbpbo..',
  'obbbooooooobbbo..',
  'obbbbbbbbbbbbbo..',
  'obblllllllllbbo..',
  'obbblllllllbbbo..',
  'oddbbbbbbbbbddo..',
  'odddoooooooodddo.',
  '.ooo.......ooo...',
]

const DUCK = [
  '.....oooo........',
  '....obbbbo.......',
  '...obbbbbbo......',
  '...obbbewbo......',
  '...obbbeebooo....',
  '...obbbbbbyyyo...',
  '...obbbbbbooo....',
  '....obbbbbo......',
  '.oo.obbbbbbo.....',
  'obbobbbbbbbbo....',
  'obbbbbdddbbbbo...',
  '.obbbddddbbbbo...',
  '.obbbbdddbbbbo...',
  '..obbbbbbbbbo....',
  '...ooooooooo.....',
  '....yy...yy......',
]

const GHOST = [
  '....oooooo....',
  '..oobbbbbboo..',
  '.obbbbbbbbbbo.',
  'obbbbbbbbbbbbo',
  'obbewbbbbewbbo',
  'obbeebbbbeebbo',
  'obpbbbbbbbbpbo',
  'obbbbboobbbbbo',
  'obbbbbbbbbbbbo',
  'obbbbbbbbbbbbo',
  'obbbbbbbbbbbbo',
  'obbbbbbbbbbbbo',
  'obbobbbobbbobo',
  '.oo.ooo.ooo.o.',
]

const shine = { e: '#1b1b22', w: '#ffffff' }

export const SPECIES = {
  cat: {
    name: 'Cat',
    sit: CAT,
    sleep: CAT_SLEEP,
    coats: {
      ginger: { o: '#24171a', b: '#f2a65a', d: '#d9803a', l: '#fde6cc', p: '#ff9fae', ...shine },
      gray: { o: '#1b1d24', b: '#a9afbd', d: '#868c9b', l: '#e9ebf0', p: '#ffa8b8', ...shine },
      black: { o: '#0b0b10', b: '#34343f', d: '#262630', l: '#55556a', p: '#ff9fb5', e: '#f7d154', w: '#fff8d6' },
      cream: { o: '#2a2320', b: '#f3ead9', d: '#dccfb8', l: '#ffffff', p: '#ffadbd', ...shine },
    },
  },
  dog: {
    name: 'Dog',
    sit: DOG,
    coats: {
      shiba: { o: '#25170f', b: '#e8a35c', d: '#c4793a', l: '#fff3e0', p: '#ff8fa3', r: '#5b8cff', ...shine },
      choco: { o: '#1d120c', b: '#8a5a3b', d: '#5e3a25', l: '#d9b48f', p: '#ff8fa3', r: '#ff6b6b', ...shine },
      snow: { o: '#22232a', b: '#f4f1ec', d: '#3a3a46', l: '#ffffff', p: '#ff8fa3', r: '#ffb84d', ...shine },
      golden: { o: '#2a1c0c', b: '#f2c46b', d: '#d9a14a', l: '#fff4d6', p: '#ff8fa3', r: '#4fd1c5', ...shine },
    },
  },
  bunny: {
    name: 'Bunny',
    sit: BUNNY,
    coats: {
      snow: { o: '#2a2329', b: '#f6f3ef', d: '#e2ddd6', l: '#ffffff', p: '#ffb3c4', ...shine },
      mocha: { o: '#21160f', b: '#b98a62', d: '#9a6f4b', l: '#f1dcc4', p: '#ffadbd', ...shine },
      smoke: { o: '#1b1d24', b: '#a3a8b4', d: '#8a8f9b', l: '#e7e9ee', p: '#ffb3c4', ...shine },
      night: { o: '#0b0b10', b: '#3a3a46', d: '#2a2a33', l: '#6b6b7a', p: '#ff9fb5', e: '#e8e8ff', w: '#ffffff' },
    },
  },
  frog: {
    name: 'Frog',
    sit: FROG,
    coats: {
      leaf: { o: '#14240f', b: '#7cc56b', d: '#5aa04b', l: '#e8f5c8', p: '#ff9fb5', e: '#14240f', w: '#ffffff' },
      pond: { o: '#0f1a26', b: '#6fb3e8', d: '#4f8fc4', l: '#e0f1ff', p: '#ff9fb5', e: '#0f1a26', w: '#ffffff' },
      berry: { o: '#2a0f1c', b: '#f39bc0', d: '#d6759f', l: '#ffe3ef', p: '#ff6b9b', e: '#2a0f1c', w: '#ffffff' },
      lemon: { o: '#262008', b: '#f2d75c', d: '#d1b33a', l: '#fff8d6', p: '#ff9fb5', e: '#262008', w: '#ffffff' },
    },
  },
  duck: {
    name: 'Duck',
    sit: DUCK,
    coats: {
      sunny: { o: '#2a2108', b: '#ffd84d', d: '#f0b928', l: '#fff3b0', p: '#ff9fb5', y: '#ff8a3d', ...shine },
      cloud: { o: '#26262c', b: '#f6f3ef', d: '#dcd6cc', l: '#ffffff', p: '#ff9fb5', y: '#ff9b3d', ...shine },
      mint: { o: '#0f2620', b: '#9be8c8', d: '#6fcaa5', l: '#e6fff4', p: '#ff9fb5', y: '#ffb34d', ...shine },
    },
  },
  ghost: {
    name: 'Ghost',
    sit: GHOST,
    floats: true,
    coats: {
      boo: { o: '#2b2b3a', b: '#f4f4fb', d: '#dcdcec', l: '#ffffff', p: '#ffb3c4', ...shine },
      mint: { o: '#163028', b: '#bff5e0', d: '#9be8c8', l: '#ffffff', p: '#ffb3c4', ...shine },
      lilac: { o: '#2a2140', b: '#ddd0ff', d: '#c4b2ff', l: '#ffffff', p: '#ffb3c4', ...shine },
      peach: { o: '#3a2018', b: '#ffd6c2', d: '#ffbfa3', l: '#ffffff', p: '#ff8fa3', ...shine },
    },
  },
}

// closed eyes: top eye row becomes fur, lower eye rows become a lash line
export function closeEyes(rows) {
  let first = -1
  return rows.map((r, i) => {
    if (!/[ew]/.test(r)) return r
    if (first < 0) {
      first = i
      return r.replace(/[ew]/g, 'b')
    }
    return r.replace(/[ew]/g, 'o')
  })
}

export function frameFor(species, state, blink) {
  const sp = SPECIES[species] || SPECIES.cat
  if (state === 'sleep') return sp.sleep || closeEyes(sp.sit)
  if (blink || state === 'love' || state === 'vibe-close') return closeEyes(sp.sit)
  return sp.sit
}

export const firstCoat = (species) => Object.keys((SPECIES[species] || SPECIES.cat).coats)[0]
