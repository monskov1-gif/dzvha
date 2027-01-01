// Персонажи — пиксель-арт по референсам пользователя: разворот 3/4, тонкие ноги, сливово-синие тени, крошечное лицо.
// Детали растеризуются без сглаживания в сетку 72×90 и сами получают контур, свет и тень. Все смотрят вправо; влево — отражением.
import * as THREE from '../vendor/three.module.min.js';

export const PW = 72, PH = 90;
const OY = 6, UP = 4, tmp = document.createElement('canvas'); tmp.width = PW; tmp.height = PH; const tg = tmp.getContext('2d', { willReadFrequently: true });
// палитры: [свет, база, тень, линия] — тень всегда уходит в сливовый и синий, как на референсе
const R = {
  skin: ['#fff3e6', '#fbdcc8', '#d99a9c', '#7d3f58'], skinK: ['#f6e6e4', '#e2c8cb', '#a98aa8', '#583a5c'],
  black: ['#6b4762', '#3b2338', '#281a33', '#1b1029'], kblack: ['#5c5476', '#332b46', '#241f3a', '#171228'],
  rust: ['#c47a50', '#964a39', '#5f2a42', '#35183a'], peach: ['#ffe9cc', '#f3c49c', '#bb7a80', '#6b3a52'], leather: ['#7a4c50', '#4a2a3a', '#2f2040', '#1e1230'],
  white: ['#ffffff', '#f4ebe6', '#b3a6cf', '#5d4c82'], far: ['#d9cfe6', '#b9add4', '#8a7db4', '#4b3d72'], grey: ['#d8d6e6', '#a6a2c0', '#6c6696', '#38305c'], greyF: ['#8f8ab0', '#78729e', '#555080', '#2e2850'], silver: ['#fdf8f2', '#d9d2e4', '#988dbd', '#4f4378'],
  ash: ['#f7e6d8', '#d8bdb2', '#9a7c98', '#553d64'], red: ['#f58a55', '#cb4a33', '#842443', '#47153a'], gold: ['#fff2a6', '#eeb84c', '#b0643f', '#623048'], crest: ['#e08a70', '#b8524c', '#762b4c', '#431a3c'], coat: ['#5a4864', '#392c48', '#26203c', '#171229'], navy: ['#4a4a74', '#343055', '#26224a', '#171534']
};
const mix = (a, b, k) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const cool = r => r.map(c => mix(c, '#3a3470', .42)); // дальние руки и ноги — в синей тени

class Px {
  constructor() { this.d = new Array(PW * PH).fill(null); }
  set(x, y, c) { x = Math.round(x); y = Math.round(y) + OY; if (x >= 0 && y >= 0 && x < PW && y < PH) this.d[y * PW + x] = c; return this; }
  part(path, ramp, { dx = 0, dy = 0, rot = 0, px = 36, py = 40, m = 1, line = true, soft = 1 } = {}) {
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, PW, PH); if (m < 0) { tg.translate(PW, 0); tg.scale(-1, 1); }
    tg.translate(Math.round(dx), Math.round(dy) + OY); if (rot) { tg.translate(px, py); tg.rotate(rot); tg.translate(-px, -py); }
    tg.fillStyle = '#000'; tg.fill(new Path2D(path)); const a = tg.getImageData(0, 0, PW, PH).data, on = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && a[(y * PW + x) * 4 + 3] > 120;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (on(x, y)) {
      const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1); let c = ramp[1];
      // свет падает спереди-сверху: тень копится сзади (слева) и внизу, как на референсе
      if (!on(x - 3 * soft, y + 1) || !on(x - 1, y + 3 * soft)) c = ramp[2]; else if (!on(x + 2, y - 2)) c = ramp[0];
      if (edge && line) c = !on(x + 1, y) && on(x, y + 1) ? ramp[2] : ramp[3]; this.d[y * PW + x] = c;
    } return this;
  }
  line(pts, c) { for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i], [X, Y] = pts[i + 1], n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1) | 0; for (let k = 0; k <= n; k++) this.set(x + (X - x) * k / n, y + (Y - y) * k / n, c); } return this; }
  map(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => pal[ch] && this.set(x + i, y + j, pal[ch]))); return this; }
  outline(c) { const s = this.d.slice(), q = (a, b) => a >= 0 && b >= 0 && a < PW && b < PH && s[b * PW + a]; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (!s[y * PW + x] && (q(x - 1, y) || q(x + 1, y) || q(x, y - 1) || q(x, y + 1))) this.d[y * PW + x] = c; return this; }
  blit(g, ox, oy, k) { for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const c = this.d[y * PW + x]; if (c) { g.fillStyle = c; g.fillRect(ox + x * k, oy + y * k, k, k); } } }
}

// Каркас: голова 36±10 × 12–33, плечи y 35, пояс 47, колени 65, подошва 79.
export function drawChar(who, { back = false, t = 0, walk = 0, blink = false, glide = false, flap = 0 } = {}) {
  const p = new Px(), s = Math.sin(t), stride = walk * s, nona = who === 'nona', kr = who === 'kronos', gown = !nona && !kr;
  const bob = walk ? -Math.round(Math.abs(Math.cos(t)) * 1.6) : s > .3 ? 1 : 0, u = bob - (kr ? 3 : 0), lean = walk ? 1 : 0, lag = walk ? Math.round(-2 - Math.cos(t) * 1.2) : Math.round(s * .6), o = { dy: u }, H = { nona: R.black, kronos: R.kblack, hera: R.ash, aphrodite: R.red, athena: R.black }[who], skin = kr ? R.skinK : R.skin;

  const wing = (ramp, m, dx, big) => { const rot = (glide ? .5 : 0) + flap * .2, q = { m, dx: dx + (m > 0 ? lag * .4 : 0), dy: u, rot, px: 31, py: 39 };
    if (nona) { // раскрытые белые крылья
      p.part('M32 38C27 30 19 23 6 21C4 25 6 28 9 31C5 34 7 39 11 41C10 45 13 48 18 48C21 52 28 49 32 44Z', ramp, q);
      if (!rot) { p.line([[10, 31 + u], [18, 34 + u], [26, 40 + u]].map(([x, y]) => [(m < 0 ? 71 - x : x) + q.dx, y]), ramp[2]); p.line([[12, 41 + u], [20, 41 + u], [27, 43 + u]].map(([x, y]) => [(m < 0 ? 71 - x : x) + q.dx, y]), ramp[2]); }
      p.part('M33 41C28 32 21 27 12 24C12 29 15 32 19 34C22 38 27 42 32 43Z', ramp, { ...q, line: false });
    } else { // сложенные, как плащ
      p.part('M34 35C29 29 22 29 19 35C13 39 11 48 12 57C11 63 13 68 15 72C17 69 18 66 19 63C20 67 22 69 24 69C25 66 26 63 26 60C28 62 30 61 31 59C33 51 34 43 34 35Z', ramp, { ...q, rot: flap * .06 });
      p.line([[19, 40 + u], [18, 50 + u], [19, 61 + u]].map(([x, y]) => [(m < 0 ? 71 - x : x) + q.dx, y]), ramp[2]); p.line([[25, 42 + u], [25, 58 + u]].map(([x, y]) => [(m < 0 ? 71 - x : x) + q.dx, y]), ramp[2]);
    } };
  const WN = kr ? R.grey : nona ? R.white : R.silver, WF = kr ? R.greyF : R.far;

  const leg = (near) => { const a = near ? 1 : -1, k = stride * a, rot = glide ? (near ? .5 : .28) : -k * .55, lift = walk && Math.cos(t) * a > 0 ? -2 : 0, x = near ? 32 : 37, c = near ? r => r : cool, q = { dx: back ? (near ? 0 : 0) : 0, dy: u * .5 + lift, rot, px: x + 1, py: 55 };
    if (gown) { p.part(`M${x - 1} 75H${x + 3}C${x + 6} 76 ${x + 6} 78 ${x + 5} 79H${x - 1}Z`, c(who === 'hera' ? R.silver : R.gold), { dx: Math.round(-k * -2.6), dy: lift * .5 }); return; }
    if (nona) p.part(`M${x - 1} 54H${x + 3}V68H${x - 1}Z`, c(skin), q);
    p.part(nona ? `M${x - 1} 65H${x + 3}V75C${x + 6} 75 ${x + 7} 77 ${x + 6} 79H${x - 1}Z` : `M${x - 1} 54H${x + 4}V75C${x + 6} 75 ${x + 7} 77 ${x + 6} 79H${x - 1}Z`, c(R.leather), q); if (nona && !rot) p.line([[x - 1, 66], [x + 2, 66]], R.rust[near ? 1 : 2]); };

  const arm = near => { const a = near ? -1 : 1, rot = glide ? (near ? .9 : -1) : -stride * a * .6 - (walk ? .1 : 0), x = near ? 32 : 38, c = near ? r => r : cool, q = { dy: u, rot, px: x + 1, py: 37 };
    if (nona) { p.part(`M${x - 1} 38H${x + 3}C${x + 4} 43 ${x + 4} 47 ${x + 5} 51H${x - 2}C${x - 2} 46 ${x - 1} 42 ${x - 1} 38Z`, c(R.peach), q); p.part(`M${x} 50H${x + 3}V54H${x}Z`, c(skin), q); p.part(`M${x - 3} 39C${x - 2} 34 ${x + 3} 34 ${x + 4} 39C${x + 2} 42 ${x - 1} 42 ${x - 3} 39Z`, c(R.rust), q); }
    else if (kr) { p.part(`M${x - 2} 37H${x + 4}C${x + 5} 44 ${x + 5} 50 ${x + 5} 56H${x - 2}Z`, c(R.coat), q); p.part(`M${x} 55H${x + 4}V59H${x}Z`, c(R.silver), q); }
    else { p.part(`M${x - 1} 37H${x + 3}L${x + 3} 53H${x}Z`, c(skin), q); p.part(`M${x - 1} 45H${x + 3}V51H${x - 1}Z`, c(R.white), q); if (who === 'aphrodite') p.part(`M${x - 2} 42H${x + 4}V45H${x - 2}Z`, c(R.gold), q); if (who === 'athena') p.part(`M${x - 3} 39C${x - 2} 33 ${x + 4} 33 ${x + 5} 40Z`, c(R.silver), q); } };

  const hairBack = () => {
    if (nona) { p.part(`M26 18C17 17 14 26 15 34C15 42 9 47 ${10 + lag} 55C${11 + lag} 60 ${17 + lag} 60 ${19 + lag} 55C21 49 24 43 24 35C25 29 26 25 28 22Z`, H, o); p.part(`M28 24C25 34 ${24 + lag} 46 ${23 + lag} 55C${27 + lag} 59 ${33 + lag} 58 37 52L37 28Z`, H, o); p.line([[18, 26 + u], [18, 38 + u], [14 + lag, 52 + u]], H[0]); }
    if (kr) p.part(`M27 24C23 31 25 37 21 43L26 42L${23 + lag} 50L29 45L31 51L36 42L37 28Z`, H, o);
    if (who === 'hera') p.part(`M27 22C20 30 25 36 20 42C17 48 ${23 + lag} 50 ${20 + lag} 56C26 61 34 58 38 52L38 28Z`, H, o);
    if (who === 'aphrodite') { p.part(`M27 20C19 32 ${19 + lag} 50 ${18 + lag} 68C24 73 33 72 38 66L38 28Z`, H, o); p.line([[24, 34 + u], [22 + lag, 64 + u]], H[0]); p.line([[30, 40 + u], [28 + lag, 66 + u]], H[0]); }
  };

  const body = () => { const q = lag * .5, y = v => v + u;
    if (nona) {
      p.part(`M31 ${y(46)}C27 50 ${22 + q} 55 ${20 + q} 61L24 63L28 61L32 63L36 61L40 63L44 61L${48 + q} 60C47 54 43 50 40 ${y(46)}Z`, R.rust); for (const [a, b] of [[32, 27], [35, 34], [38, 42]]) p.line([[a, 49 + u], [b + q, 60]], R.rust[3]); p.line([[21 + q, 60], [27, 60], [33, 61], [41, 61], [47 + q, 59]], R.peach[1]);
      p.part('M31 34H39C41 38 41 43 40 47H31C29 43 29 38 31 34Z', R.rust, o); p.part('M31 41L36 44L41 41V48H31Z', R.leather, o); if (!back) { p.map(36, 35 + u, ['w.w', '.w.', 'w.w', '.w.', 'w.w'], { w: R.peach[0] }); }
      else p.map(34, 37 + u, ['a.a', '.a.', 'a.a', '.a.'], { a: R.peach[1] });
    } else if (kr) {
      p.part(`M31 ${y(44)}C27 54 ${24 + q} 64 ${21 + q} 74L30 72L36 74L38 66L41 74L${46 + q} 72C45 62 42 52 41 ${y(44)}Z`, R.coat); p.line([[37, 47 + u], [37, 66]], R.coat[3]); p.line([[31, 52 + u], [27 + q, 71]], R.coat[0]);
      p.part('M30 34H40C42 39 42 45 41 48H30C28 43 28 38 30 34Z', R.navy, o); p.part('M28 41C27 34 32 31 37 31C42 32 45 36 44 41C41 42 39 40 37 42C34 40 31 43 28 41Z', R.grey, o);
      if (!back) { p.map(36, 43 + u, ['.c.', 'c.c', '.c.', 'www', 'wgw', 'www'], { c: '#c9cbe2', w: '#eef0fa', g: '#7f86b8' }); }
    } else {
      p.part(`M31 ${y(45)}C28 54 ${25 + q} 66 ${22 + q} 77H${46 + q}C45 66 42 54 40 ${y(45)}Z`, R.white); for (const [a, b] of [[32, 27], [35, 34], [38, 41]]) p.line([[a, 49 + u], [b + q, 75]], R.white[2]);
      p.part('M31 34H39C41 38 40 43 40 47H31C29 42 29 38 31 34Z', R.white, o);
      if (who === 'hera') { p.line([[31, 36 + u], [40, 44 + u]], R.white[3]); p.part('M37 46L42 62L39 60L37 64L35 47Z', R.silver, o); p.line([[31, 47 + u], [40, 47 + u]], R.gold[1]); }
      if (who === 'aphrodite') { p.part('M30 42H41V46H30Z', R.gold, o); p.map(34, 34 + u, ['g.g.g.', '.gege.'], { g: R.gold[1], e: '#5fa88a' }); p.map(35, 48 + u, ['w..w', '.ww.', 'w..w'], { w: R.white[3] }); }
      if (who === 'athena') { p.part('M30 40H41V47H30Z', R.gold, o); p.map(35, 42 + u, ['.w.', 'www', '.w.'], { w: '#fffbe0' }); }
    } p.map(back ? 34 : 35, 32 + u, ['ss', 'ss', 'hh'], { s: skin[2], h: skin[1] }); };

  const ear = (near, m = 1) => { const q = { dy: u, dx: near ? 0 : 9, m };
    if (kr) { if (near) { p.part('M31 15C25 12 20 17 21 25C21 32 25 36 29 38C31 34 32 29 32 24Z', R.kblack, q); if (m > 0) p.line([[25, 18 + u], [25, 30 + u]], R.kblack[0]); } return; }
    if (near) p.part('M32 25C30 17 25 12 15 11C15 14 17 16 18 18C16 20 18 23 20 24C20 28 26 32 31 29Z', R.white, q); else p.part('M33 18C34 13 38 9 42 8C43 11 42 15 39 19Z', R.far, { dy: u }); if (near && m > 0) p.line([[20, 18 + u], [27, 22 + u]], R.white[2]); };

  const head = () => {
    const hx = lean;
    if (back) { p.part('M26 25C24 14 29 8 36 8C43 8 48 14 46 25C47 32 42 35 36 35C30 35 25 32 26 25Z', H, o); for (const [a, b] of [[31, 29], [36, 36], [41, 43]]) p.line([[a, 12 + u], [b, 30 + u]], H[0]); if (!kr) { ear(true); ear(true, -1); } else { ear(true); ear(true, -1); } }
    else {
      const q = { dy: u, dx: hx }; if (!kr) ear(false);
      p.part('M28 22C28 31 32 34 37 34C43 34 46 30 46 23C46 15 28 15 28 22Z', skin, q);
      const ey = 25 + u, lash = '#35182f', eyes = { nona: ['#c9303a', '#3f7fe8'], kronos: ['#8fa6ec', '#8fa6ec'], aphrodite: ['#6f9f45', '#6f9f45'], athena: ['#8b7bb0', '#8b7bb0'] }[who];
      if (who === 'hera' || blink) { p.map(36 + hx, ey + 2, ['l..l...l..l', '.ll.....ll.'], { l: lash }); }
      else { p.map(36 + hx, ey, ['lll.', 'lew.', 'lew.', '.e..'], { l: lash, e: eyes[0], w: '#fff' }); p.map(43 + hx, ey, ['ll', 'we', 'we', '.e'], { l: lash, e: eyes[1], w: '#fff' }); }
      p.map(34 + hx, 30 + u, ['bb........b'], { b: '#f0a097' }); p.map(41 + hx, 31 + u, ['cc'], { c: '#a8505a' }); if (kr) { p.map(35 + hx, ey, ['ffffff.ffff', 'f....fff..f', 'f....f.f..f', 'f....f.f..f', 'ffffff.ffff'], { f: '#77759c' }); }
      const fr = { // чёлка в повороте
        nona: 'M26 26C23 13 30 7 37 7C45 7 49 14 47 26L45 21L44 24L42 19L40 25L38 20L35 27L33 22L32 31C31 35 29 38 28 40C25 36 26 31 26 26Z',
        kronos: 'M26 27C23 13 29 6 36 7C40 4 45 6 46 9C50 13 49 20 47 28L45 22L43 27L41 21L39 29L36 22L34 30L32 25L30 34L27 33Z',
        hera: 'M26 25C23 13 30 7 37 7C45 7 49 14 47 24C43 24 40 23 37 20C35 24 33 26 32 31C31 35 28 36 27 35C25 32 26 29 26 25Z',
        aphrodite: 'M26 25C23 13 30 7 37 7C45 7 49 14 47 27C48 33 48 38 46 42C45 36 46 31 45 25C41 24 39 21 37 17C35 22 33 25 32 30C32 37 31 42 28 46C25 39 26 32 26 25Z',
        athena: 'M28 25C27 15 31 11 37 11C43 11 47 15 46 24L44 21L42 25L40 20L38 25L36 21L33 27L32 23L31 32L28 31Z' }[who];
      p.part(fr, H, q); p.line([[31, 12 + u], [29, 20 + u]].map(([x, y]) => [x + hx, y]), H[0]); p.line([[36, 10 + u], [34, 17 + u]].map(([x, y]) => [x + hx, y]), H[0]); p.line([[42, 11 + u], [43, 16 + u]].map(([x, y]) => [x + hx, y]), H[0]);
      if (nona) { p.part('M46 18C50 26 50 33 48 39C46 34 46 28 45 22Z', H, q); p.map(38, 4 + u, ['.a.', 'a..', 'a..'], { a: H[0] }); }
    }
    if (who === 'athena') { p.part(back ? 'M25 26C23 12 29 5 36 5C43 5 49 12 47 26C42 29 30 29 25 26Z' : 'M25 27C22 12 29 5 37 5C45 5 50 12 48 25L45 20C43 15 39 14 35 15C31 17 31 22 31 27L29 33L25 31Z', R.silver, o); p.part('M16 20C15 7 27 -1 43 3C46 4 46 7 44 8C34 5 25 9 22 22Z', R.crest, { dy: u + 1 }); if (!back) p.map(27, 20 + u, ['gg', 'g.', 'g.'], { g: R.gold[1] }); }
    if (who === 'aphrodite') { for (let i = -3; i <= 3; i++) { const a = i * .33 + .05, x = 36 + Math.sin(a) * 11, y = 19 + u - Math.cos(a) * 11; p.line([[x, y], [36 + Math.sin(a) * 17, 19 + u - Math.cos(a) * 17]], R.gold[1]); } p.part('M27 14C31 7 42 7 46 14C41 11 32 11 27 14Z', R.gold, o); if (!back) p.map(29, 12 + u, ['.gg.', 'gddg', 'gdhg', '.gg.'], { g: R.gold[1], d: R.gold[2], h: R.gold[0] }); }
    if (who === 'hera' && !back) for (let i = 0; i < 9; i++) p.set(30 + i * 2 + hx, 18 + u + Math.sin(i / 8 * 3.14) * 3, i % 2 ? '#fff' : '#cdbbe8');
    if (!back) ear(true);
  };
  const halo = front => {
    if (nona && front) { for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36; p.set(36 + Math.cos(a) * 14, 5 + u + Math.sin(a) * 2.4 + Math.cos(a) * 1.4, Math.sin(a) < -.2 ? '#d8cdf2' : '#fffbe2'); } p.map(47, 5 + u, ['..w..', '.www.', 'wwwww', '.www.', '..w..'], { w: '#fff3b8' }); }
    if (kr && !front) { const c = '#1d1733', cx = 31, cy = 9 + u; for (let i = 0; i < 90; i++) { const a = i * Math.PI / 45, x = Math.cos(a) * 11, y = Math.sin(a) * 5, q = -.45, X = cx + x * Math.cos(q) - y * Math.sin(q), Y = cy + x * Math.sin(q) + y * Math.cos(q); p.set(X, Y, c); p.set(X, Y + 1, c); if (i % 9 === 0) { const L = i % 45 === 0 ? 1.9 : 1.4; p.line([[X, Y], [cx + (X - cx) * L, cy + (Y - cy) * L]], c); } } }
    if (gown && !front) { const cx = 34, cy = 21 + u, pt = (a, r, k) => `${(cx + Math.cos(a) * r - Math.sin(a) * k).toFixed(1)} ${(cy + Math.sin(a) * r + Math.cos(a) * k).toFixed(1)}`; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * .5; p.part(`M${pt(a, 16, 2)}L${pt(a, 23, .4)}L${pt(a, 16, -2)}Z`, R.silver); } p.part(`M${cx - 18} ${cy}A18 18 0 1 1 ${cx + 18} ${cy}A18 18 0 1 1 ${cx - 18} ${cy}ZM${cx - 15} ${cy}A15 15 0 1 0 ${cx + 15} ${cy}A15 15 0 1 0 ${cx - 15} ${cy}Z`, R.silver); } };
  const braid = near => { if (who !== 'athena') return; const x = near ? 28 : 43; for (let i = 0; i < 4; i++) p.part(`M${x} ${31 + i * 4}H${x + 5}V${35 + i * 4}H${x}Z`, near ? H : cool(H), o); p.map(x + 1, 47 + u, ['ggg', '.h.'], { g: R.gold[1], h: H[1] }); };

  halo(false);
  if (back) { leg(false); leg(true); body(); arm(false); arm(true); hairBack(); wing(WN, 1, 2); wing(WN, -1, -2); head(); }
  else { wing(WF, 1, 5); hairBack(); wing(WN, 1, 0); arm(false); leg(false); leg(true); body(); braid(false); if (who === 'athena') { p.part('M46 50H48V76L47 79L46 76Z', R.silver); p.part('M43 48H51V50H43Z', R.gold); } head(); arm(true); braid(true); }
  p.outline('#20112f'); halo(true); return p;
}

const CW = PW * UP, CH = PH * UP;
function mk(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t; }
export function charTexture(who) {
  const nona = who === 'nona', rows = nona ? 6 : who === 'kronos' ? 2 : 1, c = document.createElement('canvas'); c.width = 8 * CW; c.height = rows * CH; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, idle = { t, flap: Math.round(Math.sin(t)) * .3, blink: i === 6 }, put = (o, r) => drawChar(who, o).blit(g, i * CW, r * CH, UP);
    put(idle, 0); if (rows > 1) put({ ...idle, back: true }, 1); if (nona) { put({ t, walk: 1, flap: Math.sin(t) * .5 }, 2); put({ t, walk: 1, back: true, flap: Math.sin(t) * .5 }, 3); put({ t, glide: true, flap: Math.sin(t) }, 4); put({ t, glide: true, back: true, flap: Math.sin(t) }, 5); } }
  return { sheet: mk(c), rows };
}

// Спрайт с подкраской от освещения комнаты, контровым светом по краю и отражением в полу
const VS = 'varying vec2 vUv;uniform vec4 fr;void main(){vUv=uv*fr.xy+fr.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = 'varying vec2 vUv;uniform sampler2D map;uniform vec3 tint,rim;uniform vec2 px;uniform float op,flat_;void main(){vec4 c=texture2D(map,vUv);if(c.a<.5)discard;vec3 k=c.rgb*tint;float e=1.-texture2D(map,vUv+px*vec2(-1.,1.)).a;e=max(e,1.-texture2D(map,vUv+px*vec2(0.,1.5)).a);k+=rim*e*(.35+c.g)*(1.-flat_);gl_FragColor=vec4(k,op);}';
export const charLight = { tint: { value: new THREE.Color('#fff') }, rim: { value: new THREE.Color('#ffd9a0') } };
export class Doll {
  constructor(who, h = 3) {
    const a = charTexture(who); this.a = a; this.t = Math.random() * 8; this.flip = 1; this.back = false; this.mode = 'idle'; const geo = new THREE.PlaneGeometry(h * PW / PH, h); geo.translate(0, h / 2 - h * 4 / PH, 0); this.fr = { value: new THREE.Vector4(1 / 8, 1 / a.rows, 0, 0) };
    const mat = (op, flat_) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: a.sheet }, fr: this.fr, ...charLight, px: { value: new THREE.Vector2(1 / 8 / PW, 1 / a.rows / PH) }, op: { value: op }, flat_: { value: flat_ } }, side: 2, transparent: op < 1, depthTest: op === 1, depthWrite: op === 1 });
    this.mesh = new THREE.Mesh(geo, mat(1, 0)); this.mesh.castShadow = true; const dt = a.sheet.clone(); this.dt = dt; this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: dt, alphaTest: .5 });
    this.mirror = new THREE.Mesh(geo, mat(.17, 1)); this.mirror.renderOrder = 3; this.obj = new THREE.Group(); this.obj.add(this.mesh, this.mirror);
  }
  update(dt, speed = 1) {
    this.t += dt * (this.mode === 'walk' ? 11.5 * speed : this.mode === 'glide' ? 8 : 3); const r = this.a.rows, row = (this.mode === 'walk' && r > 2 ? 2 : this.mode === 'glide' && r > 2 ? 4 : 0) + (this.back && r > 1 ? 1 : 0), i = Math.floor(this.t) % 8;
    this.fr.value.set(1 / 8, 1 / r, i / 8, 1 - (row + 1) / r); this.dt.repeat.set(1 / 8, 1 / r); this.dt.offset.set(i / 8, 1 - (row + 1) / r); this.mesh.scale.x = this.flip; this.mirror.scale.set(this.flip, -1, 1);
  }
}

export function doveTexture() {
  const A = ['....................', '...........lll......', '..........lwwwl.....', '..........lwkwoo....', '..ll......lwwwl.....', '.lwwl...llwwwwl.....', '.lswwlllwwwwwwl.....', '..lsswwwssswwwl.....', '...llwsssswwwl......', '.....lwwwwwwl.......', '......lllpll........', '........p.p.........'];
  const B = ['......ll............', '.....lwwl..lll......', '.....lwwwllwwwl.....', '.....lswwwlwkwoo....', '..ll..lswwwwwwl.....', '.lwwl..lswwwwwl.....', '.lswwlllwwwwwwl.....', '..lsswwwwwwwwwl.....', '...llwwwwwwwl.......', '.....lwwwwwwl.......', '......lllpll........', '........p.p.........'];
  const c = document.createElement('canvas'), k = 8; c.width = 40 * k; c.height = 12 * k; const g = c.getContext('2d'), pal = { l: '#54466e', w: '#fff', s: '#c5bce0', k: '#1b1324', o: '#f0a35e', p: '#dd7a78' };
  [A, B].forEach((f, i) => f.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect((i * 20 + x) * k, y * k, k, k); } }))); return mk(c);
}
