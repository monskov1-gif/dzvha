import * as THREE from '../vendor/three.module.min.js';
import * as T from './textures.js';
import { M, initMaterials } from './kit.js';
import { buildWorld, ROOMS, at, SUN } from './world.js';
import { Doll, doveTexture, charLight } from './sprites.js';
import { createPost } from './post.js';
import { ui, $ } from './ui.js';
import * as A from './audio.js';
import { createStory } from './story.js';
const { sfx } = A, { PI } = Math, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), smooth = t => t * t * (3 - 2 * t), V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
await new Promise(r => setTimeout(r, 30)); // дать странице показать титул

const touch = matchMedia('(pointer:coarse)').matches, canvas = $('view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .4, 520), post = createPost(renderer, cam);

// ——— небо и два настроения: 0 — рассвет, 1 — сумерки ———
const skyU = { m: { value: 0 }, sun: { value: V(0, 1, 0) }, t: { value: 0 } }, sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), new THREE.ShaderMaterial({ side: 1, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float m,t;uniform vec3 sun;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
void main(){vec3 n=normalize(d);float y=n.y;vec3 a=mix(vec3(1.,.72,.55),vec3(.98,.83,.76),smoothstep(-.2,.04,y));a=mix(a,vec3(.62,.8,.98),smoothstep(.02,.3,y));a=mix(a,vec3(.25,.5,.9),smoothstep(.25,.9,y));vec3 b=mix(vec3(.95,.55,.62),vec3(.55,.36,.78),smoothstep(-.1,.14,y));b=mix(b,vec3(.1,.11,.38),smoothstep(.1,.55,y));
vec2 g=vec2(atan(n.z,n.x)*60.,asin(y)*60.);vec2 i=floor(g);float s=step(.965,h(i))*smoothstep(.35,.0,length(fract(g)-.5))*(.6+.4*sin(t*2.+h(i+3.)*40.));b+=s*smoothstep(.05,.3,y)*1.6;vec3 c=mix(pow(a,vec3(2.1))*1.15,pow(b,vec3(1.7))*1.2,m);float q=max(0.,dot(n,sun));c+=mix(vec3(1.,.75,.45),vec3(.6,.7,1.),m)*(pow(q,18.)*.35+pow(q,600.)*3.);gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -20; scene.add(sky); scene.fog = new THREE.Fog('#f6d9cf', 60, 330);
const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sun = new THREE.DirectionalLight('#fff', 1); scene.add(hemi, sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 130 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .06;
{ const es = new THREE.Scene(), e = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 12), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.5,.32,.4),vec3(1.,.86,.72),smoothstep(-.5,.2,y));c=mix(c,vec3(.6,.72,1.),smoothstep(.2,.9,y));c+=vec3(3.,2.2,1.4)*smoothstep(.93,.98,dot(n,normalize(vec3(-.5,.6,.6))));gl_FragColor=vec4(c,1.);}' })); es.add(e); const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .03).texture; scene.environmentIntensity = .3; }
const MOOD = [{ sun: C('#ffd9a8'), si: 7.5, sky: C('#cfe0ff'), gr: C('#e3b6c0'), hi: .46, fog: C('#dfe3fa'), tint: C('#fff6ee'), rim: C('#ffc27d') }, { sun: C('#8ea2ff'), si: 5, sky: C('#8f93f0'), gr: C('#5a3f80'), hi: .36, fog: C('#5d4f9a'), tint: C('#bfc2f2'), rim: C('#86a4ff') }];
initMaterials(); const W = buildWorld(scene);
const pool = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#fff', 0, 26, 1.5); l.userData = { lamp: null, k: 0 }; scene.add(l); return l; });

const ct = [0, 1, 2, 3].map(T.cloudTex), clouds = [];
for (let i = 0; i < 90; i++) { const s = T.rnd(70, 26), m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: ct[i % 4], transparent: true, depthWrite: false, opacity: T.rnd(.95, .7), fog: false })), a = i / 90 * PI * 2 + T.rnd(.3), r = T.rnd(1.25, .8); m.position.set(Math.cos(a) * 190 * r, T.rnd(-26, -66), Math.sin(a) * 120 * r); m.userData.v = T.rnd(1.2, .3); m.renderOrder = -5; scene.add(m); clouds.push(m); }
const bc = T.canvas(1024, 1024, g => T.drawBarrier(g, 1024, 0)), bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8; const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, opacity: .9, color: C('#fff').multiplyScalar(1.5), fog: false, side: 2 });
const barriers = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), bm); b.position.set(0, 34, s * 210); b.rotation.y = s > 0 ? PI : 0; b.renderOrder = -9; scene.add(b); return b; }); for (const [g, x, y, z, s] of W.barrierPanels) { const b = new THREE.Mesh(new THREE.PlaneGeometry(s, s), bm); b.position.set(x, y, z); b.renderOrder = 1; g.add(b); barriers.push(b); }

// ——— частицы ———
const glow = T.glowTex(), dustN = 170, dp = new Float32Array(dustN * 3); for (let i = 0; i < dustN; i++) { dp[i * 3] = T.rnd(16, -16); dp[i * 3 + 1] = T.rnd(11); dp[i * 3 + 2] = T.rnd(14, -14); }
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, size: .16, transparent: true, depthWrite: false, color: '#ffdf9a', blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);
const petalTex = T.tex(32, 32, g => { g.fillStyle = '#e58f86'; g.fillRect(8, 4, 12, 20); g.fillRect(4, 8, 20, 12); g.fillStyle = '#ffd3c9'; g.fillRect(8, 8, 8, 8); }, false), petals = Array.from({ length: 60 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: petalTex, transparent: true })); m.visible = false; m.scale.setScalar(.2); m.userData = { l: 0, v: V(0, 0, 0) }; scene.add(m); return m; }); let pi = 0;
const emit = (x, y, z, s = 1) => { const p = petals[pi = (pi + 1) % petals.length]; p.visible = true; p.position.set(x + T.rnd(.5, -.5), y + T.rnd(1), z + T.rnd(.2, -.2)); p.userData.l = 1.6; p.userData.v.set(T.rnd(s, -s), T.rnd(.8 * s), T.rnd(s, -s)); };

// ——— персонажи ———
const nona = new Doll('nona', 3.1); scene.add(nona.obj); const P = { x: -128, y: 0, z: 24, vx: 0, vz: 0, vy: 0, ground: true, air: 0, flaps: 0, water: false };
const npc = {}, place = (n, p, back = false, flip = 1) => { const d = npc[n] = npc[n] || new Doll(n, n === 'kronos' ? 3.5 : 3.2); scene.add(d.obj); d.obj.position.set(p.x, p.y, p.z); Object.assign(d, { x: p.x, y: p.y, z: p.z, back, flip }); return d; };
place('hera', { x: 2.5, y: 0, z: 17 }, false, -1); place('kronos', at('study', .6, 12.4), true); place('aphrodite', at('dining', -5, 7.6), false, 1); place('athena', at('athena', 6.4, 9.2), false, -1);
const blob = new THREE.Mesh(new THREE.CircleGeometry(.6, 20), new THREE.MeshBasicMaterial({ color: '#1c1233', transparent: true, opacity: .38, depthWrite: false })); blob.rotation.x = -PI / 2; scene.add(blob); const blobs = Object.values(npc).map(d => { const b = blob.clone(); b.position.set(d.x, d.y + .06, d.z); scene.add(b); b.userData.d = d; return b; });

// ——— картины из архива ———
const tl = new THREE.TextureLoader(), img = n => { const t = tl.load(`assets/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; };
const pic = (key, n, x, y, d, w, ry) => { const g = new THREE.Group(); g.position.set(x, y, -d); g.rotation.y = ry; const f = new THREE.Mesh(new THREE.BoxGeometry(w + .36, w + .36, .14), M.gold), p = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: img(n), color: '#e8dfe8' })); p.position.z = .08; g.add(f, p); W.room[key].g.add(g); };
pic('study', 'kronos_young', -9.7, 4.6, 7.5, 2.2, PI / 2); pic('bed', 'nona', 9.7, 5, 11, 2, -PI / 2); pic('dining', 'aphrodite', -9.7, 5.4, 8, 2.6, PI / 2); pic('dining', 'hera', 9.7, 5.4, 8, 2.6, -PI / 2); pic('living', 'minerva', 9.7, 5.2, 8, 2, -PI / 2);

// ——— игра ———
const G = window.__game = { P, W, npc, hourglass: false, cracks: 0, petals: false, double: false, t0: performance.now(), shake: 0, cine: null, side: 1, orbit: null, key: k => touch ? 'кнопку «Отмотать»' : k };
G.crack = () => { T.drawBarrier(bc.getContext('2d'), 1024, ++G.cracks); bt.needsUpdate = true; G.shake = .6; sfx.crack(); };
const ang = [0, 0, 0]; G.setHands = pos => pos.forEach((p, i) => { ang[i] = -p * PI / 4; W.hands[i].visible = true; });
G.kronosToHall = () => { setSide(1); place('kronos', { x: 1.9, y: 0, z: 9.4 }, false, -1); Object.assign(P, { x: -1.7, y: 0, z: 9.6, vx: 0, vz: 0, vy: 0 }); nona.flip = 1; nona.back = false; };
const setSide = s => { G.side = s; G.orbit = null; base = s > 0 ? 0 : PI; }; let base = 0; // base — угол, с которого смотрит камера
G.swap = async () => { // камера облетает дом, солнце уходит за горизонт вместе с ней
  if (G.orbit || ui.busy || !started) return; ui.busy = true; const from = base, to = G.side > 0 ? PI : 0, h = G.side; G.orbit = { t: 0, from, to }; sfx.bell1(); A.setMood(G.side > 0 ? 1 : 0); for (let i = 0; i < 16; i++) emit(P.x, P.y + 1, P.z, 2.4);
  await new Promise(r => G.orbit.done = r); G.side = -h; ui.busy = false; G.swaps = (G.swaps || 0) + 1; };

// ——— перемотка сломанных вещей ———
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), rewinds = G.rewinds = {};
function rewindable(id, key, rx, d, r, label) { const p = at(key, rx, d); return rewinds[id] = { id, x: p.x, y: 0, z: p.z, s: ROOMS[key].s, r, label, p: 0, done: false, parts: [] }; }
const part = (R, geo, mat, parent, a, qa, b, qb = Q(0, 0, 0)) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); R.parts.push({ m, a, b, qa, qb }); return m; }, Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
{ // напольные часы в два роста и книги
  const R = rewindable('library', 'library', -5.2, 10.6, 3, 'Упавшие часы'), g = W.room.library.g, k = 1.45, on = (x, y, z) => V(-5.8 + x * k, y * k, -14.1 + z * k), P_ = (gg, m, a, q, b) => part(R, gg.scale(k, k, k), m, g, a, q, b);
  P_(Bx(1.1, .4, .7), M.ivory, on(.1, .2, .1), Q(0, .3, 0), on(0, .2, 0)); P_(Bx(.8, 1.6, .5), M.wood, on(1.3, .3, 1.2), Q(0, .5, 1.5), on(0, 1.2, 0)); P_(Bx(1.1, 1, .6), M.wood, on(2.2, .35, 2), Q(1.2, .4, .3), on(0, 2.5, 0)); P_(new THREE.CylinderGeometry(.38, .38, .08, 24).rotateX(PI / 2), M.gold, on(1.2, .1, 2.5), Q(1.5, 0, .4), on(0, 2.5, .33)); P_(new THREE.ConeGeometry(.75, .7, 4).rotateY(PI / 4), M.gold, on(-.7, .3, 1.7), Q(2.2, .5, 0), on(0, 3.35, 0)); P_(new THREE.CylinderGeometry(.14, .14, .06, 14).rotateX(PI / 2), M.gold, on(.2, .08, 2.3), Q(1.5, 0, 0), on(0, .95, .28));
  for (let i = 0; i < 22; i++) part(R, Bx(.5, .14, .66), [M.rust, M.blue, M.cream, M.night, M.wine][i % 5], g, V(T.rnd(-.6, -7.6), .08 + T.rnd(.1), -T.rnd(12.6, 8.4)), Q(T.rnd(.4), T.rnd(6), T.rnd(.5)), V(i < 11 ? -7.75 : -4, .08 + (i % 11) * .145, -14.2), Q(0, T.rnd(.3, -.3), 0));
}
{ // лилия в чаше купальни
  const R = rewindable('lily', 'pool', 0, 8.6, 3.9, 'Увядшая лилия'), g = W.room.pool.g, c = V(0, .12, -8.6), pet = new THREE.SphereGeometry(.5, 12, 8).scale(.6, .14, 1.3).translate(0, 0, .65), mat = R.mat = new THREE.MeshStandardMaterial({ color: '#a89a8c', roughness: .5, side: 2 }); part(R, new THREE.CylinderGeometry(2, 2, .06, 26), M.leaf2, g, V(.4, -.05, -8.6), Q(0, 0, .05), V(0, -.05, -8.6));
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + k * .35, t = T.rnd(6), r = T.rnd(3, 1); part(R, pet, mat, g, V(Math.cos(t) * r, 0, -8.6 + Math.sin(t) * r), Q(.1, T.rnd(6), 0), c.clone().add(V(0, .1 + k * .14, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.25 - k * .36, a, 0, 'YXZ'))).scale.setScalar(1.55 - k * .25); }
  part(R, new THREE.SphereGeometry(.3, 12, 8), M.flame, g, V(0, -.5, -8.6), Q(0, 0, 0), V(0, .8, -8.6));
}
{ // портрет Сью над камином
  const R = rewindable('portrait', 'living', 0, 11.6, 3, 'Разбитый портрет'), g = W.room.living.g, mat = new THREE.MeshBasicMaterial({ map: img('sue'), side: 2, color: '#efe6ee' }), s = 4, n = 5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gg = new THREE.PlaneGeometry(s / n, s / n), uv = gg.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (i + uv.getX(k)) / n, (j + uv.getY(k)) / n); part(R, gg, mat, g, V(T.rnd(3.6, -3.6), .2 + T.rnd(.06), -T.rnd(13.4, 10.4)), Q(-PI / 2 + .15, 0, T.rnd(6)), V(((i + .5) / n - .5) * s, 7.8 + ((j + .5) / n - .5) * s, -15.8)); }
  for (const [w, h, x, y, a] of [[4.6, .3, 0, 2.15, .5], [4.6, .3, 0, -2.15, -1], [.3, 4.6, 2.15, 0, 1.2], [.3, 4.6, -2.15, 0, -.4]]) part(R, Bx(w, h, .25), M.gold, g, V(x * 1.4, .25, -12 + y * .5), Q(-PI / 2, 0, a), V(x, 7.8 + y, -15.75));
}
const ease = t => t * t * (3 - 2 * t);
function pose(R) { const n = R.parts.length; R.parts.forEach((q, i) => { const t = ease(clamp(R.p * 1.7 - (n - i) / n * .7, 0, 1)); q.m.position.lerpVectors(q.a, q.b, t); q.m.position.y += Math.sin(t * Math.PI) * .9; q.m.quaternion.slerpQuaternions(q.qa, q.qb, t); }); R.mat?.color.set('#a89a8c').lerp(new THREE.Color('#fbd0d3'), R.p); }
Object.values(rewinds).forEach(pose);
const marks = Object.values(rewinds).map(R => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffcf70', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(4.5); s.position.set(R.x, 1.4, R.z); scene.add(s); s.userData.R = R; return s; });

// ——— голуби ———
const dt0 = doveTexture(), doves = [at('pool', 5.4, 11, .42), { ...W.topSlab }, at('library', 8.6, 13, 4.22), at('bed', 4.1, 12.3, 1.14), { x: -133.4, y: .5, z: 20.6 }].map((p, i) => { const t = dt0.clone(); t.repeat.set(.5, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .78).translate(0, .39, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: 2 })); m.position.set(p.x, p.y, p.z); m.castShadow = true; scene.add(m); return { m, t, ...p, i, fly: 0, got: false }; });

// ——— шаги Афины ———
const chess = G.chess = { round: 0, path: [], i: -1, on: false, showing: false };
const cellAt = () => { const rx = -P.x + 42, d = 17 + P.z, c = rx / 1.75 + 2, r = 2 - (d - 8) / 1.75, a = Math.round(c), b = Math.round(r); return P.y < .6 && a >= 0 && a < 5 && b >= 0 && b < 5 && Math.abs(c - a) < .36 && Math.abs(r - b) < .36 ? b * 5 + a : -1; };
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
const talk = (n, label, act) => ({ get x() { return npc[n].x; }, get y() { return npc[n].y; }, get z() { return npc[n].z; }, r: 3, label, act, npc: n });
const inter = [
  talk('hera', 'Гера', () => S.stage === 1 ? S.scenes.hera() : S.scenes.heraMore()), talk('kronos', 'Отец', () => S.stage <= 2 ? S.scenes.kronos() : S.stage >= 6 ? S.scenes.kronosAfter() : S.scenes.kronosWait()),
  talk('aphrodite', 'Афродита', () => S.scenes.aphrodite()), talk('athena', 'Афина', () => S.scenes.athena()),
  { x: 0, y: 0, z: 0, r: 5, label: 'Солнечный календарь', when: () => S.stage < 5, act: () => S.mosaic() },
  ...Object.values(rewinds).map(R => ({ x: R.x, y: 0, z: R.z, r: R.r, label: R.label, when: () => !R.done && !G.hourglass, act: async () => { await ui.say('nona', R.id === 'lily' ? 'Ещё утром она цвела.' : R.id === 'portrait' ? 'Портрет разбился на мелкие кусочки. Я даже не помню, что здесь что-то висело.' : 'Напольные часы упали. И половина библиотеки вместе с ними.'); ui.end(); } })),
  ...doves.map(d => ({ x: d.x, y: d.y, z: d.z, r: 2.4, pri: .3, label: 'Голубь', when: () => !d.got, act: async () => { if (!S.birds) { await ui.say('nona', 'Голубь Афродиты. Что он здесь делает?'); ui.end(); return; } d.got = true; S.doves++; sfx.coo(); S.side(); ui.toast(S.doves === 5 ? 'Все голуби нашлись. Афродита в столовой' : `Голубь ${S.doves} из 5 летит домой`); } })), ...S.looks];

// ——— ввод ———
const keys = new Set(); let talkTo = null, started = false, near = null, stick = { x: 0, y: 0 }, holdRew = false, holdJump = false;
const act = () => { if (!started) return; if (!$('dialog').hidden) return ui.advance(); if (!ui.busy && near && P.ground) { face(near); meet(near); near.act(); } };
const meet = n => { talkTo = n.npc ? { x: n.x, z: n.z, tx: n.x + (n.npc === 'kronos' && n.z < 0 ? -1 : n.x > P.x ? -1 : 1) * 2.3, tz: n.z + G.side * .35, tt: 1.6 } : null; }; // встать сбоку от собеседника
const face = n => { if (Math.abs(n.x - P.x) > .3) nona.flip = n.x > P.x === G.side > 0 ? 1 : -1; nona.back = (n.z - P.z) * G.side < -1.6; if (n.npc && !(n.npc === 'kronos' && S.stage < 5)) npc[n.npc].flip = P.x > n.x === G.side > 0 ? 1 : -1; };
const jump = () => { if (!started || ui.busy) return; if (P.ground || P.air < .12) { P.vy = 7; P.ground = false; P.air = 1; P.flaps = 0; sfx.jump(); } else if (G.double && !P.flaps) { P.flaps = 1; P.vy = 7.5; sfx.flap(); for (let i = 0; i < 6; i++) emit(P.x, P.y, P.z, 1.5); } };
addEventListener('keydown', e => { if (e.target.closest?.('#puzzle,#ending,#title') && e.code !== 'KeyE') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && started) { if (!e.target.closest?.('#dChoices')) e.preventDefault(); } if (e.repeat) return; keys.add(e.code); if (/^Digit[12]$/.test(e.code)) $('dChoices').children[e.code[5] - 1]?.click(); if (e.target.closest?.('#dChoices')) return; if (e.code === 'KeyQ' && canSwap()) G.swap(); if (e.code === 'KeyE' || e.code === 'Enter') act(); if (e.code === 'Space') { if (!$('dialog').hidden) ui.advance(); else jump(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); holdRew = holdJump = false; stick = { x: 0, y: 0 }; });
$('swap').onclick = e => { e.currentTarget.blur(); if (canSwap()) G.swap(); };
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
  if (G.orbit) { P.vx = P.vz = 0; }
  let ix = stick.x, iz = stick.y; const K = (...a) => a.some(c => keys.has(c)) ? 1 : 0; ix += K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'); iz += K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp');
  const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } if (ui.busy || falling) ix = iz = 0; if (talkTo && ui.busy && !G.cine) { const dx = (talkTo.tx - P.x) * G.side, dz = (talkTo.tz - P.z) * G.side, h = Math.hypot(dx, dz); nona.back = false; if (h > .3 && talkTo.tt > 0) { talkTo.tt -= dt; const q = Math.min(1, h / 1.5); ix = dx / h * q; iz = dz / h * q; nona.flip = dx > 0 ? 1 : -1; } else nona.flip = (talkTo.x - P.x) * G.side > 0 ? 1 : -1; } const gl = !P.ground && P.vy < 0 && (keys.has('Space') || holdJump) && !ui.busy, run = K('ShiftLeft', 'ShiftRight') || touch && l > .92, sp = gl ? 9.5 : run ? 12 : 7.2, k = P.ground ? 14 : 5;
  P.vx = damp(P.vx, G.side * ix * sp * (P.water ? .6 : 1), k, dt); P.vz = damp(P.vz, G.side * iz * sp * (P.water ? .6 : 1), k, dt); P.vy -= 19 * dt; if (gl && P.vy < -1.35) P.vy = damp(P.vy, -1.35, 12, dt); P.vy = Math.max(P.vy, -26);
  P.x += P.vx * dt; P.z += P.vz * dt; collide(); const was = P.ground, [g, tag] = groundAt(P.x, P.z, P.y); P.y += P.vy * dt; const snap = was && P.vy <= 0 && P.y - g < .5;
  if (P.y <= g || snap) { if (!was && P.vy < -5) sfx.step(tag === 'water'); P.y = g; P.vy = 0; P.ground = true; P.air = 0; P.flaps = 0; } else { P.ground = false; P.air += dt; }
  const wet = tag === 'water' && P.y < -.3 && P.x > 0; if (wet && !P.water) sfx.splash(); P.water = wet; P.tag = tag;
  const v = Math.hypot(P.vx, P.vz); nona.mode = !P.ground ? 'glide' : v > .6 ? 'walk' : 'idle'; if (l > .2 && !ui.busy) { if (Math.abs(ix) > .25) nona.flip = ix > 0 ? 1 : -1; nona.back = iz < -.35 && Math.abs(iz) > Math.abs(ix) * 1.1; }
  nona.update(dt, clamp(v / 7.5, .7, 1.45)); if (P.ground && v > 1) { stepT += v * dt; if (stepT > 2.3) { stepT = 0; sfx.step(P.water); } } if (G.petals && v > 2 && Math.random() < dt * 14) emit(P.x, P.y + .2, P.z, .4);
  if (P.y < -17 && !falling) { falling = true; ui.flash(1, 450).then(async () => { setSide(1); Object.assign(P, { x: -122, y: 9, z: 25, vx: 0, vz: 0, vy: 0 }); await ui.wait(150); falling = false; await ui.flash(0, 600); S.scenes.fall(); }); }
}

// ——— места ———
const zone = G.zone = () => { if (P.x < -97) return 'terrace'; if (Math.abs(P.x) < 20) return 'cross'; const s = P.z > 0 ? 1 : -1, lz = s * P.z, lx = s * P.x; if (lz > 16.4) return 'nave'; for (const k in ROOMS) if (ROOMS[k].s === s && Math.abs(lx - ROOMS[k].c) < 11) return k; return 'nave'; };
const room = () => { const z = zone(); return z === 'terrace' ? 'Сад на облаках' : z === 'cross' ? 'Солнечная ротонда' : z === 'nave' ? G.side > 0 ? 'Сторона рассвета' : 'Сторона сумерек' : ROOMS[z].name; };
const canSwap = () => started && !ui.busy && !G.orbit && !falling && zone() === 'cross';

// ——— камера: сбоку, близко, с разворотами ———
const CAM = { // yaw — поворот вбок, pitch — наклон, dist — дистанция, h — высота взгляда над героиней
  terrace: { yaw: -.62, pitch: 3, dist: 14.5, h: 4 }, nave: { yaw: 0, pitch: 7, dist: 10.2, h: 2.5 }, cross: { yaw: 0, pitch: 8, dist: 14, h: 3.3 },
  dining: { yaw: .2, pitch: 13, dist: 12, h: 2.3 }, library: { yaw: -.2, pitch: 10, dist: 12, h: 2.8 }, living: { yaw: .16, pitch: 6, dist: 12.4, h: 3.7 }, pool: { yaw: -.14, pitch: 15, dist: 13, h: 2.6 }, study: { yaw: -.13, pitch: 6, dist: 11.8, h: 3.2 }, athena: { yaw: .1, pitch: 31, dist: 15.5, h: 1.6 }, bed: { yaw: .16, pitch: 11, dist: 11.8, h: 2.8 }, sky: { yaw: -.16, pitch: 5, dist: 12.6, h: 3.2 }
}, cs = { x: -96, y: 20, z: 0, yaw: -.9, pitch: 5, dist: 96, lead: 0 }, seen = new Set(); let idle = 0, reveal = 0, lastZone = '';
function camera(dt, tt) {
  const asp = cam.aspect, wide = clamp(1.45 / asp, 1, 1.5), c = G.cine, z = zone(), o = G.orbit; let t, k = 2.6;
  if (o) { o.t += dt / 3; const e = smooth(Math.min(1, o.t)); base = o.from + (o.to - o.from) * e; if (o.t >= 1) { G.orbit = null; base = o.to; o.done(); } }
  else if (Math.abs(P.x) > 20.5 && P.x > -97 && P.z * G.side < -15 && !ui.busy && started) { setSide(-G.side); A.setMood(G.side > 0 ? 0 : 1); }
  if (z !== lastZone) { lastZone = z; if (started && !seen.has(z + G.side)) { seen.add(z + G.side); reveal = z === 'terrace' ? 0 : 1; } } reveal = Math.max(0, reveal - dt / 3.6);
  const v = Math.hypot(P.vx, P.vz); idle = v > .8 || ui.busy ? 0 : idle + dt; cs.lead = damp(cs.lead, v > 1 && !ui.busy ? clamp(P.vx / 7, -1.3, 1.3) * 2.2 : cs.lead * .96, 1.6, dt);
  if (!started) t = { x: -88 - (asp > 1.2 ? 12 : 0), y: 21, z: 4 - (asp > 1.2 ? 18 : 0), yaw: -.98 + Math.sin(tt * .09) * .1, pitch: 2.5, dist: 92 * Math.max(1, wide * .9) };
  else if (c?.from) { if (!c.cut) { c.cut = 1; cam.position.set(...c.at); cs.look = V(...c.t); } cam.position.lerp(V(...c.from), 1 - Math.exp(-.55 * dt)); cs.look.lerp(V(...c.t), 1 - Math.exp(-1.5 * dt)); cam.lookAt(cs.look); post.fin.uniforms.focus.value = 200; return; }
  else if (c) t = { x: c.t[0], y: c.t[1], z: c.t[2], yaw: base + (c.yaw || 0), pitch: c.pitch, dist: c.dist * wide };
  else if (o) { const e = Math.sin(Math.min(1, o.t) * PI); t = { x: P.x * (1 - e * .2), y: P.y + 3.4 + e * 3, z: P.z * (1 - e * .2), yaw: base, pitch: 9 + e * 7, dist: 15 + e * 4 }; k = 7; }
  else if (ui.busy && talkTo) { const dx = (talkTo.x - P.x) * G.side; t = { x: (P.x + talkTo.x) / 2, y: P.y + .55, z: (P.z + talkTo.z) / 2, yaw: base + (z === 'study' ? .04 : dx > 0 ? -.26 : .26), pitch: 7, dist: (8.6 + Math.abs(dx) * .35) * wide }; k = 1.9; }
  else {
    const q = CAM[z], r = ROOMS[z], e = smooth(reveal), rest = smooth(clamp((idle - 3) / 5, 0, 1)); t = { x: P.x + (r || z === 'terrace' ? cs.lead * .3 : cs.lead), y: P.y + q.h + e * 4.2 + rest * 1.7, z: P.z, yaw: base + q.yaw + (r ? 0 : clamp(P.vx * G.side * -.008, -.1, .1)) + e * .22 * (r ? 1 : 0) + rest * .07, pitch: q.pitch - e * 7 - rest * 4, dist: (q.dist + e * 7.5 + rest * 4.5) * wide };
    if (r) { const cx = r.s * r.c; t.x = clamp(t.x, cx - 4.6, cx + 4.6); } if (z === 'cross') t.x = clamp(t.x, -14, 14); if (P.y > 3) { t.pitch += 4; t.dist += 2; } k = reveal > 0 ? 2.1 : 3; if (ui.busy) { t.dist *= .85; t.y = P.y + .9; }
  }
  cs.look = null; const kp = started ? k + 1.6 : .9; for (const q of ['x', 'y', 'z']) cs[q] = damp(cs[q], t[q], q === 'y' ? k : kp, dt); if (o) cs.yaw = t.yaw; else { while (t.yaw - cs.yaw > PI) cs.yaw += PI * 2; while (cs.yaw - t.yaw > PI) cs.yaw -= PI * 2; cs.yaw = damp(cs.yaw, t.yaw, k * .7, dt); } cs.pitch = damp(cs.pitch, t.pitch, k * .7, dt); cs.dist = damp(cs.dist, t.dist, k * .7, dt);
  const a = cs.pitch * PI / 180; G.shake = Math.max(0, G.shake - dt * .6); const j = G.shake * .2, bx = Math.sin(tt * .5) * .07, by = Math.sin(tt * .7) * .05;
  cam.position.set(cs.x + Math.sin(cs.yaw) * Math.cos(a) * cs.dist + T.rnd(j, -j) + bx, Math.max(.7, cs.y + Math.sin(a) * cs.dist + T.rnd(j, -j) + by), cs.z + Math.cos(cs.yaw) * Math.cos(a) * cs.dist); cam.lookAt(cs.x, cs.y, cs.z); post.fin.uniforms.focus.value = started ? cam.position.distanceTo(V(P.x, P.y + 1.5, P.z)) : 90;
}
// что видно, что растворяется, какие свечи горят рядом
let lt = -1; const col = C('#fff');
function sets(dt, tt) {
  const live = started && !G.cine?.from, z = zone(), outside = !live || P.x < -92, cross = z === 'cross' || !!G.orbit || Math.abs(P.x) < 34, m = (1 - Math.cos(base)) / 2; G.mood = m;
  for (const s of [1, -1]) { W.side[s].visible = !live || s === G.side || cross; W.shafts[s].visible = (s === G.side || !!G.orbit); W.front[s].visible = !live || (!G.orbit && (s !== G.side || P.x < -60)); } W.out.visible = outside || !!G.cine?.from;
  for (const s of [1, -1]) W.shafts[s].material.uniforms.k.value = (outside ? .02 : .085) * Math.max(0, s > 0 ? 1 - 2 * m : 2 * m - 1);
  const cx = cam.position.x, cz = cam.position.z, dx = P.x - cx, dz = P.z - cz, L = dx * dx + dz * dz, near2 = (x, z, r) => { const q = clamp(((x - cx) * dx + (z - cz) * dz) / L, 0, 1); return q < .97 && Math.hypot(x - cx - dx * q, z - cz - dz * q) < r || Math.hypot(x - cx, z - cz) < 5; };
  for (const f of W.fades) { let hide = false; if (live && !G.cine) { if (f.key) hide = z === f.key; else if (f.pier) hide = near2(f.s * f.pier, f.s * 31, 2.6); else hide = near2(...f.cross, G.orbit ? 6 : 3.4) || G.orbit && Math.hypot(f.cross[0] - cx, f.cross[1] - cz) < 11; } const v = damp(f.fade.o, hide ? 0 : 1, G.orbit ? 14 : 6, dt); if (Math.abs(v - f.fade.o) > .001) f.fade.set(v); }
  for (const k in W.room) { const r = W.room[k]; r.g.visible = !live || z === k || Math.abs(r.s * r.c - P.x) < 46; }
  const A_ = MOOD[0], B = MOOD[1], mixc = (t, k) => t.copy(A_[k]).lerp(B[k], m); mixc(sun.color, 'sun'); sun.intensity = (A_.si + (B.si - A_.si) * m) * (outside ? .5 : 1); mixc(hemi.color, 'sky'); mixc(hemi.groundColor, 'gr'); hemi.intensity = A_.hi + (B.hi - A_.hi) * m; mixc(scene.fog.color, 'fog'); mixc(charLight.tint.value, 'tint'); mixc(charLight.rim.value, 'rim'); post.fin.uniforms.m.value = m; post.fin.uniforms.dof.value = outside ? .25 : 1; skyU.m.value = m; skyU.t.value = tt; scene.environmentIntensity = .2 - m * .07;
  const d = SUN.clone().applyAxisAngle(V(0, 1, 0), base), fx = live ? P.x : -100, fz = live ? P.z * .6 + Math.sin(base + PI / 2) * 4 : 10; d.y *= 1 - Math.sin(m * PI) * .45; sun.target.position.set(Math.round(fx), 0, Math.round(fz)); sun.position.copy(sun.target.position).addScaledVector(d.normalize(), -62); skyU.sun.value.copy(d).negate(); dust.material.color.set(m > .5 ? '#a9b8ff' : '#ffdf9a');
  const sc = live ? 36 : 75; if (sun.shadow.camera.right !== sc) { Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); sun.shadow.camera.updateProjectionMatrix(); }
  for (const b of W.beam) b.material.opacity = b.userData.o * (1.25 + Math.sin(tt * .6) * .15 + (G.runHands ? .8 : 0)); W.beam.forEach(b => b.material.color.set(m > .5 ? '#a8b8ff' : '#ffe3b0')); for (const q of W.extraShafts) q.material.uniforms.t.value = tt; for (const s of [1, -1]) W.shafts[s].material.uniforms.t.value = tt;
  lt -= dt; if (lt < 0) { lt = .2; const px = live ? P.x : -100, pz = live ? P.z : 24; W.pick = W.lamps.filter(l => l.s === G.side || G.orbit).sort((a, b) => a.p.distanceToSquared(V(px, 3, pz)) - b.p.distanceToSquared(V(px, 3, pz))).slice(0, 5); for (const l of pool) if (!W.pick.includes(l.userData.lamp)) l.userData.out = true; }
  for (const l of pool) { const u = l.userData; if (u.out || !u.lamp) { u.k = damp(u.k, 0, 9, dt); if (u.k < .03) { const f = W.pick.find(q => !pool.some(o => o.userData.lamp === q)); u.lamp = f || null; u.out = false; if (f) { l.position.copy(f.p); l.color.copy(f.c); } } } else u.k = damp(u.k, 1, 4, dt); l.intensity = u.lamp ? u.lamp.i * u.k * .2 * (.94 + Math.sin(tt * 11 + l.id) * .03 + Math.sin(tt * 7.3 + l.id * 2) * .03) : 0; }
}

// ——— интерфейс поверх сцены ———
const pv = V(0, 0, 0), proj = (x, y, z) => { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight, pv.z]; };
let rewNow = null, hintT = 0;
function hud(dt, t) {
  near = null; rewNow = null; if (started && !ui.busy && !falling) {
    let bd = 9; for (const i of inter) { if (i.when && !i.when()) continue; const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < i.r && Math.abs(i.y - P.y) < 2 && d / i.r * (i.pri || 1) < bd) { bd = d / i.r * (i.pri || 1); near = i; } }
    if (G.hourglass) for (const R of Object.values(rewinds)) if (!R.done && Math.hypot(R.x - P.x, R.z - P.z) < R.r + .8 && P.y < 1.5) rewNow = R;
  }
  const show = rewNow || near; const sw = canSwap(); $('swap').hidden = !sw; if (sw) $('swapT').textContent = G.side > 0 ? 'На сторону сумерек' : 'На сторону рассвета'; $('prompt').hidden = !show; if (show) { $('pKey').textContent = rewNow ? 'R' : 'E'; $('pKey').hidden = touch; $('pText').textContent = rewNow ? 'Держать: отмотать' : near.label; const [x, y] = proj(P.x, P.y + 3.5, P.z), w = $('prompt').offsetWidth; $('prompt').style.transform = `translate(${clamp(x - w / 2, 8, innerWidth - w - 8)}px,${Math.max(70, y - 30)}px)`; }
  if (touch) { $('touch').hidden = ui.busy || !started; $('tRew').hidden = !rewNow; $('tAct').style.opacity = near ? 1 : .45; }
  // перемотка
  const hold = rewNow && (keys.has('KeyR') || holdRew); sfx.rewind(!!hold);
  for (const R of Object.values(rewinds)) { if (R.done) continue; const p0 = R.p; R.p = clamp(R.p + (hold && R === rewNow ? dt / 2.6 : -dt / 1.6), 0, 1); if (R.p !== p0) pose(R); if (R.p >= 1) { R.done = true; sfx.rewind(false); holdRew = false; G.crack(); S.onRewound(R.id); } }
  const fx = $('rewindFx'), o = hold ? .95 : 0; fx.style.opacity = damp(+fx.style.opacity || 0, o, 8, dt); if (+fx.style.opacity > .02) { $('h1').setAttribute('transform', `rotate(${-t * 60})`); $('h2').setAttribute('transform', `rotate(${-t * 400})`); } $('charge').hidden = !rewNow || rewNow.p < .01; if (rewNow) $('charge').firstElementChild.style.width = rewNow.p * 100 + '%';
  // стрелка к цели
  let g = S.target(); if (S.stage === 3) { const l = Object.values(rewinds).filter(r => !r.done).sort((a, b) => (Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)))[0]; if (l) g = [l.x, 0, l.z, l.s]; }
  let hint = ''; if (g && g[3] && g[3] !== G.side) { g = zone() === 'cross' ? null : [0, 0, G.side * 20]; hint = g ? '' : 'on'; } else if (g && P.x > -97 && !['cross', 'nave', 'terrace'].includes(zone())) { const r = ROOMS[zone()]; if (Math.abs(g[0] - r.s * r.c) > 11) g = [r.s * r.c, 0, r.s * 21]; } $('swap').classList.toggle('hint', !!hint);
  const ar = $('arrow'); ar.style.opacity = g && !ui.busy && !hold && started ? 1 : 0; if (g) { let [x, y, z] = proj(g[0], g[1] + 3.5, g[2]); if (z > 1) { x = innerWidth - x; y = innerHeight; } const m = 56, cx = clamp(x, m, innerWidth - m), cy = clamp(y, cx < 360 ? 200 : m + 34, innerHeight - m), off = cx !== x || cy !== y; const r = off ? Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90 : 180; ar.style.transform = `translate(${cx}px,${cy + (off ? 0 : Math.sin(t * 4) * 7)}px) rotate(${r}deg)`; }
  if (started) ui.place(room());
}

let ratio = Math.min(devicePixelRatio, touch ? 1.25 : 1.5), slow = 0, nf = 0;
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.size(Math.max(2, innerWidth * ratio | 0), Math.max(2, innerHeight * ratio | 0)); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', resize); resize();
$('ticks').innerHTML = Array.from({ length: 60 }, (_, i) => `<path d="M0-${i % 5 ? 86 : 78}V-92" transform="rotate(${i * 6})"/>`).join('');
let last = performance.now(), heraDone = false;
function update(dt, t) {
  if (started) { const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) move(dt / n); } nona.obj.position.set(P.x, P.y, P.z); nona.obj.visible = started;
  const gy = groundAt(P.x, P.z, P.y)[0]; blob.position.set(P.x, gy + .07, P.z); blob.visible = started && !P.water; blob.scale.setScalar(clamp(1 - (P.y - gy) * .05, .4, 1));
  if (!ui.busy) talkTo = null; if (!heraDone && S.stage === 1 && Math.abs(P.x - 2.5) < 7.5 && P.ground && !ui.busy) { heraDone = true; face(inter[0]); meet(inter[0]); talkTo.tt = 2.5; S.scenes.hera(); }
  chessStep(); W.anim.forEach(f => f(t)); camera(dt, t); sets(dt, t); hud(dt, t);
  nona.obj.rotation.y = cs.yaw; nona.mirror.visible = P.ground && !P.water && P.x > -97 && P.y < .1; for (const n in npc) { const d = npc[n]; d.obj.visible = Math.abs(d.x - P.x) < 50; d.obj.rotation.y = cs.yaw; if (d.obj.visible) d.update(dt); d.mirror.visible = d.y < .1 && d.obj.visible && d.z * G.side > 0; } for (const b of blobs) { const d = b.userData.d; b.position.set(d.x, d.y + .06, d.z); }
  sky.position.copy(cam.position); for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 250) c.position.x = -250; c.quaternion.copy(cam.quaternion); c.material.color.copy(MOOD[0].fog).lerp(MOOD[1].rim, G.mood).lerp(col, .45 - G.mood * .3); } barriers.forEach(b => b.rotation.z = -t * .012);
  for (let i = 0; i < dustN; i++) { dp[i * 3] += Math.sin(t * .5 + i) * dt * .35; dp[i * 3 + 1] += dt * .18; if (dp[i * 3 + 1] > 11) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; dust.position.set(Math.round(cs.x / 4) * 4, Math.max(0, P.y - 3), Math.round(cs.z / 4) * 4);
  for (const p of petals) if (p.visible) { const u = p.userData; u.l -= dt; p.position.addScaledVector(u.v, dt); u.v.y -= dt * .7; p.material.rotation += dt * 2; p.material.opacity = clamp(u.l, 0, 1); if (u.l < 0) p.visible = false; }
  for (const d of doves) { d.m.rotation.y = cs.yaw; d.t.offset.x = (d.got ? Math.floor(t * 9) % 2 : Math.sin(t * 1.3 + d.i * 2) > .93 ? 1 : 0) * .5; if (d.got && d.m.visible) { d.fly += dt; d.m.position.y += dt * (2 + d.fly * 4); d.m.position.x += dt * 2.5; if (d.fly > 2.6) d.m.visible = false; } }
  for (const m of marks) { const R = m.userData.R; m.visible = S.stage === 3 && !R.done; m.material.opacity = .4 + Math.sin(t * 3) * .15; }
  W.hands.forEach((h, i) => { if (G.runHands) ang[i] -= dt * [.1, .35, 1.05][i]; h.rotation.y = damp(h.rotation.y, ang[i], 9, dt); });
}
const draw = t => { renderer.info.reset(); post.render(scene, t); };
function frame(now) { const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (!G.pause) { update(dt, now / 1000); draw(now / 1000); if (raw < .5) { nf++; slow += raw; if (nf === 50) { const a = slow / 50; if (a > .026 && ratio > .7) { ratio = Math.max(.7, ratio * .84); if (ratio < 1 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } resize(); } nf = slow = 0; } } } requestAnimationFrame(frame); }
Object.assign(G, { step(sec, rate = 1 / 30, d = false) { for (let i = 0; i < sec / rate; i++) update(rate, (G.tt = (G.tt || 0) + rate)); if (d) draw(G.tt); }, keys, near: () => near, info: renderer.info, room, cam, cs, setSide, doves, go() { started = true; } });
requestAnimationFrame(frame);

const b = $('start'); b.disabled = false; b.textContent = 'Войти в дом';
b.onclick = () => { A.start(); started = true; G.t0 = performance.now(); $('title').style.opacity = 0; $('title').style.pointerEvents = 'none'; setTimeout(() => $('title').hidden = true, 900); $('hud').hidden = false; $('touch').hidden = !touch; b.blur(); S.scenes.intro(); };
