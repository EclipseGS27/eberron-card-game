// All sound is synthesised here: a small organ, a heartbeat, glass. Nothing is loaded.
let ac, master, music, on = true, timer = null, mood = 0, bar = 0;
const hz = m => 440 * 2 ** ((m - 69) / 12);
export function setSound(v) { on = v; if (master) master.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.05); }
export function wake() { // must be called from a click
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); master = ac.createGain(); master.gain.value = on ? 0.8 : 0;
  const lim = ac.createDynamicsCompressor(); master.connect(lim).connect(ac.destination);
  const len = ac.sampleRate * 2.6, ir = ac.createBuffer(2, len, ac.sampleRate); // a stone room
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
  const rev = ac.createConvolver(); rev.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.35; rev.connect(wet).connect(master); master.room = rev;
  music = ac.createGain(); music.gain.value = 0.16; music.connect(master); music.connect(rev); loop();
  document.addEventListener('visibilitychange', () => { document.hidden ? ac.suspend() : ac.resume(); });
}
function tone(f, t, d, { type = 'sine', g = 0.2, a = 0.005, to = null, out = null, room = 0.5 } = {}) {
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(v); v.connect(out || master);
  if (!out && room) { const s = ac.createGain(); s.gain.value = room; v.connect(s).connect(master.room); } o.start(t); o.stop(t + d + 0.05);
}
function noise(t, d, g, f = 2000, q = 1, type = 'bandpass') {
  const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 2;
  n.buffer = b; const l = ac.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; const v = ac.createGain(); v.gain.value = g; n.connect(l).connect(v); v.connect(master); v.connect(master.room); n.start(t);
}
const S = {
  tap: t => tone(660, t, 0.09, { g: 0.05, type: 'triangle' }), card: t => { noise(t, 0.12, 0.12, 3200, 0.7); tone(392, t, 0.16, { g: 0.06, type: 'triangle' }); },
  hit: t => { noise(t, 0.16, 0.4, 700, 0.8); tone(150, t, 0.18, { g: 0.35, to: 60 }); }, glass: t => { for (let i = 0; i < 5; i++) tone(1800 + Math.random() * 2600, t + i * 0.018, 0.25, { g: 0.035 }); noise(t, 0.2, 0.12, 6500, 1.5); },
  shatter: t => { noise(t, 0.5, 0.4, 4200, 0.6); for (let i = 0; i < 14; i++) tone(1200 + Math.random() * 4200, t + Math.random() * 0.4, 0.4, { g: 0.03 }); tone(90, t, 0.5, { g: 0.4, to: 38 }); },
  guard: t => { tone(294, t, 0.35, { g: 0.09, type: 'triangle' }); tone(441, t + 0.02, 0.4, { g: 0.06 }); }, heal: t => [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.07, 0.5, { g: 0.06 })),
  sun: t => [587, 880, 1175].forEach((f, i) => tone(f, t + i * 0.03, 0.6, { g: 0.05, type: 'triangle' })), moon: t => [440, 523, 698].forEach((f, i) => tone(f, t + i * 0.05, 0.8, { g: 0.05 })),
  eclipse: t => { tone(55, t, 1.4, { g: 0.5, to: 36 }); [220, 277, 415, 622].forEach(f => tone(f, t, 1.5, { g: 0.06, type: 'triangle', a: 0.05 })); noise(t, 0.7, 0.25, 500, 0.5); },
  duet: t => [[392, 494], [440, 587], [587, 740], [784, 988]].forEach((p, i) => p.forEach(f => tone(f, t + i * 0.12, 0.8, { g: 0.07, type: 'triangle' }))), bond: t => tone(784, t, 0.3, { g: 0.05 }),
  bell: t => [220, 554, 880, 1318].forEach((f, i) => tone(f, t, 2 - i * 0.35, { g: 0.12 / (i + 1) })), judge: t => { tone(110, t, 0.8, { g: 0.3, type: 'sawtooth', to: 82 }); tone(116, t, 0.8, { g: 0.2, type: 'sawtooth', to: 87 }); },
  fall: t => [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.16, 0.9, { g: 0.1, type: 'triangle' })), win: t => [[262, 330, 392], [349, 440, 523], [392, 494, 587], [523, 659, 784]].forEach((c, i) => c.forEach(f => tone(f, t + i * 0.2, 1.3, { g: 0.07, type: 'triangle' }))),
};
export function sfx(n) { if (!ac || !on || !S[n]) return; S[n](ac.currentTime + 0.005); }
export const setMood = m => { mood = m; }; // 0 home, 1 battle, 2 boss
// Four original progressions; the melody is chosen from chord tones as it goes, so it never quite repeats.
const HOME = [[50, 57, 65], [46, 53, 62], [53, 60, 69], [48, 55, 64]], WAR = [[50, 57, 65], [48, 55, 63], [46, 53, 62], [45, 52, 61]], LAST = [[45, 52, 60], [41, 53, 57], [38, 53, 57], [40, 52, 56]];
function loop() {
  const set = [HOME, WAR, LAST][mood], c = set[bar % 4], t = ac.currentTime + 0.1, L = mood ? 3 : 4.8;
  if (!document.hidden) {
    for (const n of c) for (const [m, g] of [[1, 0.13], [2, 0.05], [3, 0.018]]) tone(hz(n) * m, t, L * 1.15, { g, a: L * 0.25, out: music });
    tone(hz(c[0] - 12), t, L, { g: 0.16, a: 0.3, out: music }); const steps = mood ? 6 : 4;
    for (let i = 0; i < steps; i++) if (Math.random() < 0.62) tone(hz(c[Math.floor(Math.random() * 3)] + 12 + (Math.random() < 0.3 ? 12 : 0)), t + (i * L) / steps, 1.2, { g: 0.09, type: 'triangle', out: music });
    if (mood) for (let i = 0; i < 4; i++) { tone(62, t + i * 0.75, 0.16, { g: 0.5, to: 40, out: music }); if (mood === 2) tone(58, t + i * 0.75 + 0.2, 0.14, { g: 0.32, to: 38, out: music }); }
  }
  bar++; timer = setTimeout(loop, L * 1000);
}
