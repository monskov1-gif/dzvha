// Весь звук синтезируется: музыкальная шкатулка, мягкий хор, тиканье дома, эффекты.
let ac, master, music, wet, on = true, ticking = false, tense = 0;
const N = m => 440 * 2 ** ((m - 69) / 12);
export function start() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
  const conv = ac.createConvolver(), len = ac.sampleRate * 3.2, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  conv.buffer = b; wet = ac.createGain(); wet.gain.value = .5; wet.connect(conv).connect(master); music = ac.createGain(); music.gain.value = .55; music.connect(master); music.connect(wet);
  loop();
}
function tone(f, t, d, v, type = 'sine', out = music, a = .006) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); return o; }
const box = (m, t, v = .12) => { tone(N(m), t, 2, v, 'triangle'); tone(N(m + 12), t, 1.1, v * .35); tone(N(m + 19), t, .5, v * .16); };
// аккорды: светлая, чуть тревожная последовательность
const CH = [[53, 60, 64, 69, 72], [52, 59, 64, 67, 71], [50, 57, 65, 69, 72], [46, 58, 62, 65, 69], [53, 60, 65, 69, 76], [48, 55, 64, 67, 74], [50, 57, 62, 65, 72], [48, 58, 64, 67, 70]];
const MEL = [[0, 76], [3, 77], [4, 72], [8, 74], [11, 71], [12, 67], [16, 69], [19, 72], [20, 77], [22, 76], [24, 74], [28, 70], [32, 72], [35, 76], [36, 81], [40, 79], [43, 76], [44, 74], [48, 77], [50, 76], [52, 74], [54, 69], [56, 70], [60, 67]];
let next = 0, step = 0;
function loop() {
  const B = .34; if (!next) next = ac.currentTime + .1;
  while (next < ac.currentTime + .5) {
    const s = step % 64, c = CH[s >> 3], k = s % 8;
    if (k === 0) { c.slice(0, 4).forEach(m => tone(N(m + (tense ? -12 : 0)), next, B * 9.5, .035, 'sine', music, 1)); tone(N(c[0] - 12), next, B * 7, .07, 'sine', music, .05); }
    if ([0, 2, 3, 5, 6].includes(k) || Math.random() < .2) box(c[1 + (k * 3 + (s >> 3)) % 4] + (k > 4 ? 12 : 0), next, .045);
    if (Math.floor(step / 64) % 2 === 1 || step < 64 && s > 31) MEL.forEach(([q, m]) => q === s && box(m, next + Math.random() * .02, .1));
    next += B; step++;
  }
  setTimeout(loop, 120);
}
function noise(t, d, v, f, q = 1, type = 'bandpass', out = master) { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; n.buffer = b; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = v; n.connect(fl).connect(g).connect(out); n.start(t); }
let tk = 0; setInterval(() => { if (!ac || !ticking || !on) return; tk ^= 1; noise(ac.currentTime, .05, .22, tk ? 2600 : 1900, 9); }, 1000);
export const setTicking = v => ticking = v, setTense = v => tense = v;
let rew;
export const sfx = {
  step(w) { if (ac) noise(ac.currentTime, .07, w ? .25 : .07, w ? 900 : 420 + Math.random() * 160, 1.2); },
  jump() { if (ac) noise(ac.currentTime, .25, .12, 700, .7); }, flap() { if (ac) noise(ac.currentTime, .3, .2, 420, .6); },
  splash() { if (ac) { noise(ac.currentTime, .7, .4, 1100, .5); } },
  blip(p = 1) { if (ac) tone(330 * p * (1 + Math.random() * .08), ac.currentTime, .05, .035, 'square', master); },
  click() { if (ac) box(84, ac.currentTime, .1); }, coo() { if (ac) { const t = ac.currentTime; for (const [d, f] of [[0, 520], [.14, 610], [.3, 480]]) { const o = tone(f, t + d, .16, .09, 'sine', master, .03); o.frequency.linearRampToValueAtTime(f * .86, t + d + .15); } } },
  good() { if (ac) [72, 76, 79, 84].forEach((m, i) => box(m, ac.currentTime + i * .09, .16)); }, bad() { if (ac) [64, 61].forEach((m, i) => box(m, ac.currentTime + i * .14, .14)); },
  crack() { if (ac) { noise(ac.currentTime, .5, .5, 2800, .8); noise(ac.currentTime + .09, .9, .5, 240, .8); tone(58, ac.currentTime, 2, .3, 'sine', wet); } },
  bell() { if (ac) for (let i = 0; i < 3; i++) for (const [r, v] of [[1, .3], [2.01, .16], [2.76, .1], [5.4, .04]]) tone(196 * r, ac.currentTime + i * 1.5, 4, v, 'sine', wet); },
  rewind(v) { if (!ac) return; if (v && !rew) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 620; o.frequency.linearRampToValueAtTime(180, ac.currentTime + 2.5); l.frequency.value = 11; lg.gain.value = 60; l.connect(lg).connect(o.frequency); g.gain.value = .0001; g.gain.linearRampToValueAtTime(.035, ac.currentTime + .2); o.connect(g).connect(wet); o.start(); l.start(); rew = { o, l, g }; } else if (!v && rew) { const r = rew; rew = null; r.g.gain.cancelScheduledValues(ac.currentTime); r.g.gain.setTargetAtTime(.0001, ac.currentTime, .08); r.o.stop(ac.currentTime + .5); r.l.stop(ac.currentTime + .5); } }
};
export function toggle() { on = !on; if (master) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; }
