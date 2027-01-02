// Связь между браузерами: комната по коду. Сначала напрямую (WebRTC через PeerJS), а если сеть не пускает — через посредника (relay.js). Создатель комнаты — Нона, её игра ведёт сюжет.
// Хозяин комнаты получает чужие данные как есть, поэтому всё входящее проверяется здесь.
import { relayHost, relayJoin, script } from './relay.js';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', V = 2, PRE = 'dzvha-', num = (v, m = 400) => typeof v === 'number' && Number.isFinite(v) ? Math.max(-m, Math.min(m, v)) : 0;
export const SISTERS = ['leila', 'lelual', 'gezaria']; // за кого играют друзья: одноклассницы Ноны
export const net = { role: null, hero: 'nona', code: '', via: '', on: () => {}, heroes: new Set() };
export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
let peer, hostConn, relay; const IDLE = 45000, nap = () => { let t = Date.now(); return () => { const n = Date.now(), d = n - t; t = n; return d > 9000; }; }; // nap: вкладка спала, молчание друзей не в счёт
 const conns = new Map(); // связь → { hero, seen }
const MODES = ['idle', 'walk', 'run', 'glide', 'cast', 'talk'];
// поза: [x, y, z, взгляд x, взгляд z, режим, vx, vy, vz, флаги, что отматывает]
export const packPose = p => [...[p.x, p.y, p.z, p.dx, p.dz].map(v => Math.round(v * 100) / 100), MODES.indexOf(p.mode), ...[p.vx, p.vy, p.vz].map(v => Math.round(v * 10) / 10), (p.held ? 1 : 0) | (p.ground ? 2 : 0) | (p.water ? 4 : 0), p.rew || 0];
const readPose = a => Array.isArray(a) ? { x: num(a[0]), y: num(a[1]), z: num(a[2]), dx: num(a[3], 1), dz: num(a[4], 1), mode: MODES[a[5]] || 'idle', vx: num(a[6], 20), vy: num(a[7], 30), vz: num(a[8], 20), held: !!(a[9] & 1), ground: !!(a[9] & 2), water: !!(a[9] & 4), rew: ['library', 'lily', 'portrait'].includes(a[10]) ? a[10] : null } : null;
const lib = () => window.Peer ? Promise.resolve() : script('vendor/peerjs.min.js');
const put = (c, m) => { if (c?.open) try { c.send(m); } catch { /* связь уже закрывается */ } };
const all = (m, not) => { for (const [c, q] of conns) if (q.hero && c !== not) put(c, m); };
const roster = () => { const h = ['nona', ...[...conns.values()].map(q => q.hero).filter(Boolean)]; net.heroes = new Set(h); for (const c of conns.keys()) put(c, { t: 'roster', h }); net.on('roster', h); };
// брокер нужен только для знакомства; если он отвалился, игра продолжается, а мы тихо подключаемся обратно
const keep = () => { let n = 0; peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, Math.min(20000, 1500 * 2 ** n++)); }); peer.on('open', () => n = 0); };
const opts = () => ({ debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], sdpSemantics: 'unified-plan' }, ...(window.__peerOpts || {}) });

const wake = () => { if (document.hidden) return; if (peer && !peer.destroyed && peer.disconnected && peer.id) peer.reconnect(); relay?.wake(); hostConn?.wake?.(); }; addEventListener('visibilitychange', wake); addEventListener('online', wake);
export async function host() {
  const code = [...crypto.getRandomValues(new Uint8Array(6))].map(v => ABC[v % ABC.length]).join(''); net.code = code;
  // достаточно любого из двух путей, второй догонит в фоне
  await new Promise((ok, no) => {
    const fail = []; let t; const bad = e => { if (fail.push(e) > 1) { clearTimeout(t); no(fail[0]); } }; t = setTimeout(() => no(new Error('offline')), 25000);
    lib().then(() => { peer = new window.Peer(PRE + code, opts()); let up = false; peer.once('open', () => { up = true; clearTimeout(t); ok(); }); peer.on('error', e => { if (!up) bad(e); }); peer.on('connection', accept); keep(); }).catch(bad);
    relayHost(code, accept, () => { clearTimeout(t); ok(); }).then(r => relay = r).catch(bad);
  }).catch(e => { peer?.destroy(); relay?.end(); throw e; });
  net.role = 'host'; net.heroes = new Set(['nona']);
  const slept = nap(); setInterval(() => { const now = Date.now(), z = slept(); for (const [c, q] of conns) { if (z) q.seen = now; put(c, { t: 'k' }); if (now - q.seen > IDLE) q.gone(); } }, 3000);
  return code;
}
function accept(c) {
    if (conns.size >= 10) return c.on('open', () => { put(c, { t: 'full' }); setTimeout(() => c.close(), 400); });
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
}
// гость пробует прямой путь и, если тот молчит, подключает посредника; остаётся первый ответивший
export async function join(code) {
  net.code = cleanCode(code); const tries = []; let won = null, missing = false;
  try { await new Promise((ok, no) => {
    const t = setTimeout(() => no(new Error(missing ? 'asleep' : 'timeout')), 32000); let full;
    const use = (c, via) => { tries.push(c); let seen = Date.now(), k; const slept = nap(); const hi = () => put(c, { t: 'hi', v: V }); c.open ? hi() : c.on('open', hi);
      const lost = () => { clearInterval(k); if (won === c && hostConn) { hostConn = null; net.on('lost'); } };
      c.on('close', lost); c.on('error', lost); c.on('data', m => { if (!m || typeof m !== 'object' || won && won !== c) return; seen = Date.now();
        if (m.t === 'full' || m.t === 'old') { clearTimeout(t); return no(new Error(m.t)); }
        if (m.t === 'roster' && Array.isArray(m.h)) { net.heroes = new Set(m.h.filter(h => h === 'nona' || SISTERS.includes(h))); net.on('roster', [...net.heroes]); if (!won) { won = hostConn = c; net.via = via; clearTimeout(t); for (const o of tries) if (o !== c) o.close(); k = setInterval(() => { if (slept()) seen = Date.now(); put(c, { t: 'k' }); if (Date.now() - seen > IDLE) { lost(); c.close(); } }, 3000); ok(); } }
        else if (m.t === 'taken') net.on('taken');
        else if (m.t === 'ok') { net.role = 'guest'; net.hero = m.h; net.on('ok', m.h); }
        else if (m.t === 'P' && m.a) { for (const h in m.a) if (h !== net.hero) { const p = readPose(m.a[h]); if (p) net.on('pose', h, p); } net.on('prog', m.R); }
        else if (['snap', 'say', 'end', 'talk', 'swap', 'emo'].includes(m.t)) net.on(m.t, m.t === 'emo' ? m.h : m, m.k & 3); }); };
    let asked = false; const detour = () => { if (asked || won) return; asked = true; net.on('detour'); relayJoin(net.code).then(l => won ? l.close() : use(l, 'relay')).catch(() => {}); };
    setTimeout(detour, 3500); lib().then(() => { peer = new window.Peer(opts()); peer.on('error', e => { if (e.type === 'peer-unavailable') missing = true; detour(); }); peer.once('open', () => { if (!won) use(peer.connect(PRE + net.code, { serialization: 'json', reliable: true }), 'direct'); }); keep(); }).catch(detour);
  }); } catch (e) { won = null; for (const c of tries) c.close(); peer?.destroy(); throw e; }
}
export const pick = h => put(hostConn, { t: 'pick', h });
export const send = m => net.role === 'guest' ? put(hostConn, m) : net.role === 'host' && all(m);
export const sendTo = (hero, m) => { for (const [c, q] of conns) if (q.hero === hero) put(c, m); };
// хозяин рассылает позы всех разом
// через посредника шлём позы вдвое реже, а стоя на месте — раз в секунду: сервер общий
let lastP = '', lastT = 0, lastC = '', lastCT = 0; const slow = (key, now, last, lt) => key !== last ? now - lt > 125 : now - lt > 1000;
export const sendPose = (p, prog) => { const now = Date.now();
  if (net.role === 'guest') { if (hostConn?.relay) { const k = JSON.stringify(p); if (!slow(k, now, lastP, lastT)) return; lastP = k; lastT = now; } return put(hostConn, { t: 'p', p }); }
  const a = { nona: p }; let far = false; for (const [c, q] of conns) if (q.hero) { if (q.pose) a[q.hero] = q.pose; if (c.relay) far = true; } const m = { t: 'P', a, R: prog }; for (const [c, q] of conns) if (q.hero && !c.relay) put(c, m);
  if (far) { const k = JSON.stringify(m); if (slow(k, now, lastC, lastCT)) { lastC = k; lastCT = now; relay.cast(m); } } };
addEventListener('pagehide', () => { hostConn?.close(); for (const c of conns.keys()) c.close(); peer?.destroy(); });
