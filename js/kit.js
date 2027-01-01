// Материалы и сборщик геометрии: копит примитивы и сливает их по материалам.
import * as THREE from '../vendor/three.module.min.js';
import * as T from './textures.js';
const M4 = THREE.Matrix4, V2 = THREE.Vector2;
export const M = {};
export function initMaterials() {
  const tl = new THREE.TextureLoader(), load = (n, srgb) => { const t = tl.load(`assets/tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o }), sc = (m, s) => { m.userData.s = s; return m; };
  const sd = load('stone_d', 1), sn = load('stone_n'), glow = (map, k) => new THREE.MeshBasicMaterial({ map, color: new THREE.Color(k, k, k), side: 2 });
  Object.assign(M, {
    stone: sc(S('#fffaf6', { map: sd, normalMap: sn, normalScale: new V2(.9, .9) }), 5), stone2: sc(S('#d9cfe6', { map: sd, normalMap: sn }), 5), ivory: S('#fdf4ee', { roughness: .62 }), ivory2: S('#ddd0dc', { roughness: .7 }),
    check: sc(S('#ffffff', { map: T.checkTex(), roughness: .28 }), 8), parquet: sc(S('#f2dccb', { map: load('parquet_d', 1), normalMap: load('parquet_n'), roughness: .45 }), 4),
    shadowed: S('#7d6f9c', { roughness: .9 }), gold: S('#f0b955', { metalness: .9, roughness: .3, emissive: '#6b3d08', emissiveIntensity: .35 }), dark: S('#4a2f3c'), wood: S('#8a5a44', { roughness: .6 }), ink: S('#3a3050'), slate: S('#5f8fa3', { roughness: .55 }), copper: S('#7cc2b6', { roughness: .5 }),
    rust: S('#a8503c'), wine: S('#7e2f45'), rose: S('#f0b5b0'), blue: S('#6f8fd0'), night: S('#3b3f86'), cream: S('#f5e2c6'), leaf: S('#7fa86e'), leaf2: S('#5b8a6e'), grass: S('#a9cf8d'), rock: S('#b7a9c9'), white: S('#ffffff', { roughness: .5 }),
    books: new THREE.MeshStandardMaterial({ map: T.bookTex(), roughness: .8 }), flame: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, .8) }), moonlamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.7, 3) }),
    gdawn: glow(T.glassTex('dawn'), 1.25), gdusk: glow(T.glassTex('dusk'), 1.15), rdawn: glow(T.roseTex('dawn'), 1.3), rdusk: glow(T.roseTex('dusk'), 1.25),
    vdawn: sc(S('#ffffff', { map: T.vaultTex('dawn'), side: 2 }), 8), vdusk: sc(S('#ffffff', { map: T.vaultTex('dusk'), side: 2 }), 8), water: S('#8fdcea', { map: T.waterTex(), transparent: true, opacity: .78, roughness: .12, metalness: .1 }),
    carpet: S('#ffffff', { map: T.carpetTex('#8e3546', '#f0c98c'), roughness: .95 }), carpetN: S('#ffffff', { map: T.carpetTex('#35367e', '#d9c7f0'), roughness: .95 })
  });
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
  pane(w, y0, sp, h, z, mat, cx = 0, mx) { const g = new THREE.ShapeGeometry(new THREE.Shape(archOutline(w, y0, sp, h, cx, 12))), p = g.attributes.position, u = g.attributes.uv, H = sp + h - y0; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - cx) / w + .5, (p.getY(i) - y0) / H); g.translate(0, 0, z); return this.geo(g, mat, mx); } // стекло
  quad(x, y, z, w, h, mat, r = [0, 0, 0]) { return this.geo(new THREE.PlaneGeometry(w, h), mat, this.at(x, y, z, ...r)); }
  disc(x, y, z, r, mat, rot = [0, 0, 0]) { return this.geo(new THREE.CircleGeometry(r, 48), mat, this.at(x, y, z, ...rot)); }
  done(shadow = true) {
    for (const [mat, list] of this.b) { const n = list.reduce((a, g) => a + g.attributes.position.count, 0), G = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * s; } G.setAttribute(k, new THREE.BufferAttribute(a, s)); }
      const m = new THREE.Mesh(G, mat); m.castShadow = shadow && mat.isMeshStandardMaterial && !mat.transparent; m.receiveShadow = true; this.g.add(m); } this.b.clear(); return this.g;
  }
}
// набор, который может растворяться, когда заслоняет героиню
export function fadeKit(parent) { const m = new Map(), k = new Kit(parent, a => { if (!m.has(a)) { const c = a.clone(); c.transparent = false; m.set(a, c); } return m.get(a); }); k.fade = { o: 1, set(v) { this.o = v; for (const c of m.values()) { c.transparent = v < .99; c.opacity = v; c.depthWrite = v > .6; } k.g.visible = v > .02; } }; return k; }
