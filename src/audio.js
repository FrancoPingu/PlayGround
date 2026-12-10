import { mulberry32 } from './textures.js'

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export class GameAudio {
  constructor() {
    this.ctx = null
    this.master = null
    this.noiseBuffer = null
    this.muted = false
    this.volume = 0.85
    this.ambient = null
    this.staticGain = null
    this.twerkTimer = null
    this.francoTimer = null
    this.francoNodes = []
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return
    }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    this.ctx = new Ctx()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.muted ? 0 : this.volume
    const comp = this.ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.knee.value = 25
    comp.ratio.value = 5
    comp.attack.value = 0.003
    comp.release.value = 0.25
    this.master.connect(comp)
    comp.connect(this.ctx.destination)
    this.noiseBuffer = this.makeNoise(3)
    this.buildAmbient()
  }

  makeNoise(seconds = 2) {
    const len = Math.floor(this.ctx.sampleRate * seconds)
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    const rand = mulberry32(99)
    for (let i = 0; i < len; i++) data[i] = rand() * 2 - 1
    return buffer
  }

  setMuted(v) {
    this.muted = v
    if (this.master) this.master.gain.setTargetAtTime(v ? 0 : this.volume, this.ctx.currentTime, 0.05)
  }

  setVolume(v) {
    this.volume = clamp(v, 0, 1)
    if (this.master && !this.muted) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05)
  }

  buildAmbient() {
    const ctx = this.ctx
    const droneGain = ctx.createGain()
    droneGain.gain.value = 0.0
    droneGain.connect(this.master)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 180
    lp.Q.value = 1.2
    lp.connect(droneGain)
    for (const [freq, det, type, gain] of [[52, 0, 'sawtooth', 0.035], [55.5, 0, 'sine', 0.06], [104, 3, 'triangle', 0.018]]) {
      const osc = ctx.createOscillator()
      osc.type = type
      osc.frequency.value = freq
      osc.detune.value = det
      const g = ctx.createGain()
      g.gain.value = gain
      osc.connect(g)
      g.connect(lp)
      osc.start()
    }
    // ventilation
    const fan = ctx.createBufferSource()
    fan.buffer = this.noiseBuffer
    fan.loop = true
    const fanFilter = ctx.createBiquadFilter()
    fanFilter.type = 'bandpass'
    fanFilter.frequency.value = 420
    fanFilter.Q.value = 0.6
    const fanGain = ctx.createGain()
    fanGain.gain.value = 0.016
    fan.connect(fanFilter)
    fanFilter.connect(fanGain)
    fanGain.connect(this.master)
    fan.start()
    // mains hum
    const hum = ctx.createOscillator()
    hum.type = 'sawtooth'
    hum.frequency.value = 60
    const humFilter = ctx.createBiquadFilter()
    humFilter.type = 'lowpass'
    humFilter.frequency.value = 110
    const humGain = ctx.createGain()
    humGain.gain.value = 0.008
    hum.connect(humFilter)
    humFilter.connect(humGain)
    humGain.connect(this.master)
    hum.start()
    // static loop (muted until cameras)
    const staticSrc = ctx.createBufferSource()
    staticSrc.buffer = this.noiseBuffer
    staticSrc.loop = true
    const staticFilter = ctx.createBiquadFilter()
    staticFilter.type = 'highpass'
    staticFilter.frequency.value = 1800
    this.staticGain = ctx.createGain()
    this.staticGain.gain.value = 0
    staticSrc.connect(staticFilter)
    staticFilter.connect(this.staticGain)
    this.staticGain.connect(this.master)
    staticSrc.start()
    droneGain.gain.setTargetAtTime(0.55, ctx.currentTime, 2.5)
    this.ambient = { droneGain, fanGain, humGain }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume()
  }

  tone(freq, dur = 0.2, { type = 'sine', gain = 0.1, slide = null, attack = 0.005, release = 0.1 } = {}) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release)
    osc.connect(g)
    g.connect(this.master)
    osc.start(t)
    osc.stop(t + dur + release + 0.05)
  }

  noise(dur = 0.2, { gain = 0.1, type = 'lowpass', freq = 1200, q = 0.8, slide = null, attack = 0.004 } = {}) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    src.loop = true
    const f = this.ctx.createBiquadFilter()
    f.type = type
    f.frequency.setValueAtTime(freq, t)
    f.Q.value = q
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f)
    f.connect(g)
    g.connect(this.master)
    src.start(t)
    src.stop(t + dur + 0.05)
  }

  ui(kind = 'click') {
    if (kind === 'click') this.tone(420, 0.035, { type: 'square', gain: 0.025, release: 0.03 })
    if (kind === 'back') this.tone(260, 0.06, { type: 'square', gain: 0.025 })
    if (kind === 'camera') {
      this.noise(0.16, { gain: 0.11, type: 'highpass', freq: 2200 })
      this.tone(720, 0.05, { type: 'square', gain: 0.02 })
    }
    if (kind === 'error') {
      this.tone(130, 0.18, { type: 'sawtooth', gain: 0.05, slide: 90 })
    }
  }

  startStatic() {
    if (!this.staticGain) return
    this.staticGain.gain.setTargetAtTime(0.055, this.ctx.currentTime, 0.08)
  }

  stopStatic() {
    if (!this.staticGain) return
    this.staticGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
  }

  staticBurst(amount = 0.12) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(amount, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const f = this.ctx.createBiquadFilter()
    f.type = 'highpass'; f.frequency.value = 900
    src.connect(f); f.connect(g); g.connect(this.master)
    src.start(t); src.stop(t + 0.3)
  }

  gunshot() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(4200, t)
    f.frequency.exponentialRampToValueAtTime(280, t + 0.32)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.72, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36)
    src.connect(f); f.connect(g); g.connect(this.master)
    src.start(t); src.stop(t + 0.4)
    this.tone(92, 0.3, { type: 'sine', gain: 0.4, slide: 36, release: 0.15 })
    this.noise(0.06, { gain: 0.18, type: 'highpass', freq: 5000 })
    // metallic ring
    this.tone(2400, 0.25, { type: 'triangle', gain: 0.025, slide: 900, release: 0.4 })
  }

  dryFire() {
    this.tone(150, 0.05, { type: 'square', gain: 0.04 })
    this.noise(0.04, { gain: 0.04, type: 'highpass', freq: 2800 })
  }

  reload() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.noise(0.05, { gain: 0.08, type: 'bandpass', freq: 1900 })
    setTimeout(() => this.noise(0.04, { gain: 0.07, type: 'bandpass', freq: 1200 }), 260)
    setTimeout(() => {
      this.noise(0.06, { gain: 0.1, type: 'bandpass', freq: 2400 })
      this.tone(800, 0.03, { type: 'square', gain: 0.02 })
    }, 720)
    setTimeout(() => this.tone(540, 0.05, { type: 'square', gain: 0.025 }), 1150)
  }

  metalHit() {
    this.noise(0.08, { gain: 0.16, type: 'highpass', freq: 1800 })
    this.tone(320, 0.2, { type: 'square', gain: 0.06, slide: 120 })
    this.tone(1330, 0.35, { type: 'triangle', gain: 0.03, slide: 700 })
  }

  roar(pitch = 80) {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(pitch, t)
    osc.frequency.setValueAtTime(pitch, t + 0.25)
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, t + 1.1)
    const f = this.ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(550, t)
    f.frequency.exponentialRampToValueAtTime(120, t + 1.1)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.06)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15)
    osc.connect(f); f.connect(g); g.connect(this.master)
    osc.start(t); osc.stop(t + 1.2)
    this.noise(0.7, { gain: 0.07, type: 'bandpass', freq: 350, q: 0.6 })
  }

  jumpscare() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    // distorted screech
    const osc = this.ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(1300, t)
    osc.frequency.exponentialRampToValueAtTime(180, t + 1.4)
    const shaper = this.ctx.createWaveShaper()
    const curve = new Float32Array(1024)
    for (let i = 0; i < curve.length; i++) {
      const x = i / curve.length * 2 - 1
      curve[i] = Math.tanh(x * 6)
    }
    shaper.curve = curve
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.4, t + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5)
    osc.connect(shaper); shaper.connect(g); g.connect(this.master)
    osc.start(t); osc.stop(t + 1.55)
    this.noise(1.3, { gain: 0.42, type: 'bandpass', freq: 1800, q: 0.4, slide: 400 })
    this.tone(55, 1.1, { type: 'sawtooth', gain: 0.3, slide: 28 })
    this.tone(880, 0.4, { type: 'square', gain: 0.07, slide: 120 })
  }

  warning() {
    this.tone(660, 0.13, { type: 'square', gain: 0.035, release: 0.02 })
    setTimeout(() => this.tone(540, 0.13, { type: 'square', gain: 0.035, release: 0.02 }), 180)
  }

  step() {
    this.noise(0.12, { gain: 0.045, type: 'lowpass', freq: 220 })
    this.tone(58, 0.1, { type: 'sine', gain: 0.04 })
  }

  musicBox() {
    if (!this.ctx) return
    const notes = [659.3, 622.3, 659.3, 494, 587.3, 523.3, 440, 392, 440, 493.9, 587.3, 523.3, 440]
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.55, { type: 'triangle', gain: 0.032, release: 0.8 }), i * 330)
      if (i % 3 === 0) setTimeout(() => this.tone(f / 2, 0.7, { type: 'sine', gain: 0.012, release: 0.9 }), i * 330)
    })
  }

  francoAmbience() {
    if (!this.ctx || this.francoTimer) return
    const ctx = this.ctx
    const t = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.value = 41
    const osc2 = ctx.createOscillator()
    osc2.type = 'sine'
    osc2.frequency.value = 43.7
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'; f.frequency.value = 160
    f.Q.value = 3
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.11, t + 2.5)
    osc.connect(f); osc2.connect(f); f.connect(g); g.connect(this.master)
    osc.start(t); osc2.start(t)
    this.francoNodes.push(osc, osc2, g)
    this.francoTimer = setInterval(() => {
      // heartbeat
      this.tone(48, 0.24, { type: 'sine', gain: 0.13, slide: 34, release: 0.24 })
      setTimeout(() => this.tone(42, 0.3, { type: 'sine', gain: 0.09, slide: 30, release: 0.25 }), 300)
    }, 1500)
  }

  stopFrancoAmbience() {
    if (this.francoTimer) {
      clearInterval(this.francoTimer)
      this.francoTimer = null
    }
    for (const n of this.francoNodes) {
      try { n.stop() } catch {}
      try { n.disconnect() } catch {}
    }
    this.francoNodes = []
  }

  startTwerk() {
    if (this.twerkTimer || !this.ctx) return
    let step = 0
    const bass = [55, 55, 65.4, 49, 55, 55, 73.4, 65.4]
    const play = () => {
      if (!this.ctx) return
      const i = step % 8
      // kick
      if (i % 2 === 0) this.tone(105, 0.16, { type: 'sine', gain: 0.16, slide: 42, release: 0.12 })
      // dembow snare
      if (i % 4 === 1 || i % 4 === 2) this.noise(0.06, { gain: 0.05, type: 'bandpass', freq: 2100, q: 0.8 })
      // hats
      this.noise(0.03, { gain: 0.018, type: 'highpass', freq: 6500 })
      // bass
      if (i % 2 === 0) this.tone(bass[i], 0.28, { type: 'triangle', gain: 0.075, release: 0.14 })
      // silly melody
      if (i % 4 === 2) this.tone(523.3, 0.1, { type: 'square', gain: 0.018 })
      if (i % 4 === 3) this.tone(587.3, 0.1, { type: 'square', gain: 0.018 })
      step++
    }
    play()
    this.twerkTimer = setInterval(play, 235)
  }

  stopTwerk() {
    if (this.twerkTimer) {
      clearInterval(this.twerkTimer)
      this.twerkTimer = null
    }
  }

  powerDown() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(90, t)
    osc.frequency.exponentialRampToValueAtTime(20, t + 1.2)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(0.06, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3)
    osc.connect(g); g.connect(this.master)
    osc.start(t); osc.stop(t + 1.35)
  }

  chime() {
    const seq = [523.3, 659.3, 784, 1046.5]
    seq.forEach((f, i) => setTimeout(() => this.tone(f, 0.6, { type: 'sine', gain: 0.08, release: 0.7 }), i * 180))
  }
}
