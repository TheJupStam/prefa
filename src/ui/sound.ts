// Tiny synthesized sound effects (no audio files, so they also work offline) and haptics.
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, start: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + start;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

/** A short "slap" of a card on the table: a burst of filtered noise. */
function slap() {
  const c = audio();
  if (!c) return;
  const len = Math.floor(c.sampleRate * 0.07);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1800;
  const g = c.createGain();
  g.gain.value = 0.5;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export type Sfx = 'card' | 'win' | 'lose' | 'turn' | 'deal';

export function playSfx(kind: Sfx) {
  switch (kind) {
    case 'card':
      slap();
      break;
    case 'win':
      tone(660, 0, 0.16, 0.12, 'triangle');
      tone(880, 0.1, 0.22, 0.12, 'triangle');
      break;
    case 'lose':
      tone(300, 0, 0.18, 0.08, 'triangle');
      break;
    case 'turn':
      tone(520, 0, 0.12, 0.07);
      break;
    case 'deal':
      slap();
      break;
  }
}

export function buzz(ms = 25) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(ms);
  } catch {
    /* unsupported */
  }
}
