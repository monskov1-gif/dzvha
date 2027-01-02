import * as THREE from '../vendor/three.module.min.js';
import * as T from './textures.js';
import { M, initMaterials } from './kit.js';
import { buildWorld, ROOMS, WINGS, CORNERS, at, un, wat, SUN } from './world.js';
import { ready, progress, put, SKIN } from './models.js';
import { doveTexture, charLight, spritesReady } from './sprites.js';
import { Paper, paperReady } from './paper.js';
import { buildRealms, skyline } from './realm.js';
import { createPost } from './post.js';
import { ui, $ } from './ui.js';
import * as A from './audio.js';
import { createStory } from './story.js';
import { createCoop } from './coop.js';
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
const sun2 = new THREE.DirectionalLight('#fff', 0); scene.add(sun2, sun2.target); sun2.castShadow = true; sun2.shadow.mapSize.set(1024, 1024); Object.assign(sun2.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); sun2.shadow.bias = -.0006; sun2.shadow.normalBias = .08; // контровой свет угловых салонов
initMaterials(); for (const m of [M.gold, SKIN.gold]) { m.envMap = scene.environment; m.envMapIntensity = .55; } // золото отражает небо ярче остального
const W = buildWorld(scene), realms = buildRealms(scene), far0 = skyline(scene);
const pool = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#fff', 0, 26, 1.5); l.userData = { lamp: null, k: 0 }; scene.add(l); return l; });

const ct = [0, 1, 2, 3].map(T.cloudTex), clouds = [];
for (let i = 0; i < 90; i++) { const s = T.rnd(70, 26), m = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: ct[i % 4], transparent: true, depthWrite: false, opacity: T.rnd(.95, .7), fog: false })), a = i / 90 * PI * 2 + T.rnd(.3), r = T.rnd(1.25, .8); m.position.set(Math.cos(a) * 190 * r, T.rnd(-26, -66), Math.sin(a) * 120 * r); m.userData.v = T.rnd(1.2, .3); m.renderOrder = -5; scene.add(m); m.userData.h = m.position.clone(); m.userData.c = V(Math.cos(a) * 330 * r, T.rnd(95, 4), Math.sin(a) * 330 * r); clouds.push(m); }
const bc = T.canvas(1024, 1024, g => T.drawBarrier(g, 1024, 0)), bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 8; const bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, opacity: .9, color: C('#fff').multiplyScalar(1.5), fog: false, side: 2 });
const barriers = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.PlaneGeometry(190, 190), bm); b.position.set(0, 34, s * 210); b.rotation.y = s > 0 ? PI : 0; b.renderOrder = -9; scene.add(b); return b; }); for (const [g, x, y, z, s] of W.barrierPanels) { const b = new THREE.Mesh(new THREE.PlaneGeometry(s, s), bm); b.position.set(x, y, z); b.renderOrder = 1; g.add(b); barriers.push(b); }

// ——— частицы ———
const glow = T.glowTex(), dustN = 170, dp = new Float32Array(dustN * 3); for (let i = 0; i < dustN; i++) { dp[i * 3] = T.rnd(16, -16); dp[i * 3 + 1] = T.rnd(11); dp[i * 3 + 2] = T.rnd(14, -14); }
const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: glow, size: .16, transparent: true, depthWrite: false, color: '#ffdf9a', blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust);
// пиксельные эффекты: 8 кадров в строке листа assets/sprites/fx.png (исходник — art/fx/fx.ase)
const FX = { spark: 0, puff: 1, feather: 2, splash: 3, sand: 4, petal: 5 }, fxT = new THREE.TextureLoader().load('assets/sprites/fx.png'); fxT.colorSpace = THREE.SRGBColorSpace; fxT.magFilter = fxT.minFilter = THREE.NearestFilter; fxT.generateMipmaps = false;
const fxG = new THREE.PlaneGeometry(1, 1), fxP = Array.from({ length: 90 }, () => { const m = new THREE.Mesh(fxG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { map: { value: fxT }, o: { value: new THREE.Vector2() }, tint: { value: C('#fff') }, a: { value: 1 } }, vertexShader: 'varying vec2 u;uniform vec2 o;void main(){u=(uv+o)/vec2(8.,6.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D map;uniform vec3 tint;uniform float a;void main(){vec4 c=texture2D(map,u);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*tint,a);}' })); m.visible = false; m.renderOrder = 6; m.userData = { l: 0, v: V(0, 0, 0) }; scene.add(m); return m; }); let fi = 0;
// o: s — размер, l — жизнь, v — скорость, g — тяжесть, loops — сколько раз проиграть кадры, glow — светится
const fx = (kind, x, y, z, { s = 1, l = .6, v = [0, 0, 0], g = 0, loops = 1, glow = 0, flip = 1, spin = 0 } = {}) => { const p = fxP[fi = (fi + 1) % fxP.length]; p.visible = true; p.position.set(x, y, z); p.scale.set(s * flip, s, 1); Object.assign(p.userData, { l, l0: l, g, loops, glow, spin, row: FX[kind], r: 0 }); p.userData.v.set(...v); };
const emit = (x, y, z, s = 1, kind = 'petal') => fx(kind, x + T.rnd(.5, -.5), y + T.rnd(1), z + T.rnd(.2, -.2), { s: kind === 'petal' ? .62 : T.rnd(1, .6), l: T.rnd(2, 1.1), v: [T.rnd(s, -s), T.rnd(.8 * s, .1), T.rnd(s, -s)], g: kind === 'spark' ? -.3 : .7, loops: kind === 'spark' ? 1 : 2.5, glow: kind === 'spark' ? 1.5 : 0 });
function fxStep(dt) { for (const p of fxP) if (p.visible) { const u = p.userData; u.l -= dt; if (u.l <= 0) { p.visible = false; continue; } p.position.addScaledVector(u.v, dt); u.v.y -= u.g * dt; u.v.multiplyScalar(Math.exp(-dt * .5)); p.rotation.set(0, cs.yaw, u.r += u.spin * dt); const k = 1 - u.l / u.l0; p.material.uniforms.o.value.set(Math.floor(k * 8 * u.loops) % 8, 5 - u.row); p.material.uniforms.a.value = Math.min(1, u.l / u.l0 * 4); if (u.glow) p.material.uniforms.tint.value.setScalar(u.glow); else p.material.uniforms.tint.value.copy(charLight.tint.value); } }
// часы под ногами: циферблат бежит назад, пока Нона отматывает время
const dial = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: C('#ffcf70').multiplyScalar(1.5), map: (() => { const t = T.tex(112, 112, (g, w) => { const p = (x, y) => g.fillRect(Math.round(x), Math.round(y), 1, 1), c = w / 2; g.fillStyle = '#fff'; for (const [r, k] of [[54, 1], [52, 2], [40, 3], [22, 1]]) for (let a = 0; a < 720; a++) if (a % k === 0) p(c + Math.cos(a * PI / 360) * r, c + Math.sin(a * PI / 360) * r); for (let i = 0; i < 60; i++) for (let q = i % 5 ? 48 : 42; q < 52; q++) p(c + Math.cos(i * PI / 30) * q, c + Math.sin(i * PI / 30) * q); for (let i = 0; i < 12; i++) for (let q = 24; q < 38; q++) if ((q + i) % 3) p(c + Math.cos(i * PI / 6) * q, c + Math.sin(i * PI / 6) * q); for (const [l, a] of [[20, .7], [36, 2.5]]) for (let q = 0; q < l; q++) for (const e of [0, 1]) p(c + Math.cos(a) * q + e, c + Math.sin(a) * q); }, false); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; })() })); dial.visible = false; dial.renderOrder = 3; scene.add(dial);

// ——— персонажи ———
let me = new Paper('nona', 3.1); scene.add(me.obj); const P = { x: 0, y: 0, z: 119, vx: 0, vz: 0, vy: 0, ground: true, air: 0, flaps: 0, water: false };
// place(имя, точка, { where: место, face: куда смотрит, who: чья модель }); walk — идти по точкам
const npc = {}, blobG = new THREE.CircleGeometry(.6, 20).rotateX(-PI / 2), blobM = new THREE.MeshBasicMaterial({ color: '#1c1233', transparent: true, opacity: .38, depthWrite: false }), blob = new THREE.Mesh(blobG, blobM); scene.add(blob);
const place = (n, p, o = {}) => { const d = npc[n] = npc[n] || new Paper(o.who || n); if (!d.blob) { d.blob = blob.clone(); scene.add(d.obj, d.blob); } Object.assign(d, { x: p.x, y: p.y || 0, z: p.z, where: o.where || null, face: o.face ?? d.face ?? 0, path: null, calm: o.calm, off: false }); d.head = d.face; d.want = d.face; d.obj.position.set(d.x, d.y, d.z); return d; };
const walk = (n, pts, v = 4.6) => new Promise(r => { const d = npc[n]; d.path = pts.map(p => ({ ...p })); d.v = v; d.done = r; });
const npcStep = (n, d, dt) => {
  if (d.path) { const g = d.path[0], dx = g.x - d.x, dz = g.z - d.z, l = Math.hypot(dx, dz), q = d.v * dt; if (l < q + .05) { d.path.shift(); if (!d.path.length) { d.path = null; d.pace = 0; d.face = d.head; const f = d.done; d.done = null; f?.(); } } else { d.x += dx / l * q; d.z += dz / l * q; d.look(dx, dz); } const y = groundAt(d.x, d.z, d.y + .3)[0]; if (y > -50) d.y += (y - d.y) * Math.min(1, dt * 14); d.pace = d.v; d.mode = d.v > 8 ? 'run' : 'walk'; return; }
  d.pace = 0; d.mode = ui.speaker === n || ui.speaker === 'crowd' && d.crowd ? 'talk' : 'idle'; const far = Math.hypot(P.x - d.x, P.z - d.z);
  if (d.stare) d.look(P.x - d.x, P.z - d.z); else if (d.watch) d.look(d.watch.x - d.x, d.watch.z - d.z); else if (talkTo && ui.busy && near?.npc === n || !d.calm && far < 4.2 && !ui.busy) { if (!(d.c.blind && !S.heard)) d.look(P.x - d.x, P.z - d.z); } else if (d.face !== undefined) d.want = d.face;
};
place('kronos', at('study', .6, 12.4), { face: PI, calm: 1 }); place('athena', wat('S', 2.4, 10.5), { face: PI });

// ——— картины из архива ———
const tl = new THREE.TextureLoader(), img = n => { const t = tl.load(`assets/${n}.webp`); t.colorSpace = THREE.SRGBColorSpace; return t; };
const pic = (key, n, x, y, d, w, ry) => { const g = new THREE.Group(); g.position.set(x, y, -d); g.rotation.y = ry; const f = new THREE.Mesh(new THREE.BoxGeometry(w + .36, w + .36, .14), M.gold), p = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ map: img(n), color: '#e8dfe8' })); p.position.z = .08; g.add(f, p); W.room[key].g.add(g); };
pic('study', 'kronos_young', 9.8, 4.6, 9.5, 2.2, -PI / 2); pic('bed', 'nona', 9.7, 5, 13, 2, -PI / 2); pic('dining', 'athena', -9.7, 5.4, 8, 2.6, PI / 2); pic('dining', 'kronos', 9.7, 5.4, 7, 2.6, -PI / 2); pic('living', 'minerva', 9.7, 5.2, 7, 2, -PI / 2);

// ——— игра ———
const G = window.__game = { P, W, npc, hourglass: false, cracks: 0, petals: false, double: false, t0: performance.now(), shake: 0, cine: null, orbit: null, key: k => touch ? 'кнопку «Отмотать»' : k };
G.crack = quiet => { T.drawBarrier(bc.getContext('2d'), 1024, ++G.cracks); bt.needsUpdate = true; if (!quiet) { G.shake = .6; sfx.crack(); } };
const ang = [0, 0, 0]; G.setHands = pos => pos.forEach((p, i) => { ang[i] = -p * PI / 4; W.hands[i].visible = true; });
// base — угол, с которого смотрит камера. Экран ↔ мир: вправо = (cos, −sin), к камере = (sin, cos)
let base = 0, turn = null, latch = null; const toScr = (dx, dz) => [dx * Math.cos(base) - dz * Math.sin(base), dx * Math.sin(base) + dz * Math.cos(base)], near2pi = (a, b) => b + Math.round((a - b) / (2 * PI)) * 2 * PI;
const kronosDown = () => { G.kronosDown = true; place('kronos', { x: -1.9, y: 0, z: -9.4 }, { face: .5, calm: 1 }); };
G.kronosToHall = () => { base = PI; cs.yaw = PI; G.orbit = turn = latch = null; kronosDown(); Object.assign(P, { x: 1.7, y: 0, z: -9.6, vx: 0, vz: 0, vy: 0 }); };
// место действия: null — дом, 'gate' — застава, 'city' — город ангелов
const RL = () => G.realm ? realms[G.realm] : null, Z = () => RL() || W; G.realms = realms; G.place = place; G.walk = walk;
G.become = who => { if (me.who === who) return; const d = new Paper(who); d.head = me.head; scene.remove(me.obj); scene.add(d.obj); me = d; ui.self = who; return d.ready; }; if (!G.coop) ui.self = 'nona';
G.travel = (to, p, who) => { G.realm = to; if (who) G.become(who); Object.assign(P, { y: 0, vx: 0, vz: 0, vy: 0, ground: true }, p || RL()?.spawn || { x: 0, z: 116 }); G.orbit = turn = latch = G.auto = G.cine = null; talkTo = null; for (const c of clouds) c.position.copy(to === 'city' ? c.userData.c : c.userData.h); scene.fog.near = RL()?.fog[0] ?? 60; scene.fog.far = RL()?.fog[1] ?? 330; A.setMood(to === 'gate' ? 1 : 0); dusk = 0; for (const l of pool) l.userData.out = true; base = 0; locate(); base = wantBase() ?? 0; if (me) me.head = me.want = p?.face ?? PI; const q = CAM[loc.z]; Object.assign(cs, { x: P.x, y: P.y + 3, z: P.z, yaw: base + q.yaw, dist: q.dist + 2, pitch: q.pitch, off: q.yaw, lead: 0, fx: 0, fz: 0 }); G.mood = RL()?.mood ?? 0; return who ? me.ready : 0; };
G.look_ = (dx, dz) => { me.look(dx, dz); me.head = me.want; };
G.swap = async remote => { // камера облетает двор, солнце уходит за горизонт вместе с ней
  if (G.orbit || ui.busy || !started) return; if (!remote) co.swap(); ui.busy = true; G.orbit = { t: 0, from: base, to: Math.round(base / (PI / 2)) * PI / 2 + PI }; sfx.bell1(); for (let i = 0; i < 26; i++) emit(P.x, P.y + .6, P.z, 3, 'spark');
  await new Promise(r => G.orbit.done = r); ui.busy = false; G.swaps = (G.swaps || 0) + 1; };
// парадная дверь: короткая вспышка света, и дом раскрывается изнутри
const door = async inside => { if (falling) return; falling = true; await ui.flash(1, 320); base = inside ? PI : 0; cs.yaw = base; G.orbit = turn = latch = null; Object.assign(P, inside ? { x: 0, z: 60, y: 0 } : { x: 0, z: 72.6, y: 0 }, { vx: 0, vz: 0, vy: 0 }); G.auto = inside ? { x: 0, z: 49.2, t: 2.6 } : { x: 0, z: 77, t: 1 }; const s = P; Object.assign(cs, { x: s.x, y: s.y + 3, z: s.z - (inside ? 6 : 0), dist: inside ? 13 : 15 }); falling = false; sfx.step(); await ui.flash(0, 700); };

// ——— перемотка сломанных вещей ———
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), rewinds = G.rewinds = {};
function rewindable(id, key, rx, d, r, label) { const p = at(key, rx, d); return rewinds[id] = { id, x: p.x, y: 0, z: p.z, r, label, where: null, p: 0, done: false, parts: [] }; }
const part = (R, geo, mat, parent, a, qa, b, qb = Q(0, 0, 0)) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); R.parts.push({ m, a, b, qa, qb }); return m; }, Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
{ // напольные часы в два роста и книги
  const R = rewindable('library', 'library', -5.2, 10.6, 3, 'Упавшие часы'), g = W.room.library.g, c = new THREE.Group(); put(c, 'vintage_grandfather_clock_01', 0, 0, 0, 5.2); g.add(c); R.parts.push({ m: c, a: V(-4, .55, -12.9), b: V(-5.8, 0, -14), qa: Q(-PI / 2 + .04, .5, 0), qb: Q(0, 0, 0) });
  for (let i = 0; i < 9; i++) { const a = T.rnd(6), q = T.rnd(1.6, .5); part(R, new THREE.TorusGeometry(T.rnd(.22, .1), .035, 6, 10), M.gold, g, V(-4.4 + Math.cos(a) * q, .06, -10.6 + Math.sin(a) * q * .7), Q(PI / 2, 0, a), V(-5.8, 3.6, -14), Q(0, 0, 0)); }
  for (let i = 0; i < 22; i++) part(R, Bx(.5, .14, .66), [M.rust, M.blue, M.cream, M.night, M.wine][i % 5], g, V(T.rnd(-.6, -7.6), .08 + T.rnd(.1), -T.rnd(12.6, 8.4)), Q(T.rnd(.4), T.rnd(6), T.rnd(.5)), V(i < 11 ? -7.75 : -4, .08 + (i % 11) * .145, -14.2), Q(0, T.rnd(.3, -.3), 0));
}
{ // лилия в чаше купальни
  const R = rewindable('lily', 'pool', 0, 8.6, 3.9, 'Увядшая лилия'), g = W.room.pool.g, c = V(0, .12, -8.6), pet = new THREE.SphereGeometry(.5, 12, 8).scale(.6, .14, 1.3).translate(0, 0, .65), mat = R.mat = new THREE.MeshStandardMaterial({ color: '#a89a8c', roughness: .5, side: 2 }); part(R, new THREE.CylinderGeometry(2, 2, .06, 26), M.leaf2, g, V(.4, -.05, -8.6), Q(0, 0, .05), V(0, -.05, -8.6));
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + k * .35, t = T.rnd(6), r = T.rnd(3, 1); part(R, pet, mat, g, V(Math.cos(t) * r, 0, -8.6 + Math.sin(t) * r), Q(.1, T.rnd(6), 0), c.clone().add(V(0, .1 + k * .14, 0)), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.25 - k * .36, a, 0, 'YXZ'))).scale.setScalar(1.55 - k * .25); }
  part(R, new THREE.SphereGeometry(.3, 12, 8), M.flame, g, V(0, -.5, -8.6), Q(0, 0, 0), V(0, .8, -8.6));
}
{ // портрет Сью над камином
  const R = rewindable('portrait', 'living', 0, 11.4, 4.6, 'Разбитый портрет'), g = W.room.living.g, mat = new THREE.MeshBasicMaterial({ map: img('sue'), side: 2, color: '#efe6ee' }), s = 4, n = 5;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gg = new THREE.PlaneGeometry(s / n, s / n), uv = gg.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (i + uv.getX(k)) / n, (j + uv.getY(k)) / n); part(R, gg, mat, g, V(T.rnd(3.6, -3.6), .2 + T.rnd(.06), -T.rnd(13.4, 10.4)), Q(-PI / 2 + .15, 0, T.rnd(6)), V(((i + .5) / n - .5) * s, 7.8 + ((j + .5) / n - .5) * s, -15.8)); }
  for (const [w, h, x, y, a] of [[4.6, .3, 0, 2.15, .5], [4.6, .3, 0, -2.15, -1], [.3, 4.6, 2.15, 0, 1.2], [.3, 4.6, -2.15, 0, -.4]]) part(R, Bx(w, h, .25), M.gold, g, V(x * 1.4, .25, -12 + y * .5), Q(-PI / 2, 0, a), V(x, 7.8 + y, -15.75));
}
{ // мост в чистилище: первое, что Нона чинит
  const q = realms.gate, R = rewinds.bridge = { id: 'bridge', x: 0, y: 0, z: 13.4, r: 3.4, label: 'Обрушенный мост', where: 'gate', p: 0, done: false, parts: [] }, n = 11;
  for (let i = 0; i < n; i++) { const z = 11 - i * 1.28; part(R, Bx(3.4, .42, 1.3), M.check, q.g, V(T.rnd(5, -5), T.rnd(-1.5, -6), z + T.rnd(2, -2)), Q(T.rnd(3), T.rnd(3), T.rnd(3)), V(0, -.21, z)); for (const m of [-1, 1]) part(R, new THREE.CylinderGeometry(.13, .17, .9, 8), M.ivory, q.g, V(m * T.rnd(6, 2), T.rnd(0, -6), z), Q(T.rnd(3), 0, T.rnd(3)), V(m * 1.55, .45, z)); }
  for (const m of [-1, 1]) part(R, Bx(.24, .2, 14), M.gold, q.g, V(m * 5, -4, 4), Q(.6, .5 * m, .3), V(m * 1.55, .95, 4.6));
}
const ease = t => t * t * (3 - 2 * t);
function pose(R) { const n = R.parts.length; R.parts.forEach((q, i) => { const t = ease(clamp(R.p * 1.7 - (n - i) / n * .7, 0, 1)); q.m.position.lerpVectors(q.a, q.b, t); q.m.position.y += Math.sin(t * Math.PI) * .9; q.m.quaternion.slerpQuaternions(q.qa, q.qb, t); }); R.mat?.color.set('#a89a8c').lerp(new THREE.Color('#fbd0d3'), R.p); }
Object.values(rewinds).forEach(pose);
const marks = Object.values(rewinds).map(R => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: '#ffcf70', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(4.5); s.position.set(R.x, 1.4, R.z); scene.add(s); s.userData.R = R; return s; });
G.bridge = () => { realms.gate.bridge.on = true; for (const m of [-1, 1]) realms.gate.segs.push({ x1: m * 1.55, z1: 10.6, x2: m * 1.55, z2: -1.6, th: .12, y0: -2, y1: 1.2 }); };

// ——— голуби ———
const dt0 = doveTexture(), doves = [at('pool', 7.5, 10.6, .42), { ...W.topSlab }, at('library', 8.6, 13, 4.22), at('bed', 4.1, 12.3, 1.14), { x: 13, y: .5, z: 110 }].map((p, i) => { const t = dt0.clone(); t.repeat.set(.5, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .78).translate(0, .39, 0), new THREE.MeshBasicMaterial({ map: t, alphaTest: .5, side: 2 })); m.position.set(p.x, p.y, p.z); m.castShadow = true; scene.add(m); return { m, t, ...p, i, fly: 0, got: false }; });

// ——— шаги Афины ———
const chess = G.chess = { round: 0, path: [], i: -1, on: false, showing: false };
const cellAt = (P0 = P) => { const [lx, lz] = un('E', P0.x, P0.z), rx = lx - ROOMS.athena.c, d = 17 - lz, c = rx / 1.75 + 2, r = 2 - (d - 8) / 1.75, a = Math.round(c), b = Math.round(r); return P0.y < .6 && a >= 0 && a < 5 && b >= 0 && b < 5 && Math.abs(c - a) < .36 && Math.abs(r - b) < .36 ? b * 5 + a : -1; };
chess.cells = Array(25).fill(0); const paint = (k, c, e = .0) => { chess.cells[k] = c ? [c, e] : 0; const m = W.cells[k].material; c ? m.color.set(c) : m.color.copy(W.cells[k].userData.base); m.emissive.set(c && e ? c : '#000'); m.emissiveIntensity = e; };
chess.show = async () => {
  if (chess.showing) return; chess.showing = true; chess.on = false; W.cells.forEach((_, k) => paint(k)); const len = [5, 7, 9][chess.round]; let path;
  for (let tries = 0; tries < 400; tries++) { let c = Math.random() * 5 | 0, r = 4; path = [r * 5 + c]; while (path.length < len) { const o = [[0, -1], [1, 0], [-1, 0], [0, 1]].map(([a, b]) => [c + a, r + b]).filter(([a, b]) => a >= 0 && a < 5 && b >= 0 && b < 5 && !path.includes(b * 5 + a)); if (!o.length) break; [c, r] = o[Math.random() * o.length | 0]; path.push(r * 5 + c); } if (path.length === len && r <= 2) break; }
  chess.path = path; chess.i = -1; ui.toast(`Раунд ${chess.round + 1}. Запоминай`, 1800); await ui.wait(900);
  for (const k of path) { paint(k, '#f0b64a', .5); sfx.click(); await ui.wait(470); } await ui.wait(500); W.cells.forEach((_, k) => paint(k)); paint(path[0], '#9fd3ee', .3); chess.showing = false; chess.on = true; chess.last = cellAt(); ui.toast('Теперь ты. Начни с голубой клетки');
};
// друзья могут продолжить дорожку, но не испортить её
function chessStep() { if (!chess.on) return; const crew = co.online() ? co.steps() : [], k = cellAt(), next = chess.path[chess.i + 1], help = crew.some(o => cellAt(o) === next); if (!help) { if (k < 0 || k === chess.last) return; chess.last = k; if (crew.length ? chess.path.slice(0, chess.i + 1).includes(k) : chess.i >= 0 && k === chess.path[chess.i]) return; }
  if (help || k === next) { chess.i++; paint(next, '#f0b64a', .4); sfx.click(); if (chess.i === chess.path.length - 1) { chess.on = false; sfx.good(); chess.round++; if (chess.round > 2) S.scenes.chessWin(); else { S.side(); setTimeout(chess.show, 1100); } } }
  else if (chess.i >= 0) { chess.on = false; paint(k, '#d9705c', .4); sfx.bad(); ui.toast('Не та клетка. Афина качает головой и показывает снова'); setTimeout(chess.show, 1400); } }

const talk = (n, label, act, when) => ({ get x() { return npc[n]?.x ?? 1e4; }, get y() { return npc[n]?.y ?? 0; }, get z() { return npc[n]?.z ?? 1e4; }, get where() { return npc[n]?.where; }, when: () => npc[n] && !npc[n].off && (!when || when()), r: 3, label, act, npc: n }); G.talk = talk;
const S = G.S = createStory(G);
// ——— взаимодействия ———
const freed = d => { sfx.coo(); for (let i = 0; i < 6; i++) fx('feather', d.x + T.rnd(.5, -.5), d.y + .5, d.z, { s: .55, l: 1.6, v: [T.rnd(1, -1), T.rnd(1.2, .2), T.rnd(1, -1)], g: .9, loops: 1.5 }); };
const takeDove = (d, by) => { d.got = true; S.doves++; freed(d); S.side(); ui.toast((by ? `${by} находит голубя. ` : '') + (S.doves === 5 ? 'Все голуби нашлись. Загляни в голубятню' : `Голубь ${S.doves} из 5 летит домой`)); };
const inter = G.inter = [
  talk('kronos', 'Отец', () => S.scenes.kronos(), () => !S.lead), talk('athena', 'Афина', () => S.scenes.athena()),
  { x: 0, y: 0, z: 0, r: 5, label: 'Солнечный календарь', when: () => S.mend < 2, act: () => S.mosaic() },
  ...doves.map(d => ({ x: d.x, y: d.y, z: d.z, r: 3, pri: .3, label: 'Голубь', when: () => !d.got, act: async () => { if (!S.birds) { await ui.say('nona', 'Почтовый голубь. Что он здесь делает?'); ui.end(); return; } takeDove(d); } })), ...S.looks];

// ——— ввод ———
const keys = new Set(); let talkTo = null, started = false, near = null, stick = { x: 0, y: 0 }, holdRew = false, holdJump = false;
const act = () => { if (!started) return; if (ui.open()) return ui.advance(); if (!ui.busy && S.lead && P.ground) return S.scenes.letGo(); if (!ui.busy && near && P.ground) { S.sneak = !S.heard; S.heard = true; face(near); meet(near); co.talkStart(near.npc); near.act(); } };
const meet = n => { if (!n.npc) return talkTo = null; const [sx] = toScr(n.x - P.x, n.z - P.z), k = (n.npc === 'kronos' && P.y > 4 && !G.realm ? -1 : sx > 0 ? -1 : 1) * 2.3; talkTo = { x: n.x, z: n.z, tx: n.x + k * Math.cos(base) + .35 * Math.sin(base), tz: n.z - k * Math.sin(base) + .35 * Math.cos(base), tt: 1.6 }; }; // встать сбоку от собеседника
const face = n => { me.look?.(n.x - P.x, n.z - P.z); const [sx, sz] = toScr(n.x - P.x, n.z - P.z); if (Math.abs(sx) > .3) me.flip = sx > 0 ? 1 : -1; me.back = sz < -1.6; };
const jump = () => { if (!started || ui.busy) return; if (P.ground || P.air < .12) { P.vy = 7; P.ground = false; P.air = 1; P.flaps = 0; sfx.jump(); me.sq = -.9; fx('puff', P.x, P.y + .45, P.z, { s: 1.5, l: .4 }); } else if (G.double && !P.flaps) { P.flaps = 1; P.vy = 7.5; sfx.flap(); for (let i = 0; i < 7; i++) fx('feather', P.x + T.rnd(.8, -.8), P.y + T.rnd(1.8, .6), P.z, { s: .8, l: T.rnd(2, 1.2), v: [T.rnd(1.6, -1.6), T.rnd(.6, -.6), T.rnd(1, -1)], g: .9, loops: 1.5 }); } };
addEventListener('keydown', e => { if (e.target.closest?.('#puzzle,#ending,#title,#lost') && e.code !== 'KeyE') return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && started) { if (!e.target.closest?.('#dChoices')) e.preventDefault(); } if (e.repeat) return; keys.add(e.code); if (/^Digit[1-4]$/.test(e.code)) { const c = $('dChoices').children; c.length ? c[e.code[5] - 1]?.click() : co.emote(e.code[5] - 1); } if (e.target.closest?.('#dChoices')) return; if (e.code === 'KeyQ' && started && !ui.busy) canSwap() ? G.swap() : !G.orbit && ui.toast('Дом поворачивается только из ротонды во дворе'); if (e.code === 'KeyE' || e.code === 'Enter') act(); if (e.code === 'Space') { if (ui.open()) ui.advance(); else jump(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); holdRew = holdJump = false; stick = { x: 0, y: 0 }; });
$('swap').onclick = e => { e.currentTarget.blur(); if (canSwap()) G.swap(); };
$('mute').onclick = e => { $('mute').textContent = A.toggle() ? 'Звук: вкл' : 'Звук: выкл'; e.currentTarget.blur(); };
if (touch) { const st = $('stick'), k = st.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = st.getBoundingClientRect(); let x = (e.clientX - r.x) / r.width * 2 - 1, y = (e.clientY - r.y) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick = { x, y }; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; st.onpointerdown = e => { id = e.pointerId; st.setPointerCapture(id); mv(e); }; st.onpointermove = mv; st.onpointerup = st.onpointercancel = st.onlostpointercapture = () => { id = null; stick = { x: 0, y: 0 }; k.style.transform = ''; }; const hold = (b, d, u) => { b.onpointerdown = e => { e.preventDefault(); d(); }; b.onpointerup = b.onpointercancel = b.onpointerleave = u; }; hold($('tJump'), () => { holdJump = true; jump(); if (!G.tipped) { G.tipped = 1; ui.toast('Держи «Прыжок» в воздухе, чтобы парить'); } }, () => holdJump = false); hold($('tRew'), () => holdRew = true, () => holdRew = false); $('tAct').onclick = act; }

// ——— физика ———
function groundAt(x, z, y) { let g = -99, tag = null; for (const s of Z().surfs) if (s.in(x, z)) { const h = s.y(x, z); if (h <= y + .48 && h > g) { g = h; tag = s.tag; } } return [g, tag]; }
const RAD = .36;
function collide() {
  for (let it = 0; it < 2; it++) {
    for (const s of Z().segs) { if (P.y > s.y1 - .15 || P.y + 1.7 < s.y0) continue; const dx = s.x2 - s.x1, dz = s.z2 - s.z1, l = dx * dx + dz * dz, t = l ? clamp(((P.x - s.x1) * dx + (P.z - s.z1) * dz) / l, 0, 1) : 0, nx = P.x - s.x1 - dx * t, nz = P.z - s.z1 - dz * t, d = Math.hypot(nx, nz), R = RAD + s.th; if (d < R && d > 1e-5) { P.x += nx / d * (R - d); P.z += nz / d * (R - d); } }
    for (const b of Z().boxes) { if (P.y > b.y1 - .5 || P.y + 1.7 < b.y0) continue; const qx = clamp(P.x, b.x0, b.x1), qz = clamp(P.z, b.z0, b.z1), nx = P.x - qx, nz = P.z - qz, d = Math.hypot(nx, nz); if (d > 1e-5) { if (d < RAD) { P.x += nx / d * (RAD - d); P.z += nz / d * (RAD - d); } } else { const o = [[b.x0 - RAD - P.x, 0], [b.x1 + RAD - P.x, 0], [0, b.z0 - RAD - P.z], [0, b.z1 + RAD - P.z]].sort((a, c) => Math.hypot(...a) - Math.hypot(...c))[0]; P.x += o[0]; P.z += o[1]; } }
    for (const n in npc) { const q = npc[n]; if (q.off || q.where !== G.realm || q.path || co.human(n)) continue; if (Math.abs(q.y - P.y) > 1.5) continue; const nx = P.x - q.x, nz = P.z - q.z, d = Math.hypot(nx, nz); if (d < .8 && d > 1e-5) { P.x += nx / d * (.8 - d); P.z += nz / d * (.8 - d); } }
  }
}
let stepT = 0, falling = false;
function move(dt) {
  if (G.orbit) { P.vx = P.vz = 0; }
  let ix = stick.x, iz = stick.y; const K = (...a) => a.some(c => keys.has(c)) ? 1 : 0; ix += K('KeyD', 'ArrowRight') - K('KeyA', 'ArrowLeft'); iz += K('KeyS', 'ArrowDown') - K('KeyW', 'ArrowUp');
  let l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } if (ui.busy || falling) ix = iz = 0;
  if (G.auto) { const a = G.auto, [dx, dz] = toScr(a.x - P.x, a.z - P.z), h = Math.hypot(dx, dz); a.t -= dt; if (a.t < 0 || h < .4 || ui.busy) G.auto = null; else { ix = dx / h * .85; iz = dz / h * .85; l = .85; } }
  if (talkTo && ui.busy && !G.cine) { const [dx, dz] = toScr(talkTo.tx - P.x, talkTo.tz - P.z), h = Math.hypot(dx, dz); me.back = false; if (h > .3 && talkTo.tt > 0) { talkTo.tt -= dt; const q = Math.min(1, h / 1.5); ix = dx / h * q; iz = dz / h * q; me.flip = dx > 0 ? 1 : -1; } else { me.look?.(talkTo.x - P.x, talkTo.z - P.z); me.flip = toScr(talkTo.x - P.x, talkTo.z - P.z)[0] > 0 ? 1 : -1; } }
  const gl = !P.ground && P.vy < 0 && (keys.has('Space') || holdJump) && !ui.busy, run = K('ShiftLeft', 'ShiftRight') || touch && l > .92, sp = (gl ? 9.5 : run ? 11 : 6.4) * (P.water ? .6 : 1), k = P.ground ? 14 : 5;
  // камера повернула сама — направление под пальцем остаётся прежним, пока его не сменят
  if (latch && (l < .2 || ix * latch.x + iz * latch.z < .8 * Math.hypot(ix, iz))) latch = null; const mb = latch ? latch.b : base, cb = Math.cos(mb), sb = Math.sin(mb);
  P.vx = damp(P.vx, (ix * cb + iz * sb) * sp, k, dt); P.vz = damp(P.vz, (iz * cb - ix * sb) * sp, k, dt); P.vy -= 19 * dt; if (gl && P.vy < -1.35) P.vy = damp(P.vy, -1.35, 12, dt); P.vy = Math.max(P.vy, -26);
  P.x += P.vx * dt; P.z += P.vz * dt; collide(); const was = P.ground, [g, tag] = groundAt(P.x, P.z, P.y); P.y += P.vy * dt; const snap = was && P.vy <= 0 && P.y - g < .5;
  if (P.y <= g || snap) { if (!was && P.vy < -4) { sfx.land(); me.sq = Math.min(1.5, -P.vy / 9); if (tag !== 'water') fx('puff', P.x, g + .55, P.z, { s: 2.1, l: .5 }); } P.y = g; P.vy = 0; P.ground = true; P.air = 0; P.flaps = 0; } else { P.ground = false; P.air += dt; }
  const wet = tag === 'water' && P.y < -.3; if (wet && !P.water) { sfx.splash(); fx('splash', P.x, .75, P.z, { s: 2.6, l: .7 }); } P.water = wet; P.tag = tag; if (P.ground && G.realm === 'gate' && !ui.busy) P.safe = P.z > 41 ? 52 : P.z > 10.5 ? 18 : P.z > -25 ? -13 : -44;
  const v = Math.hypot(P.vx, P.vz); me.held = gl; me.mode = G.pose_ ? G.pose_ : ui.speaker === me.who ? 'talk' : G.casting ? 'cast' : !P.ground ? 'glide' : v > 8.4 ? 'run' : v > .6 ? 'walk' : 'idle'; if (G.casting) me.back = false; if (l > .2 && v > .5) me.look?.(P.vx, P.vz); if (l > .2 && !ui.busy) { const [sx, sz] = toScr(P.vx, P.vz); if (Math.abs(sx) > 1.6) me.flip = sx > 0 ? 1 : -1; me.back = sz < -2 && Math.abs(sz) > Math.abs(sx) * 1.1; }
  { const q = RL(); if (q?.limit) { const h = Math.hypot(P.x, P.z); if (h > q.limit) { P.x *= q.limit / h; P.z *= q.limit / h; S.edge?.(); } } }
  if (!G.realm && P.y < 2 && !falling && !ui.busy && !G.auto && P.ground && Math.abs(P.x) < 3.6) { if (P.z > 67.5 && P.z < 70.2) door(true); else if (P.z > 65.2 && P.z < 67.5) door(false); }
  me.vy = P.vy; me.pace = v; me.update(dt, clamp(v / 6.4, .6, 1.3)); if (P.ground && v > 1 && me.i !== stepT) { stepT = me.i; if (stepT % 4 === 2) { sfx.step(P.water, ['library', 'bed', 'living', 'salon', 'study', 'garden', 'court'].includes(loc.z)); if (P.water) fx('splash', P.x, .5, P.z, { s: 1.3, l: .5 }); else if (v > 8.4) fx('puff', P.x - P.vx * .05, P.y + .4, P.z - P.vz * .05, { s: 1.2, l: .42 }); } } if (G.petals && v > 2 && Math.random() < dt * 14) emit(P.x, P.y + .2, P.z, .4);
  if (P.y < -17 && !falling) { falling = true; ui.flash(1, 450).then(async () => { base = 0; const q = RL(); Object.assign(P, q ? { x: 0, y: 5, z: q.key === 'gate' ? P.safe ?? 56 : 0 } : { x: 0, y: 9, z: 112 }, { vx: 0, vz: 0, vy: 0 }); await ui.wait(150); falling = false; await ui.flash(0, 600); co.guest() ? ui.toast('Облака сегодня мягкие') : S.scenes.fall(); }); }
}

// ——— места ———
// где героиня: крыло, угол, двор; zone — ключ камеры и комнаты
const loc = G.loc = { a: 'garden', z: 'garden', lx: 0, lz: 0, phi: 0 };
function locate(x = P.x, z = P.z, y = P.y, o = loc) {
  if (G.realm) { o.a = 'garden'; o.w = null; o.z = RL().zone(x, z); return o; }
  if (z > 67.5) { o.a = o.z = 'garden'; o.w = null; return o; } if (Math.abs(x) < 36 && Math.abs(z) < 22.2) { o.a = 'court'; o.w = null; o.z = Math.hypot(x, z) < 16 ? 'cross' : 'court'; return o; }
  for (const w in WINGS) { const [lx, lz] = un(w, x, z); if (Math.abs(lx) <= WINGS[w].L && lz < 31.2) { o.a = o.w = w; o.lx = lx; o.lz = lz; o.z = 'nave'; if (w === 'S' && Math.abs(lx) < 12 && lz < 1.3) o.z = y > 4 ? 'study' : 'vest'; else if (lz < 16.6) for (const k in ROOMS) { const r = ROOMS[k]; if (r.w === w && k !== 'study' && Math.abs(lx - r.c) < r.W / 2) o.z = k; } return o; } }
  for (const c in CORNERS) { const q = CORNERS[c]; if (x * q.sx >= 36 && z * q.sz >= 22) { const [lx, lz] = un(q.w, x, z); o.a = c; o.w = null; o.z = q.key; o.lx = lx; o.lz = lz; o.phi = clamp(Math.atan2(lx - WINGS[q.w].L, 31 - lz), 0, PI / 2); return o; } } return o; }
const zone = G.zone = () => loc.z, NAVE = { S: 'Галерея рассвета', E: 'Восточная галерея', N: 'Галерея сумерек', W: 'Западная галерея' };
const room = () => { const z = loc.z; return G.realm ? RL().names[z] : z === 'garden' ? 'Сад на облаках' : z === 'cross' ? 'Солнечная ротонда' : z === 'court' ? 'Внутренний двор' : z === 'vest' ? 'Вестибюль' : z === 'nave' ? NAVE[loc.w] : ROOMS[z].name; };
const canSwap = () => started && !ui.busy && !G.orbit && !falling && loc.z === 'cross' && P.y < 2;
const wantBase = () => loc.a === 'garden' ? 0 : loc.w ? WINGS[loc.w].b : CORNERS[loc.a] ? WINGS[CORNERS[loc.a].w].b - loc.phi : null;

// ——— камера: сбоку, близко, с разворотами ———
const CAM = { // yaw — поворот вбок, pitch — наклон, dist — дистанция, h — высота взгляда над героиней
  gIsle: { yaw: -.18, pitch: 7, dist: 12.5, h: 2.5 }, gTerr: { yaw: 0, pitch: 6, dist: 14, h: 4.4 }, gGate: { yaw: .12, pitch: 2, dist: 15, h: 5 }, cSquare: { yaw: -.16, pitch: 4, dist: 15.5, h: 4 }, cStreet: { yaw: .12, pitch: 3, dist: 13.5, h: 3.8 }, cField: { yaw: .1, pitch: 4, dist: 16, h: 5 }, cLift: { yaw: -.3, pitch: 1, dist: 15, h: 5 },
  garden: { yaw: -.3, pitch: 2, dist: 15, h: 4.4 }, nave: { yaw: 0, pitch: 7, dist: 10.2, h: 2.5 }, cross: { yaw: 0, pitch: 8, dist: 14, h: 3.3 }, court: { yaw: -.2, pitch: 5, dist: 14, h: 4 }, vest: { yaw: 0, pitch: 3, dist: 9.5, h: 2.1 }, hall: { yaw: 0, pitch: 6, dist: 13.2, h: 3.7 },
  dining: { yaw: .2, pitch: 13, dist: 12, h: 2.3 }, library: { yaw: -.2, pitch: 10, dist: 12, h: 2.8 }, living: { yaw: .16, pitch: 6, dist: 12.4, h: 3.7 }, pool: { yaw: -.14, pitch: 13, dist: 13, h: 2.8 }, study: { yaw: -.08, pitch: 6, dist: 11.4, h: 3.1 }, athena: { yaw: .1, pitch: 22, dist: 15.5, h: 2.5 }, bed: { yaw: .16, pitch: 11, dist: 11.8, h: 2.8 }, salon: { yaw: -.15, pitch: 9, dist: 12, h: 2.8 },
  dove: { yaw: .06, pitch: 6, dist: 12.5, h: 3.4 }, music: { yaw: -.06, pitch: 6, dist: 12.5, h: 3.4 }, sky: { yaw: -.06, pitch: 4, dist: 13, h: 3.7 }, winter: { yaw: .06, pitch: 6, dist: 12.5, h: 3.4 }
}, cs = { x: 0, y: 20, z: 60, yaw: -.3, pitch: 4, dist: 110, lead: 0 }, seen = new Set(); let idle = 0, reveal = 0, lastZone = '', dusk = 0, lastSp = '';
function camera(dt, tt) {
  const asp = cam.aspect, wide = clamp(1.45 / asp, 1, 1.5), c = G.cine, z = loc.z, o = G.orbit; let t, k = 2.6;
  if (o) { o.t += dt / 3; const e = smooth(Math.min(1, o.t)); base = o.from + (o.to - o.from) * e; if (o.t >= 1) { G.orbit = null; base = o.to; o.done(); } }
  else { let b = wantBase(); if (b !== null) { b = near2pi(base, b) === b ? b : b + Math.round((base - b) / (2 * PI)) * 2 * PI; const q = b - base; if (!turn && Math.abs(q) > .7) { turn = { t: 0, from: base }; const ix = stick.x + (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')), iz = stick.y + (keys.has('KeyS') || keys.has('ArrowDown')) - (keys.has('KeyW') || keys.has('ArrowUp')), h = Math.hypot(ix, iz); if (h > .2) latch = { x: ix / h, z: iz / h, b: base }; } if (turn) { turn.t += dt / 1.5; base = turn.from + (b - turn.from) * smooth(Math.min(1, turn.t)); if (turn.t >= 1) turn = null; } else base = damp(base, b, 7, dt); } else turn = null; }
  const dk = Math.cos(base) + .3 * Math.sin(base) > .1 ? 1 : 0; if (started && dk !== dusk && z !== 'garden') A.setMood(dusk = dk);
  if (z !== lastZone) { lastZone = z; if (started && !seen.has(z + loc.w)) { seen.add(z + loc.w); reveal = z === 'garden' || z === 'vest' ? 0 : 1; } } reveal = Math.max(0, reveal - dt / 3.6);
  const v = Math.hypot(P.vx, P.vz), [vs] = toScr(P.vx, P.vz); idle = v > .8 || ui.busy ? 0 : idle + dt; cs.lead = damp(cs.lead, v > 1 && !ui.busy ? clamp(vs / 7, -1.3, 1.3) * 2.2 : cs.lead * .96, 1.6, dt); const cb = Math.cos(base), sb = Math.sin(base); { const on = started && !c && !o && !ui.busy ? 1 / 4.6 : 0; cs.fx = damp(cs.fx ?? 0, P.vx * on, 4, dt); cs.fz = damp(cs.fz ?? 0, P.vz * on, 4, dt); } // камера догоняет бегущую, чтобы впереди оставалось место
  if (!started) t = { x: asp > 1.2 ? -27 : 0, y: 24, z: 40, yaw: -.3 + Math.sin(tt * .09) * .1, pitch: 4, dist: 118 * Math.max(1, wide * 1.15) };
  else if (c?.from) { if (!c.cut) { c.cut = 1; cam.position.set(...c.at); cs.look = V(...c.t); } cam.position.lerp(V(...c.from), 1 - Math.exp(-.55 * dt)); cs.look.lerp(V(...c.t), 1 - Math.exp(-1.5 * dt)); cam.lookAt(cs.look); post.fin.uniforms.focus.value = 200; return; }
  else if (c) t = { x: c.t[0], y: c.t[1], z: c.t[2], yaw: base + (c.yaw || 0), pitch: c.pitch, dist: c.dist * wide };
  else if (o) { const e = Math.sin(Math.min(1, o.t) * PI); t = { x: P.x * (1 - e * .2), y: P.y + 3.4 + e * 3, z: P.z * (1 - e * .2), yaw: base, pitch: 9 + e * 7, dist: 15 + e * 4 }; k = 7; }
  else if (ui.busy && talkTo) { const [dx] = toScr(talkTo.x - P.x, talkTo.z - P.z); if (ui.speaker) lastSp = ui.speaker; const w = lastSp === ui.self ? .36 : npc[lastSp] ? .64 : .5; t = { x: P.x + (talkTo.x - P.x) * w, y: P.y + 1.1, z: P.z + (talkTo.z - P.z) * w, yaw: base + (z === 'study' ? .04 : dx > 0 ? -.26 : .26), pitch: 7, dist: (8 + Math.abs(dx) * .35) * wide }; k = 1.9; }
  else {
    const q = CAM[z], r = ROOMS[z], e = smooth(reveal), rest = smooth(clamp((idle - 3) / 5, 0, 1)), ld = r || z === 'garden' ? cs.lead * .3 : cs.lead, re = r?.corner || !r ? .4 : 1; t = { x: P.x + ld * cb + cs.fx, y: P.y + q.h + e * 3 * re - rest * .5, z: P.z - ld * sb + cs.fz, yaw: base + q.yaw + (r ? 0 : clamp(vs * -.008, -.1, .1)) + e * .22 * (r ? 1 : 0) + rest * .07, pitch: q.pitch - e * 5 * re - rest * 3, dist: (q.dist + e * 7.5 * re - rest * .6) * wide };
    if (r?.w) { const [lx, lz] = un(r.w, t.x, t.z), h = r.W / 2 - 7.4, p = wat(r.w, clamp(lx, r.c - h, r.c + h), lz); t.x = p.x; t.z = p.z; } if (z === 'vest') t.x = clamp(t.x, -1.5, 1.5);
    if (z === 'hall') { const u = clamp(P.y / 6, 0, 1); t.y -= u * 1.2; t.pitch += u * 3; } else if (P.y > 3 && z !== 'study') { t.pitch += 4; t.dist += 2; } k = turn ? 9 : reveal > 0 ? 2.1 : 3; if (ui.busy) { t.dist *= .85; t.y = P.y + 1.3; }
    if (G.casting && rewNow) { const p = smooth(rewNow.p); t.x = (P.x + rewNow.x) / 2; t.z = (P.z + rewNow.z) / 2; t.yaw += .24 * p; t.pitch -= 2 * p; t.dist *= 1 - .3 * p; k = 2.6; } // отматывая время, камера подходит и заглядывает сбоку
  }
  cs.look = null; const kp = started ? k + 1.6 : .9; for (const q of ['x', 'y', 'z']) cs[q] = damp(cs[q], t[q], q === 'y' ? k : kp, dt); if (o) cs.yaw = t.yaw; else if (!ui.busy && started && !c && (turn || CORNERS[loc.a])) { cs.off = damp(cs.off ?? 0, t.yaw - base, k * .7, dt); cs.yaw = base + cs.off; } else { while (t.yaw - cs.yaw > PI) cs.yaw += PI * 2; while (cs.yaw - t.yaw > PI) cs.yaw -= PI * 2; cs.yaw = damp(cs.yaw, t.yaw, k * .7, dt); cs.off = cs.yaw - base; } cs.pitch = damp(cs.pitch, t.pitch, k * .7, dt); cs.dist = damp(cs.dist, t.dist, k * .7, dt);
  const a = cs.pitch * PI / 180; G.shake = Math.max(0, G.shake - dt * .6); const j = G.shake * .2, bx = Math.sin(tt * .5) * .07, by = Math.sin(tt * .7) * .05;
  cam.position.set(cs.x + Math.sin(cs.yaw) * Math.cos(a) * cs.dist + T.rnd(j, -j) + bx, Math.max(.7, cs.y + Math.sin(a) * cs.dist + T.rnd(j, -j) + by), cs.z + Math.cos(cs.yaw) * Math.cos(a) * cs.dist); cam.lookAt(cs.x, cs.y, cs.z); post.fin.uniforms.focus.value = started ? cam.position.distanceTo(V(P.x, P.y + 1.5, P.z)) : 90;
}
// что видно, что растворяется, какие свечи горят рядом
W.pick = []; let lt = -1, swing = 0, cw = 0, ck = 'SW'; const col = C('#fff'), opp = { S: 'N', N: 'S', E: 'W', W: 'E' }, WK = Object.keys(WINGS), CK = Object.keys(CORNERS), cl = { a: '', z: '' };
const segHit = (ax, az, bx, bz, [x1, z1, x2, z2], r) => { const pd = (px, pz, x, z, X, Z) => { const dx = X - x, dz = Z - z, l = dx * dx + dz * dz, t = l ? clamp(((px - x) * dx + (pz - z) * dz) / l, 0, 1) : 0; return Math.hypot(px - x - dx * t, pz - z - dz * t); }, cr = (x, z, X, Z, p, q) => (X - x) * (q - z) - (Z - z) * (p - x); if (cr(ax, az, bx, bz, x1, z1) * cr(ax, az, bx, bz, x2, z2) < 0 && cr(x1, z1, x2, z2, ax, az) * cr(x1, z1, x2, z2, bx, bz) < 0) return true; return Math.min(pd(ax, az, x1, z1, x2, z2), pd(x1, z1, ax, az, bx, bz), pd(x2, z2, ax, az, bx, bz)) < r; };
function sets(dt, tt) {
  const live = started && !G.cine?.from, { a, z, w } = loc, outside = !live || a === 'garden', court = live && a === 'court', corner = CORNERS[a], cx = cam.position.x, cz = cam.position.z;
  const rl = RL(); W.root.visible = far0.visible = !rl; if (rl) far0.visible = false; else far0.visible = outside || court; for (const k in realms) if (k !== 'clock') realms[k].g.visible = rl === realms[k]; realms.clock.value = tt; barriers[0].visible = barriers[1].visible = G.realm !== 'city';
  const m = rl ? rl.mood : outside ? 0 : clamp(.5 + Math.cos(base) * .5 + Math.sin(base) * .15, 0, 1); G.mood = damp(G.mood ?? 0, m, G.orbit || turn ? 30 : 5, dt); const mm = G.mood; locate(cx, cz, 9, cl);
  // крылья: своё, соседние через углы, со двора — все, кроме того, где камера
  if (turn) swing = .6; else swing -= dt; const near = new Set(); if (w) { near.add(w); for (const k of CK) { const q = CORNERS[k]; if ((q.w === w || q.n === w) && Math.abs(loc.lx) > WINGS[w].L - 26 && (q.w === w) === (loc.lx > 0)) { near.add(k); if (Math.abs(loc.lx) > WINGS[w].L - 9) near.add(q.w).add(q.n); } } } else if (corner) near.add(a).add(corner.w).add(corner.n);
  for (const k of WK) { const g = W.wing[k], beyond = un(k, cx, cz)[1], back = beyond < 33 && Math.abs(un(k, cx, cz)[0]) < WINGS[k].L + 4, sw = swing > 0 && !outside && !corner; g.o.visible = outside ? false : court || sw ? !back || k === w : near.has(k); W.front[k].visible = (court || sw && k !== w) && !back; W.floor[k].visible = g.o.visible || court; W.ghost[k].visible = w === k && !court; W.shafts[k].visible = w === k || corner && (corner.w === k || corner.n === k); } W.vest.visible = w === 'S' && Math.abs(loc.lx) < 20; if (outside) { W.wing.S.o.visible = false; }
  for (const k of CK) { W.corner[k].g.visible = outside || near.has(k) || court || swing > 0; W.shafts[k].visible = a === k || near.has(k); } W.roof.visible = outside || court || swing > 0 && !corner; W.out.visible = outside; W.cross.visible = !outside || true; W.domeOut.visible = outside || court && z !== 'cross' && !G.orbit; W.court.visible = !outside;
  const into = corner ? smooth(clamp(Math.min(loc.phi, PI / 2 - loc.phi) / .32, 0, 1)) : 0; if (corner) ck = a; cw = damp(cw, into, 6, dt); // свет угла
  for (const k of WK) W.shafts[k].material.uniforms.k.value = .085 * (1 - cw) * (G.orbit ? 0 : 1); for (const k of CK) W.shafts[k].material.uniforms.k.value = .1 * (k === ck ? Math.max(.35, cw) : .35);
  for (const f of W.fades) { let hide = false; if (live && !G.cine) { if (f.key) hide = z === f.key || f.key === 'hall' && (z === 'study' || z === 'vest'); else { const s = f.seg; if (Math.abs(s[0] - P.x) < 70 && Math.abs(s[1] - P.z) < 70) hide = segHit(cx, cz, P.x + (cx - P.x) * .06, P.z + (cz - P.z) * .06, s, f.r + (G.orbit && f.cross ? 3 : 0)) || Math.hypot(P.vx, P.vz) > 3 && segHit(cx + P.vx * .35, cz + P.vz * .35, P.x + P.vx * .35, P.z + P.vz * .35, s, .6) || Math.hypot(s[0] - cx, s[1] - cz) < f.r + 2.4; } } const v = damp(f.fade.o, hide ? 0 : 1, hide ? 22 : 7, dt); if (Math.abs(v - f.fade.o) > .001) f.fade.set(v); }
  for (const k in W.room) { const r = W.room[k], q = ROOMS[k]; r.g.visible = q.corner ? true : k === 'study' ? z === 'study' || z === 'hall' || w === 'S' && Math.abs(loc.lx) < 14 : court ? Math.abs(un(q.w, P.x, P.z)[0] - q.c) < 40 : w === q.w ? z === k || Math.abs(q.c - loc.lx) < (k === 'pool' ? 99 : 34) : !!corner && (k === 'pool' || Math.abs(q.c) > 5); }
  const A_ = MOOD[0], B = MOOD[1], mixc = (t, k) => t.copy(A_[k]).lerp(B[k], mm); mixc(sun.color, 'sun'); const si = (A_.si + (B.si - A_.si) * mm); sun.intensity = si * (rl ? [.62, .5][rl.key === 'gate' ? 1 : 0] : outside ? .55 : court ? .62 : 1) * (1 - cw); sun2.intensity = si * .66 * cw; sun2.color.copy(sun.color); mixc(hemi.color, 'sky'); mixc(hemi.groundColor, 'gr'); hemi.intensity = A_.hi + (B.hi - A_.hi) * mm; mixc(scene.fog.color, 'fog'); mixc(charLight.tint.value, 'tint'); mixc(charLight.rim.value, 'rim'); post.fin.uniforms.m.value = mm; post.fin.uniforms.dof.value = outside ? .25 : court ? .6 : 1; skyU.m.value = mm; skyU.t.value = tt; scene.environmentIntensity = .2 - mm * .07;
  const sb = corner ? WINGS[loc.phi < PI / 4 ? corner.w : corner.n].b : base, d = SUN.clone().applyAxisAngle(V(0, 1, 0), sb), fx = live ? P.x : 0, fz = live ? P.z : 70; d.y *= 1 - (G.orbit ? Math.sin(Math.min(1, G.orbit.t) * PI) * .45 : 0); sun.target.position.set(Math.round(fx), 0, Math.round(fz)); sun.position.copy(sun.target.position).addScaledVector(d.normalize(), -62); skyU.sun.value.copy(cw > .5 ? W.cornerSun[ck].dir : d).negate(); dust.material.color.set(mm > .5 ? '#a9b8ff' : '#ffdf9a');
  { const q = W.cornerSun[ck], on = cw > .01; sun2.shadow.autoUpdate = on; sun2.visible = true; sun2.target.position.copy(q.p); sun2.position.copy(q.p).addScaledVector(q.dir, -58); sun.shadow.autoUpdate = cw < .99; }
  const sc = live ? outside || court ? 44 : 34 : 85; if (sun.shadow.camera.right !== sc) { Object.assign(sun.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc }); sun.shadow.camera.updateProjectionMatrix(); }
  for (const b of W.beam) b.material.opacity = b.userData.o * clamp(1.3 - P.y / 9, .2, 1) * (1.25 + Math.sin(tt * .6) * .15 + (G.runHands ? .8 : 0)); W.beam.forEach(b => b.material.color.set(mm > .5 ? '#a8b8ff' : '#ffe3b0')); for (const q of [...W.extraShafts, ...Object.values(W.shafts)]) q.material.uniforms.t.value = tt;
  lt -= dt; if (lt < 0) { lt = .2; const q = V(live ? P.x : 0, live ? P.y + 3 : 3, live ? P.z : 74); W.pick = Z().lamps.slice().sort((a, b) => a.p.distanceToSquared(q) - b.p.distanceToSquared(q)).slice(0, 5); for (const l of pool) if (!W.pick.includes(l.userData.lamp)) l.userData.out = true; }
  charLight.sunD.value.copy(cw > .5 ? W.cornerSun[ck].dir : d); charLight.sunC.value.copy(sun.color).multiplyScalar((z === 'study' || z === 'vest' ? .12 : outside || court ? 1 : ROOMS[z]?.w ? .45 : 1)); charLight.back.value = cw; pool.slice().sort((a, b) => a.position.distanceToSquared(P) - b.position.distanceToSquared(P)).slice(0, 3).forEach((l, i) => { charLight.lp.value[i].copy(l.position); charLight.lc.value[i].copy(l.color).multiplyScalar(Math.min(1.5, l.intensity * .07)); });
  for (const l of pool) { const u = l.userData; if (u.out || !u.lamp) { u.k = damp(u.k, 0, 9, dt); if (u.k < .03) { const f = W.pick.find(q => !pool.some(o => o.userData.lamp === q)); u.lamp = f || null; u.out = false; if (f) { l.position.copy(f.p); l.color.copy(f.c); } } } else u.k = damp(u.k, 1, 4, dt); l.intensity = u.lamp ? u.lamp.i * u.k * .2 * (.94 + Math.sin(tt * 11 + l.id) * .03 + Math.sin(tt * 7.3 + l.id * 2) * .03) : 0; }
}

// ——— интерфейс поверх сцены ———
const pv = V(0, 0, 0), proj = (x, y, z) => { pv.set(x, y, z).project(cam); return [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight, pv.z]; };
let rewNow = null;
// путь по дому: двери между крыльями, углами и двором, дальше порталы и лестница
const DOOR = []; for (const k of WK) DOOR.push({ a: [k, 'court'], ...wat(k, 0, 30) }); for (const k of CK) { const q = CORNERS[k]; DOOR.push({ a: [k, q.w], ...wat(q.w, WINGS[q.w].L, 24) }, { a: [k, q.n], ...wat(q.n, -WINGS[q.n].L, 24) }); } DOOR.push({ a: ['garden', 'S'], x: 0, z: 69 });
const tl2 = { a: '', z: '' };
function route(g) { locate(g[0], g[2], g[1], tl2); const r = ROOMS[loc.z], far = (x, z) => Math.hypot(x - P.x, z - P.z); if (loc.z === 'study' && tl2.z !== 'study') return far(...(p => [p.x, p.z])(wat('S', 0, 3))) > 3 && P.y > 5 && loc.lz < 1.3 ? (p => [p.x, 6, p.z])(wat('S', 0, 2.6)) : g;
  if (tl2.a !== loc.a) { const D = DOOR.map(d => ({ d, c: d.a.includes(loc.a) ? far(d.x, d.z) : 1e9, v: false, f: d })); for (;;) { const u = D.filter(q => !q.v && q.c < 1e9).sort((a, b) => a.c - b.c)[0]; if (!u) break; u.v = true; for (const q of D) if (!q.v && q.d.a.some(k => u.d.a.includes(k))) { const c = u.c + Math.hypot(q.d.x - u.d.x, q.d.z - u.d.z); if (c < q.c) { q.c = c; q.f = u.f; } } } const e = D.filter(q => q.d.a.includes(tl2.a)).sort((a, b) => a.c + Math.hypot(a.d.x - g[0], a.d.z - g[2]) - b.c - Math.hypot(b.d.x - g[0], b.d.z - g[2]))[0]; if (e) g = [e.f.x, 0, e.f.z]; }
  if (loc.w === 'S' && loc.z !== 'study' && tl2.z === 'study' && tl2.a === loc.a) { const s = loc.lx < 0 ? -1 : 1, p = P.y > 5.2 ? [0, -1, 6] : P.y > .2 && loc.lz < 16 && Math.abs(loc.lx) > 6 ? [s * 8.2, 4.4, 6] : loc.z === 'hall' || loc.z === 'nave' && Math.abs(loc.lx) < 11 ? [s * 8.2, 15, 0] : [0, 21, 0], q = wat('S', p[0], p[1]); return [q.x, p[2], q.z]; }
  if (r?.w && loc.z !== 'hall' && loc.z !== 'pool' && tl2.z !== loc.z) { const p = wat(r.w, r.c, 20); return [p.x, 0, p.z]; } const t = ROOMS[tl2.z]; if (t?.w && tl2.a === loc.a && tl2.z !== loc.z && tl2.z !== 'pool') { const p = wat(t.w, t.c, 18.5); if (far(p.x, p.z) > 3) return [p.x, 0, p.z]; } return g; }
function hud(dt, t) {
  near = null; rewNow = null; if (started && !ui.busy && !falling) {
    let bd = 9; for (const i of co.guest() ? co.inter : inter) { if ((i.where ?? null) !== (G.realm ?? null) || i.when && !i.when()) continue; const d = Math.hypot(i.x - P.x, i.z - P.z); if (d < i.r && Math.abs(i.y - P.y) < 2 && d / i.r * (i.pri || 1) < bd) { bd = d / i.r * (i.pri || 1); near = i; } }
    if (G.hourglass) for (const R of Object.values(rewinds)) if (!R.done && R.where === (G.realm ?? null) && (!R.ok || R.ok()) && Math.hypot(R.x - P.x, R.z - P.z) < R.r + .8 && P.y < 1.5) rewNow = R;
  }
  const show = rewNow || (S.lead ? { label: 'Отпустить руку' } : near); const sw = canSwap(); $('swap').hidden = !sw; if (sw) $('swapT').textContent = Math.cos(base) < .3 ? 'На сторону сумерек' : 'На сторону рассвета'; $('prompt').hidden = !show; if (show) { $('pKey').textContent = rewNow ? 'R' : 'E'; $('pKey').hidden = touch; $('pText').textContent = rewNow ? co.guest() ? 'Держать: помочь Ноне' : 'Держать: отмотать' : show.label; const [x, y] = proj(P.x, P.y + 3.5, P.z), w = $('prompt').offsetWidth; $('prompt').style.transform = `translate(${clamp(x - w / 2, 8, innerWidth - w - 8)}px,${Math.max(70, y - 30)}px)`; }
  if (touch) { $('touch').hidden = ui.busy || !started; $('tRew').hidden = !rewNow; $('tAct').style.opacity = near ? 1 : .45; }
  // перемотка
  const hold = rewNow && (keys.has('KeyR') || holdRew); if (hold) me.look?.(rewNow.x - P.x, rewNow.z - P.z); sfx.rewind(!!hold); G.casting = !!hold; co.rewinding = hold ? rewNow.id : null; if (hold) { const R = rewNow; if (Math.hypot(R.x - P.x, R.z - P.z) > .4) me.flip = toScr(R.x - P.x, R.z - P.z)[0] > 0 ? 1 : -1; if (Math.random() < dt * 16) { const a = T.rnd(PI * 2), q = T.rnd(2.8, .8); fx(Math.random() < .35 ? 'sand' : 'spark', R.x + Math.cos(a) * q, T.rnd(3, .2), R.z + Math.sin(a) * q, { s: T.rnd(1.3, .7), l: T.rnd(.9, .5), v: [-Math.cos(a) * 1.4, 1.2, -Math.sin(a) * 1.4], glow: 1.7 }); } }
  { const o = damp(dial.material.opacity, hold ? .95 : 0, 7, dt); dial.material.opacity = o; dial.visible = o > .02; dial.scale.setScalar(4.6 + o * 1.4); if (rewNow) dial.position.set(P.x, P.y + .07, P.z); dial.rotation.y += dt * (1 + o * 4); }
  if (hold && co.guest() && !co.hinted && co.others.nona?.p?.rew !== rewNow.id) { co.hinted = true; ui.toast('Песочные часы у Ноны. Держите одновременно, вместе выйдет быстрее', 4600); }
  if (!co.guest()) for (const R of Object.values(rewinds)) { if (R.done) continue; const p0 = R.p; R.p = clamp(R.p + (hold && R === rewNow ? dt / 2.6 * (1 + co.helpers(R.id) * .6) : -dt / 1.6), 0, 1); if (R.p !== p0) pose(R); if (R.p >= 1) { R.done = true; G.casting = false; sfx.rewind(false); mended(R); holdRew = false; if (!R.where) G.crack(); S.onRewound(R.id); } }
  const rf = $('rewindFx'), o = hold ? .95 : 0; rf.style.opacity = damp(+rf.style.opacity || 0, o, 8, dt); if (+rf.style.opacity > .02) { $('h1').setAttribute('transform', `rotate(${-t * 60})`); $('h2').setAttribute('transform', `rotate(${-t * 400})`); } $('charge').hidden = !rewNow || rewNow.p < .01; if (rewNow) $('charge').firstElementChild.style.width = rewNow.p * 100 + '%';
  // стрелка к цели
  let g = S.target(); if (g && !G.realm) g = route(g);
  $('swap').classList.toggle('hint', loc.z === 'cross' && S.needTurn());
  const ar = $('arrow'); ar.style.opacity = g && !ui.busy && !hold && started ? 1 : 0; if (g) { let [x, y, z] = proj(g[0], g[1] + 3.5, g[2]); if (z > 1) { x = innerWidth - x; y = innerHeight; } const m = 56, cx = clamp(x, m, innerWidth - m), cy = clamp(y, cx < 360 ? 200 : m + 34, innerHeight - m), off = cx !== x || cy !== y; const r = off ? Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90 : 180; ar.style.transform = `translate(${cx}px,${cy + (off ? 0 : Math.sin(t * 4) * 7)}px) rotate(${r}deg)`; }
  if (started) ui.place(room());
}

function mended(R) { sfx.shine(); fx('spark', R.x, 1.4, R.z, { s: 5, l: .4, glow: 2.5 }); for (let i = 0; i < 18; i++) { const a = i * PI / 9; fx('spark', R.x + Math.cos(a) * .6, 1.2, R.z + Math.sin(a) * .6, { s: 1.1, l: .75, v: [Math.cos(a) * 5, .6, Math.sin(a) * 5], glow: 1.8 }); } for (let i = 0; i < 9; i++) fx('feather', R.x + T.rnd(1.4, -1.4), T.rnd(3, 1), R.z + T.rnd(1.4, -1.4), { s: .6, l: T.rnd(2, 1.3), v: [T.rnd(1, -1), T.rnd(1.6, .4), T.rnd(1, -1)], g: .8, loops: 1.5 }); }

// ——— игра вместе ———
const co = createCoop({ G, S, P, W, npc, scene, doves, rewinds, chess, ang, blob, A, loc, fx, emit, proj, toScr, groundAt, pose, paint, mended, freed, takeDove, kronosDown, canSwap, get me() { return me; }, set me(d) { me = d; }, base: () => base, started: () => started, setTalk: t => talkTo = t,
  land() { G.orbit = turn = latch = G.auto = null; locate(); base = wantBase() ?? 0; Object.assign(cs, { x: P.x, y: P.y + 3, z: P.z, yaw: base, dist: 15 }); } });

let nf3 = 0, ratio = Math.min(devicePixelRatio, touch ? 1.25 : 1.5), slow = 0, nf = 0;
function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); post.size(Math.max(2, innerWidth * ratio | 0), Math.max(2, innerHeight * ratio | 0)); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); } addEventListener('resize', resize); resize();
$('ticks').innerHTML = Array.from({ length: 60 }, (_, i) => `<path d="M0-${i % 5 ? 86 : 78}V-92" transform="rotate(${i * 6})"/>`).join('');
let last = performance.now(), cooT = 2;
function update(dt, t) {
  if (started) { locate(); const n = Math.ceil(dt / .017); for (let i = 0; i < n; i++) move(dt / n); locate(); } me.obj.position.set(P.x, P.y, P.z); me.obj.visible = started && !G.hideMe;
  const gy = groundAt(P.x, P.z, P.y)[0]; blob.position.set(P.x, gy + .07, P.z); blob.visible = started && !G.hideMe && !P.water; blob.scale.setScalar(clamp(1 - (P.y - gy) * .05, .4, 1));
  if (!ui.busy) talkTo = null; if (started && !co.guest()) S.tick(dt);
  chessStep(); W.anim.forEach(f => f(t)); camera(dt, t); sets(dt, t); hud(dt, t);
  if (!me.solid) me.obj.rotation.y = cs.yaw; co.update(dt, cs.yaw); nf3 = (nf3 + 1) % 3; let i3 = 0;
  for (const n in npc) { const d = npc[n], far = Math.hypot(d.x - P.x, d.z - P.z), vis = !d.off && d.where === (G.realm ?? null) && !co.human(n) && far < (G.realm ? 70 : 34) && !(n === 'kronos' && d.y > 3 && !['study', 'hall'].includes(loc.z)) && (G.cine || near?.npc === n || Math.hypot(d.x - cam.position.x, d.z - cam.position.z) > (G.realm ? 7.5 : 3)); npcStep(n, d, dt); d.obj.visible = d.blob.visible = vis; d.obj.position.set(d.x, d.y, d.z); d.blob.position.set(d.x, d.y + .06, d.z); d.acc = (d.acc || 0) + dt; if (vis && (far < 16 || (nf3 + ++i3) % 3 === 0)) { d.update(d.acc); d.acc = 0; } const sd = far < (touch ? 9 : 20); if (d.sh !== sd) { d.sh = sd; d.obj.traverse(m => { if (m.isMesh) m.castShadow = d.sh; }); } }
  sky.position.copy(cam.position); for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 250) c.position.x = -250; c.quaternion.copy(cam.quaternion); c.material.color.copy(MOOD[0].fog).lerp(MOOD[1].rim, G.mood).lerp(col, .45 - G.mood * .3); } barriers.forEach(b => b.rotation.z = -t * .012);
  for (let i = 0; i < dustN; i++) { dp[i * 3] += Math.sin(t * .5 + i) * dt * .35; dp[i * 3 + 1] += dt * .18; if (dp[i * 3 + 1] > 11) dp[i * 3 + 1] = 0; } dg.attributes.position.needsUpdate = true; dust.position.set(Math.round(cs.x / 4) * 4, Math.max(0, P.y - 3), Math.round(cs.z / 4) * 4);
  if (S.birds === 1 && !ui.busy && (cooT -= dt) < 0) { cooT = T.rnd(4, 2.5); const d = doves.filter(d => !d.got).map(d => [Math.hypot(d.x - P.x, d.z - P.z, (d.y - P.y) * .7), d]).sort((a, b) => a[0] - b[0])[0]; if (d && d[0] < 24) sfx.coo((1 - d[0] / 24) ** 1.6, clamp(toScr(d[1].x - P.x, d[1].z - P.z)[0] / 12, -1, 1)); }
  fxStep(dt); A.setDuck(ui.busy && ui.open());
  for (const d of doves) { if (!d.got) d.m.visible = !G.realm; d.m.rotation.y = cs.yaw; d.t.offset.x = (d.got ? Math.floor(t * 9) % 2 : Math.sin(t * 1.3 + d.i * 2) > .93 ? 1 : 0) * .5; if (d.got && d.m.visible) { d.fly += dt; d.m.position.y += dt * (2 + d.fly * 4); d.m.position.x += dt * 2.5; if (d.fly > 2.6) d.m.visible = false; } }
  for (const m of marks) { const R = m.userData.R; m.visible = G.hourglass && !R.done && R.where === (G.realm ?? null) && (!R.ok || R.ok()); m.position.set(R.x, 1.4, R.z); m.material.opacity = .4 + Math.sin(t * 3) * .15; }
  W.hands.forEach((h, i) => { if (G.runHands) ang[i] -= dt * [.1, .35, 1.05][i]; h.rotation.y = damp(h.rotation.y, ang[i], 9, dt); });
}
const draw = t => { renderer.info.reset(); post.render(scene, t); };
function frame(now) { const raw = (now - last) / 1000, dt = clamp(raw, 0, .05); last = now; if (!G.pause) { update(dt, now / 1000); draw(now / 1000); if (raw < .5) { nf++; slow += raw; if (nf === 50) { const a = slow / 50; if (a > .026 && ratio > .7) { ratio = Math.max(.7, ratio * .84); if (ratio < 1 && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } resize(); } nf = slow = 0; } } } requestAnimationFrame(frame); }
Object.assign(G, { M, step(sec, rate = 1 / 30, d = false) { for (let i = 0; i < sec / rate; i++) update(rate, (G.tt = (G.tt || 0) + rate)); if (d) draw(G.tt); }, keys, near: () => near, info: renderer.info, room, cam, cs, doves, setBase: b => { base = b; cs.yaw = b; }, look() { locate(); }, base: () => latch ? latch.b : base, scene, renderer, route, go() { started = true; } });
requestAnimationFrame(frame);

const b = $('start'); const tot = progress(); { const t0 = performance.now(); await Promise.race([Promise.all([ready(), spritesReady(), paperReady()]), new Promise(r => setTimeout(r, 25000))]); G.load = [tot, performance.now() - t0]; } b.disabled = false; b.textContent = co.net.role === 'host' ? 'Войти за Нону' : co.guest() ? 'Войти' : 'Начать';
b.onclick = () => { A.start(); started = true; G.t0 = performance.now(); $('title').style.opacity = 0; $('title').style.pointerEvents = 'none'; setTimeout(() => $('title').hidden = true, 900); $('hud').hidden = false; $('touch').hidden = !touch; $('keys').hidden = false; b.blur(); if (co.guest()) { co.spawn(); ui.toast(touch ? 'Нона рядом' : 'Нона рядом. Клавиши 1–4 — это эмоции', 5200); } else S.scenes.intro(); };
co.ready();
