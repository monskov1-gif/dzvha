// Все текстуры рисуются на canvas: белая бумага, чернильные линии, немного золота — как на макете.
import * as THREE from '../vendor/three.module.min.js';

export const INK = '#5d5573';
export const GOLD = '#d9a94e';

let seed = 7;
export const rnd = (a = 1, b = 0) => { seed = (seed * 16807) % 2147483647; return b + (a - b) * (seed / 2147483647); };

export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h); return c;
}
export function tex(w, h, draw, repeat = true) {
  const t = new THREE.CanvasTexture(canvas(w, h, draw));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const paper = (g, w, h, c) => {
  g.fillStyle = c; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,110,160,${rnd(.035)})`; g.fillRect(rnd(w), rnd(h), rnd(40, 4), rnd(3, 1)); }
};

// стена: период 4.2 м. Снизу панель в полоску, сверху кирпич — с референса макета
export const wallTex = () => tex(1024, 1024, (g, w, h) => {
  paper(g, w, h, '#fbf8f4');
  const split = 760, rows = 13, rh = split / rows;
  g.strokeStyle = INK; g.lineWidth = 2.2;
  for (let r = 0; r < rows; r++) {
    const bw = w / 8, off = r % 2 ? bw / 2 : 0;
    for (let i = -1; i < 9; i++) {
      const x = i * bw + off, y = r * rh;
      if (rnd() < .16) { g.fillStyle = ['#eef1fb', '#f8ecea', '#f5efdf'][Math.floor(rnd(3))]; g.fillRect(x, y, bw, rh); }
      g.globalAlpha = .62; g.strokeRect(x + rnd(1.5), y + rnd(1.5), bw, rh); g.globalAlpha = 1;
    }
  }
  g.fillStyle = '#f4f1f6'; g.fillRect(0, split, w, h - split);
  g.fillStyle = '#e4dfeb'; for (let x = 0; x < w; x += 32) g.fillRect(x, split + 30, 13, h - split - 62);
  g.strokeStyle = INK; g.lineWidth = 2; for (let x = 0; x < w; x += 32) g.strokeRect(x, split + 30, 13, h - split - 62);
  g.fillStyle = '#fff'; g.fillRect(0, split - 6, w, 26); g.fillRect(0, h - 26, w, 26);
  g.lineWidth = 4; for (const y of [split - 6, split + 20, h - 26]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = GOLD; g.lineWidth = 4; g.beginPath(); g.moveTo(0, split + 7); g.lineTo(w, split + 7); g.stroke();
});

export const paveTex = (base = '#f6f2ee', tints = ['#e9ecf8', '#f6e9e4', '#efe9dc']) => tex(512, 512, (g, w, h) => {
  paper(g, w, h, base); g.strokeStyle = INK; g.lineWidth = 1.6;
  const n = 8, s = w / n;
  for (let r = 0; r < n * 2; r++) for (let i = -1; i <= n; i++) {
    const x = i * s + (r % 2 ? s / 2 : 0), y = r * s / 2;
    if (rnd() < .3) { g.fillStyle = tints[Math.floor(rnd(3))]; g.fillRect(x, y, s, s / 2); }
    g.globalAlpha = .5; g.strokeRect(x, y, s, s / 2); g.globalAlpha = 1;
  }
});
export const parquetTex = () => tex(512, 512, (g, w, h) => {
  paper(g, w, h, '#efe3d2'); g.strokeStyle = '#8c7566'; g.lineWidth = 1.4;
  const s = 128;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) for (let k = 0; k < 4; k++) {
    g.fillStyle = ['#f3e8d8', '#e9d9c3', '#eee0cc', '#e5d3bd'][Math.floor(rnd(4))];
    const v = (x + y) % 2, a = v ? [x * s + k * 32, y * s, 32, s] : [x * s, y * s + k * 32, s, 32];
    g.fillRect(...a); g.globalAlpha = .55; g.strokeRect(...a); g.globalAlpha = 1;
  }
});
export const marbleTex = () => tex(1024, 1024, (g, w, h) => {
  paper(g, w, h, '#f9f8fc');
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = `rgba(150,160,205,${rnd(.28, .06)})`; g.lineWidth = rnd(5, 1); g.beginPath();
    let x = rnd(w), y = rnd(h); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += rnd(160, -60); y += rnd(120, -90); g.lineTo(x, y); } g.stroke();
  }
  g.strokeStyle = INK; g.globalAlpha = .55; g.lineWidth = 2.5;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.strokeRect(x * 256, y * 256, 256, 256);
    g.fillStyle = GOLD; g.save(); g.translate(x * 256, y * 256); g.rotate(Math.PI / 4); g.fillRect(-15, -15, 30, 30); g.strokeRect(-15, -15, 30, 30); g.restore();
  }
});
export const carpetTex = (c1 = '#a9604a', c2 = '#f3d9bd') => tex(256, 512, (g, w, h) => {
  g.fillStyle = c1; g.fillRect(0, 0, w, h);
  g.strokeStyle = c2; g.lineWidth = 8; for (const x of [18, w - 18]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.lineWidth = 3; for (const x of [36, w - 36]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (const y of [128, 384]) { star(g, w / 2, y, 46, 18, 8); g.fillStyle = c2; g.fill(); star(g, w / 2, y, 24, 10, 8); g.fillStyle = c1; g.fill(); }
  for (const y of [0, 256, 512]) { star(g, w / 2, y, 18, 6, 4); g.fillStyle = c2; g.fill(); }
});
export const waterTex = () => tex(512, 512, (g, w, h) => {
  g.fillStyle = '#a9e1ee'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = rnd(w), y = rnd(h), r = rnd(46, 12); g.strokeStyle = `rgba(255,255,255,${rnd(.75, .2)})`; g.lineWidth = rnd(4, 1);
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .42, 0, rnd(2), 3.5 + rnd(2)); g.stroke(); }
  }
});
export const windowTex = (night = false) => tex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fdcf7'); gr.addColorStop(.55, '#dff3fb'); gr.addColorStop(1, '#fdebd9');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const cols = ['#f7c9b8', '#bfe3f5', '#f9e3a8', '#d6cdf2'];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if (rnd() < .42) { g.globalAlpha = .55; g.fillStyle = cols[Math.floor(rnd(4))]; g.fillRect(x * 64, y * 64, 64, 64); }
  g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 5;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, h * .32); g.lineTo(i * 64, h); g.stroke(); }
  for (let y = 210; y < h; y += 62) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (const x of [64, 192]) { g.beginPath(); g.moveTo(x - 64, 200); g.quadraticCurveTo(x - 60, 130, x, 105); g.quadraticCurveTo(x + 60, 130, x + 64, 200); g.stroke(); }
  g.beginPath(); g.arc(w / 2, 82, 40, 0, 7); g.fillStyle = '#fff1c9'; g.fill(); g.stroke(); star(g, w / 2, 82, 36, 13, 8); g.fillStyle = GOLD; g.fill(); g.lineWidth = 2; g.stroke();
}, false);

export function star(g, x, y, R, r, n, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath();
}

// восемь знаков на солнечном календаре
export const GLYPHS = ['sun', 'book', 'dove', 'lily', 'moon', 'star', 'key', 'wing'];
export const GLYPH_RU = { sun: 'солнце', book: 'книга', dove: 'голубь', lily: 'лилия', moon: 'луна', star: 'звезда', key: 'ключ', wing: 'крыло' };
export function glyph(g, name, x, y, s, fill = INK) {
  g.save(); g.translate(x, y); g.scale(s / 50, s / 50); g.fillStyle = fill; g.strokeStyle = fill; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round';
  const P = d => new Path2D(d);
  if (name === 'sun') { g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(25, 0); g.lineTo(38, 0); g.stroke(); } }
  if (name === 'book') { g.stroke(P('M0-20C-12-32-30-30-38-26V22C-28 18-12 18 0 28C12 18 28 18 38 22V-26C30-30 12-32 0-20V28')); g.lineWidth = 4; g.stroke(P('M-28-12H-12M-28 0H-12M12-12H28M12 0H28')); }
  if (name === 'dove') g.fill(P('M-40-6C-30-24-14-22-8-10C-2-30 16-40 36-38C34-20 26-10 18-4C30 0 36 8 42 20C24 24 2 30-14 18C-26 14-28 0-40-6Z'));
  if (name === 'lily') { g.fill(P('M0-40C14-20 14 2 0 16C-14 2-14-20 0-40Z')); g.fill(P('M-36-16C-16-16-4 0-2 18C-22 18-36 4-36-16Z')); g.fill(P('M36-16C16-16 4 0 2 18C22 18 36 4 36-16Z')); g.stroke(P('M0 18V38M-16 32H16')); }
  if (name === 'moon') g.fill(P('M12-36A36 36 0 1 0 34 20A30 30 0 1 1 12-36Z'));
  if (name === 'star') { star(g, 0, 0, 42, 11, 4); g.fill(); star(g, 0, 0, 22, 9, 4, -Math.PI / 4); g.fill(); }
  if (name === 'key') { g.beginPath(); g.arc(0, -22, 13, 0, 7); g.stroke(); g.stroke(P('M0-9V38M0 22H14M0 36H18')); }
  if (name === 'wing') g.fill(P('M-36 24C-34-16-6-38 38-34C32-24 26-20 20-18C28-16 30-14 32-12C24-4 16-2 10-2C16 2 18 4 20 6C8 14-4 12-10 12C-16 20-26 26-36 24Z'));
  g.restore();
}

export function drawMosaic(g, w) {
  const c = w / 2, R = w / 2; g.clearRect(0, 0, w, w); g.save(); g.translate(c, c); g.lineJoin = 'round';
  g.fillStyle = '#fdfaf5'; g.beginPath(); g.arc(0, 0, R * .985, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = w / 250; g.stroke();
  for (let i = 0; i < 8; i++) { // лучи
    g.save(); g.rotate(i * Math.PI / 4);
    g.beginPath(); g.moveTo(-R * .13, -R * .7); g.lineTo(0, -R * .97); g.lineTo(R * .13, -R * .7); g.closePath(); g.fillStyle = INK; g.fill();
    g.beginPath(); g.moveTo(-R * .07, -R * .7); g.lineTo(0, -R * .86); g.lineTo(R * .07, -R * .7); g.closePath(); g.fillStyle = GOLD; g.fill();
    g.rotate(Math.PI / 8); g.beginPath(); g.arc(-R * .05, -R * .76, R * .05, 2, 7.2); g.arc(R * .05, -R * .76, R * .05, 2.2, 7.4); g.lineWidth = w / 130; g.stroke(); g.restore();
  }
  const ring = (r, f) => { g.beginPath(); g.arc(0, 0, R * r, 0, 7); g.fillStyle = f; g.fill(); g.stroke(); };
  g.lineWidth = w / 260; ring(.74, INK); ring(.71, '#fdfaf5');
  for (let i = 0; i < 64; i++) { g.save(); g.rotate(i * Math.PI / 32); g.fillStyle = i % 2 ? INK : GOLD; g.fillRect(-R * .014, -R * .7, R * .028, R * .04); g.restore(); }
  ring(.64, '#dcebf8');
  GLYPHS.forEach((n, i) => {
    g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * .64, -Math.PI / 2 - Math.PI / 8, -Math.PI / 2 + Math.PI / 8); g.closePath();
    g.fillStyle = i % 2 ? '#f8ead2' : '#dcebf8'; g.fill(); g.stroke(); glyph(g, n, 0, -R * .5, R * .17); g.restore();
  });
  ring(.36, INK); ring(.34, '#fdfaf5');
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.beginPath(); g.moveTo(-R * .03, -R * .33); g.lineTo(0, -R * .25); g.lineTo(R * .03, -R * .33); g.fillStyle = i % 2 ? GOLD : INK; g.fill(); g.restore(); }
  star(g, 0, 0, R * .24, R * .1, 8); g.fillStyle = GOLD; g.fill(); g.stroke(); star(g, 0, 0, R * .14, R * .06, 8, 0); g.fillStyle = '#fdfaf5'; g.fill(); g.stroke();
  g.restore();
}

export const cloudTex = i => tex(512, 256, (g, w, h) => {
  const blobs = []; for (let k = 0; k < 22; k++) { const x = rnd(w * .82, w * .18), e = 1 - Math.abs(x - w / 2) / (w / 2); blobs.push([x, h * .72 - rnd(e * 95), 18 + e * rnd(62, 22)]); }
  const pass = (dy, c, k) => { g.fillStyle = c; for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y + dy, r * k, 0, 7); g.fill(); } };
  pass(8, '#c9d6f3', 1); pass(0, '#e9effc', .98); pass(-9, '#ffffff', .86);
  g.globalCompositeOperation = 'destination-out'; const gr = g.createLinearGradient(0, h * .62, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.85, '#000'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
}, false);

// Барьер времён — огромный циферблат в небе. Каждая перемотка оставляет на нём трещину.
export function drawBarrier(g, w, cracks) {
  const R = w / 2; g.clearRect(0, 0, w, w); g.save(); g.translate(R, R); g.strokeStyle = 'rgba(255,255,255,.95)'; g.fillStyle = 'rgba(255,255,255,.95)';
  const ring = (r, lw) => { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, R * r, 0, 7); g.stroke(); };
  ring(.96, 10); ring(.91, 3); ring(.76, 3); ring(.73, 7); ring(.46, 3);
  for (let i = 0; i < 120; i++) { g.save(); g.rotate(i * Math.PI / 60); g.fillRect(-2, -R * .9, 4, R * (i % 10 ? .03 : .07)); g.restore(); }
  g.font = `${R * .11}px Georgia,serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { g.save(); g.rotate(i * Math.PI / 6); g.fillText(t, 0, -R * .815); g.restore(); });
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.lineWidth = 3; g.beginPath(); g.moveTo(0, -R * .73); g.lineTo(R * .12, -R * .46); g.lineTo(0, -R * .2); g.lineTo(-R * .12, -R * .46); g.closePath(); g.stroke(); g.restore(); }
  for (let i = 0; i < cracks; i++) {
    const a = [1.2, 2.3, .3, 3.3, 5.2][i % 5]; let r = R * .97, t = a; const pts = [[Math.cos(t) * r, Math.sin(t) * r]];
    for (let k = 0; k < 9; k++) { r -= R * .07; t += (k % 2 ? 1 : -1) * (.05 + (k * 37 % 10) / 130); pts.push([Math.cos(t) * r, Math.sin(t) * r]); }
    for (const [c, lw] of [['rgba(255,120,90,.55)', 22], ['#8a2f3c', 7]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); pts.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](...p)); g.stroke(); }
  }
  g.restore();
}
export const glowTex = () => tex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,240,200,.7)'); r.addColorStop(1, 'rgba(255,230,170,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }, false);
