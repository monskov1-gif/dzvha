// Музыка — готовые дорожки, эффекты синтезируются на лету.
let ac, master, music, wet, on = true, ticking = false, tense = 0;
const N = m => 440 * 2 ** ((m - 69) / 12);
export function start() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
  const conv = ac.createConvolver(), len = ac.sampleRate * 4.5, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  conv.buffer = b; wet = ac.createGain(); wet.gain.value = .6; wet.connect(conv).connect(master); music = ac.createGain(); music.gain.value = .9; music.connect(master);
  loop();
}
function tone(f, t, d, v, type = 'sine', out = wet, a = .006) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); return o; }
const box = (m, t, v = .12) => { tone(N(m), t, 2, v, 'triangle'); tone(N(m + 12), t, 1.1, v * .35); tone(N(m + 19), t, .5, v * .16); };
// ——— две хоральные темы: рассвет (фа мажор) и сумерки (ре минор). Написаны и сведены в tools/music.py на нотах FluidR3 GM.
// Темы одной длины и идут синхронно, поэтому при повороте дома одна перетекает в другую, не теряя такта.
const L = { dawn: 128, dusk: 128, tense: 64 }, tr = {}; let t0 = 0; let mood = 0, duck = 1;
const level = { dawn: () => mood < .5 ? 1 : 0, dusk: () => mood < .5 ? 0 : 1, tense: () => tense ? .8 : 0 }, mixT = k => { if (ac) for (const n in tr) tr[n].gain.setTargetAtTime(level[n]() * duck, ac.currentTime, k); };
export const setMood = v => { mood = v; mixT(.9); };
export const setDuck = v => { const d = v ? .62 : 1; if (d !== duck) { duck = d; mixT(.35); } }; // во время реплик музыка отступает
function loop() { const names = ['dawn', 'dusk', 'tense']; Promise.all(names.map(n => fetch(`assets/music/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null))).then(bs => { const t = t0 = ac.currentTime + .1; bs.forEach((b, i) => { if (!b) return; const n = names[i], s = ac.createBufferSource(), g = tr[n] = ac.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; s.loopStart = .5; s.loopEnd = .5 + L[n]; s.connect(g).connect(music); s.start(t, .5); }); mixT(1.4); }); }
function noise(t, d, v, f, q = 1, type = 'bandpass', out = master) { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length) ** 2; n.buffer = b; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = v; n.connect(fl).connect(g).connect(out); n.start(t); }
let tk = 0; setInterval(() => { if (!ac || !ticking || !on || document.hidden) return; tk ^= 1; noise(t0 + Math.ceil(ac.currentTime - t0 + .02), .05, .22, tk ? 2600 : 1900, 9); }, 1000);
export const setTicking = v => ticking = v, setTense = v => { tense = v; mixT(1.5); };
let rew;
export const sfx = {
  step(w, soft) { if (!ac) return; const t = ac.currentTime; if (w) return noise(t, .12, .25, 900, 1.2); noise(t, soft ? .09 : .05, soft ? .09 : .08, soft ? 240 : 520 + Math.random() * 180, 1.1); if (!soft) noise(t + .006, .03, .045, 2100 + Math.random() * 500, 3, 'bandpass', wet); }, land() { if (ac) { noise(ac.currentTime, .16, .22, 180, .8, 'lowpass'); } }, shine() { if (ac) [79, 84, 88, 91, 96].forEach((m, i) => box(m, ac.currentTime + i * .07, .07)); },
  jump() { if (ac) noise(ac.currentTime, .25, .12, 700, .7); }, flap() { if (ac) noise(ac.currentTime, .3, .2, 420, .6); },
  splash() { if (ac) { noise(ac.currentTime, .7, .4, 1100, .5); } },
  blip(p = 1) { if (ac) tone(330 * p * (1 + Math.random() * .08), ac.currentTime, .05, .035, 'square', master); },
  click() { if (ac) box(84, ac.currentTime, .1); }, coo(v = 1, pan = 0) { if (ac) { const t = ac.currentTime, out = ac.createStereoPanner(); out.pan.value = pan; out.connect(master); out.connect(wet); for (const [d, f] of [[0, 520], [.14, 610], [.3, 480]]) { const o = tone(f, t + d, .16, .09 * v + .0002, 'sine', out, .03); o.frequency.linearRampToValueAtTime(f * .86, t + d + .15); } } },
  good() { if (ac) [72, 76, 79, 84].forEach((m, i) => box(m, ac.currentTime + i * .09, .16)); }, bad() { if (ac) [64, 61].forEach((m, i) => box(m, ac.currentTime + i * .14, .14)); },
  crack() { if (ac) { noise(ac.currentTime, .5, .5, 2800, .8); noise(ac.currentTime + .09, .9, .5, 240, .8); tone(58, ac.currentTime, 2, .3, 'sine', wet); } },
  bell() { if (ac) for (let i = 0; i < 3; i++) for (const [r, v] of [[1, .3], [2.01, .16], [2.76, .1], [5.4, .04]]) tone(196 * r, ac.currentTime + i * 1.5, 4, v, 'sine', wet); },
  bell1() { if (ac) for (const [q, v] of [[1, .2], [2.01, .12], [2.76, .07]]) tone(220 * q, ac.currentTime, 3.4, v, 'sine', wet); },
  rewind(v) { if (!ac) return; if (v && !rew) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 620; o.frequency.linearRampToValueAtTime(180, ac.currentTime + 2.5); l.frequency.value = 11; lg.gain.value = 60; l.connect(lg).connect(o.frequency); g.gain.value = .0001; g.gain.linearRampToValueAtTime(.035, ac.currentTime + .2); o.connect(g).connect(wet); o.start(); l.start(); rew = { o, l, g }; } else if (!v && rew) { const r = rew; rew = null; r.g.gain.cancelScheduledValues(ac.currentTime); r.g.gain.setTargetAtTime(.0001, ac.currentTime, .08); r.o.stop(ac.currentTime + .5); r.l.stop(ac.currentTime + .5); } }
};
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); }); // в фоне дом молчит
export function toggle() { on = !on; if (master) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; }
