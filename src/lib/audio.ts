import { App } from '@capacitor/app'
import { isNative } from '@/platform/native'
import { useSettingsStore } from '@/store/useSettingsStore'

/**
 * Sons de My Little Space, entièrement synthétisés (Web Audio) : aucun fichier,
 * aucune licence, poids zéro. Plus tard, un thème pourra fournir de vrais
 * enregistrements (themes/<theme>/audio/…) sans changer les appels ci-dessous.
 *
 * - Bruitages : pop (mascotte), tick (UI), chime (réussite), page (carnet).
 * - Ambiance : jour = brise + oiseaux ; nuit = brise feutrée + grillons. Fondu enchaîné.
 * - Coupée en arrière-plan, reprise au retour. Démarre au premier toucher (règle des navigateurs).
 */
type Sfx = 'pop' | 'tick' | 'chime' | 'page' | 'knock'

let ctx: AudioContext | null = null
let master: GainNode
let ambienceBus: GainNode
let sfxBus: GainNode
let noiseBuf: AudioBuffer
let current: { stop: () => void; night: boolean } | null = null
let wantNight = false
let hidden = false
/** le mode doux coupe l'ambiance du village le temps du moment */
let calmActive = false

const settings = () => useSettingsStore.getState()

function ensure() {
  if (ctx) return ctx
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.connect(ctx.destination)
  ambienceBus = ctx.createGain()
  ambienceBus.gain.value = 0
  ambienceBus.connect(master)
  sfxBus = ctx.createGain()
  sfxBus.gain.value = 0.5
  sfxBus.connect(master)
  // bruit brun (doux, grave) réutilisé pour la brise et les froissements
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  let last = 0
  for (let i = 0; i < d.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = last * 3.5
  }
  return ctx
}

const env = (g: GainNode, t: number, a: number, peak: number, r: number) => {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + a)
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + r)
}

function tone(freq: number, t: number, dur: number, peak: number, type: OscillatorType = 'sine', to?: number, bus = sfxBus) {
  const c = ctx!
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6)
  env(g, t, 0.008, peak, dur)
  o.connect(g).connect(bus)
  o.start(t)
  o.stop(t + dur + 0.05)
}

export function playSfx(kind: Sfx) {
  if (!settings().sfx || hidden) return
  const c = ensure()
  if (!c) return
  void c.resume()
  const t = c.currentTime + 0.01
  switch (kind) {
    case 'pop': // petite bulle joyeuse
      tone(420, t, 0.16, 0.35, 'sine', 780)
      tone(1250, t + 0.05, 0.12, 0.06, 'triangle')
      break
    case 'tick':
      tone(1800, t, 0.05, 0.08, 'triangle', 1200)
      break
    case 'chime': // deux notes de clochette
      tone(880, t, 0.9, 0.16)
      tone(1760, t, 0.5, 0.04)
      tone(1318.5, t + 0.12, 1.1, 0.14)
      tone(2637, t + 0.12, 0.6, 0.03)
      break
    case 'knock': // toc toc sur une porte en bois
      for (const dt of [0, 0.22]) {
        tone(150, t + dt, 0.12, 0.5, 'sine', 90)
        tone(420, t + dt, 0.05, 0.08, 'triangle', 300)
      }
      break
    case 'page': {
      const s = c.createBufferSource()
      s.buffer = noiseBuf
      const f = c.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = 2200
      f.Q.value = 0.7
      const g = c.createGain()
      env(g, t, 0.02, 0.25, 0.18)
      s.connect(f).connect(g).connect(sfxBus)
      s.start(t, Math.random() * 3)
      s.stop(t + 0.3)
      break
    }
  }
}

export type CalmSound = 'rain' | 'fire' | 'waves' | 'hum'

/**
 * Sons du mode doux (« je suis pas ok ») : choisis volontairement, ils jouent même si
 * les bruitages sont coupés. Fondu d'entrée lent, renvoie une fonction d'arrêt (fondu de sortie).
 */
export function setCalmActive(on: boolean) {
  calmActive = on
  syncAmbience(wantNight)
}

export function startCalmSound(kind: CalmSound, volume = 0.8): () => void {
  const c = ensure()
  if (!c) return () => {}
  void c.resume()
  const out = c.createGain()
  out.gain.value = 0
  out.gain.linearRampToValueAtTime(volume, c.currentTime + 3)
  out.connect(master)
  const nodes: AudioScheduledSourceNode[] = []
  const timers: number[] = []
  const noise = (type: BiquadFilterType, freq: number, gain: number, q = 0.7) => {
    const n = c.createBufferSource()
    n.buffer = noiseBuf
    n.loop = true
    const f = c.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    const g = c.createGain()
    g.gain.value = gain
    n.connect(f).connect(g).connect(out)
    n.start(0, Math.random() * 3)
    nodes.push(n)
    return g
  }
  const every = (fn: () => void, min: number, max: number) => {
    const loop = () => timers.push(window.setTimeout(() => (fn(), loop()), min + Math.random() * (max - min)))
    loop()
  }

  if (kind === 'rain') {
    noise('bandpass', 1400, 0.5, 0.4)
    noise('lowpass', 420, 0.25)
    // quelques gouttes plus proches
    every(() => tone(2400 + Math.random() * 1600, c.currentTime, 0.04, 0.012, 'sine', 1500, out), 120, 700)
  } else if (kind === 'fire') {
    noise('lowpass', 380, 0.45)
    every(() => {
      const t = c.currentTime
      const s = c.createBufferSource()
      s.buffer = noiseBuf
      const f = c.createBiquadFilter()
      f.type = 'highpass'
      f.frequency.value = 1800 + Math.random() * 2500
      const g = c.createGain()
      env(g, t, 0.002, 0.08 + Math.random() * 0.12, 0.03 + Math.random() * 0.05)
      s.connect(f).connect(g).connect(out)
      s.start(t, Math.random() * 3)
      s.stop(t + 0.12)
    }, 60, 520)
  } else if (kind === 'waves') {
    const g = noise('lowpass', 650, 0.18)
    const lfo = c.createOscillator()
    lfo.frequency.value = 0.09 // une vague toutes les ~11 s
    const lg = c.createGain()
    lg.gain.value = 0.16
    lfo.connect(lg).connect(g.gain)
    lfo.start()
    nodes.push(lfo)
  } else {
    // une note tenue très douce (accord ouvert), qui respire lentement
    const g = c.createGain()
    g.gain.value = 0.05
    g.connect(out)
    for (const f of [110, 164.8, 220, 329.6]) {
      const o = c.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      o.detune.value = (Math.random() - 0.5) * 8
      o.connect(g)
      o.start()
      nodes.push(o)
    }
    const lfo = c.createOscillator()
    lfo.frequency.value = 0.1
    const lg = c.createGain()
    lg.gain.value = 0.025
    lfo.connect(lg).connect(g.gain)
    lfo.start()
    nodes.push(lfo)
  }

  return () => {
    timers.forEach(clearTimeout)
    out.gain.cancelScheduledValues(c.currentTime)
    out.gain.setValueAtTime(out.gain.value, c.currentTime)
    out.gain.linearRampToValueAtTime(0, c.currentTime + 1.5)
    window.setTimeout(() => {
      nodes.forEach((n) => n.stop())
      out.disconnect()
    }, 1700)
  }
}

/** Ambiance : une boucle générée, renvoie une fonction d'arrêt. */
function startAmbience(night: boolean) {
  const c = ctx!
  const out = c.createGain()
  out.gain.value = 0
  out.gain.linearRampToValueAtTime(1, c.currentTime + 2.5)
  out.connect(ambienceBus)
  const nodes: AudioScheduledSourceNode[] = []
  const timers: number[] = []

  // brise : bruit brun filtré, volume qui ondule lentement
  const wind = c.createBufferSource()
  wind.buffer = noiseBuf
  wind.loop = true
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = night ? 380 : 650
  const wg = c.createGain()
  wg.gain.value = night ? 0.1 : 0.14
  const lfo = c.createOscillator()
  lfo.frequency.value = 0.07
  const lfoG = c.createGain()
  lfoG.gain.value = night ? 0.04 : 0.06
  lfo.connect(lfoG).connect(wg.gain)
  wind.connect(lp).connect(wg).connect(out)
  wind.start()
  lfo.start()
  nodes.push(wind, lfo)

  const schedule = (fn: () => void, min: number, max: number) => {
    const loop = () => {
      timers.push(window.setTimeout(() => {
        if (!hidden) fn()
        loop()
      }, min + Math.random() * (max - min)))
    }
    loop()
  }

  if (!night) {
    // oiseaux : petites phrases de 2 à 5 notes glissées
    schedule(() => {
      const t = c.currentTime
      const base = 2600 + Math.random() * 1800
      const n = 2 + Math.floor(Math.random() * 4)
      for (let i = 0; i < n; i++) {
        const f = base * (0.85 + Math.random() * 0.4)
        tone(f, t + i * (0.09 + Math.random() * 0.06), 0.08, 0.02 + Math.random() * 0.015, 'sine', f * (Math.random() > 0.5 ? 1.25 : 0.8), out)
      }
    }, 2200, 6500)
  } else {
    // grillons : trilles aigus rythmés, deux grillons légèrement décalés
    for (const [pitch, pan] of [
      [4400, -0.5],
      [4700, 0.5],
    ]) {
      const p = c.createStereoPanner()
      p.pan.value = pan
      p.connect(out)
      schedule(() => {
        const t = c.currentTime
        for (let i = 0; i < 3; i++) {
          const o = c.createOscillator()
          const g = c.createGain()
          o.frequency.value = pitch
          const am = c.createOscillator()
          const amG = c.createGain()
          am.frequency.value = 38
          amG.gain.value = 0.006
          am.connect(amG).connect(g.gain)
          env(g, t + i * 0.16, 0.01, 0.008, 0.11)
          o.connect(g).connect(p)
          o.start(t + i * 0.16)
          am.start(t + i * 0.16)
          o.stop(t + i * 0.16 + 0.15)
          am.stop(t + i * 0.16 + 0.15)
        }
      }, 900, 2400)
    }
  }

  return () => {
    timers.forEach(clearTimeout)
    out.gain.cancelScheduledValues(c.currentTime)
    out.gain.setValueAtTime(out.gain.value, c.currentTime)
    out.gain.linearRampToValueAtTime(0, c.currentTime + 2)
    window.setTimeout(() => {
      nodes.forEach((n) => n.stop())
      out.disconnect()
    }, 2100)
  }
}

/** Synchronise l'ambiance avec les réglages et le jour/nuit (à appeler souvent : idempotent). */
export function syncAmbience(isNight: boolean) {
  wantNight = isNight
  const { ambience, ambienceVolume } = settings()
  if (!ambience || hidden || calmActive) {
    if (current) {
      current.stop()
      current = null
    }
    return
  }
  const c = ensure()
  if (!c) return
  void c.resume()
  ambienceBus.gain.setTargetAtTime(ambienceVolume * 0.9, c.currentTime, 0.3)
  if (current?.night === isNight) return
  current?.stop()
  current = { stop: startAmbience(isNight), night: isNight }
}

/** Arrière-plan / retour : couper puis reprendre l'ambiance. */
function setHidden(h: boolean) {
  hidden = h
  if (h) {
    current?.stop()
    current = null
    void ctx?.suspend()
  } else {
    void ctx?.resume()
    syncAmbience(wantNight)
  }
}
document.addEventListener('visibilitychange', () => setHidden(document.visibilityState === 'hidden'))
if (isNative) void App.addListener('appStateChange', ({ isActive }) => setHidden(!isActive))

// Les navigateurs exigent un geste avant de jouer du son : on (re)lance au premier toucher.
window.addEventListener('pointerdown', () => syncAmbience(wantNight), { passive: true })
