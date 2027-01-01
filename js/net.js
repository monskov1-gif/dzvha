// Связь между браузерами: комната по коду, WebRTC через PeerJS. Создатель комнаты — Нона, её игра ведёт сюжет.
// Хозяин комнаты получает чужие данные как есть, поэтому всё входящее проверяется здесь.
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', V = 1, PRE = 'dzvha-', num = (v, m = 400) => typeof v === 'number' && Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0;
export const SISTERS = ['hera', 'aphrodite', 'athena'];
export const net = { role: null, hero: 'nona', code: '', on: () => {}, heroes: new Set() };
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
let peer, hostConn; const conns = new Map(); // связь → { hero, seen }
const MODES = ['idle', 'walk', 'run', 'glide', 'cast', 'talk'];
// поза: [x, y, z, взгляд x, взгляд z, режим, vx, vy, vz, флаги, что отматывает]
export const packPose = p => [...[p.x, p.y, p.z, p.dx, p.dz].map(v => Math.round(v * 100) / 100), MODES.indexOf(p.mode), ...[p.vx, p.vy, p.vz].map(v => Math.round(v * 10) / 10), (p.held ? 1 : 0) | (p.ground ? 2 : 0) | (p.water ? 4 : 0), p.rew || 0];
const readPose = a => Array.isArray(a) ? { x: num(a[0]), y: num(a[1]), z: num(a[2]), dx: num(a[3], 1), dz: num(a[4], 1), mode: MODES[a[5]] || 'idle', vx: num(a[6], 20), vy: num(a[7], 30), vz: num(a[8], 20), held: !!(a[9] & 1), ground: !!(a[9] & 2), water: !!(a[9] & 4), rew: ['library', 'lily', 'portrait'].includes(a[10]) ? a[10] : null } : null;
const lib = () => window.Peer ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('lib')); document.head.append(s); });
const put = (c, m) => { if (c?.open) try { c.send(m); } catch { /* связь уже закрывается */ } };
const all = (m, not) => { for (const [c, q] of conns) if (q.hero && c !== not) put(c, m); };
const roster = () => { const h = ['nona', ...[...conns.values()].map(q => q.hero).filter(Boolean)]; net.heroes = new Set(h); for (const c of conns.keys()) put(c, { t: 'roster', h }); net.on('roster', h); };
// брокер нужен только для знакомства; если он отвалился, игра продолжается, а мы тихо подключаемся обратно
const keep = () => { let n = 0; peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, Math.min(20000, 1500 * 2 ** n++)); }); peer.on('open', () => n = 0); };
const opts = () => ({ debug: 0, ...(window.__peerOpts || {}) });

export async function host(tries = 4) {
  await lib(); const r = crypto.getRandomValues(new Uint8Array(6)), code = [...r].map(v => ABC[v % ABC.length]).join('');
  try { await new Promise((ok, no) => { peer = new window.Peer(PRE + code, opts()); const t = setTimeout(() => no(new Error('timeout')), 15000); peer.once('open', () => { clearTimeout(t); ok(); }); peer.on('error', e => { clearTimeout(t); no(e); }); }); }
  catch (e) { peer?.destroy(); if (e.type === 'unavailable-id' && tries > 0) return host(tries - 1); throw e; }
  net.role = 'host'; net.code = code; net.heroes = new Set(['nona']); keep();
  peer.on('connection', c => {
    if (conns.size >= 6) return c.on('open', () => { put(c, { t: 'full' }); setTimeout(() => c.close(), 400); });
    conns.set(c, { hero: null, seen: Date.now() }); const gone = () => { const q = conns.get(c); if (!q) return; conns.delete(c); c.close(); roster(); if (q.hero) net.on('left', q.hero); };
    c.on('close', gone); c.on('error', gone); conns.get(c).gone = gone;
    c.on('data', m => { const q = conns.get(c); if (!q || !m || typeof m !== 'object') return; q.seen = Date.now();
      if (m.t === 'hi') { if (m.v !== V) { put(c, { t: 'old' }); return setTimeout(gone, 400); } return put(c, { t: 'roster', h: [...net.heroes] }); }
      if (m.t === 'pick') { if (q.hero || !SISTERS.includes(m.h)) return; if (net.heroes.has(m.h)) return put(c, { t: 'taken', h: [...net.heroes] }); q.hero = m.h; put(c, { t: 'ok', h: m.h }); roster(); return net.on('joined', m.h); }
      if (!q.hero) return;
      if (m.t === 'p') { const p = readPose(m.p); if (p) { q.pose = m.p; net.on('pose', q.hero, p); } }
      else if (m.t === 'dove') net.on('dove', q.hero, m.i | 0);
      else if (m.t === 'emo') { const k = m.k & 3; all({ t: 'emo', h: q.hero, k }, c); net.on('emo', q.hero, k); }
      else if (m.t === 'swap') { all({ t: 'swap' }, c); net.on('swap'); } });
  });
  setInterval(() => { const now = Date.now(); for (const [c, q] of conns) { put(c, { t: 'k' }); if (now - q.seen > 25000) q.gone(); } }, 3000);
  return code;
}
export async function join(code) {
  await lib(); net.code = cleanCode(code);
  await new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error('timeout')), 20000), bad = e => { clearTimeout(t); no(e); }; peer = new window.Peer(opts()); peer.on('error', bad);
    peer.once('open', () => { const c = hostConn = peer.connect(PRE + net.code, { serialization: 'json', reliable: true }); c.on('open', () => put(c, { t: 'hi', v: V })); let in_ = false, seen = Date.now(); const lost = () => { if (!hostConn) return; hostConn = null; clearInterval(k); in_ ? net.on('lost') : bad(new Error('closed')); };
      const k = setInterval(() => { put(c, { t: 'k' }); if (in_ && Date.now() - seen > 25000) lost(); }, 3000);
      c.on('close', lost); c.on('error', lost); c.on('data', m => { if (!m || typeof m !== 'object') return; seen = Date.now();
        if (m.t === 'roster' && Array.isArray(m.h)) { net.heroes = new Set(m.h.filter(h => h === 'nona' || SISTERS.includes(h))); net.on('roster', [...net.heroes]); if (!in_) { in_ = true; clearTimeout(t); ok(); } }
        else if (m.t === 'full' || m.t === 'old') bad(new Error(m.t)); else if (m.t === 'taken') net.on('taken');
        else if (m.t === 'ok') { net.role = 'guest'; net.hero = m.h; net.on('ok', m.h); }
        else if (m.t === 'P' && m.a) { for (const h in m.a) if (h !== net.hero) { const p = readPose(m.a[h]); if (p) net.on('pose', h, p); } net.on('prog', m.R); }
        else if (['snap', 'say', 'end', 'talk', 'swap', 'emo'].includes(m.t)) net.on(m.t, m.t === 'emo' ? m.h : m, m.k & 3); }); });
  }).catch(e => { hostConn = null; peer?.destroy(); throw e; }); keep();
}
export const pick = h => put(hostConn, { t: 'pick', h });
export const send = m => net.role === 'guest' ? put(hostConn, m) : net.role === 'host' && all(m);
export const sendTo = (hero, m) => { for (const [c, q] of conns) if (q.hero === hero) put(c, m); };
// хозяин рассылает позы всех разом
export const sendPose = (p, prog) => { if (net.role === 'guest') return put(hostConn, { t: 'p', p }); const a = { nona: p }; for (const q of conns.values()) if (q.hero && q.pose) a[q.hero] = q.pose; all({ t: 'P', a, R: prog }); };
addEventListener('pagehide', () => peer?.destroy());
