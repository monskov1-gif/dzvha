// Бумажные герои: сетка из tools/styles/export.py, кости и походка — здесь. Интерфейс тот же, что у спрайтового Doll.
import * as THREE from '../vendor/three.module.min.js';
import { charLight } from './sprites.js';
const jobs = [], cache = new Map(), tl = new THREE.TextureLoader(), { sin, cos, PI, max, min, abs, exp } = Math;
export const paperReady = () => Promise.all(jobs);
const clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const FACES = ['open', 'half', 'shut', 'left', 'right', 'wide', 'down'];

async function fetchPaper(n) {
  const b = await (await fetch(`assets/paper/${n}.ppr`)).arrayBuffer(), L = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))); let o = 4 + L;
  const take = (T, c) => { const a = new T(b, o, c); o += Math.ceil(a.byteLength / 4) * 4; return a; }, pos = q => { const p = new Float32Array(q.length); for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]); return new THREE.BufferAttribute(p, 3); };
  const g = new THREE.BufferGeometry(), A = (k, a, n, norm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, norm));
  g.setAttribute('position', pos(take(Uint16Array, h.n * 3))); A('normal', take(Int8Array, h.n * 3), 3, true); A('tone', take(Uint8Array, h.n * 4), 4, true); A('ao', take(Uint8Array, h.n), 1, true);
  const j = take(Uint8Array, h.n * 2), w = take(Uint8Array, h.n), J = new Uint8Array(h.n * 4), K = new Uint8Array(h.n * 4); for (let i = 0; i < h.n; i++) { J[i * 4] = j[i * 2]; J[i * 4 + 1] = j[i * 2 + 1]; K[i * 4] = 255 - w[i]; K[i * 4 + 1] = w[i]; } A('skinIndex', J, 4); A('skinWeight', K, 4, true);
  A('uv', take(Uint16Array, h.n * 2), 2, true); g.setIndex(new THREE.BufferAttribute(take(h.ix === 2 ? Uint16Array : Uint32Array, h.t * 3), 1)); g.addGroup(0, h.face[0], 0); g.addGroup(h.face[0], h.face[1], 1);
  let wg = null; if (h.wn) { wg = new THREE.BufferGeometry(); const q = take(Uint16Array, h.wn * 3 * h.wk); for (let k = 0; k < h.wk; k++) wg.setAttribute(k ? 'p' + k : 'position', pos(q.subarray(k * h.wn * 3, (k + 1) * h.wn * 3))); wg.setAttribute('tone', new THREE.BufferAttribute(take(Uint8Array, h.wn * 4), 4, true)); const s = take(Uint8Array, h.wn), S = new Uint8Array(h.wn * 4), V = new Uint8Array(h.wn * 4); for (let i = 0; i < h.wn; i++) { S[i * 4] = s[i]; V[i * 4] = 255; } wg.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); wg.setAttribute('skinWeight', new THREE.BufferAttribute(V, 4, true)); wg.setIndex(new THREE.BufferAttribute(take(Uint16Array, h.wt * 3), 1)); }
  const names = n === 'nona' ? FACES : ['open'], faces = {}; await Promise.all(names.map(async f => { const t = await tl.loadAsync(`assets/paper/${n}_${f}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; faces[f] = t; }));
  return { g, wg, h, faces };
}
const get = n => { if (!cache.has(n)) { const p = fetchPaper(n); cache.set(n, p); jobs.push(p.catch(e => console.warn('герой', n, e))); } return cache.get(n); };

// свет тот же, что у спрайтов: солнце, три ближайшие лампы, кромка; плюс небо сверху и затенение в складках
const LIGHT = `varying vec3 wp;uniform vec3 tint,rim,sunD,sunC,lp[3],lc[3];uniform float back;
vec3 lit(vec3 c,vec3 n,float ao){vec3 v=normalize(cameraPosition-wp);float s=dot(n,-sunD);s=max(0.,s*.72+.28);vec3 l=tint*(.80+.26*n.y)+sunC*s*s*.85;for(int i=0;i<3;i++){vec3 d=lp[i]-wp;float r=length(d);l+=lc[i]*max(0.,dot(n,d/r)*.7+.3)/(1.+r*r*.045);}
l*=mix(vec3(.42,.36,.50),vec3(1.),ao);float e=pow(1.-max(0.,dot(n,v)),3.);return c*l+rim*e*(.10+c*.9)*(.55+.9*back)*ao;}`;
const SKINV = '#include <skinbase_vertex>\nvec3 transformed=q;\n#include <skinning_vertex>\nvec4 w=modelMatrix*vec4(transformed,1.);';
const VS = `attribute vec4 tone;attribute float ao;varying vec4 vc;varying vec3 wp,wn;varying float va;varying vec2 vUv;
#include <skinning_pars_vertex>
void main(){vec3 q=position;vec3 objectNormal=normal;
${SKINV}
#include <skinnormal_vertex>
wn=mat3(modelMatrix)*objectNormal;wp=w.xyz;vc=vec4(pow(tone.rgb,vec3(2.2)),tone.a);va=ao;vUv=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const WV = `attribute vec4 tone;attribute vec3 p1,p2,p3,p4,p5;uniform vec2 open;uniform float hb;varying vec4 vc;varying vec3 wp;
#include <skinning_pars_vertex>
void main(){float u=clamp(abs(skinIndex.x-hb)<.5?open.y:open.x,0.,1.)*5.;vec3 q=u<1.?mix(position,p1,u):u<2.?mix(p1,p2,u-1.):u<3.?mix(p2,p3,u-2.):u<4.?mix(p3,p4,u-3.):mix(p4,p5,u-4.);
${SKINV}
wp=w.xyz;vc=vec4(pow(tone.rgb,vec3(2.2)),1.);gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS = { body: `varying vec4 vc;varying vec3 wn;varying float va;${LIGHT}
void main(){vec3 n=normalize(wn);if(!gl_FrontFacing)n=-n;gl_FragColor=vec4(mix(lit(vc.rgb,n,va),vc.rgb*1.7,vc.a),1.);
#include <colorspace_fragment>
}`,
  face: `varying vec2 vUv;varying vec3 wn;varying float va;uniform sampler2D map;${LIGHT}void main(){vec3 c=texture2D(map,vUv).rgb;gl_FragColor=vec4(lit(c,normalize(wn+vec3(0.,.15,0.)),mix(va,1.,.6)),1.);
#include <colorspace_fragment>
}`,
  wing: `varying vec4 vc;${LIGHT}void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(dot(n,cameraPosition-wp)<0.)n=-n;gl_FragColor=vec4(lit(vc.rgb,n,1.),1.);
#include <colorspace_fragment>
}`, depth: '#include <packing>\nvarying vec4 vc;varying vec3 wp;void main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}' };

const ZERO = { lean: 0, roll: 0, twist: 0, nod: 0, turn: 0, tilt: 0, y: 0, legL: 0, legR: 0, kneeL: 0, kneeR: 0, footL: 0, footR: 0, outL: 0, outR: 0, armL: 0, armR: 0, sideL: 1.14, sideR: 1.14, elbL: .22, elbR: .22, upL: 0, upR: 0, wings: 0, ears: 0, flap: 0, hair: 0, train: 0 };
export class Paper {
  constructor(who, H = 3) {
    this.who = who; this.solid = true; this.t = Math.random() * 8; this.ph = 0; this.i = 0; this.flip = 1; this.back = false; this.mode = 'idle'; this.sq = 0; this.vy = 0; this.held = false; this.head = 0; this.want = null; this.p = { ...ZERO }; this.v = {}; this.blink = 2; this.glance = 4; this.gaze = 'open'; this.speed = 0;
    this.obj = new THREE.Group(); this.mirror = { visible: false }; this.open = { value: new THREE.Vector2() }; this.map = { value: null }; this.k = H / 1.78; this.ready = get(who).then(d => this.build(d)); jobs.push(this.ready);
  }
  build({ g, wg, h, faces }) {
    const B = this.b = {}, L = h.bones.map(([n, p, a]) => { const b = new THREE.Bone(); b.name = n; B[n] = b; const q = p < 0 ? [0, 0, 0] : h.bones[p][2]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); b.userData.y = b.position.y; if (p >= 0) B[h.bones[p][0]].add(b); return b; }); this.faces = faces; this.map.value = faces.open; this.ears = !!h.wn;
    const mat = (fs, vs, u = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...charLight, ...u }, side: 2 });
    const root = this.root = new THREE.Group(); root.scale.setScalar(this.k); root.add(L[0]); this.obj.add(root); root.updateMatrixWorld(true); const inv = h.bones.map(b => new THREE.Matrix4().makeTranslation(-b[2][0], -b[2][1], -b[2][2])), sk = new THREE.Skeleton(L, inv);
    const add = (geo, m) => { const e = new THREE.SkinnedMesh(geo, m); e.bind(sk, new THREE.Matrix4()); e.frustumCulled = false; e.castShadow = true; root.add(e); return e; };
    const body = this.mesh = add(g, [mat(FS.body, VS), mat(FS.face, VS, { map: this.map })]); body.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: 2 });
    if (wg) { const u = { open: this.open, hb: { value: h.bones.findIndex(b => b[0] === 'head') } }, w = add(wg, mat(FS.wing, WV, u)); w.customDepthMaterial = new THREE.ShaderMaterial({ vertexShader: WV, fragmentShader: FS.depth, uniforms: u, side: 2 }); }
    this.obj.rotation.y = this.head;
  }
  look(dx, dz) { if (Math.hypot(dx, dz) > .05) this.want = Math.atan2(dx, dz); } // куда повернуться, в координатах мира
  update(dt, speed = 1) {
    if (!this.b) return; const m = this.mode, B = this.b, k = this.k; this.t += dt; const t = this.t, moving = m === 'walk' || m === 'run', run = m === 'run';
    if (this.want !== null) { let d = (this.want - this.head) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; const s = d * (1 - exp(-11 * dt)); this.head += s; this.lag = mix(this.lag || 0, clamp(s / max(dt, .001) * .05, -.5, .5), 1 - exp(-8 * dt)); } this.obj.rotation.y = this.head;
    const v = this.pace ?? (moving ? 6.4 * speed : 0); this.speed = mix(this.speed, v, 1 - exp(-7 * dt)); if (moving) this.ph = (this.ph + dt * v / (run ? 5.1 : 3.5)) % 1; this.sq *= exp(-7 * dt);
    const a = this.ph * 2 * PI, T = { ...ZERO }, br = sin(t * 1.9);
    if (moving) { // шаг: бедро по синусу, колено сгибается на выносе ноги
      const A = run ? .86 : .56, K = run ? 1.35 : .85; for (const [s, f] of [['L', a], ['R', a + PI]]) { const c = cos(f); T['leg' + s] = -A * sin(f) - (run ? .16 : .04); T['knee' + s] = .10 + K * max(0, c) ** 1.2 + (run ? .18 : .05) * max(0, -c); T['foot' + s] = clamp(-.28 * sin(f) + (c > 0 ? .30 : 0), -.5, .5); T['arm' + s] = (run ? .85 : .50) * sin(f); T['elb' + s] = run ? 1.25 : .42; T['side' + s] = run ? 1.06 : 1.12; T['out' + s] = .02; }
      T.lean = run ? .20 : .06; T.twist = (run ? .17 : .10) * sin(a); T.roll = .035 * cos(a); T.nod = run ? -.12 : -.03; T.y = run ? .055 * abs(cos(a)) : 0; T.hair = (run ? .52 : .20) + .07 * sin(a * 2); T.train = (run ? .46 : .17) + .08 * sin(a * 2 + 1); T.ears = (run ? .16 : .04) + .03 * sin(a * 2); T.wings = run ? .07 : 0;
    } else if (m === 'glide') {
      const up = clamp(this.vy / 7, -1, 1); if (this.held) { Object.assign(T, { lean: .42, nod: -.34, legL: .22, legR: .10, kneeL: .30, kneeR: .55, footL: .5, footR: .5, sideL: .30, sideR: .30, armL: .35, armR: .35, elbL: .25, elbR: .25, wings: 1, ears: .85, hair: .75, train: .62, flap: .10 * sin(t * 3.1), roll: .05 * sin(t * 1.3) }); }
      else { const r = up > 0; Object.assign(T, { lean: r ? .10 : -.04, nod: r ? -.16 : .10, legL: r ? -.75 : -.30, kneeL: r ? 1.15 : .55, legR: r ? .22 : .12, kneeR: r ? .45 : .35, footL: .35, footR: .45, sideL: r ? .75 : .35, sideR: r ? .75 : .35, armL: r ? .3 : 0, armR: r ? -.4 : 0, elbL: .5, elbR: .5, wings: r ? .62 + .25 * up : .78, ears: r ? .3 : .7, flap: r ? -.35 * up : .22, hair: r ? .04 : .55, train: r ? .05 : .45 }); }
    } else {
      const w = sin(t * .55); Object.assign(T, { lean: .008 * br, roll: .022 * w, tilt: .035 * sin(t * .43), nod: .03 + .015 * br, sideL: 1.14 + .02 * br, sideR: 1.14 + .02 * br, armL: -.05 + .02 * sin(t * .8), armR: -.05 + .02 * sin(t * .7 + 1), elbL: .32, elbR: .32, legL: .02 * w, legR: -.02 * w, outL: .03, outR: .03, hair: .03 * sin(t * 1.1), train: .025 * sin(t * .9), ears: .03 + .03 * sin(t * .7), wings: .012 + .012 * br, turn: this.gaze === 'left' ? .26 : this.gaze === 'right' ? -.26 : 0 });
      if (m === 'talk') { const g1 = max(0, sin(t * 1.35)), g2 = max(0, sin(t * 1.35 + 2.4)); Object.assign(T, { nod: .03 + .05 * sin(t * 3.1), tilt: .07 * sin(t * 1.1), armR: -.20 - .38 * g1, elbR: .6 + .95 * g1, upR: .55 * g1, armL: -.12 - .25 * g2, elbL: .5 + .8 * g2, upL: .45 * g2, ears: .10 + .10 * g1 }); }
      if (m === 'cast') Object.assign(T, { lean: -.05, nod: -.10, armL: -1.25 + .07 * sin(t * 4), armR: -1.25 + .07 * sin(t * 4 + 1), elbL: .35, elbR: .35, sideL: 1.0, sideR: 1.0, wings: .72 + .05 * sin(t * 3), ears: .8, flap: .07 * sin(t * 3), hair: .30 + .08 * sin(t * 5), train: .22 + .05 * sin(t * 4) });
    }
    const sq = max(0, this.sq); if (sq > .01) { for (const s of 'LR') { T['leg' + s] -= .50 * sq; T['knee' + s] += .95 * sq; T['foot' + s] -= .45 * sq; } T.lean += .14 * sq; T.hair -= .1 * sq; }
    const p = this.p; for (const q in T) { const r = q === 'wings' ? (T[q] > p[q] ? 13 : 5.5) : q === 'hair' || q === 'train' ? 6 : q === 'ears' ? 9 : moving && q !== 'lean' ? 24 : 12; p[q] = mix(p[q], T[q], 1 - exp(-r * dt)); }
    const L = this.lag || 0; B.hips.rotation.set(p.lean * .55, p.twist * -.5, p.roll); B.chest.rotation.set(p.lean * .45, p.twist * 1.5, -p.roll * 1.6 - L * .12); B.head.rotation.set(p.nod - p.lean * .35, p.turn - p.twist + L * .5, p.tilt + p.roll * .6);
    for (const [s, e] of [['L', -1], ['R', 1]]) { B['leg' + s].rotation.set(p['leg' + s] - p.lean * .55, 0, e * p['out' + s]); B['shin' + s].rotation.x = p['knee' + s]; B['foot' + s].rotation.x = p['foot' + s]; B['arm' + s].rotation.set(p['arm' + s], 0, -e * p['side' + s]); B['fore' + s].rotation.set(0, -e * p['elb' + s], e * p['up' + s]); B['hand' + s].rotation.set(0, -e * .12, 0); B['wing' + s].rotation.set(0, e * p.flap * .55, e * p.flap); B['lock' + s].rotation.set(p.hair * .22, 0, -L * .25 + e * .01); B['lock2' + s].rotation.set(p.hair * .34, 0, -L * .3); }
    // стопа опорной ноги на земле: таз опускается ровно настолько, насколько согнуты ноги
    const len = s => .24 * cos(p['leg' + s]) + .36 * cos(p['leg' + s] + p['knee' + s]), low = max(len('L'), len('R')) - .60; B.hips.position.y = B.hips.userData.y + (m === 'glide' ? 0 : low) + p.y + (m === 'idle' || m === 'talk' ? .002 * br : 0);
    const h = p.hair, w = sin(t * 1.6) * .03; B.back.rotation.set(h * .48, 0, -L * .5 + w * .4); B.back2.rotation.set(h * .75 + w, 0, -L * .6); B.tail.rotation.set(h * .42, 0, -L * .6 + w); B.tail2.rotation.set(h * .60 - w, 0, -L * .8 + w); B.tail3.rotation.set(h * .7 + w * 1.5, 0, -L * .9); B.train.rotation.set(p.train * .55, 0, -L * .2); B.train2.rotation.set(p.train * .8 + w * .6, 0, -L * .3); B.stars.rotation.y = t * (m === 'cast' ? 2.2 : .22); B.halo.position.y = B.halo.userData.y + .008 * sin(t * 1.4);
    this.open.value.set(clamp(p.wings, 0, 1), clamp(p.ears, 0, 1)); this.root.scale.set(k * (1 + this.sq * .04), k * (1 - this.sq * .05), k * (1 + this.sq * .04));
    this.i = moving ? (Math.floor(this.ph * 8) + 1) % 8 : -1;
    // взгляд и моргание
    if ((this.blink -= dt) < -.17) this.blink = Math.random() < .2 ? .12 : 2 + Math.random() * 3.5; if ((this.glance -= dt) < 0) { this.gaze = m === 'idle' && Math.random() < .55 ? Math.random() < .5 ? 'left' : 'right' : 'open'; this.glance = this.gaze === 'open' ? 2.5 + Math.random() * 4 : 1.3 + Math.random(); } if (m !== 'idle') this.gaze = 'open';
    const e = -this.blink, F = this.faces, f = e > 0 ? e < .045 || e > .125 ? 'half' : 'shut' : this.mood || (m === 'glide' && !this.held && this.vy > 1 ? 'wide' : this.gaze); this.map.value = F[f] || F.open;
  }
}
