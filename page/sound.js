// Sounds are made on the spot: a wave, the pitches it slides between, seconds and loudness.
const SOUNDS = {
  jump: ['triangle', 260, 620, 0.16, 0.12], swing: ['sine', 420, 160, 0.12, 0.1], hit: ['square', 210, 60, 0.2, 0.12], land: ['sine', 130, 55, 0.1, 0.2],
  drift: ['sine', 760, 70, 0.8, 0.12], plop: ['triangle', 190, 520, 0.22, 0.14],
  splash: ['sawtooth', 340, 50, 0.4, 0.07], save: ['triangle', 660, 880, 0.18, 0.08], tick: ['triangle', 390, 390, 0.14, 0.1], go: ['triangle', 520, 780, 0.35, 0.12],
  lay: ['square', 160, 240, 0.12, 0.08], pull: ['square', 240, 130, 0.12, 0.07], hook: ['sawtooth', 220, 880, 0.22, 0.06], took: ['triangle', 520, 1040, 0.2, 0.12], lost: ['triangle', 520, 196, 0.32, 0.14], nope: ['square', 150, 120, 0.09, 0.06],
  open: ['triangle', 180, 420, 0.4, 0.12], shut: ['square', 110, 45, 0.18, 0.12], bolt: ['square', 330, 70, 0.26, 0.12],
}
let context
export const sound = {
  mute: false,
  /** Browsers only allow sound after a click or key press. */
  wake() { context ||= globalThis.AudioContext && new AudioContext(); context?.resume?.() },
  play(name) {
    if (!context || this.mute) return
    const t = context.currentTime, wave = context.createOscillator(), volume = context.createGain(), [type, from, to, long, loud] = SOUNDS[name]
    wave.type = type; wave.frequency.setValueAtTime(from, t); wave.frequency.exponentialRampToValueAtTime(to, t + long)
    volume.gain.setValueAtTime(loud, t); volume.gain.exponentialRampToValueAtTime(0.001, t + long)
    wave.connect(volume).connect(context.destination); wave.start(t); wave.stop(t + long)
  },
}
