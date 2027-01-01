import { sfx } from './audio.js';
import { drawMosaic, GLYPHS, GLYPH_RU } from './textures.js';
export const $ = id => document.getElementById(id);
const NAMES = { nona: ['Нона', 1.25], hera: ['Гера', 1.05], aphrodite: ['Афродита', 1.35], athena: ['Афина', .95], kronos: ['Кронос', .55], klo: ['Девочка', 1.6], sue: ['', 1], minerva: ['Минерва', .9] };
export const ui = { busy: false };
let skip = null;
const wait = ms => new Promise(r => setTimeout(r, ms));
ui.wait = wait;
ui.advance = () => { if (skip) { const s = skip; skip = null; s(); } };
const pressed = () => new Promise(r => skip = r);

// say('hera', 'текст') — печатает реплику и ждёт игрока. who=null — ремарка.
ui.say = async (who, text, { img, name } = {}) => {
  ui.busy = true; $('dialog').hidden = false; const n = NAMES[who] || ['', 1];
  $('dialog').classList.toggle('solo', !who && !img); const pic = img || who; if (pic) { $('dImg').src = `assets/${pic}.webp`; $('dImg').alt = name ?? n[0]; }
  $('dName').textContent = name ?? n[0]; $('dChoices').textContent = ''; $('dNext').classList.remove('on');
  const el = $('dText'); el.textContent = ''; const box = who ? el : el.appendChild(document.createElement('em')); let done = false; const p = pressed().then(() => done = true);
  for (let i = 0; i < text.length && !done; i++) { box.textContent += text[i]; if (i % 3 === 0 && /\S/.test(text[i]) && who) sfx.blip(n[1]); await wait('.…!?'.includes(text[i]) && text[i + 1] === ' ' ? (who === 'kronos' ? 330 : 170) : who === 'kronos' ? 34 : 21); }
  if (!done) { skip = null; } box.textContent = text; $('dNext').classList.add('on'); await pressed(); sfx.click();
};
ui.choice = opts => new Promise(r => { $('dNext').classList.remove('on'); skip = null; opts.forEach((o, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${i + 1}. ${o}`; b.onclick = e => { e.stopPropagation(); $('dChoices').textContent = ''; sfx.click(); r(i); }; $('dChoices').append(b); }); });
ui.end = () => { $('dialog').hidden = true; $('dImg').removeAttribute('src'); document.activeElement?.blur?.(); ui.busy = false; };
$('dialog').addEventListener('click', () => ui.advance());

ui.quest = (t, x) => { $('qTitle').textContent = t; $('qText').textContent = x; };
ui.side = list => { $('qSide').replaceChildren(...list.map(([t, ok]) => { const l = document.createElement('li'); l.textContent = t; if (ok) l.className = 'ok'; return l; })); };
let tt, pt, last;
ui.toast = (t, ms = 3200) => { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), ms); };
ui.place = t => { if (t === last) return; last = t; $('place').textContent = t; $('place').classList.add('on'); clearTimeout(pt); pt = setTimeout(() => $('place').classList.remove('on'), 2300); };
ui.flash = async (a, ms = 600) => { const f = $('flash'); f.style.transition = `opacity ${ms}ms`; f.style.opacity = a; await wait(ms); };

// головоломка: три стрелки → три знака
ui.puzzle = (answer, onTurn) => new Promise(res => {
  ui.busy = true; $('puzzle').hidden = false; const c = $('dialC'), g = c.getContext('2d'), pos = [0, 0, 0], names = ['Часовая', 'Минутная', 'Секундная'], cols = ['#b0664d', '#6f92c4', '#d9a94e']; let sel = 0, tries = 0;
  const base = document.createElement('canvas'); base.width = base.height = 900; drawMosaic(base.getContext('2d'), 900);
  const draw = () => { g.clearRect(0, 0, 900, 900); g.drawImage(base, 0, 0); pos.forEach((p, i) => { g.save(); g.translate(450, 450); g.rotate(p * Math.PI / 4); const l = [150, 205, 250][i], w = [27, 19, 10][i]; g.beginPath(); g.moveTo(-w, 30); g.lineTo(-w, -l + 50); g.lineTo(0, -l); g.lineTo(w, -l + 50); g.lineTo(w, 30); g.closePath(); g.fillStyle = cols[i]; g.fill(); g.lineWidth = i === sel ? 7 : 3; g.strokeStyle = '#33293f'; g.stroke(); g.restore(); }); };
  const pick = () => $('handSel').replaceChildren(...names.map((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === sel); b.onclick = () => { sel = i; pick(); draw(); }; return b; }));
  const close = ok => { $('puzzle').hidden = true; ui.busy = false; res(ok); };
  $('dialBtns').replaceChildren(...GLYPHS.map((n, i) => { const b = document.createElement('button'), a = i * Math.PI / 4; b.type = 'button'; b.setAttribute('aria-label', GLYPH_RU[n]); b.title = GLYPH_RU[n]; b.style.left = 50 + Math.sin(a) * 25 + '%'; b.style.top = 50 - Math.cos(a) * 25 + '%'; b.onclick = async () => { pos[sel] = i; tries++; sfx.click(); onTurn(pos); draw(); if (pos.every((p, k) => GLYPHS[p] === answer[k])) { sfx.good(); $('pzHint').textContent = 'Дом вздохнул.'; await wait(900); close(true); } else { sel = (sel + 1) % 3; pick(); draw(); if (tries >= 6) $('pzHint').textContent = 'Часовая — из библиотеки. Минутная — из цветка. Секундная — от женщины со звёздами.'; } }; return b; }));
  $('pzHint').textContent = ''; $('pzClose').onclick = () => close(false); pick(); draw();
});
