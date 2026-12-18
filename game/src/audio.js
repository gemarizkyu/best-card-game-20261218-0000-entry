// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
let ctx = null;
export let soundOn = true;

export function setSound(on) { soundOn = on; }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (!soundOn) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const osc = a.createOscillator(), g = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.06, 'triangle', 0.05),
  play: () => { tone(392, 0.1, 'triangle', 0.09); tone(587, 0.14, 'triangle', 0.09, null, 0.07); },
  spell: () => tone(880, 0.28, 'sine', 0.09, 220),
  attack: () => tone(180, 0.16, 'sawtooth', 0.07, 70),
  hit: () => tone(120, 0.12, 'square', 0.06, 60),
  face: () => { tone(90, 0.25, 'sawtooth', 0.11, 45); tone(440, 0.1, 'square', 0.05, 220, 0.03); },
  death: () => tone(320, 0.3, 'triangle', 0.08, 60),
  heal: () => { tone(523, 0.14, 'sine', 0.07); tone(784, 0.2, 'sine', 0.07, null, 0.1); },
  shield: () => tone(1180, 0.12, 'triangle', 0.07, 900),
  freeze: () => tone(1400, 0.3, 'sine', 0.06, 1900),
  turn: () => tone(494, 0.09, 'triangle', 0.06),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.14)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.09, null, i * 0.16)),
};
