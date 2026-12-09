// Synthesized ambient soundscapes + chime, all Web Audio, no audio files.
let ctx = null
let master = null
const playing = {} // name -> { stop() }

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0.6
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function noiseBuffer(type = 'white', seconds = 4) {
  const c = getCtx()
  const len = c.sampleRate * seconds
  const buf = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (type === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.969 * b2 + w * 0.153852
        b3 = 0.8665 * b3 + w * 0.3104856
        b4 = 0.55 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.016898
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
        b6 = w * 0.115926
      } else if (type === 'brown') {
        last = (last + 0.02 * w) / 1.02
        d[i] = last * 3.5
      } else d[i] = w
    }
  }
  return buf
}

const buffers = {}
const getBuf = (t) => (buffers[t] ||= noiseBuffer(t))

function loopNoise(type, dest) {
  const c = getCtx()
  const src = c.createBufferSource()
  src.buffer = getBuf(type)
  src.loop = true
  src.connect(dest)
  src.start()
  return src
}

function fadeOutAndStop(gain, nodes, timers = []) {
  const c = getCtx()
  gain.gain.cancelScheduledValues(c.currentTime)
  gain.gain.setValueAtTime(gain.gain.value, c.currentTime)
  gain.gain.linearRampToValueAtTime(0, c.currentTime + 0.8)
  timers.forEach(clearInterval)
  setTimeout(() => {
    nodes.forEach((n) => {
      try { n.stop?.() } catch {}
      try { n.disconnect() } catch {}
    })
    gain.disconnect()
  }, 900)
}

function out(volume) {
  const c = getCtx()
  const g = c.createGain()
  g.gain.value = 0
  g.gain.linearRampToValueAtTime(volume, c.currentTime + 1.2)
  g.connect(master)
  return g
}

const SOUNDS = {
  rain(vol) {
    const c = getCtx()
    const g = out(vol)
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000
    const hiss = c.createGain(); hiss.gain.value = 0.5
    hp.connect(lp).connect(hiss).connect(g)
    const s1 = loopNoise('pink', hp)
    const rumbleF = c.createBiquadFilter(); rumbleF.type = 'lowpass'; rumbleF.frequency.value = 260
    const rumble = c.createGain(); rumble.gain.value = 0.55
    rumbleF.connect(rumble).connect(g)
    const s2 = loopNoise('brown', rumbleF)
    // individual drops on the glass
    const drops = setInterval(() => {
      const n = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < n; i++) {
        const t = c.currentTime + Math.random() * 0.25
        const src = c.createBufferSource(); src.buffer = getBuf('white')
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'
        bp.frequency.value = 2500 + Math.random() * 3500; bp.Q.value = 6
        const dg = c.createGain()
        dg.gain.setValueAtTime(0, t)
        dg.gain.linearRampToValueAtTime(0.25 * Math.random(), t + 0.004)
        dg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
        src.connect(bp).connect(dg).connect(g)
        src.start(t, Math.random() * 3, 0.08)
      }
    }, 140)
    return { stop: () => fadeOutAndStop(g, [s1, s2], [drops]) }
  },

  cafe(vol) {
    const c = getCtx()
    const g = out(vol)
    const room = c.createBiquadFilter(); room.type = 'lowpass'; room.frequency.value = 900
    const roomG = c.createGain(); roomG.gain.value = 0.5
    room.connect(roomG).connect(g)
    const s1 = loopNoise('brown', room)
    // murmur: band-limited noise with slow random swells, like voices across a room
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 1.2
    const mur = c.createGain(); mur.gain.value = 0.25
    bp.connect(mur).connect(g)
    const s2 = loopNoise('pink', bp)
    const swell = setInterval(() => {
      const t = c.currentTime
      mur.gain.linearRampToValueAtTime(0.12 + Math.random() * 0.3, t + 0.6)
      bp.frequency.linearRampToValueAtTime(380 + Math.random() * 380, t + 0.6)
    }, 650)
    // cups and spoons
    const clink = setInterval(() => {
      if (Math.random() > 0.35) return
      const t = c.currentTime + Math.random()
      const base = 2200 + Math.random() * 1800
      ;[1, 2.76].forEach((m, i) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = base * m
        const og = c.createGain()
        og.gain.setValueAtTime(0, t)
        og.gain.linearRampToValueAtTime((0.05 + Math.random() * 0.04) / (i + 1), t + 0.003)
        og.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
        o.connect(og).connect(g)
        o.start(t); o.stop(t + 0.55)
      })
    }, 2200)
    return { stop: () => fadeOutAndStop(g, [s1, s2], [swell, clink]) }
  },

  lofi(vol) {
    const c = getCtx()
    const g = out(vol)
    const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 2400
    warm.connect(g)
    // vinyl crackle bed
    const hissF = c.createBiquadFilter(); hissF.type = 'highpass'; hissF.frequency.value = 3000
    const hissG = c.createGain(); hissG.gain.value = 0.025
    hissF.connect(hissG).connect(g)
    const hiss = loopNoise('white', hissF)

    const bpm = 76
    const beat = 60 / bpm
    const step = beat / 2 // eighth notes
    // Fmaj7 - Em7 - Dm7 - Cmaj7 (two bars each in eighths => 8 steps per chord)
    const chords = [
      [53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59],
    ]
    const bass = [41, 40, 38, 36]
    const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)
    let i = 0
    let next = c.currentTime + 0.1

    const keys = (notes, t, dur) => {
      notes.forEach((n, k) => {
        const o1 = c.createOscillator(); o1.type = 'triangle'; o1.frequency.value = mtof(n)
        const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(n) * 1.003
        const ng = c.createGain()
        const st = t + k * 0.012 // strum
        ng.gain.setValueAtTime(0, st)
        ng.gain.linearRampToValueAtTime(0.06, st + 0.03)
        ng.gain.exponentialRampToValueAtTime(0.02, st + dur * 0.6)
        ng.gain.exponentialRampToValueAtTime(0.0001, st + dur)
        o1.connect(ng); o2.connect(ng); ng.connect(warm)
        o1.start(st); o2.start(st); o1.stop(st + dur + 0.05); o2.stop(st + dur + 0.05)
      })
    }
    const bassNote = (n, t, dur) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(n)
      const bg = c.createGain()
      bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.22, t + 0.02)
      bg.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(bg).connect(warm); o.start(t); o.stop(t + dur + 0.05)
    }
    const kick = (t) => {
      const o = c.createOscillator(); o.type = 'sine'
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.18)
      const kg = c.createGain()
      kg.gain.setValueAtTime(0.5, t); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.32)
      o.connect(kg).connect(warm); o.start(t); o.stop(t + 0.35)
    }
    const snare = (t) => {
      const s = c.createBufferSource(); s.buffer = getBuf('white')
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8
      const sg = c.createGain()
      sg.gain.setValueAtTime(0.16, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      s.connect(f).connect(sg).connect(g); s.start(t, Math.random() * 2, 0.2)
    }
    const hat = (t, v) => {
      const s = c.createBufferSource(); s.buffer = getBuf('white')
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000
      const hg = c.createGain()
      hg.gain.setValueAtTime(v, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
      s.connect(f).connect(hg).connect(g); s.start(t, Math.random() * 2, 0.06)
    }

    const sched = setInterval(() => {
      while (next < c.currentTime + 0.25) {
        const pos = i % 32 // 4 chords x 8 eighths
        const chord = Math.floor(pos / 8)
        const inBar = pos % 8
        const swing = inBar % 2 === 1 ? step * 0.16 : 0
        const t = next + swing
        if (inBar === 0) { keys(chords[chord], t, step * 7.5); bassNote(bass[chord], t, step * 3) }
        if (inBar === 5) bassNote(bass[chord] + 7, t, step * 2)
        if (inBar === 0 || inBar === 3 || (inBar === 6 && chord % 2)) kick(t)
        if (inBar === 2 || inBar === 6) snare(t)
        hat(t, inBar % 2 ? 0.025 : 0.045)
        if (Math.random() < 0.15) {
          // vinyl pop
          const p = c.createBufferSource(); p.buffer = getBuf('white')
          const pg = c.createGain(); pg.gain.value = 0.05 + Math.random() * 0.06
          p.connect(pg).connect(g); p.start(t + Math.random() * step, Math.random(), 0.003)
        }
        next += step
        i++
      }
    }, 40)
    return { stop: () => fadeOutAndStop(g, [hiss], [sched]) }
  },
}

export function setAmbient(name, on, volume = 0.5) {
  if (on && !playing[name]) {
    try {
      playing[name] = SOUNDS[name](volume)
    } catch (e) {
      console.warn('audio failed', e)
    }
  } else if (!on && playing[name]) {
    playing[name].stop()
    delete playing[name]
  }
}

export function setMasterVolume(v) {
  if (master) master.gain.linearRampToValueAtTime(v, getCtx().currentTime + 0.15)
}

export function isAmbientPlaying(name) {
  return !!playing[name]
}

export function chime() {
  try {
    const c = getCtx()
    const t = c.currentTime + 0.02
    ;[659.25, 987.77, 1318.5].forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f
      const g = c.createGain()
      const st = t + i * 0.18
      g.gain.setValueAtTime(0, st)
      g.gain.linearRampToValueAtTime(0.18, st + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, st + 1.6)
      o.connect(g).connect(master)
      o.start(st); o.stop(st + 1.7)
    })
  } catch {}
}
