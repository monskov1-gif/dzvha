import { sfx } from './audio.js';
import { drawMosaic, GLYPHS, GLYPH_RU } from './textures.js';
export const $ = id => document.getElementById(id);
const N1 = { kid: ['Нона', 1.7], pupil: ['Нона', 1.25], nona: ['Нона', 1.25], kamila: ['Камила', 1.1], athena: ['Афина', .9], kronos: ['Кронос', .55], minerva: ['Минерва', 1], ananael: ['Мисс Ананаэль', 1.15], barakiel: ['Профессор Баракиэль', .65], guard: ['Пограничник', .8], klo: ['Девочка', 1.6], crowd: ['Выпускники', .7], leila: ['Лейла', 1.35], lelual: ['Лелуаль', 1.2], gezaria: ['Гезария', 1.1], azazel: ['Азазель', 1.05], rafael: ['Рафаэль', 1.45], adimus: ['Адимус', .8], ramael: ['Рамаэль', 1.35] };
const NAMES = new Proxy(N1, { get: (o, k) => o[k] || (['blond', 'violet', 'crow', 'star', 'dusk', 'curly'].includes(k) ? ['Одноклассник', .85] : ['pale', 'blue', 'duo', 'wine'].includes(k) ? ['Одноклассница', 1.25] : undefined) });
export const ui = { busy: false, cast: null, q: null, sideList: [], watching: false, self: 'nona' }; // cast — куда отдавать реплики друзьям
let skip = null;
const wait = ms => new Promise(r => setTimeout(r, ms));
ui.wait = wait;
ui.advance = () => { if (skip) { const s = skip; skip = null; s(); } };
const pressed = () => new Promise(r => skip = r);

// say('hera', 'текст') — печатает реплику и ждёт игрока. who=null — ремарка.
ui.say = async (who, text, { img, name, think } = {}) => {
  ui.unwatch(); ui.cast?.({ t: 'say', who, text, img, name, think }); ui.busy = true; ui.speaker = think ? null : who; $('dialog').hidden = false; const n = NAMES[who] || ['', 1];
  $('dialog').classList.toggle('solo', !who && !img || who === 'crowd'); const pic = img || (who === 'crowd' ? null : who); if (pic) { $('dImg').src = `assets/${pic}.webp`; $('dImg').alt = name ?? n[0]; }
  $('dName').textContent = name ?? n[0]; $('dChoices').textContent = ''; $('dNext').classList.remove('on');
  const el = $('dText'); el.textContent = ''; $('dLive').textContent = (name ?? n[0]) + (who ? ': ' : '') + text; const box = who && !think ? el : el.appendChild(document.createElement('em')); let done = false; const p = pressed().then(() => done = true);
  for (let i = 0; i < text.length && !done; i++) { box.textContent += text[i]; if (i % 3 === 0 && /\S/.test(text[i]) && who && !think) sfx.blip(n[1]); await wait('.…!?'.includes(text[i]) && text[i + 1] === ' ' ? (who === 'kronos' ? 330 : 170) : who === 'kronos' ? 34 : 21); }
  if (!done) { skip = null; } ui.speaker = null; box.textContent = text; $('dNext').classList.add('on'); await pressed(); sfx.click();
};
ui.think = t => ui.say(ui.self, t, { name: 'Нона, про себя', think: true });
ui.choice = opts => new Promise(r => { $('dNext').classList.remove('on'); skip = null; opts.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${i + 1}. ${o}`; b.onclick = e => { e.stopPropagation(); $('dChoices').textContent = ''; sfx.click(); r(i); }; $('dChoices').append(b); }); $('dChoices').firstElementChild.focus({ preventScroll: true }); });
ui.end = () => { ui.cast?.({ t: 'end' }); ui.speaker = null; $('dialog').hidden = true; $('dImg').removeAttribute('src'); document.activeElement?.blur?.(); ui.busy = false; };
// чужой разговор: реплика видна, но не останавливает игру
let wt, ws; ui.open = () => !$('dialog').hidden && !ui.watching;
ui.watch = ({ who, text, img, name, think }) => {
  if (ui.open() || typeof text !== 'string') return; const n = NAMES[who] || ['', 1], pic = [img, who].find(k => typeof k === 'string' && /^[a-z_]{2,20}$/.test(k)); ui.watching = true; $('dialog').hidden = false; $('dialog').classList.add('watch'); $('dialog').classList.toggle('solo', !pic);
  if (pic) { $('dImg').src = `assets/${pic}.webp`; $('dImg').alt = n[0]; } $('dName').textContent = String(name ?? n[0]); $('dLive').textContent = text; $('dChoices').textContent = ''; $('dNext').classList.remove('on'); const el = $('dText'); el.textContent = ''; (who && !think ? el : el.appendChild(document.createElement('em'))).textContent = text;
  ui.speaker = think ? null : who; clearTimeout(ws); ws = setTimeout(() => { if (ui.watching) ui.speaker = null; }, Math.min(5000, 500 + text.length * 28)); clearTimeout(wt); wt = setTimeout(ui.unwatch, 40000);
};
ui.unwatch = () => { if (!ui.watching) return; clearTimeout(wt); clearTimeout(ws); ui.watching = false; ui.speaker = null; $('dialog').classList.remove('watch'); $('dialog').hidden = true; };
$('dialog').addEventListener('click', () => ui.advance());

let qt; const unfold = ms => { $('quest').classList.remove('min'); clearTimeout(qt); qt = setTimeout(() => $('quest').classList.add('min'), ms); }; $('quest').onclick = () => unfold(9000); ui.quest = (t, x) => { ui.q = [t, x]; $('qTitle').textContent = t; $('qText').textContent = x; unfold(14000); }; // потом остаётся только заголовок
ui.side = list => { ui.sideList = list; $('qSide').replaceChildren(...list.map(([t, ok]) => { const l = document.createElement('li'); l.textContent = t; if (ok) l.className = 'ok'; return l; })); };
let tt, pt, last;
ui.toast = (t, ms = 3200) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), ms); };
ui.place = t => { if (t === last) return; last = t; $('place').textContent = t; $('place').classList.add('on'); clearTimeout(pt); pt = setTimeout(() => $('place').classList.remove('on'), 2300); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
ui.flash = async (a, ms = 600) => { const f = $('flash'); f.style.transition = `opacity ${ms}ms`; f.style.opacity = a && calm ? Math.min(a, .8) : a; await wait(ms); };

ui.card = async (t, x) => { $('card').innerHTML = ''; for (const [e, v] of [['b', t], ['i', x]]) { const q = document.createElement(e); q.textContent = v; $('card').append(q); } $('card').classList.add('on'); await wait(2400); $('card').classList.remove('on'); await wait(600); };

// головоломка: три стрелки → три знака
ui.puzzle = (answer, onTurn) => new Promise(res => {
  ui.busy = true; $('puzzle').hidden = false; const c = $('dialC'), g = c.getContext('2d'), pos = [0, 0, 0], names = ['Часовая', 'Минутная', 'Секундная'], cols = ['#b0664d', '#6f92c4', '#d9a94e']; let sel = 0, tries = 0;
  const base = document.createElement('canvas'); base.width = base.height = 900; drawMosaic(base.getContext('2d'), 900);
  const draw = () => { g.clearRect(0, 0, 900, 900); g.drawImage(base, 0, 0); pos.forEach((p, i) => { g.save(); g.translate(450, 450); g.rotate(p * Math.PI / 4); const l = [150, 205, 250][i], w = [27, 19, 10][i]; g.beginPath(); g.moveTo(-w, 30); g.lineTo(-w, -l + 50); g.lineTo(0, -l); g.lineTo(w, -l + 50); g.lineTo(w, 30); g.closePath(); g.fillStyle = cols[i]; g.fill(); g.lineWidth = i === sel ? 7 : 3; g.strokeStyle = '#33293f'; g.stroke(); g.restore(); }); };
  const pick = () => $('handSel').replaceChildren(...names.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === sel); b.onclick = () => { sel = i; pick(); draw(); }; return b; }));
  const close = ok => { $('puzzle').hidden = true; ui.busy = false; res(ok); };
  $('dialBtns').replaceChildren(...GLYPHS.map((n, i) => { const b = document.createElement('button'), a = i * Math.PI / 4; b.type = 'button'; b.setAttribute('aria-label', GLYPH_RU[n]); b.title = GLYPH_RU[n]; b.style.left = 50 + Math.sin(a) * 25 + '%'; b.style.top = 50 - Math.cos(a) * 25 + '%'; b.onclick = async () => { pos[sel] = i; tries++; sfx.click(); onTurn(pos); draw(); if (pos.every((p, k) => GLYPHS[p] === answer[k])) { sfx.good(); $('pzHint').textContent = 'Дом вздохнул.'; await wait(900); close(true); } else { sel = (sel + 1) % 3; pick(); draw(); if (tries % 3 === 0) sfx.bad(); if (tries >= 3) $('pzHint').textContent = 'Часовая — из библиотеки. Минутная — из цветка. Секундная — от женщины, которую звёздочка не узнала.'; } }; return b; }));
  $('pzHint').textContent = ''; $('pzClose').onclick = () => close(false); pick(); draw();
});
