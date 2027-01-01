// Музыка сыграна семплами оркестра, эффекты синтезируются на лету.
let ac, master, music, wet, on = true, ticking = false, tense = 0;
const N = m => 440 * 2 ** ((m - 69) / 12);
export function start() {
  if (ac) { ac.resume(); return; }
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
  const conv = ac.createConvolver(), len = ac.sampleRate * 4.5, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; }
  conv.buffer = b; wet = ac.createGain(); wet.gain.value = .6; wet.connect(conv).connect(master); music = ac.createGain(); music.gain.value = .55; music.connect(master); music.connect(wet);
  loop();
}
function tone(f, t, d, v, type = 'sine', out = music, a = .006) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); return o; }
const box = (m, t, v = .12) => { tone(N(m), t, 2, v, 'triangle'); tone(N(m + 12), t, 1.1, v * .35); tone(N(m + 19), t, .5, v * .16); };
// ——— оркестр: настоящие ноты из FluidR3 GM (Frank Wen, CC BY 3.0), сборка gleitz/midi-js-soundfonts ———
// Каждый файл — несколько нот подряд, по 3.2 с на ноту; промежуточные высоты получаем скоростью проигрывания.
const SF = { church_organ: [36, 43, 48, 53, 58, 63, 68, 73], choir_aahs: [48, 53, 58, 63, 68, 73, 78], string_ensemble_1: [36, 43, 50, 57, 64, 71, 78], orchestral_harp: [48, 54, 60, 66, 72, 78, 84], celesta: [60, 66, 72, 78, 84, 90], music_box: [72, 78, 84, 90], cello: [36, 43, 50, 57, 64], tubular_bells: [53, 60, 67], timpani: [36, 43] }, buf = {};
function loadOrchestra() { for (const n in SF) fetch(`assets/music/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => buf[n] = b).catch(() => {}); }
function play(n, m, t, d, v, out, a = .008, r = .25) {
  const b = buf[n]; if (!b) { if (n === 'celesta' || n === 'orchestral_harp' || n === 'music_box') tone(N(m), t, Math.min(d, 1.6), v * .3, 'triangle', out); return; }
  const S = SF[n]; let i = 0; S.forEach((q, k) => { if (Math.abs(q - m) < Math.abs(S[i] - m)) i = k; }); const rate = 2 ** ((m - S[i]) / 12), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; d = Math.min(d, 3.05 / rate - r);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + Math.max(a, d)); g.gain.linearRampToValueAtTime(0, t + Math.max(a, d) + r); s.connect(g).connect(out); s.start(t, i * 3.2 + .01, d * rate + r * rate);
}
// вальс в двух нарядах: рассвет (фа мажор) и сумерки (ре минор). Тональности родственные, поэтому стороны перетекают друг в друга.
const DAWN = [[41, 57, 60, 65, 69], [40, 55, 60, 64, 67], [38, 57, 60, 65, 69], [46, 58, 62, 65, 70], [45, 57, 60, 65, 72], [43, 58, 62, 65, 70], [46, 58, 62, 67, 70], [48, 55, 60, 64, 70]];
const DUSK = [[38, 57, 62, 65, 69], [46, 58, 62, 65, 70], [43, 58, 62, 67, 70], [45, 57, 61, 64, 67], [38, 57, 62, 65, 74], [41, 57, 60, 65, 72], [43, 55, 58, 62, 70], [45, 57, 61, 64, 69]];
const MA = [[0, 0, 76, 3], [0, 3, 77, 1], [0, 4, 72, 2], [1, 0, 74, 4], [1, 4, 72, 2], [2, 0, 69, 3], [2, 3, 72, 1], [2, 4, 77, 2], [3, 0, 74, 6], [4, 0, 76, 3], [4, 3, 77, 1], [4, 4, 81, 2], [5, 0, 79, 4], [5, 4, 77, 2], [6, 0, 74, 2], [6, 2, 77, 2], [6, 4, 82, 2], [7, 0, 79, 3], [7, 3, 76, 3]];
const MB = [[0, 0, 62, 4], [0, 4, 65, 2], [1, 0, 70, 4], [1, 4, 69, 2], [2, 0, 67, 3], [2, 3, 65, 1], [2, 4, 62, 2], [3, 0, 64, 6], [4, 0, 65, 4], [4, 4, 69, 2], [5, 0, 72, 4], [5, 4, 69, 2], [6, 0, 70, 2], [6, 2, 67, 2], [6, 4, 62, 2], [7, 0, 61, 6]];
let gA, gB, next = 0, step = 0, mood = 0;
export const setMood = v => { mood = v; if (!gA) return; const t = ac.currentTime; gA.gain.setTargetAtTime(v < .5 ? 1 : 0, t, .7); gB.gain.setTargetAtTime(v < .5 ? 0 : 1, t, .7); };
function loop() {
  const E = .31; if (!gA) { gA = ac.createGain(); gB = ac.createGain(); gB.gain.value = 0; gA.connect(music); gB.connect(music); loadOrchestra(); } if (!next || next < ac.currentTime) next = ac.currentTime + .15;
  while (next < ac.currentTime + .6) {
    const bar = Math.floor(step / 6), k = step % 6, b = bar % 8, form = Math.floor(bar / 8) % 4, t = next + Math.random() * .012, dawn = mood < .5;
    if (dawn) { const c = DAWN[b], o = gA; play('orchestral_harp', [c[0] + 12, c[1], c[3], c[2], c[4], c[3]][k], t, 1.6, k ? .34 : .5, o);
      if (!k) { c.slice(1, 4).forEach(m => play('string_ensemble_1', m, t, E * 6, .16 + form * .03, o, .35, .6)); play('cello', c[0], t, E * 5.5, .34, o, .08, .4); if (form > 1) [c[2], c[4]].forEach(m => play('choir_aahs', m, t, E * 6, .2, o, .4, .7)); if (b === 0 && form === 2) play('tubular_bells', 65, t, 3, .2, o); }
      if (form) MA.forEach(([B, K, m, d]) => { if (B === b && K === k) { play(form === 3 ? 'music_box' : 'celesta', m + (form === 3 ? 12 : 0), t, E * d + .6, .55, o); if (form === 2) play('string_ensemble_1', m, t, E * d, .2, o, .12, .3); } }); }
    else { const c = DUSK[b], o = gB; if (k % 2 === 0 || form > 1) play('music_box', [c[2], c[3], c[4], c[3], c[2], c[4]][k] + 12, t, 1.5, .2, o);
      if (!k) { [c[0], c[1], c[3]].forEach((m, i) => play('church_organ', m, t, E * 6, i ? .1 : .16, o, .3, .6)); if (form % 2) [c[2], c[4]].forEach(m => play('choir_aahs', m, t, E * 6, .22, o, .5, .7)); if (b % 4 === 0) play('tubular_bells', b ? 57 : 62, t, 3, .16, o); } if (k === 2 || k === 4) play('orchestral_harp', c[k === 2 ? 1 : 2], t, 1.2, .2, o);
      if (form) MB.forEach(([B, K, m, d]) => { if (B === b && K === k) play('cello', m, t, E * d, .5, o, .09, .25); }); }
    if (tense && (k === 0 || k === 5)) play('timpani', 38, t, 1.2, k ? .2 : .38, music);
    next += E; step++;
  } setTimeout(loop, 120);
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
  bell1() { if (ac) for (const [q, v] of [[1, .2], [2.01, .12], [2.76, .07]]) tone(220 * q, ac.currentTime, 3.4, v, 'sine', wet); },
  rewind(v) { if (!ac) return; if (v && !rew) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 620; o.frequency.linearRampToValueAtTime(180, ac.currentTime + 2.5); l.frequency.value = 11; lg.gain.value = 60; l.connect(lg).connect(o.frequency); g.gain.value = .0001; g.gain.linearRampToValueAtTime(.035, ac.currentTime + .2); o.connect(g).connect(wet); o.start(); l.start(); rew = { o, l, g }; } else if (!v && rew) { const r = rew; rew = null; r.g.gain.cancelScheduledValues(ac.currentTime); r.g.gain.setTargetAtTime(.0001, ac.currentTime, .08); r.o.stop(ac.currentTime + .5); r.l.stop(ac.currentTime + .5); } }
};
export function toggle() { on = !on; if (master) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; }
