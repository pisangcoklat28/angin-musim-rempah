// Synthesised harbour sounds — no audio assets, everything is WebAudio.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}
export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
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

function noise(dur, gain = 0.05, when = 0, freq = 1800) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  shuffle() { noise(0.35, 0.06, 0, 1200); noise(0.3, 0.05, 0.12, 900); },
  deal() { noise(0.09, 0.05, 0, 2400); },
  snap() { noise(0.07, 0.09, 0, 3200); tone(220, 0.08, 'triangle', 0.05); },
  flip() { noise(0.14, 0.05, 0, 2000); },
  coin() { tone(1320, 0.12, 'square', 0.03); tone(1760, 0.18, 'square', 0.03, 0.07); },
  trickWin() { tone(660, 0.14, 'triangle', 0.07); tone(880, 0.2, 'triangle', 0.07, 0.1); },
  trickLose() { tone(330, 0.16, 'triangle', 0.06); tone(247, 0.22, 'triangle', 0.06, 0.11); },
  bell() { tone(1046, 0.7, 'sine', 0.09); tone(1568, 0.5, 'sine', 0.04, 0.02); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.08, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.08, i * 0.16)); },
  denied() { tone(160, 0.12, 'sawtooth', 0.04); },
};
