// Материалы и сборщик геометрии: копит примитивы и сливает их по материалам.
import * as THREE from '../vendor/three.module.min.js';
import * as T from './textures.js';
const M4 = THREE.Matrix4, V2 = THREE.Vector2;
export const M = {};
export function initMaterials() {
  const tl = new THREE.TextureLoader(), load = (n, srgb) => { const t = tl.load(`assets/tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o }), sc = (m, s) => { m.userData.s = s; return m; };
  // материалы из Material Maker (исходные графы — в art/materials): цвет, нормали, ORM
  const mm = (n, scale, k = 1, o = {}) => { const m = load(n + '_m'); return sc(S('#ffffff', { map: load(n + '_d', 1), normalMap: load(n + '_n'), normalScale: new V2(k, k), roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1, ...o }), scale); };
  const fo = k => S('#ffffff', { map: T.leafTex(k), alphaTest: .42, side: 2, roughness: .85 });
  const sd = load('stone_d', 1), sn = load('stone_n'), glow = (map, k) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), side: 2 });
  Object.assign(M, {
    stone: mm('wall', 4, .6, { color: '#fff8f2' }), rough: sc(S('#fffaf6', { map: sd, normalMap: sn, normalScale: new V2(.9, .9) }), 5), panel: mm('tracery', 1, 1.1), stone2: sc(S('#d9cfe6', { map: sd, normalMap: sn }), 5), ivory: S('#fdf4ee', { roughness: .62 }), ivory2: S('#ddd0dc', { roughness: .7 }),
    check: mm('floor', 6, .6), damask: mm('damask_rose', 2.6, .7, { side: 2 }), damaskN: mm('damask_sky', 2.6, .7, { side: 2 }), cloth: mm('damask_rose', 1.1, .8, { side: 2 }), clothN: mm('damask_sky', 1.1, .8, { side: 2 }), parquet: sc(S('#f2dccb', { map: load('parquet_d', 1), normalMap: load('parquet_n'), roughness: .45 }), 4),
    shadowed: S('#665a90', { roughness: .9 }), gold: mm('gold', 1.3, .5, { color: '#ffd08a', emissive: '#8a5a1c', emissiveIntensity: .16 }), dark: S('#4a2f3c'), wood: sc(S('#a9705a', { map: load('parquet_d', 1), normalMap: load('parquet_n'), roughness: .5 }), 7), ink: S('#3a3050'), slate: S('#5f8fa3', { roughness: .55 }), copper: S('#7cc2b6', { roughness: .5 }),
    rust: S('#a8503c'), wine: S('#7e2f45'), rose: S('#f0b5b0'), blue: S('#6f8fd0'), night: S('#3b3f86'), cream: S('#f5e2c6'), leaf: S('#7fa86e'), leaf2: S('#5b8a6e'), grass: sc(S('#f6ffe9', { map: T.grassTex(), roughness: 1 }), 9), fol: fo('leaf'), folC: fo('cypress'), folR: fo('rose'), folV: fo('vine'), rock: S('#b7a9c9'), white: S('#ffffff', { roughness: .5 }),
    books: new THREE.MeshStandardMaterial({ map: T.bookTex(), roughness: .8 }), flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, .8) }), moonlamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.7, 3) }),
    gdawn: glow(T.glassTex('dawn'), 1), gdusk: glow(T.glassTex('dusk'), .95), rdawn: glow(T.roseTex('dawn'), 1.3), rdusk: glow(T.roseTex('dusk'), 1.25),
    vdawn: sc(S('#ffffff', { map: T.vaultTex('dawn'), side: 2 }), 8), vdusk: sc(S('#ffffff', { map: T.vaultTex('dusk'), side: 2 }), 8), water: S('#78bccd', { map: T.waterTex(), transparent: true, opacity: .68, roughness: .06, metalness: .1 }),
    carpet: S('#ffffff', { map: T.carpetTex('#8e3546', '#f0c98c'), roughness: .95 }), carpetN: S('#ffffff', { map: T.carpetTex('#35367e', '#d9c7f0'), roughness: .95 })
  });
  // где две плоскости совпали, побеждает всегда одна и та же: иначе на стыках мерцает
  const order = ['shadowed', 'rough', 'stone2', 'grass', 'stone', 'slate', 'parquet', 'check', 'ivory2', 'vdusk', 'vdawn', 'dark', 'ivory', 'panel', 'wood', 'ink', 'damask', 'damaskN', 'cloth', 'clothN', 'carpet', 'carpetN', 'white', 'cream', 'gold', 'flame', 'moonlamp']; order.forEach((n, i) => Object.assign(M[n], { polygonOffset: true, polygonOffsetFactor: -.08 * i, polygonOffsetUnits: -3 * i }));
}
// стрельчатая арка: точки справа налево, w — ширина, sp — высота пят, h — стрела
export function archPts(w, sp, h, n = 10) { const a = w / 2; h = Math.max(h, a * 1.02); const k = (h * h - a * a) / (2 * a), r = a + k, A = Math.atan2(h, k), P = []; for (let i = 0; i <= n; i++) { const t = A * i / n; P.push([-k + Math.cos(t) * r, sp + Math.sin(t) * r]); } return [...P, ...P.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; }
export const archOutline = (w, y0, sp, h, cx = 0, n) => [[w / 2, y0], ...archPts(w, sp, h, n), [-w / 2, y0]].map(([x, y]) => new V2(x + cx, y));

export class Kit {
  constructor(parent, map = m => m) { this.g = new THREE.Group(); parent?.add(this.g); this.b = new Map(); this.map = map; }
  geo(geom, mat, mx = new M4()) {
    mat = this.map(mat); let g = geom.index ? geom.toNonIndexed() : geom.clone(); g.applyMatrix4(mx); const s = mat.userData.s;
    if (s) { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i), [u, v] = ny > nx && ny > nz ? [x, -z] : nx > nz ? [z, y] : [x, y]; a[i * 2] = u / s; a[i * 2 + 1] = v / s; } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
    if (!this.b.has(mat)) this.b.set(mat, []); this.b.get(mat).push(g); return this;
  }
  at(x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { return new M4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s)); }
  box(x, y, z, w, h, d, mat, r = [0, 0, 0]) { return this.geo(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), mat, this.at(x, y, z, ...r)); }
  cyl(x, y, z, r1, r2, h, mat, seg = 14, r = [0, 0, 0]) { return this.geo(new THREE.CylinderGeometry(r2, r1, h, seg).translate(0, h / 2, 0), mat, this.at(x, y, z, ...r)); }
  ball(x, y, z, r, mat, sy = 1, seg = 12) { return this.geo(new THREE.SphereGeometry(r, seg, seg * .7 | 0).scale(1, sy, 1), mat, this.at(x, y, z)); }
  torus(x, y, z, R, r, mat, rot = [0, 0, 0], seg = 32) { return this.geo(new THREE.TorusGeometry(R, r, 6, seg), mat, this.at(x, y, z, ...rot)); }
  lathe(x, y, z, pts, mat, seg = 14) { let g = new THREE.LatheGeometry(pts.map(p => new V2(...p)), seg); if (seg <= 10) { g = g.toNonIndexed(); g.computeVertexNormals(); } return this.geo(g, mat, this.at(x, y, z)); }
  tube(pts, r, mat, seg = 20, mx) { return this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6), mat, mx); }
  slab(pts, holes, z, d, mat, mx) { const s = new THREE.Shape(pts.map(p => p.x !== undefined ? p : new V2(...p))); s.holes = holes.map(h => new THREE.Path(h)); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, z); return this.geo(g, mat, mx); }
  ring(w, y0, sp, h, t, z, d, mat, cx = 0, mx) { return this.slab([...archOutline(w + t * 2, y0, sp, h + t * 1.5, cx), ...archOutline(w, y0, sp, h, cx).reverse()], [], z, d, mat, mx); } // обвод арки
  pane(w, y0, sp, h, z, mat, cx = 0, mx) { const g = new THREE.ShapeGeometry(new THREE.Shape(archOutline(w, y0, sp, h, cx, 12))), p = g.attributes.position, u = g.attributes.uv, H = sp + h - y0; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - cx) / w + .5, 1 - (sp + h - p.getY(i)) / (w * 4)); g.translate(0, 0, z); return this.geo(g, mat, mx); } // стекло
  quad(x, y, z, w, h, mat, r = [0, 0, 0]) { return this.geo(new THREE.PlaneGeometry(w, h), mat, this.at(x, y, z, ...r)); }
  disc(x, y, z, r, mat, rot = [0, 0, 0]) { return this.geo(new THREE.CircleGeometry(r, 48), mat, this.at(x, y, z, ...rot)); }
  done(shadow = true) {
    for (const [mat, list] of this.b) { const n = list.reduce((a, g) => a + g.attributes.position.count, 0), G = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * s; } G.setAttribute(k, new THREE.BufferAttribute(a, s)); }
      const m = new THREE.Mesh(G, mat); m.castShadow = shadow && mat.isMeshStandardMaterial && !mat.transparent; m.receiveShadow = !mat.alphaTest; this.g.add(m); } this.b.clear(); return this.g;
  }
}
// листва из карточек: f(i) → [x, y, z, nx, ny, nz, размер]; нормали смотрят наружу, поэтому крона освещается как объём
export function foliage(K, n, f, mat) { const p = [], q = [], u = [], N = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), R = new THREE.Vector3(); for (let i = 0; i < n; i++) { const [x, y, z, nx, ny, nz, s] = f(i); N.set(nx, ny, nz).normalize(); R.set(T.rnd(1, -1), T.rnd(1, -1), T.rnd(1, -1)).multiplyScalar(.75).add(N).normalize(); A.set(0, 1, 0).addScaledVector(R, -R.y); if (A.lengthSq() < .01) A.set(1, 0, 0); A.normalize(); B.crossVectors(A, R); const c = T.rnd(.5, -.5), e = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const g = a * Math.cos(c) - b * Math.sin(c), h = a * Math.sin(c) + b * Math.cos(c); return [x + (B.x * g + A.x * h) * s, y + (B.y * g + A.y * h) * s, z + (B.z * g + A.z * h) * s, (a + 1) / 2, (b + 1) / 2]; }); for (const k of [0, 1, 2, 0, 2, 3]) { p.push(...e[k].slice(0, 3)); u.push(e[k][3], e[k][4]); q.push(N.x, N.y * .7 + .3, N.z); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return K.geo(g, mat); }
export const bush = (K, x, y, z, r, mat = M.fol, n = 22, sy = .8) => foliage(K, n, i => { const a = i * 2.4, v = 1 - (i + .5) / n * 1.25, h = Math.sqrt(Math.max(0, 1 - v * v)), k = r * T.rnd(1, .72); return [x + Math.cos(a) * h * k, y + v * k * sy, z + Math.sin(a) * h * k, Math.cos(a) * h, v + .25, Math.sin(a) * h, r * T.rnd(.62, .42)]; }, mat);
export const cypress = (K, x, y, z, h, r) => foliage(K, 130, i => { const t = (i + .5) / 130, a = i * 2.4, q = r * Math.sin(Math.min(1, (1 - t) * 1.5 + .04) * Math.PI / 2) * (t < .08 ? .7 : 1) * T.rnd(1, .8); return [x + Math.cos(a) * q, y + t * h, z + Math.sin(a) * q, Math.cos(a), .35, Math.sin(a), .34 + (1 - t) * .34]; }, M.folC);
export const vine = (K, x, y, z, len, nx = 0, nz = 1, mat = M.folV) => foliage(K, Math.ceil(len * 2.4), i => [x + T.rnd(.18, -.18), y - i / 2.4, z + T.rnd(.18, -.18), nx, .2, nz, .42 * (1 - i / (len * 2.4) * .45)], mat);
// набор, который может растворяться, когда заслоняет героиню
export function fadeKit(parent) { const m = new Map(), k = new Kit(parent, a => { if (!m.has(a)) { const c = a.clone(); c.transparent = false; m.set(a, c); } return m.get(a); }); k.fade = { o: 1, set(v) { this.o = v; for (const c of m.values()) { c.transparent = v < .99; c.opacity = v; c.depthWrite = v > .6; } k.g.visible = v > .02; } }; return k; }
