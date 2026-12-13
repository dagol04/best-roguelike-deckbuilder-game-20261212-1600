// audio.js — tiny WebAudio bleeps, synthesised live; no sound files.
let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleSound() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  card: () => tone(520, 0.12, 'triangle', 0.07, 780),
  hit: () => { tone(160, 0.16, 'square', 0.06, 70); tone(90, 0.2, 'sine', 0.1, 45); },
  block: () => tone(300, 0.14, 'triangle', 0.08, 210),
  hurt: () => tone(220, 0.22, 'sawtooth', 0.05, 110),
  draw: () => tone(660, 0.07, 'sine', 0.045, 880),
  gold: () => { tone(1180, 0.1, 'sine', 0.06); tone(1560, 0.16, 'sine', 0.06, null, 0.08); },
  heal: () => { tone(440, 0.18, 'sine', 0.06, 660); tone(660, 0.22, 'sine', 0.05, null, 0.12); },
  poison: () => tone(340, 0.25, 'sine', 0.06, 180),
  turn: () => tone(392, 0.12, 'triangle', 0.06, 523),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.08, null, i * 0.16)),
  click: () => tone(740, 0.05, 'sine', 0.04),
};
