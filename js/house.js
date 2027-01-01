// Дом Кроноса. Планировка — упрощённый план пользователя: парадный холл (22), ротонда на месте двора (05),
// гостиная с камином (23), бильярдная (24), столовая (26), бассейн с малой чашей (55–57), второй этаж — кабинет (60) и спальня.
// Ось X — на восток, Z — на зрителя (юг). 1 единица ≈ 1 метр.
import * as THREE from '../vendor/three.module.min.js';
import * as T from './textures.js';

export const H = 4.2;
const V3 = THREE.Vector3, M4 = THREE.Matrix4;

export const M = {};
export function initMaterials() {
  const L = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
  const tx = (t, scale) => { const m = L('#ffffff', { map: t }); m.userData.s = scale; return m; };
  Object.assign(M, {
    wall: tx(T.wallTex(), H), pave: tx(T.paveTex(), 4), stone: tx(T.paveTex('#eef1f8', ['#e0e7f6', '#f3ecea', '#eef0e4']), 5), parquet: tx(T.parquetTex(), 4), marble: tx(T.marbleTex(), 6),
    paper: L('#fdfbf8'), shade: L('#e7e3ee'), gold: L('#e3b65c', { emissive: '#5a3a08', emissiveIntensity: .35 }), ink: L('#4b4360'), wood: L('#d8b99a'), dark: L('#7a5546'),
    rust: L('#b0664d'), rose: L('#edc4ba'), sky: L('#b5d8ee'), blue: L('#8fb0da'), lilac: L('#cfc6e6'), leaf: L('#9cc08a'), leaf2: L('#7fae83'), copper: L('#8fcac0'), cream: L('#f3e4cc'),
    white: L('#ffffff', { emissive: '#ffffff', emissiveIntensity: .12 }), fire: new THREE.MeshBasicMaterial({ color: '#ffb765' }), rock: L('#d9d3e4'), rock2: L('#bdb6d0'), grass: L('#bcd9a4'),
    win: new THREE.MeshBasicMaterial({ map: T.windowTex() }), line: new THREE.LineBasicMaterial({ color: '#5d5573', transparent: true, opacity: .8 }),
    water: new THREE.MeshBasicMaterial({ map: T.waterTex(), transparent: true, opacity: .8 })
  });
  M.win.side = THREE.DoubleSide;
}

// --- сборщик геометрии: копит примитивы и сливает по материалам, плюс чернильные рёбра ---
export class Kit {
  constructor(parent) { this.g = new THREE.Group(); parent?.add(this.g); this.b = new Map(); this.e = []; }
  geo(geom, mat, mx = new M4(), { edges = true, world = false, uv = true, ang = 32 } = {}) {
    if (edges) { const e = new THREE.EdgesGeometry(geom, ang).applyMatrix4(mx).attributes.position.array; for (const v of e) this.e.push(v); }
    let g = geom.index ? geom.toNonIndexed() : geom.clone(); if (world) g.applyMatrix4(mx);
    if (uv && mat.userData.s) {
      const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 2), s = mat.userData.s;
      for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i); const [u, v] = ny > nx && ny > nz ? [x, -z] : nx > nz ? [z, y] : [x, y]; a[i * 2] = u / s; a[i * 2 + 1] = v / s; }
      g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
    }
    if (!world) g.applyMatrix4(mx);
    let q = this.b.get(mat); if (!q) this.b.set(mat, q = []); q.push(g); return this;
  }
  box(x, y, z, w, h, d, mat, { ry = 0, rx = 0, rz = 0, ...o } = {}) { // (x,y,z) — центр основания
    const g = new THREE.BoxGeometry(w, h, d); g.translate(0, h / 2, 0);
    const mx = new M4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    return this.geo(g, mat, mx, { world: !ry && !rx && !rz, ...o });
  }
  cyl(x, y, z, r1, r2, h, mat, { seg = 20, ...o } = {}) { const g = new THREE.CylinderGeometry(r2, r1, h, seg); g.translate(0, h / 2, 0); return this.geo(g, mat, new M4().setPosition(x, y, z), o); }
  ball(x, y, z, r, mat, { sy = 1, seg = 16, ...o } = {}) { const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg * .6 | 0)); g.scale(1, sy, 1); return this.geo(g, mat, new M4().setPosition(x, y, z), { edges: false, ...o }); }
  lathe(x, y, z, pts, mat, seg = 12) { return this.geo(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), mat, new M4().setPosition(x, y, z), { ang: 50 }); }
  shape(pts, y, h, mat, o = {}) { // многоугольник в плане
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))); (o.holes || []).forEach(hh => s.holes.push(new THREE.Path(hh.map(p => new THREE.Vector2(p[0], -p[1])))));
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    return this.geo(g, mat, new M4().setPosition(0, y, 0), { world: true, ...o });
  }
  done(shadow = true) {
    for (const [mat, list] of this.b) {
      const n = list.reduce((a, g) => a + g.attributes.position.count, 0), G = new THREE.BufferGeometry();
      for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * s; } G.setAttribute(k, new THREE.BufferAttribute(a, s)); }
      const m = new THREE.Mesh(G, mat); m.castShadow = shadow && !mat.transparent && mat !== M.win; m.receiveShadow = true; this.g.add(m);
    }
    if (this.e.length) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(this.e, 3)); this.g.add(new THREE.LineSegments(G, M.line)); }
    this.b.clear(); this.e = []; return this.g;
  }
}

function arch(path, a, w, y0, top, hole) { // стрельчатая арка
  const l = a - w / 2, r = a + w / 2, sp = top - Math.min(w * .75, (top - y0) * .5);
  path[hole ? 'moveTo' : 'lineTo'](l, y0); path.lineTo(l, sp); path.quadraticCurveTo(l + w * .03, sp + (top - sp) * .72, a, top); path.quadraticCurveTo(r - w * .03, sp + (top - sp) * .72, r, sp); path.lineTo(r, y0);
  if (hole) path.lineTo(l, y0); return path;
}

export function buildHouse(scene) {
  const world = { walls: [], segs: [], boxes: [], surfs: [], groups: {}, anim: [] };
  const root = new THREE.Group(); scene.add(root);
  const grp = (n, parent = root) => { const g = new THREE.Group(); parent.add(g); world.groups[n] = g; return g; };
  const gBase = grp('base'), gUpper = grp('upper'), gBalc = grp('balcony'), gRoof = grp('roof'), gOut = grp('outside');
  const seg = (x1, z1, x2, z2, y0, y1, th = .18) => world.segs.push({ x1, z1, x2, z2, y0, y1, th });
  const solid = (x, z, w, d, y0, y1) => { world.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1 }); world.surfs.push({ in: (a, b) => Math.abs(a - x) < w / 2 + .1 && Math.abs(b - z) < d / 2 + .1, y: () => y1 }); };
  const rect = (x0, z0, x1, z1, y, tag) => world.surfs.push({ in: (a, b) => a > x0 && a < x1 && b > z0 && b < z1, y: () => y, tag });

  // ——— стена: doors [{a,w,h}], wins [{a,w,y,h}], a — расстояние от начала
  function wall(x1, z1, x2, z2, { h = H, y = 0, doors = [], wins = [], sink = null, parent = gBase, th = .32, mat = M.wall, upDoors = [], winSide = 0 } = {}) {
    const len = Math.hypot(x2 - x1, z2 - z1), dx = (x2 - x1) / len, dz = (z2 - z1) / len, ang = -Math.atan2(dz, dx);
    const grpW = new THREE.Group(); parent.add(grpW); const k = new Kit(grpW), stub = sink !== null ? new Kit(parent) : null;
    const s = new THREE.Shape(); s.moveTo(0, 0);
    for (const d of [...doors].sort((a, b) => a.a - b.a)) arch(s, d.a, d.w, 0, d.h || 3.1);
    s.lineTo(len, 0); s.lineTo(len, h); s.lineTo(0, h); s.lineTo(0, 0);
    const mx = new M4().makeRotationY(ang).setPosition(x1, y, z1), back = new M4().makeTranslation(0, 0, -th / 2);
    const mk = (kit, shape, d, m, off, o) => kit.geo(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 7 }), m, mx.clone().multiply(new M4().makeTranslation(0, 0, off)), { ang: 24, ...o });
    for (const u of upDoors) s.holes.push(arch(new THREE.Path(), u.a, u.w, u.y, u.y + 3.1, true));
    for (const w of wins) s.holes.push(arch(new THREE.Path(), w.a, w.w, w.y, w.y + w.h, true));
    mk(k, s, th, mat, -th / 2);
    const frame = (a, w, y0, top, doorway) => { // белая рамка вокруг проёма
      const o = new THREE.Shape(); arch(o, a, w + .44, y0 - (doorway ? 0 : .22), top + .26, true); const i = new THREE.Path(); arch(i, a, w, y0, top, true); o.holes.push(i); mk(k, o, th + .16, M.paper, -th / 2 - .08);
    };
    for (const d of doors) frame(d.a, d.w, .001, d.h || 3.1, true); for (const u of upDoors) frame(u.a, u.w, u.y, u.y + 3.1, true);
    for (const w of wins) {
      frame(w.a, w.w, w.y, w.y + w.h);
      const ws = arch(new THREE.Shape(), w.a, w.w, w.y, w.y + w.h, true), g = new THREE.ShapeGeometry(ws, 7), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - w.a) / w.w + .5, (p.getY(i) - w.y) / w.h);
      k.geo(g, M.win, mx, { uv: false, edges: false });
    }
    // карниз и золотая тяга
    const bar = (kit, yy, hh, dd, m) => { const g = new THREE.BoxGeometry(len + .1, hh, dd); g.translate(len / 2, yy + hh / 2, 0); kit.geo(g, m, mx); };
    bar(k, h, .16, th + .22, M.paper); bar(k, h - .12, .1, th + .08, M.gold); if (h > H + 1) bar(k, H - .05, .14, th + .14, M.paper);
    // коллизии по кускам между дверями
    let at = 0; for (const d of [...doors].sort((a, b) => a.a - b.a)) { seg(x1 + dx * at, z1 + dz * at, x1 + dx * (d.a - d.w / 2), z1 + dz * (d.a - d.w / 2), y, upDoors.length ? y + H : y + h); if (stub) stubPiece(at, d.a - d.w / 2); at = d.a + d.w / 2; }
    seg(x1 + dx * at, z1 + dz * at, x2, z2, y, upDoors.length ? y + H : y + h); if (stub) stubPiece(at, len);
    if (upDoors.length) { at = 0; for (const u of upDoors) { seg(x1 + dx * at, z1 + dz * at, x1 + dx * (u.a - u.w / 2), z1 + dz * (u.a - u.w / 2), y + H, y + h); at = u.a + u.w / 2; } seg(x1 + dx * at, z1 + dz * at, x2, z2, y + H, y + h); }
    function stubPiece(a, b) { if (b - a < .02) return; for (const [hh, dd, m, yy] of [[.3, th, M.paper, 0], [.07, th + .1, M.gold, .3]]) { const g = new THREE.BoxGeometry(b - a, hh, dd); g.translate((a + b) / 2, yy + hh / 2, 0); stub.geo(g, m, mx); } }
    const rec = { g: grpW, sink, h, k, stub, finish() { k.done(); stub?.done(false); } }; world.walls.push(rec); return rec;
  }

  // ——— наполнение: мебель ———
  const baluster = [[0, 0], [.11, 0], [.11, .08], [.05, .14], [.1, .32], [.05, .56], [.09, .66], [.09, .74], [0, .74]];
  function rail(k, pts, y = 0, { collide = true, gap = .62, h = .74 } = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], ya = a[2] ?? y, yb = b[2] ?? y, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / gap));
      for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; k.lathe(a[0] + (b[0] - a[0]) * t, ya + (yb - ya) * t, a[1] + (b[1] - a[1]) * t, baluster, M.paper, 8); }
      const g = new THREE.BoxGeometry(Math.hypot(L, yb - ya) + .16, .12, .24), dir = new V3(b[0] - a[0], yb - ya, b[1] - a[1]).normalize();
      const mx = new M4().makeRotationFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.atan2(dir.z, dir.x), Math.asin(dir.y), 'YXZ'))).setPosition((a[0] + b[0]) / 2, (ya + yb) / 2 + h + .05, (a[1] + b[1]) / 2);
      k.geo(g, M.white, mx); if (collide) seg(a[0], a[1], b[0], b[1], Math.min(ya, yb) - .3, Math.max(ya, yb) + .8, .1);
    }
  }
  const bookCols = [M.rust, M.blue, M.lilac, M.cream, M.rose, M.gold, M.leaf, M.sky, M.dark];
  function bookcase(k, x, z, w, h, { ry = 0, d = .55, y = 0, fill = .8, col = true } = {}) { // перед — в сторону +z до поворота
    const R = new M4().makeRotationY(ry).setPosition(x, y, z), put = (px, py, pz, a, b, c, m, e = true) => { const g = new THREE.BoxGeometry(a, b, c); g.translate(px, py + b / 2, pz); k.geo(g, m, R, { edges: e }); };
    put(0, 0, -d / 2 + .04, w, h, .08, M.shade); put(-w / 2 + .06, 0, 0, .12, h, d, M.paper); put(w / 2 - .06, 0, 0, .12, h, d, M.paper); put(0, h, 0, w + .18, .14, d + .14, M.paper); put(0, h + .14, 0, w + .02, .05, d, M.gold);
    const n = Math.round(h / .62); for (let i = 0; i < n; i++) { const yy = i * h / n; put(0, yy, 0, w - .2, .07, d - .04, M.paper); let px = -w / 2 + .2; while (px < w / 2 - .3) { const bw = T.rnd(.16, .07), bh = T.rnd(.42, .28); if (T.rnd() < fill) put(px + bw / 2, yy + .07, .02, bw, bh, d * .55, bookCols[T.rnd(9) | 0]); px += bw + .015 + (T.rnd() < .12 ? .25 : 0); } }
    if (col) { const s = Math.abs(Math.sin(ry)) > .5; solid(x, z, s ? d : w, s ? w : d, y, y + h); }
  }
  function column(k, x, z, h, r = .26, y = 0, mat = M.paper) { k.cyl(x, y, z, r * 1.5, r * 1.5, .18, mat); k.cyl(x, y + .18, z, r * 1.1, r * .9, h - .5, mat, { seg: 14 }); k.cyl(x, y + h - .32, z, r * .95, r * 1.5, .2, M.gold); k.box(x, y + h - .12, z, r * 3.2, .12, r * 3.2, mat); }
  function plant(k, x, z, s = 1, y = 0, flower = null) { k.lathe(x, y, z, [[0, 0], [.22 * s, 0], [.34 * s, .42 * s], [.38 * s, .46 * s], [.3 * s, .5 * s], [0, .5 * s]], M.paper, 14); k.cyl(x, y + .22 * s, z, .31 * s, .335 * s, .05, M.gold); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .12 * s + i * .025 * s; k.ball(x + Math.cos(a) * r, y + (.66 + i * .11) * s, z + Math.sin(a) * r, (.26 - i * .015) * s, i % 2 ? M.leaf : M.leaf2, { seg: 10 }); if (flower) k.ball(x + Math.cos(a + 1) * .27 * s, y + (.7 + i * .09) * s, z + Math.sin(a + 1) * .27 * s, .075 * s, flower, { seg: 8 }); } if (y === 0 || y === H) solid(x, z, .55 * s, .55 * s, y, y + .5 * s); }
  function topiary(k, x, z, s = 1, y = 0) { k.box(x, y, z, .7 * s, .45 * s, .7 * s, M.paper); k.cyl(x, y + .45 * s, z, .06, .06, .4 * s, M.dark); k.ball(x, y + 1.15 * s, z, .48 * s, M.leaf2, { seg: 14 }); k.ball(x, y + 1.85 * s, z, .32 * s, M.leaf, { seg: 12 }); k.ball(x, y + 2.3 * s, z, .18 * s, M.leaf2, { seg: 10 }); solid(x, z, .7 * s, .7 * s, y, y + 2 * s); }
  function rug(k, x, z, w, d, mat, y = 0) { k.box(x, y + .005, z, w, .03, d, mat); k.box(x, y + .012, z, w - .35, .03, d - .35, M.cream); k.box(x, y + .018, z, w - .6, .03, d - .6, mat); }
  function chair(k, x, z, ry, cloth = M.rose, y = 0) { const R = new M4().makeRotationY(ry).setPosition(x, y, z), b = (px, py, pz, a, h, c, m) => { const g = new THREE.BoxGeometry(a, h, c); g.translate(px, py + h / 2, pz); k.geo(g, m, R); }; for (const [a, c] of [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]]) b(a, 0, c, .07, .45, .07, M.paper); b(0, .45, 0, .58, .12, .58, cloth); b(0, .57, -.26, .58, .75, .07, M.paper); b(0, .68, -.21, .42, .5, .05, cloth); solid(x, z, .55, .55, y, y + .57); }
  function sofa(k, x, z, w, ry, cloth = M.sky, y = 0) { const R = new M4().makeRotationY(ry).setPosition(x, y, z), b = (px, py, pz, a, h, c, m) => { const g = new THREE.BoxGeometry(a, h, c); g.translate(px, py + h / 2, pz); k.geo(g, m, R); }; b(0, .12, 0, w, .35, 1, M.paper); const n = Math.round(w / .9); for (let i = 0; i < n; i++) b((i - (n - 1) / 2) * (w - .4) / n, .47, .06, (w - .4) / n - .04, .18, .84, cloth); b(0, .47, -.42, w, .75, .2, cloth); b(-w / 2 + .1, .3, 0, .22, .55, 1, M.paper); b(w / 2 - .1, .3, 0, .22, .55, 1, M.paper); b(0, 1.22, -.42, w + .1, .09, .26, M.gold); const s = Math.abs(Math.sin(ry)) > .5; solid(x, z, s ? 1 : w, s ? w : 1, y, y + .65); }
  function table(k, x, z, w, d, h = .85, mat = M.paper, y = 0) { k.box(x, y + h - .1, z, w, .1, d, mat); k.box(x, y + h - .2, z, w - .25, .1, d - .25, M.gold); for (const a of [-1, 1]) for (const b of [-1, 1]) k.cyl(x + a * (w / 2 - .18), y, z + b * (d / 2 - .18), .05, .09, h - .2, M.paper, { seg: 8 }); solid(x, z, w, d, y, y + h); }
  function picture(k, tex, x, y, z, w, h, ry = 0) { const R = new M4().makeRotationY(ry).setPosition(x, y, z); const f = new THREE.BoxGeometry(w + .26, h + .26, .1); k.geo(f, M.gold, R); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); m.applyMatrix4(R.clone().multiply(new M4().makeTranslation(0, 0, .065))); k.g.add(m); return m; }
  world.tools = { Kit, solid, seg, M };

  // ════ ОСНОВАНИЕ: парящий остров ════
  const b = new Kit(gBase);
  b.box(0, -.3, 9.5, 14, .3, 13, M.pave, { edges: false }); b.box(0, -.3, -3.5, 14, .3, 13, M.pave, { edges: false });
  for (const s of [-1, 1]) { b.box(s * 14, -.3, 9.5, 14, .3, 13, M.parquet); b.box(s * 14, -.3, -3.5, 14, .3, 13, s < 0 ? M.marble : M.parquet); }
  const st = (R, n = 10, cz = -17) => { const p = []; for (const [cx, a0] of [[11 - R, -Math.PI / 2], [-11 + R, Math.PI / 2]]) for (let i = 0; i <= n; i++) { const a = a0 + Math.PI * i / n; p.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); } return p; };
  const pool = st(3.5), apse = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; apse.push([Math.cos(a) * 4.2, -24 - Math.sin(a) * 4.2]); }
  b.shape([[-21, -10], [21, -10], [21, -24], ...apse, [-21, -24]], -.3, .3, M.marble, { holes: [pool, Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * 2, -24.4 + Math.sin(i * Math.PI / 12) * 2])] });
  b.box(0, -1.25, -17, 23, .1, 8, M.sky, { edges: false }); b.box(0, -1.25, -24.4, 5, .1, 5, M.sky, { edges: false });
  for (const [R, m] of [[pool, M.white]]) { const o = st(3.85).map(p => [p[0] * 11.35 / 11, p[1]]); b.shape(o, 0, .1, m, { holes: [R] }); }
  b.shape(Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * 2.35, -24.4 + Math.sin(i * Math.PI / 12) * 2.35]), 0, .28, M.white, { holes: [Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12) * 2, -24.4 + Math.sin(i * Math.PI / 12) * 2])] });
  const ptsIn = (x, z, r) => { const cx = Math.max(-7.5, Math.min(7.5, x)); return Math.hypot(x - cx, z + 17) < r; };
  world.inPool = (x, z) => ptsIn(x, z, 3.5);
  world.surfs.push({ in: (x, z) => x > -21 && x < 21 && z < -10 && (z > -24 || Math.hypot(x, z + 24) < 4.2) && !ptsIn(x, z, 3.5), y: () => 0 }, { in: (x, z) => ptsIn(x, z, 3.5), y: () => -.42, tag: 'water' });
  rect(-21.1, -10, 21.1, 16.1, 0);
  // бортик малой чаши
  for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, a2 = a + Math.PI / 7; seg(Math.cos(a) * 2.15, -24.4 + Math.sin(a) * 2.15, Math.cos(a2) * 2.15, -24.4 + Math.sin(a2) * 2.15, 0, 1.4, .2); }
  // терраса перед домом
  const ter = [[-16, 16], [16, 16], [16, 21], [12.5, 24.5], [-12.5, 24.5], [-16, 21]]; b.shape(ter, -.3, .3, M.stone);
  world.surfs.push({ in: (x, z) => z >= 16 && z < 24.5 && Math.abs(x) < 16 && Math.abs(x) + z < 37, y: () => 0, tag: 'terrace' });
  rail(b, [[-16, 16.3], [-16, 21], [-12.5, 24.4], [-3.4, 24.4]]); rail(b, [[3.4, 24.4], [12.5, 24.4], [16, 21], [16, 16.3]]);
  b.shape([[-3, 24.5], [3, 24.5], [1.6, 30], [-1.6, 30]], -.3, .3, M.stone); world.surfs.push({ in: (x, z) => z >= 24.4 && z < 30 && Math.abs(x) < 3 - (z - 24.5) * .25, y: () => 0, tag: 'terrace' });
  for (const s of [-1, 1]) { topiary(b, s * 4.2, 17.6, 1.25); topiary(b, s * 12, 17.4, 1.1); topiary(b, s * 3.2, 23.6, .8); b.box(s * 9.5, 0, 22.2, 6, .7, .9, M.leaf2); solid(s * 9.5, 22.2, 6, .9, 0, .7); for (let i = 0; i < 12; i++) b.ball(s * (6.8 + i * .5), .72 + T.rnd(.1), 22.2 + T.rnd(.3, -.3), .13, i % 2 ? M.rose : M.white, { seg: 8 }); }
  // фонтан
  b.lathe(9.3, 0, 19.6, [[0, 0], [1.5, 0], [1.5, .5], [1.35, .55], [1.3, .3], [.2, .3], [.16, 1.1], [.75, 1.35], [.7, 1.45], [.1, 1.35], [.07, 1.9], [0, 2]], M.paper, 24); b.cyl(9.3, .36, 19.6, 1.3, 1.3, .03, M.sky, { edges: false }); solid(9.3, 19.6, 2.6, 2.6, 0, .55);
  b.box(-9.3, 0, 19.6, 2.6, .5, .8, M.paper); b.box(-9.3, .5, 19.6, 2.8, .08, .95, M.gold); solid(-9.3, 19.6, 2.8, .95, 0, .58);

  // ════ СТЕНЫ ════
  const W = [];
  const fw = []; for (const s of [-1, 1]) for (const a of [5.2, 8.6, 12, 15.4, 18.8]) for (const y of [.95, H + .95]) fw.push({ a: 21 + s * a, w: 1.7, y, h: 2.5 });
  fw.push({ a: 21, w: 2.6, y: 5, h: 2.7 });
  const facade = wall(-21, 16, 21, 16, { h: 8.6, doors: [{ a: 21, w: 3.2, h: 3.7 }], wins: fw, sink: 16 });
  for (const s of [-1, 1]) for (const a of [3.2, 6.9, 10.3, 13.7, 17.1, 20.7]) column(facade.k, s * a, 16.42, 8.5, .26);
  facade.k.box(0, 8.75, 16.3, 7.4, .3, 1, M.paper); facade.k.geo(new THREE.ExtrudeGeometry(new THREE.Shape([[-3.9, 0], [3.9, 0], [0, 1.7]].map(p => new THREE.Vector2(...p))), { depth: .9, bevelEnabled: false }), M.paper, new M4().setPosition(0, 9.05, 15.9)); facade.k.cyl(0, 9.35, 16.82, .42, .42, .02, M.gold);
  facade.k.geo(new THREE.CylinderGeometry(.5, .5, .1, 24).rotateX(Math.PI / 2), M.gold, new M4().setPosition(0, 9.65, 16.84));
  facade.k.box(0, 4.35, 16.9, 3.6, .2, 1.1, M.paper); rail(facade.k, [[-1.7, 17.35], [1.7, 17.35]], 4.55, { collide: false });

  const wW = (x, z1, z2, n) => { const r = []; for (let i = 0; i < n; i++) r.push({ a: (i + .5) * Math.abs(z2 - z1) / n, w: 1.5, y: 1.15, h: 2.5 }); return r; };
  W.push(facade, wall(-21, 16, -21, 3, { wins: wW(0, 16, 3, 3) }), wall(21, 16, 21, 3, { wins: wW(0, 16, 3, 3) }), wall(-21, 3, -21, -10, { wins: wW(0, 3, -10, 3) }), wall(21, 3, 21, -10, { wins: wW(0, 3, -10, 3) }));
  W.push(wall(-7, 16, -7, 3, { h: 5.4, doors: [{ a: 1.95, w: 1.9 }] }), wall(7, 16, 7, 3, { h: 5.4, doors: [{ a: 1.95, w: 1.9 }] }));
  const libN = wall(-21, 3, -7, 3, { sink: 3, doors: [{ a: 11.6, w: 1.9 }] }), livN = wall(7, 3, 21, 3, { sink: 3, doors: [{ a: 2.4, w: 1.9 }] });
  const rotOpt = { h: 8.6, doors: [{ a: 6, w: 1.9 }], upDoors: [{ a: 6, w: 1.9, y: H }], sink: -10 };
  W.push(libN, livN, wall(-7, 3, -7, -6, rotOpt), wall(7, 3, 7, -6, rotOpt));
  const up = [{ a: 2.85, w: 1.9, y: H + 1.2, h: 2.5 }];
  W.push(wall(-7, -6, -3, -10, { h: 8.6, sink: -10, wins: up }), wall(3, -10, 7, -6, { h: 8.6, sink: -10, wins: up }), wall(-3, -10, 3, -10, { h: 8.6, sink: -10, doors: [{ a: 3, w: 2.4, h: 3.3 }], wins: [{ a: 1.5, w: 1.7, y: H + 1.2, h: 2.5 }, { a: 4.5, w: 1.7, y: H + 1.2, h: 2.5 }] }));
  const dinN = wall(-21, -10, -3, -10, { sink: -10, doors: [{ a: 11, w: 1.9 }], wins: [3, 7].map(a => ({ a, w: 1.6, y: 1.15, h: 2.5 })) }), athN = wall(3, -10, 21, -10, { sink: -10, doors: [{ a: 7, w: 1.9 }], wins: [11, 15].map(a => ({ a, w: 1.6, y: 1.15, h: 2.5 })) });
  W.push(dinN, athN);
  // второй этаж: кабинет и комната Ноны
  const gu = gUpper; const uf = new Kit(gu);
  for (const s of [-1, 1]) { uf.box(s * 14, H - .28, -3.5, 14, .28, 13, M.parquet); uf.box(s * 14, H - .36, 3.03, 14, .36, .2, M.paper); }
  rect(-21, -10, -6.8, 3, H, 'up'); rect(6.8, -10, 21, 3, H, 'up');
  const stN = wall(-21, -10, -7, -10, { y: H, parent: gu, wins: [{ a: 7, w: 3.4, y: .7, h: 3.2 }, { a: 2.6, w: 1.5, y: 1.15, h: 2.5 }, { a: 11.4, w: 1.5, y: 1.15, h: 2.5 }] }), noN = wall(7, -10, 21, -10, { y: H, parent: gu, wins: [{ a: 4, w: 1.6, y: 1.15, h: 2.5 }, { a: 11.6, w: 2.2, y: .9, h: 2.9 }] });
  W.push(stN, noN, wall(-21, 3, -21, -10, { y: H, parent: gu, wins: wW(0, 3, -10, 3) }), wall(21, 3, 21, -10, { y: H, parent: gu, wins: wW(0, 3, -10, 3) }), wall(-21, 3, -7, 3, { y: H, parent: gu, sink: 99, h: .5 }), wall(7, 3, 21, 3, { y: H, parent: gu, sink: 99, h: .5 }));

  // ════ БАЛКОН РОТОНДЫ ════
  const outer = [[-7, 2], [-7, -6], [-3, -10], [3, -10], [7, -6], [7, 2]], inner = [[4.5, 2], [4.5, -4.8], [2.1, -7.2], [.9, -7.2], [0, -6.5], [-.9, -7.2], [-2.1, -7.2], [-4.5, -4.8], [-4.5, 2]];
  const bal = new Kit(gBalc); bal.shape([...outer, ...inner], H - .3, .3, M.pave); rail(bal, inner.slice(0).reverse(), H); // ручная балюстрада, как на макете
  world.onBalcony = (x, z) => Math.abs(x) < 7 && z > -10 && z < 2 && Math.abs(x) - z < 13 && !(Math.abs(x) < 4.5 && z > -7.2 && Math.abs(x) - z < 9.3);
  world.surfs.push({ in: world.onBalcony, y: () => H, tag: 'up' });
  for (const [x, z] of [[-4.5, -4.8], [4.5, -4.8], [-2.1, -7.2], [2.1, -7.2]]) { column(bal, x, z, H - .3, .17); seg(x, z, x + .01, z, 0, H - .3, .22); }

  // ════ ИЗОГНУТЫЕ ЛЕСТНИЦЫ ════
  const curve = s => { const c = new THREE.CubicBezierCurve3(new V3(s * 2.6, 0, 11.6), new V3(s * 5.6, 0, 11.6), new V3(s * 5.7, 0, 7.5), new V3(s * 5.7, 0, 2)); return c; };
  const sk = new Kit(gBase);
  for (const s of [-1, 1]) {
    const c = curve(s), N = 20, pts = [], wd = i => 1.05 + .55 * Math.max(0, 1 - i / N * 2.2); const L = [], R = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = c.getPointAt(u), t = c.getTangentAt(u), w = wd(i); pts.push({ x: p.x, z: p.z, nx: -t.z, nz: t.x, w }); L.push([p.x - t.z * w, p.z + t.x * w, u * H]); R.push([p.x + t.z * w, p.z - t.x * w, u * H]); }
    for (let i = 0; i < N; i++) { const y = (i + 1) * H / N; sk.shape([L[i], L[i + 1], R[i + 1], R[i]], 0, y - .06, M.shade, { edges: false }); const ex = .05; sk.shape([L[i], L[i + 1], R[i + 1], R[i]], y - .06, .07, M.paper); }
    const inn = s < 0 ? R : L, out = s < 0 ? L : R; const runnerL = pts.map(p => [p.x + p.nx * p.w * .55, p.z + p.nz * p.w * .55]), runnerR = pts.map(p => [p.x - p.nx * p.w * .55, p.z - p.nz * p.w * .55]);
    for (let i = 0; i < N; i++) sk.shape([runnerL[i], runnerL[i + 1], runnerR[i + 1], runnerR[i]], (i + 1) * H / N + .01, .02, M.rust, { edges: false });
    const railPts = a => a.filter((_, i) => i % 2 === 0); rail(sk, railPts(s < 0 ? L : R), 0, { collide: false, gap: 1 }); rail(sk, railPts(s < 0 ? R : L), 0, { collide: false, gap: 1 });
    for (const a of [L, R]) for (let i = 0; i < N; i++) seg(a[i][0], a[i][1], a[i + 1][0], a[i + 1][1], -.5, (i + 1) * H / N + .75, .08);
    seg(L[N][0], L[N][1], R[N][0], R[N][1], -.5, H - .6, .05);
    for (const a of [L, R]) { sk.cyl(a[0][0], 0, a[0][1], .2, .2, 1.05, M.paper, { seg: 12 }); sk.ball(a[0][0], 1.2, a[0][1], .2, M.gold); }
    world.surfs.push({ in: (x, z) => near(x, z) !== null, y: (x, z) => near(x, z) ?? -99, tag: 'stair' });
    function near(x, z) { let best = 9, h = null; for (let i = 0; i < N; i++) { const a = pts[i], q = pts[i + 1], dx = q.x - a.x, dz = q.z - a.z, l2 = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / l2)), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < best) { best = d; h = d < a.w ? Math.max(0, (i + t) * H / N) : null; if (i === 0 && t === 0 && d > .35) h = null; } } return h; }
  }
  sk.done();

  // ════ РОТОНДА: солнечный календарь ════
  b.cyl(0, 0, -2.6, 3.95, 3.95, .05, M.gold, { seg: 8 }); b.cyl(0, .03, -2.6, 3.8, 3.8, .05, M.paper, { seg: 8 });
  const mt = T.tex(1024, 1024, T.drawMosaic, false), mosaic = new THREE.Mesh(new THREE.CircleGeometry(3.45, 64), new THREE.MeshLambertMaterial({ map: mt, transparent: true })); mosaic.rotation.x = -Math.PI / 2; mosaic.position.set(0, .095, -2.6); mosaic.receiveShadow = true; gBase.add(mosaic); world.mosaic = mosaic;
  world.hands = [[.34, 1.5, M.rust], [.24, 2.1, M.blue], [.12, 2.7, M.gold]].map(([w, l, m], i) => { const s = new THREE.Shape([[-w / 2, -.4], [w / 2, -.4], [w * .7, l * .7], [0, l], [-w * .7, l * .7]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const h = new THREE.Group(); h.add(new THREE.Mesh(g, m), new THREE.LineSegments(new THREE.EdgesGeometry(g), M.line)); h.position.set(0, .12 + i * .07, -2.6); h.visible = false; gBase.add(h); return h; });
  // ковёр-дорожка
  const ct = T.carpetTex(); ct.repeat.set(1, 2); const cp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 14.6), new THREE.MeshLambertMaterial({ map: ct })); cp.rotation.x = -Math.PI / 2; cp.position.set(0, .02, 8.7); cp.receiveShadow = true; gBase.add(cp);

  // ════ ХОЛЛ ════
  for (const s of [-1, 1]) { plant(b, s * 6.2, 15.2, 1.15, 0, s < 0 ? M.rose : M.white); column(b, s * 2.5, 3.3, 1.1, .22); solid(s * 2.5, 3.3, .6, .6, 0, 1.1); b.ball(s * 2.5, 1.4, 3.3, .28, s < 0 ? M.sky : M.gold); }
  // ════ БИБЛИОТЕКА (юго-запад) ════
  bookcase(libN.k, -18.6, 3.5, 4.2, 3.3, { col: false }); solid(-18.6, 3.5, 4.2, .55, 0, 3.3); bookcase(libN.k, -13.2, 3.5, 3.6, 3.3, { col: false, fill: .55 }); solid(-13.2, 3.5, 3.6, .55, 0, 3.3);
  bookcase(b, -20.5, 12.8, 4.4, 2.3, { ry: Math.PI / 2 }); bookcase(b, -7.5, 8, 5, 2.3, { ry: -Math.PI / 2 });
  rug(b, -14, 9.5, 6.4, 4.6, M.blue); table(b, -14, 10, 3, 1.4); chair(b, -14.8, 8.8, 0, M.sky); chair(b, -13, 11.3, Math.PI, M.sky); b.box(-14.5, .85, 10, .7, .06, .5, M.cream, { ry: .2 }); b.box(-13.2, .85, 9.8, .42, .1, .56, M.rust, { ry: -.4 }); b.box(-13.2, .95, 9.8, .38, .09, .52, M.blue, { ry: -.1 });
  b.cyl(-18, 0, 9, .35, .1, .7, M.paper); b.ball(-18, 1.15, 9, .5, M.sky, { seg: 22 }); b.geo(new THREE.TorusGeometry(.6, .035, 6, 30), M.gold, new M4().makeRotationZ(.4).setPosition(-18, 1.15, 9), { edges: false }); solid(-18, 9, .8, .8, 0, 1.5);
  sofa(b, -16.5, 14.6, 2.6, Math.PI, M.lilac); plant(b, -8.2, 4.1, 1, 0); plant(b, -20.2, 15.2, 1, 0);
  // ════ ГОСТИНАЯ С КАМИНОМ (юго-восток) ════
  const f = livN.k; f.box(14.5, 0, 3.45, 3.2, .2, 1, M.paper); f.box(13.4, .2, 3.45, .45, 1.5, .7, M.paper); f.box(15.6, .2, 3.45, .45, 1.5, .7, M.paper); f.box(14.5, 1.7, 3.45, 3.1, .22, .85, M.paper); f.box(14.5, 1.92, 3.45, 3.3, .07, .95, M.gold); f.box(14.5, .2, 3.25, 1.8, 1.5, .1, M.ink); solid(14.5, 3.45, 3.2, .95, 0, 1.95); f.box(14.3, .25, 3.55, .9, .14, .18, M.dark, { ry: .3 }); f.box(14.7, .32, 3.5, .8, .14, .18, M.dark, { ry: -.4 });
  const flames = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.17, .7, 7), i % 2 ? M.fire : new THREE.MeshBasicMaterial({ color: '#ffe3a1' })); m.position.set(14.1 + i * .27, .75, 3.5 + (i % 2) * .08); f.g.add(m); flames.push(m); } world.anim.push(t => flames.forEach((m, i) => { m.scale.y = 1 + Math.sin(t * 9 + i * 2) * .25; m.rotation.z = Math.sin(t * 6 + i) * .15; }));
  rug(b, 14.5, 8.6, 6.6, 5, M.rust); sofa(b, 14.5, 11.4, 3.6, Math.PI, M.rose); sofa(b, 10.9, 8.2, 2.2, Math.PI / 2, M.cream); table(b, 14.5, 8.7, 2, 1.1, .6); b.cyl(14.2, .6, 8.7, .1, .17, .16, M.white, { seg: 12 }); b.cyl(14.9, .6, 8.5, .1, .17, .16, M.white, { seg: 12 }); plant(b, 20.1, 4, 1.2, 0, M.rose); plant(b, 20.1, 15.1, 1.2, 0, M.white);
  // белый рояль
  b.shape([[17.2, 12.2], [20.2, 12.2], [20.2, 13], [19.4, 14.2], [18.2, 14.8], [17.2, 14.6]], .75, .4, M.white); b.shape([[17.2, 12.2], [20.2, 12.2], [20.2, 13], [19.4, 14.2], [18.2, 14.8], [17.2, 14.6]], 1.16, .05, M.gold); for (const [x, z] of [[17.5, 12.5], [19.9, 12.5], [17.9, 14.3]]) b.cyl(x, 0, z, .06, .1, .75, M.paper, { seg: 8 }); b.box(18.7, .8, 11.95, 2.8, .14, .5, M.white); for (let i = 0; i < 9; i++) b.box(17.5 + i * .3, .94, 11.88, .1, .05, .25, M.ink, { edges: false }); solid(18.7, 13.4, 3.1, 2.8, 0, 1.2); b.box(18.7, 0, 11.1, 1.2, .5, .5, M.rose); solid(18.7, 11.1, 1.2, .5, 0, .5);
  // ════ СТОЛОВАЯ-ОРАНЖЕРЕЯ (северо-запад): Афродита ════
  table(b, -15.5, -2.6, 5.4, 1.7, .85, M.white); for (let i = 0; i < 4; i++) { chair(b, -17.5 + i * 1.35, -4.1, 0, M.rose); } chair(b, -18.9, -2.6, Math.PI / 2, M.rose); for (let i = 0; i < 4; i++) b.cyl(-17.5 + i * 1.35, .85, -2.9, .26, .28, .03, M.sky); b.lathe(-15.5, .85, -2.4, [[0, 0], [.14, 0], [.2, .3], [.1, .45], [.15, .5], [0, .5]], M.sky); for (let i = 0; i < 12; i++) b.ball(-15.5 + Math.cos(i * 2.4) * .28, 1.45 + (i % 4) * .09, -2.4 + Math.sin(i * 2.4) * .28, .12, [M.rust, M.rose, M.white, M.leaf][i % 4], { seg: 8 });
  for (const [x, z, s] of [[-20, -8.9, 1.4], [-20, .8, 1.3], [-20, 2.2, .9], [-7.75, 2.2, .9], [-16, -8.9, 1], [-7.9, -8.4, 1.3]]) plant(b, x, z, s, 0, [M.rose, M.rust, M.white][Math.abs(x | 0) % 3]);
  // голубятня
  const cx = -11.7, cz = 1.2; b.cyl(cx, 0, cz, .75, .75, .9, M.paper, { seg: 8 }); solid(cx, cz, 1.4, 1.4, 0, 2.6); for (let i = 0; i < 12; i++) b.cyl(cx + Math.cos(i * Math.PI / 6) * .68, .9, cz + Math.sin(i * Math.PI / 6) * .68, .025, .025, 1.3, M.gold, { seg: 5, edges: false }); b.geo(new THREE.ConeGeometry(.85, .8, 8), M.copper, new M4().setPosition(cx, 2.6, cz)); b.ball(cx, 3.1, cz, .13, M.gold);
  // ════ ЗАЛ АФИНЫ (северо-восток) ════
  const cells = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.26, .08, 1.26), new THREE.MeshLambertMaterial({ color: (r + c) % 2 ? '#d8d2e6' : '#ffffff', emissive: '#000000' })); m.position.set(13 + c * 1.34, .04, -8.4 + r * 1.34); m.receiveShadow = true; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), M.line)); m.userData = { r, c, base: m.material.color.clone() }; gBase.add(m); cells.push(m); } world.cells = cells; b.box(15.68, -.01, -5.72, 7, .03, 7, M.gold);
  table(b, 14.6, 1.2, 3.8, 1.5, .9, M.leaf2); for (let i = 0; i < 6; i++) b.ball(13.5 + i * .35, .98, 1.1 + (i % 3) * .2, .08, [M.rust, M.gold, M.white][i % 3], { seg: 10 });
  for (const z of [-8.6, -6.4]) { b.cyl(7.9, 0, z, .32, .32, .15, M.paper); b.cyl(7.9, .15, z, .05, .05, 1.1, M.dark); b.lathe(7.9, 1, z, [[0, 0], [.2, 0], [.34, .5], [.36, .7], [.12, .78], [0, .78]], M.white, 14); b.ball(7.9, 2, z, .21, M.white); b.box(7.9, 2.1, z, .07, .3, .44, M.rust); solid(7.9, z, .6, .6, 0, 2.2); } plant(b, 20.2, 2.1, 1.1); plant(b, 7.75, 2.2, .9);

  // ════ БАССЕЙН ════
  for (let x = -21; x <= 21; x += 3) if (Math.abs(x) > 3.5) column(b, x, -24, 5.2, .28);
  for (let i = 0; i <= 6; i++) { const a = Math.PI * i / 6; column(b, Math.cos(a) * 4.5, -24 - Math.sin(a) * 4.5, 5.2, .24); }
  for (const s of [-1, 1]) { b.box(s * 12.8, 5.2, -24, 17, .5, .8, M.paper); b.box(s * 12.8, 5.7, -24, 17.2, .12, 1, M.gold); rail(b, [[s * 21, -24], [s * 4.5, -24]]); for (let z = -21; z <= -12; z += 3) column(b, s * 21, z, 5.2, .28); rail(b, [[s * 21, -24], [s * 21, -10]]); b.box(s * 21, 5.2, -17, .8, .5, 14.6, M.paper); }
  const arcP = (r, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * r, -24 - Math.sin(a) * r]; }); b.shape([...arcP(4.9), ...arcP(4.1).reverse()], 5.2, .5, M.paper); rail(b, arcP(4.35, 8));
  for (const [x, z] of [[7, -22.2], [12, -22.2], [17, -22.2], [-7, -22.2]]) { b.box(x, .2, z, .9, .14, 1.9, M.paper); b.box(x, .34, z, .8, .12, 1.8, x % 2 ? M.sky : M.rose); b.box(x, .4, z - .75, .8, .5, .12, M.paper, { rx: -.4 }); solid(x, z, .9, 1.9, 0, .46); }
  for (const [x, z] of [[19.6, -11.4], [-19.6, -11.4], [19.6, -22.6], [-19.6, -22.6]]) plant(b, x, z, 1.35, 0, M.white);
  // вышка: Нона любит прыгать
  const ty = 3.5; b.box(-14.6, ty - .25, -17, 6.2, .25, 2.2, M.paper); for (const x of [-17.4, -14.8, -12.2]) for (const z of [-17.9, -16.1]) { b.cyl(x, 0, z, .12, .12, ty - .25, M.paper, { seg: 10 }); seg(x, z, x + .01, z, 0, ty - .3, .14); } rect(-17.7, -18.1, -11.5, -15.9, ty, 'tower'); b.box(-11.7, ty, -17, .35, .03, 2.2, M.gold);
  for (let i = 0; i < 14; i++) b.box(-16.6, (i + 1) * .25 - .1, -11.5 - i * .335, 1.7, .1, .36, M.paper); world.surfs.push({ in: (x, z) => x > -17.45 && x < -15.75 && z < -11.3 && z > -16, y: (x, z) => Math.min(ty, Math.max(0, (-11.3 - z) / 4.6 * ty)), tag: 'stair' });
  for (const x of [-17.5, -15.7]) { rail(b, [[x, -11.5, .2], [x, -13.8, 1.8], [x, -15.9, ty]], 0, { collide: false, gap: .8 }); for (let i = 0; i < 6; i++) { const z = -11.4 - i * .78; seg(x, z, x, z - .78, 0, (i + 1) * ty / 6 + .7, .08); } } rail(b, [[-17.7, -15.9], [-17.7, -18.1], [-12.4, -18.1]], ty); rail(b, [[-15.6, -15.9], [-12.4, -15.9]], ty);
  // островок в бассейне
  column(b, -3, -17, 2.9, .5, -.9); b.cyl(-3, 1.9, -17, 1, 1, .12, M.paper, { seg: 24 }); world.surfs.push({ in: (x, z) => Math.hypot(x + 3, z + 17) < 1.15, y: () => 2.02 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, a2 = a + Math.PI / 4; seg(-3 + Math.cos(a) * .7, -17 + Math.sin(a) * .7, -3 + Math.cos(a2) * .7, -17 + Math.sin(a2) * .7, -1, 1.6, .1); }
  const wt = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pool.map(p => new THREE.Vector2(p[0], -p[1])))), M.water); const uvs = wt.geometry.attributes.uv; for (let i = 0; i < uvs.count; i++) uvs.setXY(i, uvs.getX(i) / 6, uvs.getY(i) / 6); wt.rotation.x = -Math.PI / 2; wt.position.y = -.22; gBase.add(wt); const wb = new THREE.Mesh(new THREE.CircleGeometry(2, 24), M.water); wb.rotation.x = -Math.PI / 2; wb.position.set(0, .12, -24.4); gBase.add(wb);
  world.anim.push(t => { M.water.map.offset.set(Math.sin(t * .2) * .06, t * .015); });

  // ════ КАБИНЕТ КРОНОСА ════
  bookcase(uf, -20.5, -6.8, 4, 2.6, { ry: Math.PI / 2, y: H }); bookcase(uf, -20.5, .2, 4, 2.6, { ry: Math.PI / 2, y: H }); rug(uf, -14, -3.6, 6, 4.4, M.ink, H); table(uf, -14, -4.2, 3.2, 1.4, .9, M.dark, H); chair(uf, -14, -2.6, Math.PI, M.ink, H);
  uf.box(-14.7, H + .9, -4.1, .7, .05, .5, M.cream, { ry: .15 }); uf.box(-13.9, H + .9, -4.3, .42, .22, .55, M.blue, { ry: -.2 }); uf.cyl(-12.8, H + .9, -4.2, .14, .14, .05, M.gold, { seg: 12 });
  // большие песочные часы
  uf.cyl(-9.2, H, -8.6, .62, .62, .15, M.gold); uf.cyl(-9.2, H + 2.2, -8.6, .62, .62, .15, M.gold); uf.lathe(-9.2, H + .15, -8.6, [[.5, 0], [.5, .35], [.07, 1], [.5, 1.7], [.5, 2.05]], M.sky, 18); for (let i = 0; i < 4; i++) uf.cyl(-9.2 + Math.cos(i * 1.57 + .8) * .55, H + .15, -8.6 + Math.sin(i * 1.57 + .8) * .55, .05, .05, 2.05, M.paper, { seg: 6 }); solid(-9.2, -8.6, 1.2, 1.2, H, H + 2.3);
  // «миры в бутылке» — подарки Яхве
  table(uf, -18.3, -9.1, 2.2, .7, .9, M.paper, H); for (let i = 0; i < 3; i++) { const x = -19 + i * .7; uf.ball(x, H + 1.2, -9.1, .24, [M.lilac, M.sky, M.rose][i], { seg: 16 }); uf.cyl(x, H + 1.4, -9.1, .07, .07, .18, M.gold, { seg: 8 }); } plant(uf, -8, 2, 1, H); plant(uf, -19.9, 2.4, .7, H);
  // ════ КОМНАТА НОНЫ ════
  const bx = 18.2, bz = -7.6; uf.box(bx, H, bz, 2.8, .45, 3.4, M.paper); uf.box(bx, H + .45, bz + .1, 2.6, .28, 3.1, M.rose); uf.box(bx, H + .7, bz - 1.15, 1.9, .2, .7, M.white); uf.box(bx, H + .74, bz + .9, 2.64, .05, 1.3, M.rust); for (const s of [-1, 1]) for (const q of [-1, 1]) uf.cyl(bx + s * 1.3, H, bz + q * 1.6, .07, .07, 2.7, M.paper, { seg: 8 }); uf.box(bx, H + 2.7, bz - 1.2, 2.9, .1, 1.1, M.lilac); uf.box(bx, H, bz - 1.66, 2.8, 2.7, .08, M.lilac); solid(bx, bz, 2.8, 3.4, H, H + .73);
  rug(uf, 13.4, -3.4, 5, 3.6, M.rose, H); table(uf, 9.9, -8.9, 2.6, 1, .85, M.paper, H); chair(uf, 9.9, -7.7, Math.PI, M.rust, H); for (let i = 0; i < 5; i++) uf.box(9 + i * .45, H + .86 + i * .005, -8.9 + (i % 2) * .2, .36, .01, .48, [M.cream, M.white, M.rose, M.sky, M.white][i], { ry: i - 2 });
  uf.box(20.6, H, -2.2, .12, 2.3, 1.2, M.gold); uf.box(20.52, H + .12, -2.2, .05, 2.05, .98, M.sky); solid(20.6, -2.2, .3, 1.2, H, H + 2.3); bookcase(uf, 20.5, .9, 2, 1.5, { ry: -Math.PI / 2, y: H }); plant(uf, 8.1, 2, 1.1, H, M.rose); plant(uf, 15.2, -9.2, .9, H, M.white);
  // макет сцены, которую Нона мастерит
  table(uf, 13.4, .9, 2.4, 1.3, .7, M.wood, H); uf.box(13.4, H + .7, .6, 1.8, 1, .06, M.sky); uf.box(13.4, H + .7, 1, 1.8, .12, .8, M.paper); uf.box(12.6, H + .82, .75, .18, .85, .1, M.rust); uf.box(14.2, H + .82, .75, .18, .85, .1, M.rust); uf.ball(13.4, H + 1.35, .68, .16, M.gold, { seg: 12 });

  // ════ КРЫША: купола «небесно-медные» ════
  const r = new Kit(gRoof); r.box(0, 8.75, -4, 42.6, .3, 40.4, M.paper); rail(r, [[-21, 16], [-4.2, 16]], 9.05, { collide: false, gap: .9 }); rail(r, [[4.2, 16], [21, 16]], 9.05, { collide: false, gap: .9 });
  const dome = (x, z, R, hh) => { r.cyl(x, 9.05, z, R * 1.05, R * 1.05, hh, M.paper, { seg: 28 }); r.cyl(x, 9.05 + hh, z, R * 1.12, R * 1.12, .2, M.gold, { seg: 28 }); const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; pts.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R * .95)); } const g = new THREE.LatheGeometry(pts, 28); r.geo(g, M.copper, new M4().setPosition(x, 9.25 + hh, z)); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; const c = new THREE.CatmullRomCurve3(pts.slice(0, 12).map(p => new V3(Math.cos(a) * p.x * 1.01, p.y * 1.01, Math.sin(a) * p.x * 1.01))); r.geo(new THREE.TubeGeometry(c, 10, .07, 4), M.paper, new M4().setPosition(x, 9.25 + hh, z), { edges: false }); } const y = 9.25 + hh + R * .95; r.cyl(x, y - .1, z, R * .16, R * .13, .7, M.paper); r.ball(x, y + .85, z, R * .13, M.gold); r.cyl(x, y + .8, z, .06, .01, 1.5, M.gold, { seg: 6 }); };
  dome(0, 3, 6.4, 2.2); dome(-17.2, 11, 3.5, .9); dome(17.2, 11, 3.5, .9);

  // ════ ОСТРОВ И САД ════
  const o = new Kit(gOut); const ro = (y, h, k, m) => { const p = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, j = .93 + ((i * 7) % 5) * .035; p.push([Math.cos(a) * 29 * k * j, -2.5 + Math.sin(a) * 33.5 * k * j]); } o.shape(p, y, h, m); };
  ro(-1.9, 1.3, 1, M.grass); ro(-3.6, 1.7, .97, M.rock); ro(-6, 2.4, .86, M.rock2); ro(-9, 3, .68, M.rock); ro(-12.5, 3.5, .44, M.rock2); ro(-16, 3.5, .2, M.rock);
  for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, x = Math.cos(a) * 26, z = -2.5 + Math.sin(a) * 30; if (z > 15 && Math.abs(x) < 18 || Math.abs(x) < 22.3 && z > -25 && z < 16) continue; const s = T.rnd(1.6, .9), y = -.6; o.cyl(x, y, z, .12 * s, .09 * s, 1.2 * s, M.dark, { seg: 7 }); const m = [M.leaf, M.leaf2, M.rose, M.leaf, M.white][i % 5]; o.ball(x, y + 1.8 * s, z, .95 * s, m, { seg: 12 }); o.ball(x + .5 * s, y + 1.4 * s, z + .2, .6 * s, m, { seg: 10 }); o.ball(x - .5 * s, y + 1.5 * s, z - .1, .65 * s, m, { seg: 10 }); }
  o.done(); b.done(); uf.done(); bal.done(); r.done(); W.forEach(w => w.finish());
  // балкон умеет становиться прозрачным, когда Нона под ним
  world.balcMats = []; gBalc.traverse(m => { if (m.material) { m.material = m.material.clone(); m.material.transparent = true; world.balcMats.push([m.material, m.material.opacity]); } });
  world.picture = (k, ...a) => { const kit = new Kit(k); picture(kit, ...a); return kit.done(); }; world.wallsBy = { libN, livN, stN, noN };
  return world;
}
