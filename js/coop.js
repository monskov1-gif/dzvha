// Игра вместе: друзья в доме, общий прогресс, эмоции и комната на титуле. Сюжет ведёт игра Ноны, сёстры получают его состояние.
import { net, host, join, pick, send, sendTo, sendPose, packPose, cleanCode, SISTERS } from './net.js';
import { ui, $ } from './ui.js';
import { Doll } from './sprites.js';
import { Paper } from './paper.js';
const RU = { nona: 'Нона', hera: 'Гера', aphrodite: 'Афродита', athena: 'Афина' }, FOR = { hera: 'за Геру', aphrodite: 'за Афродиту', athena: 'за Афину' }, EMO = ['Сюда!', 'Смотри!', 'Ха-ха', '♥'];
const LINES = { // короткие реплики сестёр, когда за них играет друг
  hera: { kronos: [['kronos', '…Павлины опять в фонтане.'], ['hera', 'Это не мои. Мои воспитанные.']], sun: ['hera', 'Я поправляла эти часы каждое утро. Никто не заметил.'] },
  aphrodite: { kronos: [['aphrodite', 'Пап, у тебя очки на лбу.'], ['kronos', '…Я их искал.'], ['aphrodite', 'Час?'], ['kronos', 'Вторник.']], sun: ['aphrodite', 'Мозаика прелестная. Фигура у тени так себе.'] },
  athena: { kronos: [['athena', 'Южные ворота без охраны.'], ['kronos', 'Там облака, Афина.'], ['athena', 'Именно это я и имею в виду.']], sun: ['athena', 'Три паза. Одно верное положение. Это замок, а не календарь.'] }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;

export function createCoop(c) {
  const { G, S, P, npc, scene, doves, rewinds, chess, W, ang } = c, others = {}, home = {}, prog = {}, tags = {};
  const co = G.coop = { others, net, online: () => !!net.role, guest: () => net.role === 'guest', human: h => !!net.role && net.heroes.has(h), rewinding: null };
  for (const h of SISTERS) home[h] = { x: npc[h].x, y: npc[h].y, z: npc[h].z, flip: npc[h].flip };

  // ——— друзья в доме ———
  const tag = h => tags[h] ||= (() => { const d = document.createElement('div'), b = document.createElement('b'), i = document.createElement('i'); d.className = 'tag'; d.hidden = true; i.hidden = true; b.textContent = RU[h]; d.append(i, b); $('tags').append(d); return { d, b, i, t: 0 }; })();
  const arrive = (h, doll) => { const b = c.blob.clone(); b.material = c.blob.material; scene.add(b); doll ||= h === 'nona' ? new Paper(h, 3.1) : new Doll(h, 3.2); scene.add(doll.obj); return others[h] = { h, doll, blob: b, p: null, x: 0, y: 0, z: 0, age: 0 }; };
  const leave = h => { const o = others[h]; if (o) { scene.remove(o.doll.obj, o.blob); delete others[h]; } if (tags[h]) tags[h].d.hidden = true; if (home[h]) Object.assign(npc[h], home[h]); };
  const onPose = (h, p) => { if (h === net.hero && net.role || !net.heroes.has(h)) return; const o = others[h] || arrive(h, h === 'nona' ? co.nonaDoll : null), jump = !o.p || Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) > 9; o.p = p; o.age = 0; if (jump) Object.assign(o, { x: p.x, y: p.y, z: p.z }); };
  const emote = (h, k) => { const t = tag(h); t.i.textContent = EMO[k]; t.i.hidden = false; t.t = 2.6; };
  co.emote = k => { if (!net.role || !c.started()) return; emote(net.hero, k); send({ t: 'emo', k, h: net.hero }); };

  co.update = (dt, yaw) => {
    if (!net.role) return;
    for (const h in others) {
      const o = others[h], p = o.p, d = o.doll; if (!p) continue; o.age += dt; const e = Math.min(o.age, .25), k = 1 - Math.exp(-13 * dt), falling = p.ground ? 0 : 1;
      o.x += (p.x + p.vx * e - o.x) * k; o.y += (p.y + p.vy * e * falling - o.y) * k; o.z += (p.z + p.vz * e - o.z) * k;
      if (npc[h]) Object.assign(npc[h], { x: o.x, y: o.y, z: o.z });
      const [sx, sz] = c.toScr(p.dx, p.dz); if (Math.abs(sx) > .3) d.flip = sx > 0 ? 1 : -1; d.look?.(p.dx, p.dz); d.back = sz < -.5 && Math.abs(sz) > Math.abs(sx); d.mode = ui.speaker === h ? 'talk' : p.mode; if (d.mode === 'talk' || d.mode === 'cast') d.back = false; d.held = p.held; d.vy = p.vy;
      const v = Math.hypot(p.vx, p.vz), far = Math.hypot(o.x - P.x, o.z - P.z), vis = far < 38, out = o.z > 67.5 || Math.abs(o.x) < 36 && Math.abs(o.z) < 22.2;
      d.obj.visible = vis; d.obj.position.set(o.x, o.y, o.z); if (!d.solid) d.obj.rotation.y = yaw; d.pace = v; if (vis) d.update(dt, clamp(v / 6.4, .6, 1.3)); d.mirror.visible = p.ground && !p.water && !out && o.y < .1;
      const gy = c.groundAt(o.x, o.z, o.y + .3)[0]; o.blob.visible = vis && !p.water && gy > -50; o.blob.position.set(o.x, gy + .07, o.z); o.blob.scale.setScalar(clamp(1 - (o.y - gy) * .05, .4, 1));
      if (vis && d.i !== o.i) { o.i = d.i; if (d.mode === 'run' && p.ground && d.i % 4 === 2 && !p.water) c.fx('puff', o.x, o.y + .4, o.z, { s: 1.2, l: .42 }); }
      if (vis && d.mode === 'cast' && Math.random() < dt * 9) c.emit(o.x, o.y + 1, o.z, .6, 'spark'); if (vis && h === 'nona' && G.petals && v > 2 && Math.random() < dt * 12) c.emit(o.x, o.y + .2, o.z, .4);
    }
    for (const h in tags) { const t = tags[h], o = h === net.hero ? P : others[h]; t.t -= dt; if (t.t <= 0) t.i.hidden = true; t.b.hidden = h === net.hero; if (!o || h === net.hero && t.t <= 0) { t.d.hidden = true; continue; }
      const [x, y, z] = c.proj(o.x, o.y + 3.35, o.z), ok = z < 1 && !G.cine && Math.hypot(o.x - P.x, o.z - P.z) < 34 && x > -40 && x < innerWidth + 40 && y > 0; t.d.hidden = !ok; if (ok) t.d.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    if (net.role === 'guest') for (const id in rewinds) { const R = rewinds[id]; if (R.done) continue; const g = prog[id] || 0, p0 = R.p; R.p += (g - R.p) * (1 - Math.exp(-12 * dt)); if (Math.abs(R.p - g) < .002) R.p = g; if (R.p !== p0) c.pose(R); }
    if (fin && !ui.busy) { $('endStats').textContent = fin; fin = null; $('ending').hidden = false; ui.busy = true; $('endGo').onclick = () => { $('ending').hidden = true; ui.busy = false; }; }
  };
  // сколько друзей помогает отматывать эту вещь
  co.helpers = id => Object.values(others).filter(o => o.p?.rew === id && Math.hypot(o.p.x - rewinds[id].x, o.p.z - rewinds[id].z) < rewinds[id].r + 2).length;
  co.steps = () => Object.values(others).map(o => o.p).filter(p => p?.ground);

  // ——— общий прогресс: хозяин шлёт снимок, когда что-то изменилось ———
  const snap = () => ({ t: 'snap', st: S.stage, ha: S.hands, hg: G.hourglass, cr: G.cracks, bi: S.birds, dv: doves.map(d => d.got ? 1 : 0), rw: Object.keys(rewinds).filter(k => rewinds[k].done), ce: chess.cells, pe: G.petals, q: ui.q, sd: ui.sideList, rh: !!G.runHands, an: G.runHands ? null : ang.map(r2), hv: W.hands.map(h => h.visible), kh: !!G.kronosDown, nt: !!S.needTurn(), fin: S.stage === 6 ? $('endStats').textContent : '' });
  let quiet = 0, sent = '', got = null, fin = null, needTurn = false, sel = '';
  const apply = m => {
    const first = !got, was = got || {}; got = m; S.stage = m.st | 0; S.hands = m.ha | 0; G.hourglass = !!m.hg; S.birds = m.bi | 0; G.petals = !!m.pe; needTurn = !!m.nt;
    while (G.cracks < Math.min(9, m.cr | 0)) first ? G.crack(true) : G.crack();
    (m.dv || []).forEach((v, i) => { const d = doves[i]; if (v && d && !d.got) { d.got = true; if (first) d.m.visible = false; else c.freed(d); } }); S.doves = doves.filter(d => d.got).length;
    for (const id of m.rw || []) { const R = rewinds[id]; if (R && !R.done) { R.done = true; R.p = 1; c.pose(R); if (!first && Math.hypot(R.x - P.x, R.z - P.z) < 40) c.mended(R); } }
    (m.ce || []).forEach((v, k) => { if (W.cells[k] && JSON.stringify(v) !== JSON.stringify(was.ce?.[k] ?? 0)) { v ? c.paint(k, String(v[0]), +v[1] || 0) : c.paint(k); } });
    if (m.q && m.q.join() !== was.q?.join()) ui.quest(String(m.q[0]), String(m.q[1])); if (m.sd && JSON.stringify(m.sd) !== JSON.stringify(was.sd)) ui.side(m.sd.map(q => [String(q[0]), !!q[1]]));
    G.runHands = !!m.rh; if (m.an) m.an.forEach((v, i) => i < 3 && (ang[i] = +v || 0)); (m.hv || []).forEach((v, i) => W.hands[i] && (W.hands[i].visible = !!v));
    if (m.kh && !G.kronosDown) c.kronosDown(); const tense = m.ha >= 2 && m.st < 5 ? 1 : 0; if (tense !== co.tense) c.A.setTense(co.tense = tense); if (m.st >= 5 && !(was.st >= 5)) { c.A.setTicking(true); } if (m.fin && !first && !was.fin) fin = String(m.fin);
  };
  co.swap = () => net.role && send({ t: 'swap' }); co.takeDove = i => send({ t: 'dove', i });
  const swapped = () => { if (c.canSwap() || c.loc.a === 'court' && c.started() && !ui.busy && !G.orbit && P.y < 2) return G.swap(true); G.swaps = (G.swaps || 0) + 1; if (c.started()) { c.A.sfx.bell1(); ui.toast('Кто-то повернул дом'); } };

  // ——— события связи ———
  let locked = 0; const unlock = () => { if (locked) { locked = 0; ui.busy = false; } };
  const on = {
    roster(h) { for (const k of Object.keys(others)) if (!h.includes(k)) { leave(k); if (co.guest() && c.started()) ui.toast(`${RU[k]} больше не в доме`); } drawRoom(); drawHeroes(); sent = ''; },
    joined(h) { ui.toast(`В дом входит ${RU[h]}`); c.A.sfx.good?.(); sent = ''; }, left(h) { leave(h); ui.toast(`${RU[h]} больше не в доме`); drawRoom(); },
    pose: onPose, prog(a) { for (const k in rewinds) prog[k] = 0; if (Array.isArray(a) && rewinds[a[0]]) prog[a[0]] = clamp(+a[1] || 0, 0, 1); },
    dove(h, i) { const d = doves[i], o = others[h]; if (d && o && S.birds && !d.got && o.p && Math.hypot(d.x - o.p.x, d.z - o.p.z) < 6) c.takeDove(d, RU[h]); },
    emo(h, k) { if (RU[h] && h !== net.hero) emote(h, k & 3); }, swap: swapped, snap: m => { try { apply(m); } catch (e) { console.warn('snap', e); } },
    say(m) { if (!c.started()) return; const n = others.nona, near = n && Math.hypot(n.x - P.x, n.z - P.z) < 32; if (near || locked || S.stage === 5) ui.watch(m); },
    talk() { const n = others.nona; if (ui.busy || !c.started() || !n) return; locked = 1; ui.busy = true; c.setTalk({ x: n.x, z: n.z, tx: P.x, tz: P.z, tt: 0 }); }, end() { ui.unwatch(); unlock(); },
    ok(h) { sel = h; co.become(h); msg(''); drawHeroes(); $('start').disabled = false; $('start').textContent = `Войти ${FOR[h]}`; $('start').hidden = false; $('start').focus(); }, taken() { msg('Эту сестру уже выбрали. Возьми другую.'); drawHeroes(); },
    detour() { if (!net.role) msg('Напрямую не вышло, иду в обход…'); },
    lost() { ui.unwatch(); unlock(); for (const h of Object.keys(others)) leave(h); $('lost').hidden = false; $('lostAgain').focus(); }
  }; net.on = (k, ...a) => on[k]?.(...a);

  co.become = h => { // гость играет за сестру, Нона остаётся хозяйке комнаты
    co.nonaDoll = c.me; scene.remove(c.me.obj); c.me = new Doll(h, 3.2); scene.add(c.me.obj); G.double = true; S.needTurn = () => needTurn; S.target = () => { const n = others.nona; return n && Math.hypot(n.x - P.x, n.z - P.z) > 15 ? [n.x, n.y, n.z] : null; };
    const L = LINES[h], talk = async l => { for (const q of l) await ui.say(...q); ui.end(); };
    co.inter = [{ get x() { return npc.kronos.x; }, get y() { return npc.kronos.y; }, get z() { return npc.kronos.z; }, r: 3, label: 'Отец', npc: 'kronos', act: () => talk(L.kronos) }, { x: 0, y: 0, z: 0, r: 5, label: 'Солнечный календарь', when: () => S.stage < 5, act: () => talk([L.sun]) },
      ...doves.map(d => ({ x: d.x, y: d.y, z: d.z, r: 3, pri: .3, label: 'Голубь', when: () => !d.got, act: () => S.birds ? co.takeDove(d.i) : ui.toast('Голубь Афродиты. Сначала Ноне надо поговорить с Афродитой') }))];
  };
  co.spawn = () => { const n = others.nona?.p; if (n && n.ground && !n.water) Object.assign(P, { x: n.x, y: n.y, z: n.z }); else Object.assign(P, { x: SISTERS.indexOf(net.hero) * 1.8 - 1.8, y: 0, z: 116 }); Object.assign(P, { vx: 0, vz: 0, vy: 0 }); c.land(); };
  $('toNona').onclick = async e => { e.currentTarget.blur(); if (ui.busy || !others.nona?.p?.ground) return ui.toast('Сейчас к Ноне не попасть. Попробуй ещё раз через пару секунд'); ui.busy = true; await ui.flash(1, 300); co.spawn(); await ui.flash(0, 500); ui.busy = false; };
  co.talkStart = h => { if (net.role === 'host' && co.human(h)) sendTo(h, { t: 'talk' }); };

  // таймер, а не кадры: когда вкладка свёрнута, друзья не должны терять связь
  setInterval(() => {
    if (!net.role || !c.started()) return; const b = c.base(), m = c.me, cb = Math.cos(b), sb = Math.sin(b), f = m.flip * (m.back ? .5 : 1), q = m.back ? -1 : .3;
    const p = packPose({ x: P.x, y: P.y, z: P.z, dx: m.solid ? Math.sin(m.head) : f * cb + q * sb, dz: m.solid ? Math.cos(m.head) : -f * sb + q * cb, mode: m.mode, vx: P.vx, vy: P.vy, vz: P.vz, held: m.held, ground: P.ground, water: P.water, rew: co.rewinding }); const R = net.role === 'host' && Object.values(rewinds).find(r => !r.done && r.p > 0); sendPose(p, R ? [R.id, r2(R.p)] : 0);
    if (net.role === 'host') { const s = snap(), j = JSON.stringify(s); if (j !== sent || ++quiet > 60) { sent = j; quiet = 0; send(s); } }
  }, 70);

  // ——— титул: комната ———
  const msg = t => $('coMsg').textContent = t, link = () => `${location.origin}${location.pathname}#${net.code}`;
  const why = e => ({ full: 'В комнате нет свободных мест.', old: 'У вас разные версии игры. Обновите страницу оба.', 'browser-incompatible': 'Этот браузер не умеет играть по сети. Попробуй Chrome, Firefox или Safari поновее.', timeout: 'Дом не отвечает. У друга должна быть открыта вкладка с комнатой. Попробуй войти ещё раз.', asleep: 'Комната не отвечает. Проверь код. Если он верный, попроси друга вернуться на вкладку с игрой и попробуй ещё раз.' })[e.type || e.message] || 'Связи с сервером знакомств нет. Проверь интернет и попробуй ещё раз.';
  const copy = async b => { const t = b.textContent; try { await navigator.clipboard.writeText(link()); b.textContent = 'Скопировано'; } catch { prompt('Скопируй ссылку', link()); } setTimeout(() => b.textContent = t, 1600); };
  function drawRoom() { const n = net.heroes.size; $('room').hidden = !net.role; $('roomT').textContent = `Комната ${net.code}${net.via === 'relay' ? ', в обход' : ''}`; $('roomN').textContent = [...net.heroes].map(h => RU[h]).join(', '); $('toNona').hidden = net.role !== 'guest'; $('coWho').textContent = n > 1 ? `В комнате: ${[...net.heroes].map(h => RU[h]).join(', ')}` : 'Пока ты здесь одна душа. Отправь ссылку друзьям.'; }
  function drawHeroes() { if ($('coHeroes').hidden) return; const free = SISTERS.filter(h => !net.heroes.has(h)); $('coHeroes').replaceChildren(...SISTERS.map(h => { const b = document.createElement('button'), i = new Image(), s = document.createElement('span'); b.type = 'button'; i.src = `assets/${h}.webp`; i.alt = ''; s.textContent = RU[h]; b.append(i, s); b.setAttribute('aria-pressed', sel === h); b.disabled = !!sel && sel !== h || !sel && net.heroes.has(h); b.onclick = () => { if (!sel) pick(h); }; return b; })); if (!free.length && !sel) msg('Все сёстры уже заняты. Свободных мест нет.'); }
  const busy = v => { for (const k of ['coHost', 'coJoin', 'coCode']) $(k).disabled = v; };
  $('coOpen').onclick = () => { $('coop').hidden = false; $('coOpen').hidden = true; $('keys').hidden = true; $('coHost').focus({ preventScroll: true }); };
  $('coHost').onclick = async () => { busy(true); msg('Создаю комнату…'); try { await host(); ui.cast = send; msg(''); $('coPick').hidden = true; $('coRoom').hidden = false; $('coShow').textContent = net.code; $('start').textContent = $('start').disabled ? $('start').textContent : 'Войти за Нону'; drawRoom(); } catch (e) { msg(why(e)); busy(false); } };
  $('coForm').onsubmit = async e => { e.preventDefault(); const code = cleanCode($('coCode').value); $('coCode').value = code; if (code.length !== 6) return msg('В коде шесть букв и цифр.'); busy(true); msg('Стучусь в дом…'); try { await join(code); msg('Выбери, за кого играешь.'); $('coPick').hidden = true; $('start').hidden = true; $('coHeroes').hidden = false; drawHeroes(); } catch (x) { msg(why(x)); busy(false); } };
  $('coCopy').onclick = e => copy(e.currentTarget); $('roomCopy').onclick = e => { copy(e.currentTarget); e.currentTarget.blur(); };
  $('lostAgain').onclick = () => { location.hash = net.code; location.reload(); }; $('lostHome').onclick = () => { history.replaceState(null, '', location.pathname); location.reload(); };
  $('emotes').replaceChildren(...EMO.map((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.title = `Клавиша ${k + 1}`; if (t === '♥') b.setAttribute('aria-label', 'Сердечко'); b.onclick = () => { co.emote(k); b.blur(); }; return b; }));
  const awake = () => { if (net.role && !document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); }; document.addEventListener('visibilitychange', awake); $('start').addEventListener('click', awake); // экран телефона не гаснет, пока играют вместе
  co.ready = () => { const h = cleanCode(location.hash); if (h.length === 6) { $('coOpen').onclick(); $('coCode').value = h; $('coForm').requestSubmit(); } };
  return co;
}
