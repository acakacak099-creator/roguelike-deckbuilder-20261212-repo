// Synthesized sound effects with WebAudio — no audio files, fully offline.
let ctx = null;
function ensureCtx() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export const sfx = {
  card: () => tone(620, 0.09, 'triangle', 0.08, 880),
  hit: () => tone(160, 0.16, 'sawtooth', 0.14, 60),
  block: () => tone(320, 0.12, 'square', 0.06, 240),
  hurt: () => tone(220, 0.2, 'sawtooth', 0.12, 90),
  heal: () => { tone(520, 0.18, 'sine', 0.1); setTimeout(() => tone(780, 0.22, 'sine', 0.1), 90); },
  coin: () => tone(1180, 0.12, 'triangle', 0.09, 1560),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.36, 'sine', 0.11), i * 170)),
  click: () => tone(440, 0.05, 'triangle', 0.05),
};
