import * as THREE from '../vendor/three.module.min.js';
import * as T from './textures.js';
import { initMaterials, buildHouse, M, Kit, H } from './house.js';
import { Doll, doveTexture } from './sprites.js';
import { ui, $ } from './ui.js';
import * as A from './audio.js';
import { createStory } from './story.js';
const { sfx } = A, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
await new Promise(r => setTimeout(r, 30)); // дать странице показать титул

const canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 400);
scene.background = T.tex(8, 512, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#7cc4f0'); r.addColorStop(.45, '#c4e6f8'); r.addColorStop(.75, '#fdeee2'); r.addColorStop(1, '#e6e4fa'); g.fillStyle = r; g.fillRect(0, 0, w, h); }, false);
scene.add(new THREE.HemisphereLight('#ffffff', '#cfd3f2', 1.9)); const sun = new THREE.DirectionalLight('#fff0dc', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target);
initMaterials(); const W = buildHouse(scene);

// ——— небо: облака и Барьер времён ———
const ct = [0, 1, 2, 3].map(T.cloudTex), clouds = [];
for (let i = 0; i < 64; i++) { const s = T.rnd(34, 15), m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: ct[i % 4], transparent: true, depthWrite: false, opacity: T.rnd(1, .8) })); const far = i < 26; m.position.set(T.rnd(80, -80), far ? T.rnd(10, -12) : T.rnd(-15, -26), far ? T.rnd(-52, -72) : T.rnd(46, -50)); if (!far && Math.abs(m.position.x) < 34 && m.position.z > -40) m.position.y -= 6; if (far) m.position.y = -12 + Math.abs(m.position.x) * .16 + T.rnd(5); m.userData.v = T.rnd(.5, .15); m.renderOrder = -5; scene.add(m); clouds.push(m); }
const bc = T.canvas(1024, 1024, g => T.drawBarrier(g, 1024, 0)), bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8;
const barrier = new THREE.Mesh(new THREE.PlaneGeometry(112, 112), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, opacity: .85 })); barrier.position.set(0, 5, -76); barrier.renderOrder = -9; scene.add(barrier);

// ——— частицы ———
const glow = T.glowTex(), dustN = 130, dp = new Float32Array(dustN * 3); for (let i = 0; i < dustN; i++) { dp[i * 3] = T.rnd(20, -20); dp[i * 3 + 1] = T.rnd(9); dp[i * 3 + 2] = T.rnd(18, -18); }
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, size: .2, transparent: true, depthWrite: false, color: '#ffdf9a' })); dust.frustumCulled = false; scene.add(dust);
const petalTex = T.tex(32, 32, g => { g.fillStyle = '#e58f86'; g.fillRect(8, 4, 12, 20); g.fillRect(4, 8, 20, 12); g.fillStyle = '#ffd3c9'; g.fillRect(8, 8, 8, 8); }, false), petals = Array.from({ length: 40 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: petalTex, transparent: true })); m.visible = false; m.scale.setScalar(.2); m.userData = { l: 0, v: new THREE.Vector3() }; scene.add(m); return m; }); let pi = 0;
const emit = (x, y, z, s = 1) => { const p = petals[pi = (pi + 1) % petals.length]; p.visible = true; p.position.set(x + T.rnd(.5, -.5), y + T.rnd(1), z + T.rnd(.2, -.2)); p.userData.l = 1.6; p.userData.v.set(T.rnd(s, -s), T.rnd(.8 * s), T.rnd(s, -s)); };

// ——— персонажи ———
const nona = new Doll('nona'); scene.add(nona.obj); const P = { x: 0, y: 0, z: 27.5, vx: 0, vz: 0, vy: 0, ground: true, air: 0, flaps: 0, water: false };
const npc = {}; const place = (n, x, y, z, par = scene, back = false) => { const d = npc[n] = npc[n] || new Doll(n, n === 'kronos' ? 3.25 : 3); par.add(d.obj); d.obj.position.set(x, y, z); d.x = x; d.y = y; d.z = z; d.back = back; return d; };
place('hera', 2.2, 0, 6.2); place('kronos', -14, H, -8.3, W.groups.upper, true); place('aphrodite', -13.4, 0, 1.3); place('athena', 10.6, 0, -2.2);
const blob = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), new THREE.MeshBasicMaterial({ color: '#3a3058', transparent: true, opacity: .28, depthWrite: false })); blob.rotation.x = -Math.PI / 2; scene.add(blob);

// ——— картины из архива ———
const tl = new THREE.TextureLoader(), img = n => { const t = tl.load(`assets/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; };
W.picture(W.groups.upper, img('kronos_young'), -16.65, H + 2.6, -9.78, 1.1, 1.1); W.picture(W.groups.upper, img('nona'), 15.4, H + 2.6, -9.78, 1.1, 1.1);
const W3 = W.wallsBy; for (const [n, x] of [['hera', -4.9], ['athena', 4.9]]) { const k = new THREE.Group(); W.groups.base.add(k); W.picture(k, img(n), x < 0 ? -6.78 : 6.78, 2.7, 14 - 9.4, 1.1, 1.1, x < 0 ? Math.PI / 2 : -Math.PI / 2); }

// ——— игра ———
const G = window.__game = { P, W, npc, hourglass: false, cracks: 0, petals: false, double: false, t0: performance.now(), shake: 0, cine: null, key: k => touch ? 'кнопку «Отмотать»' : k };
G.crack = () => { T.drawBarrier(bc.getContext('2d'), 1024, ++G.cracks); bt.needsUpdate = true; G.shake = .6; sfx.crack(); };
const ang = [0, 0, 0]; G.setHands = pos => pos.forEach((p, i) => { ang[i] = -p * Math.PI / 4; W.hands[i].visible = true; });
G.kronosToHall = () => { place('kronos', 1.3, 0, -5.2, scene, false).flip = -1; Object.assign(P, { x: -1.3, y: 0, z: -4.2, vx: 0, vz: 0, vy: 0 }); nona.flip = 1; nona.back = false; };

// ——— перемотка сломанных вещей ———
const V = (x, y, z) => new THREE.Vector3(x, y, z), Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const rewinds = G.rewinds = {};
function rewindable(id, x, y, z, r, label) { return rewinds[id] = { id, x, y, z, r, label, p: 0, done: false, parts: [] }; }
const part = (R, geo, mat, parent, A0, qa, B0, qb = Q(0, 0, 0), edges = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; if (edges) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), M.line)); parent.add(m); R.parts.push({ m, a: A0, b: B0, qa, qb }); return m; };
{ // напольные часы и книги
  const R = rewindable('library', -16.4, 0, 6.4, 2.6, 'Упавшие часы'), g = W.groups.base, c = V(-16.4, 0, 5.3), B = (w, h, d) => new THREE.BoxGeometry(w, h, d), on = (x, y, z) => c.clone().add(V(x, y, z));
  part(R, B(1.1, .4, .7), M.paper, g, on(.1, .2, .1), Q(0, .3, 0), on(0, .2, 0)); part(R, B(.8, 1.6, .5), M.wood, g, on(1.4, .3, .9), Q(0, .5, 1.5), on(0, 1.2, 0)); part(R, B(1.1, 1, .6), M.paper, g, on(2.6, .35, 1.6), Q(1.2, .4, .3), on(0, 2.5, 0)); part(R, new THREE.CylinderGeometry(.38, .38, .08, 20).rotateX(Math.PI / 2), M.gold, g, on(1.6, .1, 2.2), Q(1.5, 0, .4), on(0, 2.5, .33)); part(R, new THREE.ConeGeometry(.75, .5, 4).rotateY(Math.PI / 4), M.copper, g, on(-1, .3, 1.4), Q(2.2, .5, 0), on(0, 3.25, 0)); part(R, new THREE.CylinderGeometry(.14, .14, .06, 14).rotateX(Math.PI / 2), M.gold, g, on(.4, .08, 2), Q(1.5, 0, 0), on(0, .95, .28));
  for (let i = 0; i < 12; i++) part(R, B(.34, .11, .46), [M.rust, M.blue, M.cream, M.lilac, M.rose][i % 5], g, on(T.rnd(2.8, -1.3), .07 + T.rnd(.1), T.rnd(2.9, .7)), Q(T.rnd(.4), T.rnd(6), T.rnd(.5)), on(-1.1 + (i % 2) * .02, .06 + i * .115, .1), Q(0, T.rnd(.3, -.3), 0));
}
{ // лилия в малой чаше
  const R = rewindable('lily', 0, 0, -21.7, 2.2, 'Увядшая лилия'), g = W.groups.base, c = V(0, .25, -24.4), pet = new THREE.SphereGeometry(.5, 10, 8); pet.scale(.55, .16, 1.25); pet.translate(0, 0, .6);
  const mat = R.mat = new THREE.MeshLambertMaterial({ color: '#a89a8c' }); part(R, new THREE.CylinderGeometry(1.1, 1.1, .05, 22), M.leaf2, g, c.clone().add(V(.3, -.07, 0)), Q(0, 0, .05), c.clone().add(V(0, -.08, 0)));
  for (let k = 0; k < 3; k++) for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + k * .45, t = T.rnd(6); part(R, pet, mat, g, c.clone().add(V(Math.cos(t) * T.rnd(1.6, .5), -.04, Math.sin(t) * T.rnd(1.6, .5))), Q(.1, T.rnd(6), 0), c.clone().add(V(0, .12 + k * .12, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3 - k * .42, a, 0, 'YXZ')), false).scale.setScalar(1.25 - k * .22); }
  part(R, new THREE.SphereGeometry(.28, 12, 8), M.gold, g, c.clone().add(V(0, -.3, 0)), Q(0, 0, 0), c.clone().add(V(0, .55, 0)), Q(0, 0, 0), false);
}
{ // портрет Сью над камином
  const R = rewindable('portrait', 14.5, 0, 5.1, 2.5, 'Разбитый портрет'), g = W3.livN.g, tx = img('sue'), mat = new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide }), s = 1.75, n = 4;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gg = new THREE.PlaneGeometry(s / n, s / n), uv = gg.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (i + uv.getX(k)) / n, (j + uv.getY(k)) / n); part(R, gg, mat, g, V(14.5 + T.rnd(2.3, -2.3), .07 + T.rnd(.05), T.rnd(6.4, 4.4)), Q(-Math.PI / 2, 0, T.rnd(6)), V(14.5 + ((i + .5) / n - .5) * s, 3.08 + ((j + .5) / n - .5) * s, 3.3)); }
  for (const [w, h, x, y, a] of [[2.05, .16, 0, .95, .5], [2.05, .16, 0, -.95, -1], [.16, 2, .95, 0, 1.2], [.16, 2, -.95, 0, -.4]]) part(R, new THREE.BoxGeometry(w, h, .14), M.gold, g, V(14.5 + x * 1.6, .1, 5.2 + y * .7), Q(-Math.PI / 2, 0, a), V(14.5 + x, 3.08 + y, 3.3));
}
const ease = t => t * t * (3 - 2 * t);
function pose(R) { const n = R.parts.length; R.parts.forEach((q, i) => { const t = ease(clamp(R.p * 1.7 - (n - i) / n * .7, 0, 1)); q.m.position.lerpVectors(q.a, q.b, t); q.m.position.y += Math.sin(t * Math.PI) * .9; q.m.quaternion.slerpQuaternions(q.qa, q.qb, t); }); R.mat?.color.set('#a89a8c').lerp(new THREE.Color('#fbd0d3'), R.p); }
Object.values(rewinds).forEach(pose);
const marks = Object.values(rewinds).map(R => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffcf70', transparent: true, depthWrite: false })); s.scale.setScalar(2.4); s.position.set(R.x, 1.1, R.z); scene.add(s); s.userData.R = R; return s; });

// ——— голуби ———
const dt0 = doveTexture(), doves = [[-3, 2.02, -17], [0, H, -8.7], [-13.9, .88, 10.3], [9.2, H + .88, -9.1], [9.3, 1.92, 19.6]].map(([x, y, z], i) => { const t = dt0.clone(); t.repeat.set(.5, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .66).translate(0, .33, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: 2 })); m.position.set(x, y, z); m.castShadow = true; (y > 4 && x > 7 ? W.groups.upper : y === H ? W.groups.balcony : scene).add(m); return { m, t, x, y, z, i, fly: 0, got: false }; });

// ——— шаги Афины ———
const chess = G.chess = { round: 0, path: [], i: -1, on: false, showing: false };
const cellAt = () => { const c = (P.x - 13) / 1.34, r = (P.z + 8.4) / 1.34, a = Math.round(c), b = Math.round(r); return P.y < .6 && a >= 0 && a < 5 && b >= 0 && b < 5 && Math.abs(c - a) < .36 && Math.abs(r - b) < .36 ? b * 5 + a : -1; };
const paint = (k, c, e = .0) => { const m = W.cells[k].material; c ? m.color.set(c) : m.color.copy(W.cells[k].userData.base); m.emissive.set(c && e ? c : '#000'); m.emissiveIntensity = e; };
chess.show = async () => {
  if (chess.showing) return; chess.showing = true; chess.on = false; W.cells.forEach((_, k) => paint(k)); const len = [5, 7, 9][chess.round]; let path;
  for (let tries = 0; tries < 400; tries++) { let c = Math.random() * 5 | 0, r = 4; path = [r * 5 + c]; while (path.length < len) { const o = [[0, -1], [1, 0], [-1, 0], [0, 1]].map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && a < 5 && b >= 0 && b < 5 && !path.includes(b * 5 + a)); if (!o.length) break; [c, r] = o[Math.random() * o.length | 0]; path.push(r * 5 + c); } if (path.length === len && r <= 2) break; }
  chess.path = path; chess.i = -1; ui.toast(`Раунд ${chess.round + 1}. Запоминай`, 1800); await ui.wait(900);
  for (const k of path) { paint(k, '#f0b64a', .5); sfx.click(); await ui.wait(470); } await ui.wait(500); W.cells.forEach((_, k) => paint(k)); paint(path[0], '#9fd3ee', .3); chess.showing = false; chess.on = true; chess.last = cellAt(); ui.toast('Теперь ты. Начни с голубой клетки');
};
function chessStep() { if (!chess.on) return; const k = cellAt(); if (k < 0 || k === chess.last) return; chess.last = k; if (chess.i >= 0 && k === chess.path[chess.i]) return;
  if (k === chess.path[chess.i + 1]) { chess.i++; paint(k, '#f0b64a', .4); sfx.click(); if (chess.i === chess.path.length - 1) { chess.on = false; sfx.good(); chess.round++; if (chess.round > 2) S.scenes.chessWin(); else { S.side(); setTimeout(chess.show, 1100); } } }
  else if (chess.i >= 0) { chess.on = false; paint(k, '#d9705c', .4); sfx.bad(); ui.toast('Не та клетка. Афина качает головой и показывает снова'); setTimeout(chess.show, 1400); } }

const S = G.S = createStory(G);
// ——— взаимодействия ———
const talk = (n, label, act) => ({ get x() { return npc[n].x; }, get y() { return npc[n].y; }, get z() { return npc[n].z; }, r: 2.2, label, act, npc: n });
const inter = [
  talk('hera', 'Гера', () => S.stage === 1 ? S.scenes.hera() : S.scenes.heraMore()), talk('kronos', 'Отец', () => S.stage <= 2 ? S.scenes.kronos() : S.stage >= 6 ? S.scenes.kronosAfter() : S.scenes.kronosWait()),
  talk('aphrodite', 'Афродита', () => S.scenes.aphrodite()), talk('athena', 'Афина', () => S.scenes.athena()),
  { x: 0, y: 0, z: -2.6, r: 2.6, label: 'Солнечный календарь', when: () => S.stage < 5, act: () => S.mosaic() },
  ...Object.values(rewinds).map(R => ({ x: R.x, y: 0, z: R.z, r: R.r, label: R.label, when: () => !R.done && !G.hourglass, act: async () => { await ui.say('nona', R.id === 'lily' ? 'Ещё утром она цвела.' : R.id === 'portrait' ? 'Портрет разбился на мелкие кусочки. Я даже не помню, что здесь что-то висело.' : 'Напольные часы упали. И половина библиотеки вместе с ними.'); ui.end(); } })),
  ...doves.map(d => ({ x: d.x, y: d.y, z: d.z, r: 2.4, pri: .3, label: 'Голубь', when: () => !d.got, act: async () => { if (!S.birds) { await ui.say('nona', 'Голубь Афродиты. Что он здесь делает?'); ui.end(); return; } d.got = true; S.doves++; sfx.coo(); S.side(); ui.toast(S.doves === 5 ? 'Все голуби нашлись. Афродита в столовой' : `Голубь ${S.doves} из 5 летит домой`); } })), ...S.looks];

// ——— ввод ———
const keys = new Set(), touch = matchMedia('(pointer:coarse)').matches; let started = false, near = null, stick = { x: 0, y: 0 }, holdRew = false, holdJump = false;
const act = () => { if (!started) return; if (!$('dialog').hidden) return ui.advance(); if (!ui.busy && near && P.ground) { face(near); near.act(); } };
const face = n => { if (Math.abs(n.x - P.x) > .3) nona.flip = n.x > P.x ? 1 : -1; nona.back = n.z < P.z - .9; if (n.npc && !(n.npc === 'kronos' && S.stage < 5)) npc[n.npc].flip = P.x > n.x ? 1 : -1; };
const jump = () => { if (!started || ui.busy) return; if (P.ground || P.air < .12) { P.vy = 7; P.ground = false; P.air = 1; P.flaps = 0; sfx.jump(); } else if (G.double && !P.flaps) { P.flaps = 1; P.vy = 7.5; sfx.flap(); for (let i = 0; i < 6; i++) emit(P.x, P.y, P.z, 1.5); } };
addEventListener('keydown', e => { if (e.target.closest?.('#puzzle,#ending,#title') && e.code !== 'KeyE') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && started) { if (!e.target.closest?.('#dChoices')) e.preventDefault(); } if (e.repeat) return; keys.add(e.code); if (/^Digit[12]$/.test(e.code)) $('dChoices').children[e.code[5] - 1]?.click(); if (e.target.closest?.('#dChoices')) return; if (e.code === 'KeyE' || e.code === 'Enter') act(); if (e.code === 'Space') { if (!$('dialog').hidden) ui.advance(); else jump(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); holdRew = holdJump = false; stick = { x: 0, y: 0 }; });
$('mute').onclick = e => { $('mute').textContent = A.toggle() ? 'Звук: вкл' : 'Звук: выкл'; e.currentTarget.blur(); };
if (touch) { const st = $('stick'), k = st.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.x) / r.width * 2 - 1, y = (e.clientY - r.y) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y }; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; st.onpointerdown = e => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = mv; st.onpointerup = st.onpointercancel = st.onlostpointercapture = () => { id = null; stick = { x: 0, y: 0 }; k.style.transform = ''; }; const hold = (b, d, u) => { b.onpointerdown = e => { e.preventDefault(); d(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = u; }; hold($('tJump'), () => { holdJump = true; jump(); }, () => holdJump = false); hold($('tRew'), () => holdRew = true, () => holdRew = false); $('tAct').onclick = act; }

// ——— физика ———
function groundAt(x, z, y) { let g = -99, tag = null; for (const s of W.surfs) if (s.in(x, z)) { const h = s.y(x, z); if (h <= y + .48 && h > g) { g = h; tag = s.tag; } } return [g, tag]; }
const RAD = .36;
function collide() {
  for (let it = 0; it < 2; it++) {
    for (const s of W.segs) { if (P.y > s.y1 - .15 || P.y + 1.7 < s.y0) continue; const dx = s.x2 - s.x1, dz = s.z2 - s.z1, l = dx * dx + dz * dz, t = l ? clamp(((P.x - s.x1) * dx + (P.z - s.z1) * dz) / l, 0, 1) : 0, nx = P.x - s.x1 - dx * t, nz = P.z - s.z1 - dz * t, d = Math.hypot(nx, nz), R = RAD + s.th; if (d < R && d > 1e-5) { P.x += nx / d * (R - d); P.z += nz / d * (R - d); } }
    for (const b of W.boxes) { if (P.y > b.y1 - .5 || P.y + 1.7 < b.y0) continue; const qx = clamp(P.x, b.x0, b.x1), qz = clamp(P.z, b.z0, b.z1), nx = P.x - qx, nz = P.z - qz, d = Math.hypot(nx, nz); if (d > 1e-5) { if (d < RAD) { P.x += nx / d * (RAD - d); P.z += nz / d * (RAD - d); } } else { const o = [[b.x0 - RAD - P.x, 0], [b.x1 + RAD - P.x, 0], [0, b.z0 - RAD - P.z], [0, b.z1 + RAD - P.z]].sort((a, c) => Math.hypot(...a) - Math.hypot(...c))[0]; P.x += o[0]; P.z += o[1]; } }
    for (const n in npc) { const q = npc[n]; if (Math.abs(q.y - P.y) > 1.5) continue; const nx = P.x - q.x, nz = P.z - q.z, d = Math.hypot(nx, nz); if (d < .8 && d > 1e-5) { P.x += nx / d * (.8 - d); P.z += nz / d * (.8 - d); } }
  }
}
let stepT = 0, falling = false;
function move(dt) {
  let ix = stick.x, iz = stick.y; const K = (...a) => a.some(c => keys.has(c)) ? 1 : 0; ix += K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'); iz += K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp');
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } if (ui.busy || falling) ix = iz = 0; const gl = !P.ground && P.vy < 0 && (keys.has('Space') || holdJump) && !ui.busy, run = K('ShiftLeft', 'ShiftRight') || touch && l > .92, sp = gl ? 7.6 : run ? 8.2 : 5.6, k = P.ground ? 14 : 5;
  P.vx = damp(P.vx, ix * sp * (P.water ? .6 : 1), k, dt); P.vz = damp(P.vz, iz * sp * (P.water ? .6 : 1), k, dt); P.vy -= 19 * dt; if (gl && P.vy < -1.35) P.vy = damp(P.vy, -1.35, 12, dt); P.vy = Math.max(P.vy, -26);
  P.x += P.vx * dt; P.z += P.vz * dt; collide(); const was = P.ground, [g, tag] = groundAt(P.x, P.z, P.y); P.y += P.vy * dt; const snap = was && P.vy <= 0 && P.y - g < .5;
  if (P.y <= g || snap) { if (!was && P.vy < -5) sfx.step(tag === 'water'); P.y = g; P.vy = 0; P.ground = true; P.air = 0; P.flaps = 0; } else { P.ground = false; P.air += dt; }
  const wet = tag === 'water' && P.y < -.3; if (wet && !P.water) sfx.splash(); P.water = wet; P.tag = tag;
  const v = Math.hypot(P.vx, P.vz); nona.mode = !P.ground ? 'glide' : v > .6 ? 'walk' : 'idle'; if (l > .2 && !ui.busy) { if (Math.abs(ix) > .25) nona.flip = ix > 0 ? 1 : -1; nona.back = iz < -.35 && Math.abs(iz) > Math.abs(ix) * .7; }
  nona.update(dt, clamp(v / 6, .6, 1.3)); if (P.ground && v > 1) { stepT += v * dt; if (stepT > 1.9) { stepT = 0; sfx.step(P.water); } } if (G.petals && v > 2 && Math.random() < dt * 14) emit(P.x, P.y + .2, P.z, .4);
  if (P.y < -17 && !falling) { falling = true; ui.flash(1, 450).then(async () => { Object.assign(P, { x: 0, y: 7, z: 20, vx: 0, vz: 0, vy: 0 }); await ui.wait(150); falling = false; await ui.flash(0, 600); S.scenes.fall(); }); }
}

// ——— комнаты и камера ———
const room = () => { const { x, y, z } = P; if (z > 16) return 'Терраса'; if (z < -10) return 'Бассейн'; if (y > 3 && z < 3) return x < -7 ? 'Кабинет Кроноса' : x > 7 ? 'Комната Ноны' : 'Балкон ротонды'; if (z > 3) return x < -7 ? 'Библиотека' : x > 7 ? 'Гостиная' : 'Парадный холл'; return x < -7 ? 'Столовая' : x > 7 ? 'Зал Афины' : 'Ротонда'; };
const CAM = { 'Терраса': [11, 38, 5.6], 'Бассейн': [30, 32, 1], 'Ротонда': [37, 29, 1], 'Балкон ротонды': [34, 28, 1], 'Парадный холл': [36, 28, 1.2] }, cs = { x: 0, y: 7, z: 8, pitch: 7, dist: 60 }; let roofY = 0, upY = 14;
function camera(dt) {
  const asp = cam.aspect, wide = clamp(1.3 / asp, 1, 1.75), c = G.cine; let t;
  if (!started) t = { x: 0, y: 7.5, z: 8, pitch: 6, dist: 66 }; else if (c?.from) { cam.position.lerp(V(...c.from), 1 - Math.exp(-2 * dt)); cs.look = cs.look || V(cs.x, cs.y, cs.z); cs.look.lerp(V(...c.t), 1 - Math.exp(-2 * dt)); cam.lookAt(cs.look); return; }
  else if (c) t = { x: c.t[0], y: c.t[1], z: c.t[2], pitch: c.pitch, dist: c.dist }; else { const [p, d, o] = CAM[room()] || [39, 25, 1.1]; t = { x: P.x * .94, y: Math.max(P.y, -14) + o, z: P.z - .6, pitch: p, dist: d }; }
  cs.look = null; const k = started ? 3.4 : 1; for (const q of ['x', 'y', 'z']) cs[q] = damp(cs[q], t[q], k + 1.4, dt); cs.pitch = damp(cs.pitch, t.pitch, k * .8, dt); cs.dist = damp(cs.dist, t.dist * (started ? wide : Math.min(wide, 1.5)), k * .8, dt);
  const a = cs.pitch * Math.PI / 180; G.shake = Math.max(0, G.shake - dt * .6); const j = G.shake * .25; cam.position.set(cs.x + T.rnd(j, -j), cs.y + Math.sin(a) * cs.dist + T.rnd(j, -j), cs.z + Math.cos(a) * cs.dist); cam.lookAt(cs.x, cs.y, cs.z);
}
function sets(dt) { // стены-декорации уходят в пол, крыша поднимается, второй этаж опускается
  const pz = started ? (G.cine?.from ? -30 : P.z) : 30, out = pz > 16;
  for (const w of W.walls) { if (w.sink === null) continue; const s = pz < w.sink; w.g.position.y = damp(w.g.position.y, s ? -w.h - .6 : 0, 7, dt); const gone = s && w.g.position.y < -w.h; w.g.visible = !gone; if (w.stub) w.stub.g.visible = w.g.position.y < -.35 && w.sink !== 99; }
  roofY = damp(roofY, out ? 0 : 26, out ? 7 : 3, dt); W.groups.roof.position.y = roofY; W.groups.roof.visible = roofY < 21;
  const up = started && (P.y > 2 && pz < 12 && pz > -10 || (P.y > 3.4 && pz > -10 && pz < 15)); upY = damp(upY, up ? 0 : 15, up ? 9 : 5, dt); W.groups.upper.position.y = upY < .01 ? 0 : upY; W.groups.upper.visible = upY < 11;
  const ub = P.y < 3 && W.onBalcony(P.x, P.z) && !out, hideB = pz < -10; for (const [m, o] of W.balcMats) m.opacity = damp(m.opacity, hideB ? 0 : ub ? o * .16 : o, 8, dt); W.groups.balcony.visible = W.balcMats[0][0].opacity > .02; W.balcMats.forEach(([m]) => m.depthWrite = m.opacity > .6);
}

// ——— интерфейс поверх сцены ———
const pv = V(0, 0, 0), proj = (x, y, z) => { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight, pv.z]; };
let rewNow = null, hintT = 0;
function hud(dt, t) {
  near = null; rewNow = null; if (started && !ui.busy && !falling) {
    let bd = 9; for (const i of inter) { if (i.when && !i.when()) continue; const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < i.r && Math.abs(i.y - P.y) < 2 && d / i.r * (i.pri || 1) < bd) { bd = d / i.r * (i.pri || 1); near = i; } }
    if (G.hourglass) for (const R of Object.values(rewinds)) if (!R.done && Math.hypot(R.x - P.x, R.z - P.z) < R.r + .6 && P.y < 1.5) rewNow = R;
  }
  const show = rewNow || near; $('prompt').hidden = !show; if (show) { $('pKey').textContent = rewNow ? 'R' : 'E'; $('pKey').hidden = touch; $('pText').textContent = rewNow ? 'Держать: отмотать' : near.label; const [x, y] = proj(P.x, P.y + 3.2, P.z), w = $('prompt').offsetWidth; $('prompt').style.transform = `translate(${clamp(x - w / 2, 8, innerWidth - w - 8)}px,${Math.max(70, y - 30)}px)`; }
  if (touch) { $('touch').hidden = ui.busy || !started; $('tRew').hidden = !rewNow; $('tAct').style.opacity = near ? 1 : .45; }
  // перемотка
  const hold = rewNow && (keys.has('KeyR') || holdRew); sfx.rewind(!!hold);
  for (const R of Object.values(rewinds)) { if (R.done) continue; const p0 = R.p; R.p = clamp(R.p + (hold && R === rewNow ? dt / 2.6 : -dt / 1.6), 0, 1); if (R.p !== p0) pose(R); if (R.p >= 1) { R.done = true; sfx.rewind(false); holdRew = false; G.crack(); S.onRewound(R.id); } }
  const fx = $('rewindFx'), o = hold ? .95 : 0; fx.style.opacity = damp(+fx.style.opacity || 0, o, 8, dt); if (+fx.style.opacity > .02) { $('h1').setAttribute('transform', `rotate(${-t * 60})`); $('h2').setAttribute('transform', `rotate(${-t * 400})`); } $('charge').hidden = !rewNow || rewNow.p < .01; if (rewNow) $('charge').firstElementChild.style.width = rewNow.p * 100 + '%';
  // стрелка к цели
  let g = S.target(); if (S.stage === 3) { const l = Object.values(rewinds).filter(r => !r.done).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; if (l) g = [l.x, 0, l.z]; }
  if (g && g[1] > 3 && P.y < 2) g = P.z > 3.5 || Math.abs(P.x) > 7 || P.z < -10 ? [-2.9, 0, 11.6] : [0, 0, 5]; else if (g && g[1] < 1 && P.y > 3 && P.z > -10) g = [-5.7, H, 1.5];
  const ar = $('arrow'); ar.style.opacity = g && !ui.busy && !hold && started ? 1 : 0; if (g) { let [x, y, z] = proj(g[0], g[1] + 3.5, g[2]); if (z > 1) { x = innerWidth - x; y = innerHeight; } const m = 56, cx = clamp(x, m, innerWidth - m), cy = clamp(y, cx < 360 ? 200 : m + 34, innerHeight - m), off = cx !== x || cy !== y; const r = off ? Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90 : 180; ar.style.transform = `translate(${cx}px,${cy + (off ? 0 : Math.sin(t * 4) * 7)}px) rotate(${r}deg)`; }
  if (started) ui.place(room());
}

function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', resize); resize();
$('ticks').innerHTML = Array.from({ length: 60 }, (_, i) => `<path d="M0-${i % 5 ? 86 : 78}V-92" transform="rotate(${i * 6})"/>`).join('');
let last = performance.now(), heraDone = false;
function update(dt, t) {
  if (started) { const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) move(dt / n); } nona.obj.position.set(P.x, P.y, P.z); nona.obj.visible = started;
  blob.position.set(P.x, groundAt(P.x, P.z, P.y)[0] + .07, P.z); blob.visible = started && !P.water && !P.ground; for (const n in npc) npc[n].update(dt);
  if (!heraDone && S.stage === 1 && P.z < 12.5 && P.ground && !ui.busy) { heraDone = true; face(inter[0]); S.scenes.hera(); }
  chessStep(); W.anim.forEach(f => f(t)); sets(dt); camera(dt); hud(dt, t);
  for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 84) c.position.x = -84; c.quaternion.copy(cam.quaternion); } barrier.rotation.z = -t * .012;
  for (let i = 0; i < dustN; i++) { dp[i * 3] += Math.sin(t * .5 + i) * dt * .35; dp[i * 3 + 1] += dt * .18; if (dp[i * 3 + 1] > 9) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; dust.position.set(Math.round(cs.x / 4) * 4, Math.max(0, P.y > 3 ? H : 0), Math.round(cs.z / 4) * 4);
  for (const p of petals) if (p.visible) { const u = p.userData; u.l -= dt; p.position.addScaledVector(u.v, dt); u.v.y -= dt * .7; p.material.rotation += dt * 2; p.material.opacity = clamp(u.l, 0, 1); if (u.l < 0) p.visible = false; }
  for (const d of doves) { d.t.offset.x = (d.got ? Math.floor(t * 9) % 2 : Math.sin(t * 1.3 + d.i * 2) > .93 ? 1 : 0) * .5; if (d.got && d.m.visible) { d.fly += dt; d.m.position.y += dt * (2 + d.fly * 4); d.m.position.x += dt * 2.5; if (d.fly > 2.6) d.m.visible = false; } }
  for (const m of marks) { const R = m.userData.R; m.visible = S.stage === 3 && !R.done; m.material.opacity = .45 + Math.sin(t * 3) * .2; }
  W.hands.forEach((h, i) => { if (G.runHands) ang[i] -= dt * [.1, .35, 1.05][i]; h.rotation.y = damp(h.rotation.y, ang[i], 9, dt); });
  sun.target.position.set(cs.x, 0, cs.z); sun.position.set(cs.x - 15, 34, cs.z + 19);
}
function frame(now) { const dt = Math.min(.05, (now - last) / 1000); last = now; if (!G.pause) { update(dt, now / 1000); renderer.render(scene, cam); } requestAnimationFrame(frame); }
G.step = (sec, rate = 1 / 30, draw = false) => { for (let i = 0; i < sec / rate; i++) update(rate, (G.tt = (G.tt || 0) + rate)); if (draw) renderer.render(scene, cam); }; G.keys = keys; G.near = () => near; G.info = renderer.info; G.room = room; G.cam = cam;
requestAnimationFrame(frame);

const b = $('start'); b.disabled = false; b.textContent = 'Войти в дом';
b.onclick = () => { A.start(); started = true; G.t0 = performance.now(); $('title').style.opacity = 0; $('title').style.pointerEvents = 'none'; setTimeout(() => $('title').hidden = true, 900); $('hud').hidden = false; $('touch').hidden = !touch; b.blur(); S.scenes.intro(); };
