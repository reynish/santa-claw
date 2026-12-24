import { santaReactions, slotSeconds } from './santa.js'

// Christmas carol medley: Jingle Bells (chorus + verse) and Deck the Halls.
// Each bar has eight eighth notes and a backing chord.
const refrain = [
  ['E.E.E...', 'C'],
  ['E.E.E...', 'C'],
  ['E.G.C..D', 'C'],
  ['E.......', 'C'],
  ['F.F.F..F', 'F'],
  ['F.E.E.EE', 'C'],
]
const jingleVerse = [
  ['g.E.D.C.', 'C'],
  ['g.....gg', 'C'],
  ['g.E.D.C.', 'C'],
  ['a.......', 'F'],
  ['a.F.E.D.', 'Dm'],
  ['b.......', 'G'],
  ['G.G.F.D.', 'G'],
  ['E.......', 'C'],
  ['g.E.D.C.', 'C'],
  ['g.......', 'C'],
  ['g.E.D.C.', 'C'],
  ['a.....a.', 'F'],
  ['a.F.E.D.', 'Dm'],
  ['G.G.G.G.', 'G'],
  ['A.G.F.D.', 'G'],
  ['C.......', 'C'],
]
const deckPhrase = [
  ['G..FE.D.', 'C'],
  ['C.D.E.C.', 'C'],
  ['DEFDE..D', 'G'],
  ['C.b.C...', 'C'],
]
const deckTheHalls = [
  ...deckPhrase,
  ...deckPhrase,
  ['D..EF.D.', 'G'],
  ['E..FG.D.', 'C'],
  ['EfG.ABc.', 'D'],
  ['B.A.G...', 'G'],
  ['G..FE.D.', 'C'],
  ['C.D.E.C.', 'C'],
  ['AAAAG..F', 'F'],
  ['E.D.C...', 'C'],
]
const score = [
  ...refrain,
  ['E.D.D.E.', 'G'],
  ['D...G...', 'G'],
  ...refrain,
  ['G.G.F.D.', 'G'],
  ['C.......', 'C'],
  ...jingleVerse,
  ...deckTheHalls,
]
const pitches = {
  g: 67,
  a: 69,
  b: 71,
  C: 72,
  D: 74,
  E: 76,
  F: 77,
  f: 78,
  G: 79,
  A: 81,
  B: 83,
  c: 84,
}
const chords = {
  C: [48, 43, 60, 64],
  F: [53, 48, 65, 69],
  G: [55, 50, 67, 71],
  Dm: [50, 45, 62, 65],
  D: [50, 45, 62, 66],
}
const eighth = 60 / 132 / 2
const hz = (note) => 440 * 2 ** ((note - 69) / 12)

export class AudioEngine {
  constructor() {
    this.enabled = true
    this.step = 0
    this.reaction = santaReactions()
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause()
      else if (this.context) this.unlock()
    })
  }

  setEnabled(enabled) {
    if (enabled === this.enabled) return
    this.enabled = enabled
    if (enabled) this.unlock()
    else this.pause()
  }

  unlock() {
    if (!this.enabled || document.hidden) return
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext
      if (!Context) return
      this.context = new Context()
      this.music = this.context.createGain()
      this.music.connect(this.context.destination)
      const rate = this.context.sampleRate
      const frames = Math.floor(rate * 0.08)
      this.noise = this.context.createBuffer(1, frames, rate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1
      this.loadVoice()
    }
    if (this.context.state !== 'running') this.context.resume().catch(() => {})
    if (!this.timer) {
      this.next ??= this.context.currentTime + 0.03
      this.schedule()
      this.timer = setInterval(() => this.schedule(), 75)
    }
  }

  pause() {
    clearInterval(this.timer)
    this.timer = null
    this.stopMotor()
    this.voice?.stop()
    this.context?.suspend().catch(() => {})
  }

  tone(start, note, length, level, wave = 'triangle', endNote = note, bus = this.context.destination) {
    const osc = this.context.createOscillator()
    const amp = this.context.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(hz(note), start)
    osc.frequency.exponentialRampToValueAtTime(hz(endNote), start + length)
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(level, start + 0.006)
    amp.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(amp).connect(bus)
    osc.start(start)
    osc.stop(start + length)
  }

  jingle(start, level = 0.02, bus = this.music) {
    if (!this.noise) return
    for (const [dt, scale] of [
      [0, 1],
      [0.036, 0.55],
    ]) {
      const t = start + dt
      const src = this.context.createBufferSource()
      const filter = this.context.createBiquadFilter()
      const amp = this.context.createGain()
      src.buffer = this.noise
      filter.type = 'bandpass'
      filter.frequency.value = 5200
      filter.Q.value = 5.5
      amp.gain.setValueAtTime(0.0001, t)
      amp.gain.linearRampToValueAtTime(level * scale, t + 0.004)
      amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.065)
      src.connect(filter).connect(amp).connect(bus)
      src.start(t)
      src.stop(t + 0.07)
    }
    this.tone(start, 96, 0.055, level * 0.22, 'sine', 96, bus)
    this.tone(start + 0.036, 100, 0.045, level * 0.14, 'sine', 100, bus)
  }

  // Schedule against the audio clock so rendering jitter doesn't change the beat.
  schedule() {
    const now = this.context.currentTime
    this.next = Math.max(now, this.next)
    while (this.next < now + 0.22) {
      const [bar, chord] = score[Math.floor(this.step / 8)]
      const beat = this.step % 8
      const lead = pitches[bar[beat]]
      const [bass1, bass2, mid1, mid2] = chords[chord]
      const sound = (note, length, level, wave) =>
        this.tone(this.next, note, length, level, wave, note, this.music)
      if (lead) {
        sound(lead, 0.54, 0.075, 'triangle')
        sound(lead + 12, 0.16, 0.011, 'square')
      }
      if (beat % 4 === 0) sound(beat === 0 ? bass1 : bass2, 0.64, 0.1, 'triangle')
      if (beat % 4 === 2) {
        sound(mid1, 0.24, 0.016, 'square')
        sound(mid2, 0.24, 0.013, 'square')
      }
      if (beat % 2 === 0) this.jingle(this.next, beat % 4 === 2 ? 0.018 : 0.012, this.music)
      this.next += eighth
      this.step = (this.step + 1) % (score.length * 8)
    }
  }

  stopMotor() {
    if (!this.motor) return
    const { osc, pulse, amp } = this.motor
    const now = this.context.currentTime
    amp.gain.setTargetAtTime(0, now, 0.008)
    osc.stop(now + 0.04)
    pulse.stop(now + 0.04)
    this.motor = null
  }

  startMotor() {
    const ctx = this.context
    const osc = ctx.createOscillator()
    const pulse = ctx.createOscillator()
    const wobble = ctx.createGain()
    const amp = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 112
    pulse.type = 'square'
    pulse.frequency.value = 11
    wobble.gain.value = 12
    pulse.connect(wobble).connect(osc.frequency)
    amp.gain.value = 0.022
    osc.connect(amp).connect(ctx.destination)
    osc.start()
    pulse.start()
    this.motor = { osc, pulse, amp }
  }

  play(event, points) {
    const clip = event === 'win' || event === 'fail' ? this.reaction(event) : null
    if (!this.context || !this.enabled || document.hidden) return clip?.text
    const now = this.context.currentTime
    if (event !== 'click' && event !== 'tick') this.stopMotor()
    switch (event) {
      case 'tick':
        this.tone(now, 84, 0.1, 0.08, 'triangle')
        break
      case 'end':
        this.tone(now, 72, 0.45, 0.14)
        this.tone(now + 0.18, 60, 0.65, 0.16)
        break
      case 'record':
        this.voice?.stop()
        for (const [i, note] of [60, 64, 67, 72, 76, 79, 84, 88, 91].entries()) {
          this.tone(now + i * 0.1, note, 0.26, 0.055, 'square')
          this.tone(now + i * 0.1, note - 12, 0.35, 0.13)
        }
        for (const note of [60, 67, 76, 84]) this.tone(now + 1, note, 1.6, 0.15)
        break
      case 'move':
        this.startMotor()
        this.tone(now, 59, 0.1, 0.07, 'square', 67)
        break
      case 'click':
        this.tone(now, 78, 0.09, 0.06, 'square', 83)
        break
      case 'drop':
        this.tone(now, 82, 0.68, 0.065, 'square', 39)
        this.tone(now + 0.07, 70, 0.58, 0.1, 'triangle', 30)
        this.jingle(now, 0.032, this.context.destination)
        break
      case 'grab':
        this.tone(now, 53, 0.13, 0.09, 'square', 33)
        this.tone(now + 0.09, 66, 0.14, 0.08, 'square', 42)
        this.jingle(now + 0.05, 0.028, this.context.destination)
        break
      case 'win':
      case 'fail': {
        const win = event === 'win'
        const notes = win ? [72, 76, 79, 84, 88, 91] : [63, 60, 56, 55]
        if (win) {
          this.jingle(now, 0.042, this.context.destination)
          this.jingle(now + 0.18, 0.038, this.context.destination)
        }
        if (points >= 3) {
          // Answer the opening fanfare with bells on bonus prizes.
          const chime = points === 5 ? [84, 88, 91, 96, 91, 96] : [84, 88, 91, 96]
          const start = points === 5 ? 0.8 : 0.55
          this.jingle(now + start, 0.048, this.context.destination)
          for (const [i, note] of chime.entries()) {
            const time = now + start + i * 0.085
            this.tone(time, note, 0.38, 0.11, 'sine')
            this.tone(time, note - 24, 0.4, 0.1)
          }
        }
        // Leave room for the fanfare and Santa's voice.
        const gain = this.music.gain
        gain.cancelScheduledValues(now)
        gain.setTargetAtTime(0.24, now, 0.04)
        gain.setTargetAtTime(1, now + 3.1, 0.24)
        notes.forEach((note, i) => {
          const t = now + i * (win ? 0.093 : 0.16)
          this.tone(t, note, 0.43, 0.069, 'square', win ? note : note - 3)
          this.tone(t, note - 12, 0.54, 0.14)
        })
        this.speak(clip)
        return clip.text
      }
    }
  }

  async loadVoice() {
    try {
      const response = await fetch(new URL('./santa.mp3', import.meta.url))
      if (response.ok) this.recording = await this.context.decodeAudioData(await response.arrayBuffer())
    } catch {
      // Captions and sound effects still work if the recording is unavailable.
    }
  }

  speak(clip) {
    if (!this.recording) return
    this.voice?.stop()
    const voice = this.context.createBufferSource()
    voice.buffer = this.recording
    voice.connect(this.context.destination)
    voice.onended = () => {
      if (this.voice === voice) this.voice = null
    }
    this.voice = voice
    voice.start(this.context.currentTime + 0.25, clip.offset, slotSeconds)
  }
}
