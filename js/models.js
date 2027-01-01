// Модели: мраморные сканы музейных скульптур и готическая мебель. Формат .mdl — сжатые вершины (см. tools/), текстуры — webp.
import * as THREE from '../vendor/three.module.min.js';
const cache = new Map(), tex = new Map(), tl = new THREE.TextureLoader(), jobs = new Set();
const load = (f, srgb) => { const k = f + srgb; if (!tex.has(k)) { const t = tl.load(`assets/models/${f}`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; tex.set(k, t); } return tex.get(k); };
const S = (o) => new THREE.MeshStandardMaterial(o);
export const SKIN = { // камень и металл для сканов: затенение складок запечено в вершины
  marble: S({ color: '#fff6ec', roughness: .5, vertexColors: true }), warm: S({ color: '#f6dfc9', roughness: .55, vertexColors: true }), moon: S({ color: '#d9dcf6', roughness: .45, vertexColors: true }),
  gold: S({ color: '#f3bd62', roughness: .32, metalness: .95, emissive: '#5e3507', emissiveIntensity: .14, vertexColors: true }), bronze: S({ color: '#a9714b', roughness: .42, metalness: .8, emissive: '#2a1408', emissiveIntensity: .5, vertexColors: true })
};
async function fetchModel(n) {
  const b = await (await fetch(`assets/models/${n}.mdl`)).arrayBuffer(), L = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))); let o = 4 + L; const take = (T, c) => { const a = new T(b, o, c); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  const q = take(Uint16Array, h.n * 3), p = new Float32Array(h.n * 3); for (let i = 0; i < p.length; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const nn = take(Int8Array, h.n * 3); for (let i = 0; i < nn.length; i += 3) if (!nn[i] && !nn[i + 1] && !nn[i + 2]) nn[i + 1] = 127; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3, true));
  if (h.uv) { const u = take(Uint16Array, h.n * 2), v = new Float32Array(h.n * 2); for (let i = 0; i < v.length; i++) v[i] = h.uv[i % 2] + u[i] / 65535 * (h.uv[2 + i % 2] - h.uv[i % 2]); g.setAttribute('uv', new THREE.BufferAttribute(v, 2)); }
  else { const a = take(Uint8Array, h.n), c = new Uint8Array(h.n * 3); for (let i = 0; i < h.n; i++) { const k = a[i] / 255; c[i * 3] = 255 * k ** .8; c[i * 3 + 1] = 255 * k; c[i * 3 + 2] = 255 * k ** 1.05; } g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); }
  g.setIndex(new THREE.BufferAttribute(take(h.ix === 2 ? Uint16Array : Uint32Array, h.t * 3), 1)); let mats = null;
  if (h.gr) { mats = h.gr.map(([s, c, m], i) => { g.addGroup(s, c, i); const glass = /glass/.test(m.map || ''), flame = /flame/.test(m.map || ''); if (flame) return new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.9, .8) }); const arm = m.arm && load(m.arm, false), rough = m.arm && /rough/.test(m.arm); return S({ map: m.map ? load(m.map, true) : null, normalMap: m.nor ? load(m.nor, false) : null, roughnessMap: arm || null, metalnessMap: rough ? null : arm || null, aoMap: rough ? null : arm || null, metalness: rough || !arm ? 0 : 1, roughness: 1, side: m.alpha === 'OPAQUE' ? 0 : 2, transparent: glass, opacity: glass ? .35 : 1 }); }); }
  g.computeBoundingSphere(); return { g, mats, h };
}
// издалека — упрощённые копии: во дворе видно десятки статуй сразу
const LOD = new Map(Object.entries({ aion: 24, aphrodite: 16, athena: 22, bust: 14, eagle: 18, font: 20, knight: 20, lion: 18, margaret: 16, penelope: 20, wing: 18 }));
const get = n => { if (!cache.has(n)) { const p = fetchModel(n); cache.set(n, p); jobs.add(p); } return cache.get(n); };
// поставить модель: size — высота в метрах (или { s } — прямой масштаб); o: ry, skin, tint, y
export function put(parent, n, x, y, z, size, o = {}) {
  const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); parent.add(G);
  const p = get(n).then(({ g, mats, h }) => { const k = size.s || size / (h.hi[1] - h.lo[1]); let m = mats ? mats.map(a => { if (!o.tint || a.isMeshBasicMaterial) return a; const c = a.clone(); c.color.set(...[].concat(o.tint)); return c; }) : o.mat || SKIN[o.skin || 'marble']; if (mats && o.mat) m = mats.map(() => o.mat); const mk = g => { const e = new THREE.Mesh(g, m); e.scale.set(k * (o.flip ? -1 : 1), k, k); e.castShadow = o.shadow !== false; e.receiveShadow = true; return e; }, e = mk(g); if (!LOD.has(n)) { G.add(e); return; } return get(n + '_lo').then(q => { const l = new THREE.LOD(); l.addLevel(e, 0); l.addLevel(mk(q.g), LOD.get(n)); G.add(l); }); }).catch(e => console.warn('модель', n, e)); jobs.add(p); return G;
}
// ангел: статуя с лепными крыльями
export function angel(parent, n, x, y, z, h, o = {}) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = o.ry || 0; parent.add(g); put(g, n, 0, 0, 0, h, o); const w = o.w || [.07, .72, -.1, .62]; for (const m of [-1, 1]) { const a = put(g, 'wing', m * w[0] * h, w[1] * h, w[2] * h, { s: w[3] * h * .5 }, { skin: o.wingSkin || o.skin, flip: m < 0 }); a.rotation.y = -m * .25; } return g; }
export const progress = () => jobs.size; export const ready = () => Promise.allSettled([...jobs]);
