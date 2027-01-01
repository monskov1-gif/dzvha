// Персонажи — пиксель-арт по референсам пользователя: ~3 головы, лиловые тени, тёмный контур, мало цветов.
// Каждая деталь растеризуется без сглаживания в сетку 88×96, сама получает контур, блик и тень.
import * as THREE from '../vendor/three.module.min.js';

export const PW = 88, PH = 96;
const CX = 44, UP = 4; // UP — во сколько раз увеличиваем пиксель в текстуре, чтобы он оставался резким
const tmp = document.createElement('canvas'); tmp.width = PW; tmp.height = PH; const tg = tmp.getContext('2d', { willReadFrequently: true });
const OUT = '#1b1324';

// палитры: [блик, база, тень, линия]
const R = {
  skin: ['#fdeee6', '#f6d9cd', '#d9a3a6', '#8d5263'], skinK: ['#f5e9e8', '#e5d0d2', '#b79db4', '#6c4e68'],
  black: ['#5d4658', '#2f232f', '#211827', '#160f1c'], kblack: ['#59556b', '#33293a', '#241c2d', '#17111e'],
  rust: ['#b56b49', '#8a4a35', '#5c2d33', '#3a1b28'], rustD: ['#8a4a35', '#673527', '#43212b', '#2c1522'], peach: ['#ffe0c4', '#eebd9c', '#bd7f78', '#70434f'], leather: ['#614049', '#3e2730', '#2a1a27', '#1a101d'],
  white: ['#ffffff', '#efecf6', '#bdb5d6', '#6e6390'], grey: ['#dcdde6', '#b4b4c4', '#82809f', '#494566'], silver: ['#ffffff', '#dddcea', '#a49fc2', '#5d5480'],
  ash: ['#efe0d8', '#cfb8b0', '#9c828f', '#5e4a61'], red: ['#ef7f55', '#c2452f', '#862a38', '#4d172c'], gold: ['#fff0a8', '#ecb950', '#b0703c', '#6b3a34'], crest: ['#d98573', '#b25a50', '#7a3547', '#4a1f35'], coat: ['#574a5d', '#3a2f40', '#271f30', '#181120']
};
const WHO = {
  nona: { hair: R.black, skin: R.skin, eyes: ['#d2342f', '#4f8df0'], wing: 'big', wr: R.white, ear: R.white },
  kronos: { hair: R.kblack, skin: R.skinK, eyes: ['#a9bbee', '#a9bbee'], wing: 'cloak', wr: R.grey, ear: R.black, tall: 3 },
  hera: { hair: R.ash, skin: R.skin, wing: 'cloak', wr: R.silver, ear: R.white, closed: 1 },
  aphrodite: { hair: R.red, skin: R.skin, eyes: ['#7fb24e', '#7fb24e'], wing: 'cloak', wr: R.silver, ear: R.white },
  athena: { hair: R.black, skin: R.skin, eyes: ['#9a8fb5', '#9a8fb5'], wing: 'cloak', wr: R.silver, ear: R.white }
};

class Px {
  constructor() { this.d = new Array(PW * PH).fill(null); }
  set(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < PW && y < PH) this.d[y * PW + x] = c; }
  // path — строка SVG или функция рисования; m=-1 отражает относительно центра
  part(path, ramp, { m = 1, dx = 0, dy = 0, rot = 0, px = CX, py = 45, line = true, flat = false, lit = 1 } = {}) {
    tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, PW, PH);
    if (m < 0) { tg.translate(PW, 0); tg.scale(-1, 1); }
    tg.translate(dx, dy); if (rot) { tg.translate(px, py); tg.rotate(rot); tg.translate(-px, -py); }
    tg.fillStyle = '#000'; tg.fill(new Path2D(path));
    const a = tg.getImageData(0, 0, PW, PH).data, on = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH && a[(y * PW + x) * 4 + 3] > 120;
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (on(x, y)) {
      const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
      let c = ramp[1]; if (!flat) { if (!on(x + 3, y + 1) || !on(x + 1, y + 3)) c = ramp[2]; else if (lit && !on(x - 2, y - 2) && !edge) c = ramp[0]; }
      if (edge && line) c = ramp[3]; this.d[y * PW + x] = c;
    }
    return this;
  }
  line(pts, c, m = 1) { for (let i = 0; i < pts.length - 1; i++) { let [x, y] = pts[i], [X, Y] = pts[i + 1]; const n = Math.max(Math.abs(X - x), Math.abs(Y - y), 1); for (let k = 0; k <= n; k++) { const q = Math.round(x + (X - x) * k / n), w = Math.round(y + (Y - y) * k / n); this.set(m < 0 ? PW - 1 - q : q, w, c); } } return this; }
  map(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) this.set(x + i, y + j, pal[ch]); })); return this; }
  outline(c) { const s = this.d.slice(); for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (!s[y * PW + x]) { const q = (a, b) => a >= 0 && b >= 0 && a < PW && b < PH && s[b * PW + a] && s[b * PW + a][0] === '#'; if (q(x - 1, y) || q(x + 1, y) || q(x, y - 1) || q(x, y + 1)) this.d[y * PW + x] = c; } return this; }
  blit(g, ox, oy, k) { for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const c = this.d[y * PW + x]; if (c) { g.fillStyle = c; g.fillRect(ox + x * k, oy + y * k, k, k); } } }
}

export function drawChar(who, { back = false, t = 0, walk = 0, blink = false, glide = false, flap = 0 } = {}) {
  const C = WHO[who], p = new Px(), s = Math.sin(t) * walk, tall = C.tall || 0;
  const bob = walk ? (Math.abs(Math.cos(t)) > .7 ? -1 : 0) : (Math.sin(t) > .3 ? 1 : 0), u = bob - tall, sw = Math.round(-s * 1.4) + (glide ? 2 : 0), H = C.hair, nona = who === 'nona';
  const both = f => { f(-1); f(1); };

  const wings = () => both(m => { const rot = (glide ? -.5 : 0) - flap * .22, o = { m, dy: u, rot, px: 50, py: 51 };
    if (C.wing === 'big') {
      p.part('M49 50C54 44 62 36 76 33C79 39 77 43 74 46C77 51 74 56 69 57C69 62 65 65 61 64C57 66 52 62 49 56Z', C.wr, o);
      p.part('M49 49C54 41 63 33 77 31C77 37 73 40 69 42C67 46 62 48 58 48C56 52 52 53 49 53Z', C.wr, o);
    } else {
      p.part('M49 50C53 42 58 40 62 42C65 37 70 38 72 42C77 40 80 45 79 52C80 60 78 69 75 76C73 74 71 71 71 67C69 72 66 73 64 73C62 71 61 68 61 64C58 68 54 67 52 64Z', C.wr, o);
      if (!rot) { p.line([[62, 43], [61, 52], [61, 64]], C.wr[3], m); } p.part('M50 50C54 46 58 45 60 47C59 54 58 60 56 64C53 64 51 60 50 56Z', [C.wr[2], C.wr[2], C.wr[3], C.wr[3]], { ...o, line: false });
    } });

  const hairBack = () => { const o = { dy: u };
    if (nona) { p.part(`M33 20C25 18 21 25 22 34C23 42 18 47 ${18 + sw} 56C${18 + sw} 62 ${23 + sw} 63 ${25 + sw} 59C25 52 30 48 31 40C32 34 33 28 35 24Z`, H, o); p.part(`M33 32C30 44 ${29 + sw} 54 ${31 + sw} 62C35 65 38 63 40 65C44 66 50 65 ${57 + sw} 62C59 54 58 44 55 32Z`, H, o); p.line([[36, 40 + u], [35 + sw, 60 + u]], H[0]); p.line([[44, 44 + u], [44 + sw, 61 + u]], H[0]); p.line([[52, 40 + u], [53 + sw, 60 + u]], H[0]); }
    if (who === 'kronos') { p.part(`M33 30C29 38 31 44 27 52L33 50L${30 + sw} 62L37 55L39 61L44 54L49 61L51 55L${58 + sw} 62L55 50L61 52C57 44 59 38 55 30Z`, H, o); }
    if (who === 'hera') p.part(`M33 30C27 38 31 43 27 49C25 54 ${30 + sw} 56 ${28 + sw} 62C34 66 54 66 ${60 + sw} 62C58 56 63 54 61 49C57 43 61 38 55 30Z`, H, o);
    if (who === 'aphrodite') { p.part(`M33 30C27 42 ${27 + sw} 58 ${27 + sw} 72C32 76 56 76 ${61 + sw} 72C61 58 61 42 55 30Z`, H, o); p.line([[32, 46 + u], [31 + sw, 70 + u]], H[0]); p.line([[56, 46 + u], [57 + sw, 70 + u]], H[0]); p.line([[44, 50 + u], [44, 72 + u]], H[0]); }
    if (who === 'athena') p.part('M33 30C30 40 31 46 32 52L56 52C57 46 58 40 55 30Z', H, o);
  };

  const legs = () => both(m => { const k = s * m, lift = Math.max(0, k) * 4 | 0, dx = Math.round(k * 2.4) * (m), dy = glide ? (m > 0 ? -1 : 1) : -lift;
    if (nona) { p.part('M46 66H51V79H46Z', R.skin, { m, dx, dy }); p.part('M45 76H52V84C54 85 55 87 54 89H45Z', R.leather, { m, dx, dy }); p.line([[46, 78 + dy], [50, 78 + dy]], R.rust[1], m); }
    else if (who === 'kronos') p.part('M45 70H52V84C54 85 55 87 54 89H45Z', R.coat, { m, dx, dy });
    else p.part('M46 84H52C54 86 54 88 53 89H46Z', who === 'hera' ? R.white : R.gold, { m, dx, dy: Math.min(0, dy) }); });

  const arm = m => { const rot = glide ? -1.05 : -(s * m * .42) - .1, o = { m, dy: u, rot, px: 52, py: 46 };
    if (nona) { p.part('M51 46H56C58 52 57 58 56 62H52Z', R.rust, o); p.part('M51 61H56V65H52Z', R.skin, o); p.part('M49 43C53 41 58 43 58 48C56 51 51 51 50 49Z', R.rust, o); p.part('M48 42C52 40 57 41 59 45C56 46 54 45 52 46C50 46 49 45 48 42Z', R.peach, o); }
    else if (who === 'kronos') { p.part('M51 46H56C59 52 58 60 57 66H52Z', R.coat, o); p.part('M52 65H57V69H52Z', R.black, o); }
    else { p.part('M51 45H55C56 52 56 58 55 62H52Z', C.skin, o); p.part('M51 54H56V62H51Z', R.white, o); p.part('M52 61H55V65H52Z', C.skin, o); if (who === 'aphrodite') p.part('M50 51H57V55H50Z', R.gold, o); if (who === 'athena') p.part('M48 42C53 40 59 43 59 48L50 49Z', R.silver, o); } };

  const body = () => { const o = { dy: u }, q = sw, top = y => y + u;
    if (nona) {
      p.part(`M37 ${top(55)}C33 60 ${29 + q} 66 ${27 + q} 73L31 75L35 73L39 76L44 74L49 76L53 73L57 75L${61 + q} 73C59 66 55 60 51 ${top(55)}Z`, R.rust); for (const [a, b] of [[39, 34], [44, 44], [49, 54]]) p.line([[a, 59 + u], [b + q, 72]], R.rust[3]);
      p.line([[29 + q, 72], [35 + q, 71], [39, 73], [44, 71], [49, 73], [53 + q, 71], [59 + q, 72]], R.peach[2]);
      p.part('M36 43C40 41 48 41 52 43C54 47 52 52 51 57H37C36 52 34 47 36 43Z', R.rust, o);
      if (!back) { p.part('M37 50L41 53H47L51 50L51 58H37Z', R.leather, o); p.map(42, 53 + u, ['a.a', '.a.', 'a.a'], { a: R.peach[1] }); p.map(40, 43 + u, ['ww.ww', '.www.', '..w..', '..w..', '.w.w.'], { w: R.peach[0] }); p.map(44, 43 + u, ['r'], { r: R.peach[2] }); }
      else p.map(42, 48 + u, ['a.a', '.a.', 'a.a', '.a.', 'a.a'], { a: R.peach[1] });
    } else if (who === 'kronos') {
      p.part(`M37 ${top(50)}C34 62 ${31 + q} 72 ${30 + q} 82L41 80L44 75L47 80L${58 + q} 82C57 72 54 62 51 ${top(50)}Z`, R.coat); p.line([[44, 58 + u], [44, 75]], R.coat[3]); p.line([[38, 60 + u], [35 + q, 80]], R.coat[3]); p.line([[50, 60 + u], [53 + q, 80]], R.coat[3]);
      if (!back) { p.map(40, 50 + u, ['s.......s', '.s.....s.', '..s...s..', '...s.s...', '....s....', '...www...', '...wgw...', '...www...'], { s: '#cfd0e0', w: '#e8e9f5', g: '#8f93b8' }); for (let i = 0; i < 3; i++) p.set(42, 63 + u + i * 4, '#8f93b8'); }
      p.part('M31 53C31 45 37 41 44 41C51 41 57 45 57 53C54 55 52 53 50 55L44 50L38 55C36 53 34 55 31 53Z', R.grey, o);
      if (!back) p.part('M44 43L38 40V47ZM44 43L50 40V47Z', R.white, o); else p.line([[44, 42 + u], [44, 50 + u]], R.grey[3]);
    } else {
      p.part(`M38 54C34 64 ${32 + q} 76 ${30 + q} 87H${58 + q}C56 76 54 64 50 54Z`, R.white); for (const [a, b] of [[41, 38], [47, 50], [44, 45]]) p.line([[a, 59 + u], [b + q, 85]], R.white[2]);
      p.part('M37 43C41 41 47 41 51 43C52 48 51 52 50 56H38C37 52 36 48 37 43Z', R.white, o);
      if (who === 'hera') { if (!back) { p.line([[37, 45 + u], [49, 54 + u]], R.white[3]); p.line([[40, 43 + u], [50, 50 + u]], R.white[2]); p.part('M49 55L53 70L50 68L48 72L47 56Z', R.silver, o); } p.line([[38, 56 + u], [50, 56 + u]], R.gold[1]); }
      if (who === 'aphrodite') { p.part('M37 51H51V56H37Z', R.gold, o); if (!back) { p.map(40, 43 + u, ['g.g.g.g.g', '.gegegeg.', '...ggg...'], { g: R.gold[1], e: '#6fa86a' }); p.map(42, 57 + u, ['w...w', '.www.', '.w.w.', 'w...w'], { w: R.white[3] }); } }
      if (who === 'athena') { p.part('M37 48H51V56H37Z', R.gold, o); if (!back) p.map(42, 50 + u, ['..w..', '.www.', '..w..'], { w: '#fff6cf' }); }
    }
    if (!back) { p.map(42, 39 + u, ['ssss', 'ssss', 'hhhh'], { s: C.skin[2], h: C.skin[1] }); } };

  const ears = () => both(m => { const o = { m, dy: u };
    if (who === 'kronos') { p.part('M54 21C59 18 63 22 62 29C62 35 59 39 56 42C54 38 53 34 53 30Z', C.ear, o); p.line([[57, 24 + u], [57, 35 + u]], C.ear[0], m); }
    else { p.part('M53 23C57 20 62 20 65 21C64 24 63 26 62 27C63 31 61 36 57 40C56 37 55 36 55 33C53 31 52 27 53 23Z', C.ear, o); p.line([[58, 24 + u], [58, 32 + u]], C.ear[2], m); } });

  const head = () => {
    const o = { dy: u };
    if (back) { p.part('M33 31C31 20 36 15 44 15C52 15 57 20 55 31C56 38 52 42 44 42C36 42 32 38 33 31Z', H, { ...o, line: false }); p.line([[39, 19 + u], [37, 36 + u]], H[0]); p.line([[44, 17 + u], [44, 40 + u]], H[0]); p.line([[49, 19 + u], [51, 36 + u]], H[0]); }
    else {
      p.part('M34 29C34 37 38 41 44 41C50 41 54 37 54 29C54 21 34 21 34 29Z', C.skin, { ...o, lit: 0 });
      const y = 31 + u, lash = '#2a1626';
      [[36, 0], [47, 1]].forEach(([x, i]) => {
        if (C.closed || blink) p.map(x, y + 2, ['l...l', '.lll.'], { l: C.closed ? '#7c5f74' : lash });
        else { const e = C.eyes[i]; p.map(x, y, i ? ['.lllll', 'wieel.', 'wiee..', '.iwe..'] : ['lllll.', '.lieew', '..ieew', '..iwe.'], { l: lash, e, i: mix(e, '#2a1626', .45), w: '#fff' }); }
      });
      p.map(35, 36 + u, ['bb.............bbb'], { b: '#f2aaa2' }); p.map(44, 38 + u, [who === 'aphrodite' ? 'ccc' : 'cc'], { c: '#a8525c' });
      if (who === 'kronos') p.map(35, 31 + u, ['ffffffff.ffffffff', 'f......fff......f', 'f......f.f......f', 'f......f.f......f', 'ffffffff.ffffffff'], { f: '#6d6c92' });
      // чёлка
      const fr = { nona: 'M33 33C30 20 35 15 44 15C53 15 58 20 55 33L53 29L52 32L49 28L48 31L45 27L42 33L40 29L37 33L36 28Z', kronos: 'M32 34C29 20 35 13 44 14C48 11 53 13 55 16C59 20 58 27 56 35L53 29L52 34L49 28L47 33L45 37L43 29L40 33L38 28L35 35L34 30Z', hera: 'M33 32C30 20 35 15 44 15C53 15 58 20 55 32C51 33 47 32 44 30C41 32 37 33 33 32Z', aphrodite: 'M33 33C30 20 36 15 44 15C52 15 58 20 55 34C55 40 56 45 53 50C52 44 53 38 52 32C48 31 45 28 42 24C41 29 38 31 36 32C36 38 37 43 35 48C32 43 33 38 33 33Z', athena: 'M34 31C33 22 37 19 44 19C51 19 55 22 54 31L52 28L50 31L48 27L45 31L43 27L40 31L38 27L36 31Z' }[who];
      p.part(fr, H, o); const hi = H[0]; p.line([[38, 20 + u], [37, 25 + u]], hi); p.line([[43, 18 + u], [42, 24 + u]], hi); p.line([[49, 19 + u], [51, 25 + u]], hi);
      if (nona) { p.part('M33 32C31 40 33 46 36 51C38 46 36 40 37 33ZM55 32C57 40 55 46 52 51C50 46 52 40 51 33Z', H, o); p.map(50, 15 + u, ['.a', 'a.', 'a.', '.a'], { a: H[0] }); }
    }
    if (who === 'athena') { if (back) p.part('M32 32C30 19 36 13 44 13C52 13 58 19 56 32C50 35 38 35 32 32Z', R.silver, o); else { p.part('M32 32C30 19 36 13 44 13C52 13 58 19 56 32L57 39L53 35L53 28C52 22 49 21 44 21C39 21 36 22 35 28L35 35L31 39Z', R.silver, o); p.map(33, 24 + u, ['.gg', 'g..', 'g..'], { g: R.gold[1] }); } p.part('M34 15C37 5 51 3 60 9C56 10 55 13 54 15C48 11 40 11 36 17Z', R.crest, o); }
    if (who === 'aphrodite') { for (let i = -3; i <= 3; i++) { const a = i * .34, x = CX + Math.sin(a) * 12, y = 27 + u - Math.cos(a) * 12; p.line([[Math.round(x), Math.round(y)], [Math.round(CX + Math.sin(a) * 18), Math.round(27 + u - Math.cos(a) * 18)]], R.gold[1]); p.line([[Math.round(x) + 1, Math.round(y)], [Math.round(CX + Math.sin(a) * 16) + 1, Math.round(27 + u - Math.cos(a) * 16)]], R.gold[2]); } p.part('M33 21C37 13 51 13 55 21C50 17 38 17 33 21Z', R.gold, o); if (!back) p.map(35, 19 + u, ['.gg.', 'gddg', 'gdhg', '.gg.'], { g: R.gold[1], d: R.gold[2], h: R.gold[0] }); }
    if (who === 'hera' && !back) for (let i = 0; i < 10; i++) p.set(34 + i * 2.1, 26 + u + Math.sin(i / 9 * Math.PI) * 3, i % 2 ? '#fff' : '#d8c9ef');
    ears();
  };
  const braids = () => who === 'athena' && both(m => { for (let i = 0; i < 4; i++) p.part(`M53 ${39 + i * 4}H58V${43 + i * 4}H53Z`, H, { m, dy: u }); p.map(m > 0 ? 54 : 31, 55 + u, ['gg', 'hh', 'hh'], { g: R.gold[1], h: H[1] }); });
  const halo = front => {
    if (nona && front) { for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, x = 44 + Math.cos(a) * 17, y = 15 + u + Math.sin(a) * 3 + Math.cos(a) * 2; p.set(Math.round(x), Math.round(y), Math.sin(a) < -.2 ? '#cfc4ee' : '#fffbe6'); } p.map(57, 16 + u, ['..w..', '.www.', 'wwwww', '.www.', '..w..'], { w: '#fff6c8' }); }
    if (who === 'kronos' && !front) { const c = '#1d1523', cx = 38, cy = 15 + u; for (let i = 0; i < 90; i++) { const a = i * Math.PI / 45, x = Math.cos(a) * 11, y = Math.sin(a) * 6, q = -.5, X = cx + x * Math.cos(q) - y * Math.sin(q), Y = cy + x * Math.sin(q) + y * Math.cos(q); p.set(Math.round(X), Math.round(Y), c); p.set(Math.round(X), Math.round(Y) + 1, c); if (i % 9 === 0) { const L = i % 45 === 0 ? 2 : 1.45; p.line([[Math.round(X), Math.round(Y)], [Math.round(cx + (X - cx) * L), Math.round(cy + (Y - cy) * L)]], c); } } }
    if (['hera', 'aphrodite', 'athena'].includes(who) && !front) { const cy = 28 + u; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * .5, c = Math.cos(a), n = Math.sin(a), q = (r, k) => `${(CX + c * r - n * k).toFixed(1)} ${(cy + n * r + c * k).toFixed(1)}`; p.part(`M${q(19, 2.6)}L${q(28, .4)}L${q(19, -2.6)}Z`, R.silver); } const r1 = 21, r2 = 17.5; p.part(`M${CX - r1} ${cy}A${r1} ${r1} 0 1 1 ${CX + r1} ${cy}A${r1} ${r1} 0 1 1 ${CX - r1} ${cy}ZM${CX - r2} ${cy}A${r2} ${r2} 0 1 0 ${CX + r2} ${cy}A${r2} ${r2} 0 1 0 ${CX - r2} ${cy}Z`, R.silver); } };
  const sword = () => { if (who !== 'athena' || back) return; p.part('M25 62H28V83L26.5 87L25 83Z', R.silver); p.part('M21 60H32V63H21Z', R.gold); p.part('M25 54H28V60H25Z', R.crest); };

  halo(false); if (!back) wings(); hairBack(); legs(); body(); both(arm); braids(); sword(); if (back) hairBack(); head(); if (back) wings();
  p.outline(OUT); halo(true); return p;
}
const mix = (a, b, k) => { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

const CW = PW * UP, CH = PH * UP;
export function charTexture(who) {
  const nona = who === 'nona', rows = nona ? 4 : who === 'kronos' ? 2 : 1, c = document.createElement('canvas'); c.width = 8 * CW; c.height = rows * CH; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    const t = i * Math.PI / 4, idle = { t, flap: Math.round(Math.sin(t)) * .35, blink: i === 6 };
    drawChar(who, idle).blit(g, i * CW, 0, UP); if (rows > 1) drawChar(who, { ...idle, back: true }).blit(g, i * CW, CH, UP);
    if (nona) for (const b of [0, 1]) drawChar(who, { t, walk: 1, back: !!b, flap: Math.sin(t) * .4 }).blit(g, i * CW, (2 + b) * CH, UP);
  }
  let glide; if (nona) { const gc = document.createElement('canvas'); gc.width = CW * 4; gc.height = CH * 2; const gg = gc.getContext('2d'); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) drawChar(who, { glide: true, back: !!r, flap: Math.sin(i * Math.PI / 2), t: i }).blit(gg, i * CW, r * CH, UP); glide = mk(gc); }
  return { sheet: mk(c), rows, glide };
}
function mk(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t; }

export class Doll {
  constructor(who, h = 3) {
    const a = charTexture(who); this.a = a; this.t = Math.random() * 8; this.flip = 1; this.back = false; this.mode = 'idle';
    const geo = new THREE.PlaneGeometry(h * PW / PH, h); geo.translate(0, h / 2 - h * 6 / PH, 0);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: a.sheet, alphaTest: .5, side: THREE.DoubleSide })); this.mesh.castShadow = true;
    this.obj = new THREE.Group(); this.obj.add(this.mesh); this.frame(0, 0, 8, a.rows);
  }
  frame(x, y, c, r) { const t = this.mesh.material.map; t.repeat.set(1 / c, 1 / r); t.offset.set(x / c, 1 - (y + 1) / r); }
  update(dt, speed = 1) {
    this.t += dt * (this.mode === 'walk' ? 11 * speed : this.mode === 'glide' ? 7 : 3.2);
    const a = this.a, gl = this.mode === 'glide' && a.glide, map = gl ? a.glide : a.sheet; if (this.mesh.material.map !== map) this.mesh.material.map = map;
    if (gl) this.frame(Math.floor(this.t) % 4, this.back ? 1 : 0, 4, 2); else this.frame(Math.floor(this.t) % 8, (this.mode === 'walk' && a.rows > 2 ? 2 : 0) + (this.back && a.rows > 1 ? 1 : 0), 8, a.rows);
    this.mesh.scale.x = this.flip;
  }
}

export function doveTexture() {
  const A = ['....................', '...........lll......', '..........lwwwl.....', '..........lwkwoo....', '..ll......lwwwl.....', '.lwwl...llwwwwl.....', '.lswwlllwwwwwwl.....', '..lsswwwssswwwl.....', '...llwsssswwwl......', '.....lwwwwwwl.......', '......lllpll........', '........p.p.........'];
  const B = ['......ll............', '.....lwwl..lll......', '.....lwwwllwwwl.....', '.....lswwwlwkwoo....', '..ll..lswwwwwwl.....', '.lwwl..lswwwwwl.....', '.lswwlllwwwwwwl.....', '..lsswwwwwwwwwl.....', '...llwwwwwwwl.......', '.....lwwwwwwl.......', '......lllpll........', '........p.p.........'];
  const c = document.createElement('canvas'), k = 8; c.width = 40 * k; c.height = 12 * k; const g = c.getContext('2d'), pal = { l: '#54466e', w: '#fff', s: '#c5bce0', k: '#1b1324', o: '#f0a35e', p: '#dd7a78' };
  [A, B].forEach((f, i) => f.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect((i * 20 + x) * k, y * k, k, k); } }))); return mk(c);
}
