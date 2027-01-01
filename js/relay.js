// Обходной путь, когда браузеры не могут соединиться напрямую: сообщения идут через публичные MQTT-серверы по wss.
// Серверы общие, поэтому всё зашифровано ключом из кода комнаты. Связь ведёт себя как соединение PeerJS: open, send, close, on.
const HUBS = [['wss://public.cloud.shiftr.io', { username: 'public', password: 'public' }], ['wss://broker.emqx.io:8084/mqtt'], ['wss://broker.hivemq.com:8884/mqtt'], ['wss://test.mosquitto.org:8081/mqtt']];
const enc = new TextEncoder(), dec = new TextDecoder(), hex = b => [...b].map(v => v.toString(16).padStart(2, '0')).join(''), rid = () => hex(crypto.getRandomValues(new Uint8Array(6)));
export const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('lib')); document.head.append(s); });
async function secret(code) {
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('dzvha-relay-1'), iterations: 150000 }, base, 384));
  return { room: 'dzvha/' + hex(bits.slice(32)), key: await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
class Link { // одна связь с одним игроком
  constructor(out, bye) { this.ev = {}; this.out = out; this.bye = bye; this.open = false; this.relay = true; }
  on(k, f) { (this.ev[k] ||= []).push(f); return this; }
  fire(k, v) { for (const f of this.ev[k] || []) f(v); }
  send(m) { this.out({ k: 'd', m }); }
  close() { if (this.dead) return; this.dead = true; if (this.open) this.bye(); this.open = false; this.fire('close'); }
}
async function hubs(code, topics, onMsg, onUp) {
  if (!window.mqtt) await script('vendor/mqtt.min.js'); const { room, key } = await secret(code), list = [];
  for (const [url, o] of window.__hubs || HUBS) {
    const c = window.mqtt.connect(url, { ...o, connectTimeout: 9000, reconnectPeriod: 2500, keepalive: 25, queueQoSZero: false }), h = { c, up: false }; let out = Promise.resolve(), inn = Promise.resolve(); list.push(h);
    // очередь сохраняет порядок сообщений, хотя шифрование асинхронное
    h.send = (to, v) => { if (!h.up) return; out = out.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), d = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(v)))), b = new Uint8Array(12 + d.length); b.set(iv); b.set(d, 12); c.publish(`${room}/${to}`, b); }).catch(() => {}); };
    c.on('connect', () => c.subscribe(topics.map(t => `${room}/${t}`), e => { if (e) return; h.up = true; onUp(h); })); c.on('close', () => h.up = false); c.on('error', () => {});
    c.on('message', (t, b) => { inn = inn.then(async () => { const v = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)))); if (v && typeof v === 'object') onMsg(h, v); }).catch(() => {}); });
  }
  return { list, wake() { for (const h of list) if (!h.c.connected) h.c.reconnect(); }, end(but) { for (const h of list) if (h !== but) h.c.end(true); } };
}
export async function relayHost(code, onConn, onUp) {
  const links = new Map();
  const net = await hubs(code, ['h'], (h, v) => { const id = v.c; if (typeof id !== 'string' || id.length !== 12) return; let l = links.get(id);
    if (v.k === 'hi') { if (l && l.n !== v.n) { l.open = false; l.close(); l = null; } if (!l && links.size < 12) { l = new Link(o => h.send(id, o), () => h.send(id, { k: 'bye' })); l.hub = h; l.n = v.n; links.set(id, l); { const me = l; l.on('close', () => links.get(id) === me && links.delete(id)); } onConn(l); l.open = true; l.fire('open'); } if (l?.hub === h) h.send(id, { k: 'ok' }); }
    else if (l && l.hub === h) { if (v.k === 'd') l.fire('data', v.m); else if (v.k === 'bye') { l.open = false; l.close(); } } }, onUp);
  // общее сообщение уходит один раз на сервер, а не каждому отдельно
  net.cast = m => { for (const h of new Set([...links.values()].map(l => l.hub))) h.send('a', { k: 'd', m }); }; return net;
}
export async function relayJoin(code) {
  const n = rid(), id = sessionStorage.dzvhaId ||= rid(); let hub = null, t; const l = new Link(o => hub?.send('h', { ...o, c: id }), () => hub?.send('h', { k: 'bye', c: id })), hi = h => h.send('h', { k: 'hi', c: id, n });
  const net = await hubs(code, [id, 'a'], (h, v) => {
    if (v.k === 'ok' && !hub && !l.dead) { hub = h; clearInterval(t); net?.end(h); l.open = true; l.fire('open'); } else if (h === hub && v.k === 'd') l.fire('data', v.m); else if (h === hub && v.k === 'bye') { l.open = false; l.close(); } }, h => hub || hi(h));
  t = setInterval(() => { if (!hub) net.list.forEach(hi); }, 2000); l.wake = net.wake; l.on('close', () => { clearInterval(t); setTimeout(() => net.end(), 400); }); return l;
}
