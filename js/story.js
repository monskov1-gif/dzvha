// Сюжет среза: чистилище и застава → выпускной в школе ангелов → вечер дома. Все реплики и квесты живут здесь — правьте смело.
import { ui, $ } from './ui.js';
import { sfx, setTicking, setTense } from './audio.js';
import { at, wat } from './world.js';
import { SQ, LIFT } from './realm.js';
import { pathX as wayX } from './purgatory.js';
import { paperReady } from './paper.js';
const PI = Math.PI, touch = matchMedia('(pointer:coarse)').matches;
// кто где стоит на площади: имя → [x, z, подпись, реплики]
const CLASS = {
  leila: [-5.4, -22.6, 'Лейла', [['leila', 'Нона! Скажи честно: очки-сердечки под белую форму, это уже дерзость или ещё выпускной?'], ['me', 'По-моему, это единственное, что здесь вообще цветное.'], ['leila', 'Вот! А мисс Ананаэль сказала «сними до речи». Я сниму. На секундочку.']]],
  lelual: [-8, -23.8, 'Лелуаль', [['lelual', 'Меня распределили в хор. Буду петь славу Хаосу по вторникам и четвергам.'], ['me', 'Ты же хотела рисовать.'], ['lelual', 'Хотела… Но ему виднее. Правда же?']]],
  gezaria: [8.4, -30, 'Гезария', [['gezaria', 'Я посчитала. За все годы в школе мне сказали «молодец» триста двенадцать раз.'], ['gezaria', 'А тебе?'], ['me', 'Один. Ошиблись дверью.']]],
  blond: [-12, -36, 'Одноклассник', [['blond', 'Моя бабушка ещё помнит Землю. Говорит, там снег холодный.'], ['blond', 'Я написал про это сочинение. Мне вернули и попросили не расстраивать младших.']]],
  violet: [-10.4, -37.4, 'Одноклассник', [['violet', 'Если Минерва скажет «благо» больше десяти раз, с тебя вишня.'], ['me', 'А если больше двадцати?'], ['violet', 'Тогда это рекорд прошлого года.']]],
  crow: [13, -39.6, 'Одноклассник', [['crow', '…'], ['crow', 'Ты тоже стоишь с краю. Я заметил. Тут удобнее: меньше улыбаться.']]],
  star: [5.2, -24.4, 'Одноклассник', [['star', 'Я нашёл созвездие, которого нет в учебнике! Профессор Баракиэль сказал, что его нет и на небе.'], ['star', 'Но я же его видел…']]],
  dusk: [10.6, -24.6, 'Одноклассник', [['dusk', 'Меня берут в пограничники, к Афине. Твоя мачеха правда спит стоя?'], ['me', 'Она правда не спит.']]],
  curly: [-3, -30.6, 'Одноклассник', [['curly', 'Улыбайся, сейчас фотографировать будут! Чуть левее. Ещё. Нет, это я заслонён… а, всё, тебя не видно. Отлично вышло!']]],
  pale: [3, -29.6, 'Одноклассница', [['pale', 'Говорят, боги тоже когда-то учились в такой школе.'], ['me', 'У них своя академия. Наверху.'], ['pale', 'Ну да. Ты-то знаешь. Ты же там живёшь.'], ['think', 'Она сказала это так, будто между нами сто этажей. В общем, так и есть.']]],
  blue: [13.6, -34, 'Одноклассница', [['blue', 'Крылья чешутся. От волнения. У тебя чешутся?'], ['me', 'У меня те, что на голове.'], ['blue', '…Точно. Я всё время забываю, что у тебя ещё и там.']]],
  duo: [-13.6, -31, 'Одноклассница', [['duo', 'Половина волос у меня в маму, половина сама. А ты в кого?'], ['me', 'Хороший вопрос.']]],
  wine: [-6.4, -41, 'Одноклассница', [['wine', 'Тсс. Я повторяю клятву. «Слушаю, чту, повинуюсь…» Дальше ведь тоже «повинуюсь»?']]],
  azazel: [19, -24.4, 'Азазель', [['azazel', 'Мы из параллельного. Пришли посмотреть, как вас выпускают.'], ['azazel', 'У нас речь была вчера. Я запомнила только, что аплодировать надо ровно двенадцать секунд.']]],
  rafael: [17.2, -25.8, 'Рафаэль', [['rafael', 'А правда, что ты с неба упала? Ну, то есть не с неба. Снизу.'], ['me', 'Меня нашли у ворот.'], ['rafael', 'Ого! Как котёнка!'], ['think', 'Примерно так.']]],
  adimus: [-17.4, -37.6, 'Адимус', [['adimus', 'Я проверял архив. Твоя карточка начинается с пяти лет. До этого пустая строка.'], ['adimus', 'Пустых строк у нас не бывает. Поэтому я и запомнил.']]],
  ramael: [20.4, -26.4, 'Рамаэль', [['ramael', 'У тебя красивые глаза. Разные. Мама говорит, у ангелов так не бывает.'], ['ramael', 'Но она говорит это шёпотом, значит, сама не уверена.']]]
};
const ROWS = ['gezaria', 'leila', 'blond', 'lelual', 'violet', 'star', 'pale', 'dusk', 'duo', 'curly', 'wine', 'crow', 'blue', 'adimus', 'azazel', 'rafael', 'ramael'];

export function createStory(G) {
  const S = { stage: 0, step: 0, hands: 0, mend: 0, doves: 0, birds: 0, chess: 0, jumps: 0, seenLooks: [], told: 0, lead: null, heard: false, quietT: 9, talked: new Set(), posts: new Set(), mem: new Set() };
  const { say, think, choice, end, quest, toast, flash, wait } = ui, { P, npc } = G, key = (k, t) => touch ? t : `клавиша ${k}`;
  const I = (t, o) => say(ui.self, t, o), run = async L => { for (const [w, t] of L) await (w === 'me' ? I(t) : w === 'think' ? think(t) : say(w === 'note' ? null : w, t)); };
  const side = () => ui.side([...(S.hands || S.mend ? [[S.mend === 2 ? 'Солнечный календарь идёт' : S.hands === 3 ? 'Вставь стрелки в календарь в ротонде' : `Стрелки календаря: ${S.hands} из 3`, S.mend === 2]] : []), ...(S.birds ? [[S.birds === 1 && S.doves === 5 ? 'Голуби дома: загляни в голубятню' : `Почтовые голуби: ${S.doves} из 5`, S.birds === 2]] : []), ...(S.chess ? [[S.chess === 3 ? 'Шаги Афины пройдены' : S.chess === 2 ? 'Шаги Афины: вернись к Афине' : `Шаги Афины: раунд ${G.chess.round + 1} из 3`, S.chess === 3]] : [])]);
  S.side = side;
  const far = (x, z) => Math.hypot(P.x - x, P.z - z), cut = (at, t, from) => G.cine = { at, t, from: from || at }, done = () => { G.cine = null; end(); }, hold = () => { ui.end(); ui.busy = true; };

  const scenes = {
    async intro() {
      if (G.coop?.online()) return scenes.graduation();
      ui.busy = true; await flash(1, 500); await placeP(); await ui.card('Чистилище', 'место до всех мест'); cut([-9, 5.4, 69], [3, 2.4, 46], [-3, 3.2, 72]); await flash(0, 1400); await wait(2600); G.cine = null;
      await say('kamila', 'Вот это Сад полуистин. Здесь каждый цветок знает ровно половину правды.'); await I('А вторую?'); await say('kamila', 'Вторую придумываешь ты. Иди погуляй, звёздочка. Их можно мять, они не обижаются: полежат и встанут.'); end();
      S.stage = 1; S.step = -3; quest('Погуляй по саду', `${touch ? 'Веди Нону левым кругом.' : 'Ходить: WASD или стрелки.'} Найди три больших цветка: ${key('E', 'кнопка «Действие»')}.`);
    },
    async bloom(i) {
      const L = [[['note', 'Цветок тихонько звенит: «У тебя есть дом, но…»'], ['me', '…но мы туда ещё не дошли!'], ['kamila', 'Хорошая половина. Запомни её.']], [['note', 'Цветок тихонько звенит: «Тебя очень любят, хотя…»'], ['me', '…хотя я съела все ягоды.'], ['kamila', 'Так вот кто это был.']], [['note', 'Цветок тихонько звенит: «Вы всегда будете вместе, если…»'], ['me', 'Мам, он замолчал. Если что?'], ['kamila', '…Если захотим. Конечно, если захотим.']]][i];
      await run(L); S.blooms.add(i); const n = S.blooms.size; end(); if (n < 3) return quest('Погуляй по саду', `Большие цветы: ${n} из 3.`);
      S.step = -2; await say('kamila', 'Нам пора. За садом озеро, а за озером ворота. Дай руку… Хотя ладно, беги.'); end();
      G.walk('kamila', [{ x: .6, z: 34 }, { x: 0, z: 26 }, ...[18, 10, 2, -6, -14, -22].map(z => ({ x: wayX(z) + .7, z }))], 6.2).then(() => npc.kamila.face = 0); quest('Через озеро', touch ? 'Иди за мамой. До края поведёшь круг — Нона побежит.' : 'Иди за мамой. Бежать: держи Shift.');
    },
    async lake() {
      S.step = -1; await I('Почему тут так тихо?'); await say('kamila', 'Это Озеро сожалений. Сюда стекает всё, что люди хотели сказать и не сказали.'); await I('А у тебя тут что-нибудь есть?');
      await say(null, 'Камила долго смотрит на воду. Вода ничего не отражает, кроме арок.'); await say('kamila', 'Пока нет. Идём, пока нет.'); end();
      G.walk('kamila', [-28, -34, -40, -45].map(z => ({ x: wayX(z) + .4, z })), 5.4).then(() => npc.kamila.face = 0); quest('Через озеро', 'Свет в конце дорожки тёплый. Туда.');
    },
    async gateIntro() {
      ui.busy = true; await flash(1, 900); await place0(); await flash(0, 1100);
      await say('kamila', 'Пришли, звёздочка. Сегодня мы смотрим на ворота.');
      await I('На большие?');
      await say('kamila', 'На самые большие. Дай на тебя взглянуть… Бант ровно. Глаза на месте. Один мой, второй твой собственный.');
      await I('А там живут люди?');
      await say('kamila', 'Там живут ангелы. И ещё кое-кто, кто думает, что он главный.'); end();
      G.walk('kamila', [{ x: 1.4, z: 44.4 }]).then(() => npc.kamila.face = 0); S.stage = 1; S.step = 1;
      quest('Иди за мамой', touch ? 'Веди Нону левым кругом. До края поведёшь — побежит.' : 'Ходить: WASD или стрелки. Бежать: держи Shift.');
    },
    async edge() {
      S.step = 2; await say('kamila', 'Дальше плиты. Они плавают, но добрые.'); await I('А если я упаду?'); await say('kamila', 'Тогда энергия подержит тебя и вернёт. Она всех нас когда-то так держала.');
      await say('kamila', 'Разбежалась, прыгнула. И крылышки раскрой. Не бойся, что маленькие.'); end();
      G.walk('kamila', [{ x: 0, z: 41 }, { x: .2, z: 37.6 }, { x: .9, z: 33.2 }, { x: -.2, z: 28.6 }, { x: 0, z: 23.5 }, { x: 2.6, z: 15.6 }], 6).then(() => npc.kamila.face = PI);
      quest('По плитам', `Прыжок: ${touch ? 'кнопка справа' : 'пробел'}. Держи её в воздухе, чтобы парить.`);
    },
    async ruin() {
      S.step = 3; await I('Мам, тут моста нет.'); await say('kamila', 'Есть. Просто он был вчера.');
      await say(null, 'Камила снимает с пояса песочные часы на тонкой цепочке и вкладывает их Ноне в ладони.');
      await say('kamila', 'Это мне дал один друг. Он понимает во времени больше всех. Часы отматывают назад всякую мелочь: чашку, цветок, мост.');
      await I('А людей?'); await say('kamila', '…А людей не надо.'); end();
      G.hourglass = true; sfx.good(); quest('Вчерашний мост', `Встань у обрыва и держи: ${key('R', 'кнопка «Отмотать»')}.`);
    },
    async bridge() {
      S.step = 4; G.bridge(); await I('Я его починила!'); await say('kamila', 'Ты его вспомнила. Это лучше.');
      await say('kamila', 'Часы пусть будут у тебя. Тебе они нужнее.'); end();
      G.walk('kamila', [{ x: 0, z: 11 }, { x: 0, z: -3 }, { x: -2.6, z: -15.4 }], 5.4).then(() => npc.kamila.face = PI); quest('К воротам', 'Перейди мост. С террасы видно всю заставу.');
    },
    async terrace() {
      S.step = 5; await say('kamila', 'Тише. Вот они, врата Рая.'); cut([-14, 9, -16], [0, 9, -56], [-9, 7, -22]); await wait(2600);
      await say('kamila', 'А это пограничники. Знаешь, какая у них работа? Никого не пускать.'); await I('Совсем никого?'); G.cine = null;
      await say('kamila', 'Почти. Давай понаблюдаем за ними. Ты смотри внимательно, а потом расскажешь мне всё, что увидела.'); await say('kamila', 'Всё-всё. Не торопись.'); end();
      quest('Наблюдай за пограничниками', `Подойди к перилам в трёх местах. Смотреть: ${key('E', 'кнопка «Действие»')}.`);
    },
    async post(i) {
      if (S.posts.has(i)) { await think('Тут я уже всё посмотрела.'); return end(); } S.posts.add(i); const n = S.posts.size;
      cut(...[[[-9, 4.4, -25], [-5.5, 2, -47]], [[9, 4.4, -25], [5.5, 2, -47]], [[0, 4.6, -30], [0, 2.4, -46]]][i]);
      if (i === 0) { await say('guard', 'Левый пост. Никого.'); await I('Он сам себе рассказывает, что никого нет. Чтобы не скучно.'); }
      if (i === 1) { await say('guard', 'Правый пост… Афина, а мы правда никогда не присядем?'); await say('athena', 'Правда.'); await I('Этот устал. Ему бы подушку.'); }
      if (i === 2) { await say(null, 'Посередине стоит высокая женщина в шлеме с красным гребнем. Она смотрит прямо на террасу и почему-то не поднимает тревогу.'); await I('У неё копьё больше меня. И она нас видит.'); }
      G.cine = null; end(); if (n === 2) { npc.kamila.calm = 1; G.walk('kamila', [{ x: 0, z: -4 }, { x: 0, z: 10 }, { x: -3, z: 19 }], 4.4).then(() => npc.kamila.off = true); S.gone = true; }
      if (n < 3) return quest('Наблюдай за пограничниками', `Осталось мест: ${3 - n}. Потом расскажешь маме.`);
      npc.kamila.off = true; npc.kamila.path = null; S.step = 6; S.wait = 0; await wait(500); await I('Мам, я всё посчитала! Их трое, и один хочет подушку!'); await I('…Мам?'); end(); sfx.bell1(); quest('Мам?', 'Она была здесь минуту назад.');
    },
    async bow() {
      S.step = 7; await say(null, 'На камнях у моста лежит лиловый бант. Ещё тёплый.'); await I('Она сказала рассказать ей всё-всё.'); await I('Я подожду. Я умею.');
      hold(); G.walk('athena', [{ x: 0, z: -34 }, { x: 0, z: -24 }, { x: 1.5, z: P.z - 3.2 }], 7); await wait(3000); await flash(1, 500); const a = npc.athena; a.path = null; Object.assign(P, { x: -.9, z: -12, y: 0, vx: 0, vz: 0 }); G.place('athena', { x: 1.5, z: -12.6 }, { where: 'gate', face: -PI / 2 }); G.look_(1, -.2); G.cine = { t: [.3, 1.4, -12], yaw: .1, pitch: 6, dist: 8 }; await wait(300); await flash(0, 700);
      await say('athena', 'Чья ты?'); await I('Мамина.'); await say('athena', 'И где твоя мама?'); await I('Она сейчас придёт. Мы наблюдаем за пограничниками.');
      await say('athena', '…И как? Хорошо стоим?'); const c = await choice(['«Вон тому нужна подушка»', '«Тебе грустно стоять?»']);
      if (c === 0) { await I('Вон тому нужна подушка.'); await say('athena', 'Я учту.'); } else { await I('Тебе грустно стоять?'); await say(null, 'Афина молчит дольше, чем нужно, чтобы придумать ответ.'); await say('athena', 'Раньше никто не спрашивал.'); }
      await say(null, 'Она смотрит на мост, на пустой остров за ним, на песочные часы в детских руках. Потом втыкает копьё в щель между плитами и садится на корточки.');
      await say('athena', 'Меня зовут Афина. По уставу я должна отправить тебя туда, откуда ты пришла.'); await I('Там никого нет.'); await say('athena', 'Я вижу.');
      await say('athena', 'Поэтому сегодня устав подождёт. Держи меня за палец. Крепко держишь?'); await I('Крепко.');
      hold(); await flash(1, 600); G.hideMe = true; G.place('kid2', { x: -1, z: -31 }, { where: 'gate', who: 'kid', face: PI, calm: 1 }); G.place('athena', { x: .9, z: -31.6 }, { where: 'gate', face: PI, calm: 1 }); S.open = true; cut([0, 2.6, -21], [0, 5, -62], [0, 9, -24]); await wait(300); await flash(0, 900); G.walk('kid2', [{ x: -.8, z: -62 }], 4.3); G.walk('athena', [{ x: 1, z: -63 }], 4.3);
      await wait(4200); await say('athena', 'Как тебя зовут?'); await I('Нона.'); await say('athena', 'Хорошее имя. Короткое. Такое удобно звать домой.'); hold(); await wait(900); await flash(1, 1300);
      await ui.card('Прошло тринадцать лет', ''); G.hideMe = false; G.cine = null; await scenes.graduation(true);
    },

    // ——— выпускной ———
    async graduation(white) {
      ui.busy = true; if (!white) await flash(1, 500); for (const n of ['kamila', 'kid2', 'guard', 'guard2']) if (npc[n]) npc[n].off = true;
      for (const n in CLASS) { const [x, z] = CLASS[n]; G.place(n, { x, z }, { where: 'city', face: [0, .5, -.5, .9, -.9][n.length % 5] }); npc[n].crowd = true; } const C = { ananael: [6.2, -42.6, -.4], barakiel: [-15.4, -26.2, .4] }; for (const n in C) G.place(n, { x: C[n][0], z: C[n][1] }, { where: 'city', face: C[n][2] }); G.place('minerva', { x: 0, y: .92, z: -52 }, { where: 'city', face: 0, calm: 1 });
      await Promise.race([Promise.all([G.travel('city', { x: 1.4, z: -17.4, face: 0 }, 'pupil'), paperReady()]), wait(20000)]); G.hourglass = true; S.stage = 2; S.step = 0; await flash(0, 1400);
      await think('Выпускной. Все белые, как чистый лист. Меня тоже сделали белой.'); await think('Тринадцать лет я стою на всех праздниках чуть сбоку и жду, когда внутри что-нибудь щёлкнет и я стану как они.'); await think('Не щёлкнуло.'); end();
      S.note();
    },
    async mem_fountain() { await say(null, 'В воде отражаются небо, нимб и два глаза: красный и голубой.'); await think('Учительница говорила: ангел узнаёт себя в любой воде.'); await think('Я каждый раз здороваюсь. На всякий случай.'); },
    async mem_board() { await say(null, 'Доска выпуска. Ровные ряды карточек: имя, дар, назначение. На одной карточке в графе «дар» прочерк.'); await think('«Нона. Найдена у врат. Дар: —»'); await think('Красивый прочерк. Ровный. Видно, что старались.'); },
    async mem_bench() { await think('Здесь я обедала. Семь лет на одном месте.'); await think('Не то чтобы меня прогоняли. Просто когда я садилась рядом, разговор становился очень вежливым.'); },
    async mem_wall() { await say(null, 'На стене школы карандашные чёрточки: так отмечали рост. Имена, годы, перья.'); await think('Моя чёрточка есть. Подписи нет: учитель не знал, к какому ряду её отнести.'); await think('Похожа на богиню, а живу у ангелов. Учусь у ангелов, а пришла из чистилища. Нечто. Так и написано в первой справке: «нечто, ребёнок».'); },
    async ananael() { await run([['ananael', 'Нона, милая, воротничок. Вот так. Ты сегодня очень красивая.'], ['me', 'Мисс Ананаэль, а «уточняется», это какое назначение?'], ['ananael', 'Это… такое назначение, которое уточняется.'], ['note', 'Она листает тетрадь, хотя страница пустая.'], ['ananael', 'Ты хорошая ученица. Просто ответы у тебя всегда к другой задаче.']]); end(); },
    async barakiel() { await run([['barakiel', 'А, Кроносова девочка. Передай отцу, что его «Введение в прошлое» до сих пор никто не сдал.'], ['barakiel', 'И стой прямо. Сегодня смотрят сверху.'], ['me', 'Кто смотрит?'], ['barakiel', 'Сверху, деточка. Там всегда кто-нибудь есть.']]); end(); },
    async ceremony() {
      S.step = 2; hold(); await flash(1, 600); ROWS.forEach((n, i) => { let k = i; if (k >= 8) k++; const r = k / 6 | 0, c = k % 6; G.place(n, { x: (c - 2.5) * 2.5, z: -40.4 + r * 3 }, { where: 'city', face: PI, calm: 1 }); npc[n].blink = 2; npc[n].t = r * .1; }); Object.assign(P, { x: -1.25, y: .05, z: -37.4, vx: 0, vz: 0, vy: 0 }); G.look_(0, -1);
      G.place('ananael', { x: 7.6, z: -45.6 }, { where: 'city', face: -.3, calm: 1 }); G.place('barakiel', { x: -7.6, z: -45.6 }, { where: 'city', face: .3, calm: 1 }); G.place('minerva', { x: 0, y: .92, z: -48.2 }, { where: 'city', face: 0, calm: 1 }); G.place('chaos', { x: 0, y: 12.9, z: -56.2 }, { where: 'city', face: 0, calm: 1 }).mood = 'open'; const grim = $('grim');
      sfx.bell1(); cut([0, 5.4, -25], [0, 3.4, -49], [0, 4, -30]); await flash(0, 900); await wait(900);
      await say('minerva', 'Дети мои. Сегодня вы раскрываете крылья.'); cut([2.6, 3.4, -42.6], [0, 3.2, -48.2]);
      await say('minerva', 'Я помню каждого из вас маленьким. Вы путали буквы, боялись высоты и плакали по ночам. А теперь посмотрите на себя: вы светитесь.');
      await say('minerva', 'Будьте добры друг к другу. Учитесь. Ошибайтесь. И помните, кому вы обязаны этим светом.'); setTense(1); grim.style.opacity = .35;
      cut([-9, 3, -44.4], [2, 1.6, -37.4], [-6, 2.6, -44]); await say('minerva', 'Хаос дал вам небо. Хаос дал вам имя. Хаос решил, что вы будете, и вы есть.');
      await say('minerva', 'Он слышит вас, когда вы молчите. Он знает, что вам нужно, раньше, чем вы захотите. Разве это не любовь?'); ROWS.forEach(n => npc[n].mood = 'open');
      cut([0, 2.2, -45.6], [0, 1.6, -36]); await say('minerva', 'Хаос всегда действует…'); await say('crowd', '…во благо.', { name: 'Выпускники' }); await think('Они сказали это одним голосом. Буквально одним.');
      cut([1.6, 3, -44.4], [0, 3.2, -48.2]); await say('minerva', 'Слушайте его. Чтите его. Повинуйтесь ему. Сомнение — это сквозняк: оно всегда начинается с маленькой щели.'); grim.style.opacity = .6;
      await say('minerva', 'Если услышите странное, расскажите старшим. Если подумаете странное, тем более расскажите. Мы не накажем. Мы поможем вам так больше не думать.');
      cut([0, 2.1, -46], [0, 1.6, -35]); await say('minerva', 'Хаос всегда действует…'); await say('crowd', '…во благо.', { name: 'Выпускники' });
      cut([1.4, 2.7, -41.6], [-1.25, 2, -37.4]); const c = await choice(['Повторить: «…во благо»', 'Промолчать']);
      if (c === 0) { await I('…во благо.'); await think('Губы сказали. Я стояла рядом и слушала.'); await say('minerva', 'Чудесно. Все, как один.'); await think('Все, как один. А я какая?'); }
      else { await think('Я просто не открыла рот. Это ведь не преступление?'); ROWS.forEach(n => npc[n].stare = true); npc.minerva.stare = npc.ananael.stare = npc.barakiel.stare = true; cut([-1.25, 6.6, -43.6], [-1.25, 1.2, -37.4], [-1.25, 4.8, -42]); sfx.crack(); await wait(1500); await say(null, 'Семнадцать голов поворачиваются. Никто не сердится. Все улыбаются.'); await say('minerva', 'Нона, дитя. Ты что-то хотела сказать?'); await I('Нет. Я… в горле пересохло.'); await say('minerva', 'Конечно. Бывает.'); ROWS.forEach(n => npc[n].stare = false); npc.minerva.stare = npc.ananael.stare = npc.barakiel.stare = false; }
      cut([0, 4, -40], [0, 13.4, -57], [0, 6.4, -46.4]); await say(null, 'На балконе над портиком стоит невысокий юноша с белыми волосами. Аплодируют ему, а не речи. Ровно двенадцать секунд.'); await think('Он не смотрит на Минерву. Он смотрит на меня.'); await think('Или мне так кажется. Мне сегодня всё кажется.');
      cut([0, 4.6, -40], [0, 3.2, -48.2]); await say('minerva', 'В добрый путь, дети. Небо открыто. Двери, впрочем, тоже всегда под присмотром.'); hold(); sfx.bell(); await flash(1, 800); setTense(0); grim.style.opacity = 0;
      npc.chaos.off = true; G.cine = null; for (const n in CLASS) { const [x, z] = CLASS[n]; npc[n].mood = null; G.place(n, { x, z }, { where: 'city', face: npc[n].face0 ?? 0 }); } Object.assign(P, { x: 3.2, z: -38.6 }); G.place('ananael', { x: 5.4, z: -39 }, { where: 'city', face: -1.4 }); G.look_(1, 0); await wait(300); await flash(0, 900);
      await say('ananael', 'Нона, твой аттестат.'); await say(null, 'Плотная бумага, золотая печать. «Назначение: уточняется».'); await say('ananael', 'Иди домой, милая. Отдохни. И… не думай слишком громко, хорошо?'); end();
      S.step = 3; S.stage = 2; quest('Домой', 'Дом наверху, в городе богов. Поднимайся по золотому потоку в конце улицы, на востоке.');
    },
    async poster(i) { await think(['«Слушай. Чти. Повинуйся.» Запятых нет. Чтобы не отвлекаться.', '«Он знает, что тебе нужно.» Мне сейчас нужно домой. Интересно, он знает?', '«Твой дар — Его дар.» Ну, тогда мой прочерк тоже его.'][i % 3]); end(); },
    async liftEarly() { await think('Поток уходит вверх, в город богов. Ещё рано: нас просили не расходиться до речи.'); end(); },
    async lift() {
      await think('Внизу всё белое и одинаковое. Наверху всё золотое и громкое.'); await think('А я каждый день езжу между ними на лифте.'); hold(); sfx.shine?.(); G.cine = { t: [LIFT.x, 16, LIFT.z], yaw: -.3, pitch: -14, dist: 22 }; await wait(1700); await flash(1, 900); G.cine = null;
      await scenes.home();
    },

    // ——— дом ———
    async home() {
      for (const n in npc) if (n !== 'kronos' && n !== 'athena') npc[n].off = true; G.place('athena', wat('S', 2.4, 10.5), { where: null, face: PI }); G.place('kronos', at('study', .6, 12.4), { where: null, face: PI, calm: 1 });
      await Promise.race([G.travel(null, { x: 0, z: 116, face: PI }, 'nona'), wait(8000)]); S.stage = 3; S.step = 0; await ui.card('Город богов', 'дом Кроноса'); await flash(0, 1200);
      await think('Белую форму я сдала под расписку. Коричневое платье хотя бы моё.'); await think('Вот и дом. Здесь не хлопают по команде. Здесь вообще не хлопают.'); end(); S.note();
    },
    async athena() {
      const s = S.talked;
      if (S.stage === 3 && !s.has('athena')) {
        s.add('athena'); await say('athena', 'Ты прошла по скрипучей плите. Дважды.'); await I('Здравствуй, Афина. Я тоже рада.'); await say('athena', 'Поздравляю с выпуском. Спина прямая. Воротник… я бы поправила, но ты его уже сняла.');
        await say('athena', 'Как прошла речь?'); const c = await choice(['«Как всегда. Все повторяли хором»', '«Мне было страшно»']);
        if (c === 0) { await I('Как всегда. Все повторяли хором.'); await say('athena', 'Хор — это строй. Строй держит.'); await I('А если кто-то не поёт?'); await say('athena', 'Значит, он слышит, как поют остальные. Это полезно. Но не стой так долго.'); }
        else { await I('Мне было страшно.'); await say(null, 'Афина кладёт ладонь ей на макушку. Осторожно, как кладут оружие.'); await say('athena', 'Страх — это разведчик. Выслушай его и отправь обратно. Хаос дал нам порядок, Нона. Я видела, что было там, где порядка нет.'); await I('Ты видела меня.'); await say('athena', '…Я видела тебя.'); }
        await I('Афина. А я могу хоть к кому-нибудь здесь относиться? По-настоящему. К ангелам или к вам.'); await say('athena', 'В тот день у ворот ты держала меня за палец. Крепко. Этого мне хватило.'); await I('Это не ответ.'); await say('athena', 'Это единственный, за который я ручаюсь. За остальными иди к отцу. Он любит вопросы. Ответы он любит меньше.');
        await say('athena', 'Я буду в своём зале, на востоке. Если захочешь подвигаться, а не подумать.'); end(); S.away = true; return S.note();
      }
      if (G.loc.z !== 'athena') { await say('athena', s.has('kronos') ? 'Он рассказал? Нет? Тогда всё как обычно.' : 'Отец наверху, в кабинете. Иди. И не пугай его: подходи так, чтобы слышал.'); return end(); }
      if (!S.chess) { await say('athena', 'Пол загорится в том порядке, в каком надо идти. Запомни и повтори. Три раунда.'); await I('Это упражнение для пограничников?'); await say('athena', 'Это упражнение для тех, кому надо пройти и не быть замеченным. Сила не понадобится.'); S.chess = 1; end(); side(); G.chess.show(); return; }
      if (S.chess === 1) { await say('athena', 'Ещё раз? Смотри внимательно.'); end(); G.chess.show(); return; }
      if (S.chess === 2) { await say('athena', 'Без единой подсказки. Из моих пограничников это прошёл один, и тот просил подушку.'); await I('Ты помнишь про подушку?'); await say('athena', 'Я её тогда выдала. Держи приём: второй взмах. Оттолкнись от воздуха, когда уже летишь.'); S.chess = 3; G.double = true; side(); sfx.good(); toast('Второй взмах: нажми прыжок ещё раз в воздухе'); return end(); }
      await say('athena', ['Не стой на диагонали. Никогда не стой на диагонали.', 'Если кто-нибудь спросит, кто твоя мать, отвечай: Афина. Это проверяли, это держит.', 'Ужин в семь. Отец придёт в восемь и удивится.'][S.aa = ((S.aa ?? -1) + 1) % 3]); end();
    },
    async kronos() { // он слеп: узнаёт по звуку, как к нему подошли
      const first = !S.talked.has('kronos'), how = S.sneak ? 'quiet' : S.loud > 8.4 ? 'run' : 'walk';
      if (how === 'quiet') { await say('kronos', '…Кто здесь?'); await say(null, 'Он поворачивается не туда. Ладонь ложится на подоконник, нарисованные на повязке глаза смотрят мимо.'); const c = await choice(['«Это я, пап»', 'Тронуть его за рукав']); if (c) { await say(null, 'Он вздрагивает, находит её пальцы и считает их, как в детстве.'); await say('kronos', 'Пять. Значит, ты.'); } else { await I('Это я, пап.'); await say('kronos', 'Ты подлетела. Так нечестно: крылья у тебя тише моих мыслей.'); } }
      else if (first) await run(how === 'run' ? [['kronos', 'Бежишь. Через ступеньку. Левый каблук громче правого.'], ['kronos', 'Здравствуй, Нона.']] : [['kronos', 'Девять шагов от лестницы. Ты выросла: весной было десять.'], ['kronos', 'Здравствуй, Нона.']]);
      if (!first) return scenes.kronosMenu(how);
      await say(null, 'Кронос не снимает повязку. За окном медленно вращается Барьер времени: купол, который отматывает назад каждого, кто идёт без приглашения. Он держит его сам, всеми своими силами. Зрением за это уже заплачено.');
      await I('Как барьер?'); await say('kronos', 'Тяжёлый. Как мокрое пальто, которое нельзя снять. Как выпускной?'); await I('Минерва сказала «благо» двадцать три раза.'); await say('kronos', 'Стареет. Раньше укладывалась в сорок.');
      await I('Пап. Можно вопрос? Только не отвечай цитатой.'); await say('kronos', '…Попробую.');
      await I('Ангелы смотрят на меня как на богиню. Боги смотрят как на ангела. В справке написано «нечто». Я не ангел, я уже проверила: тринадцать лет проверяла.'); await I('Может, я что-то между? Между ангелом и богом?');
      hold(); G.cine = { t: [P.x * .5 + npc.kronos.x * .5, 8, P.z * .5 + npc.kronos.z * .5], yaw: -.05, pitch: 4, dist: 7.6 }; setTicking(false); sfx.crack(); G.shake = .5; await wait(1700);
      await say(null, 'Часы выскальзывают у него из рук и падают на ковёр. Вместе с ними на секунду останавливается всё: пыль в луче, песок, Барьер за окном.'); await say('kronos', 'Что ты сказала?'); await I('Я просто…'); await say('kronos', 'Кто тебе это сказал? Слово в слово. Кто?'); await I('Никто. Я сама подумала.');
      await say('kronos', 'Сама.'); await say(null, 'Он садится, хотя стула за ним нет. Стул успевает появиться: в этом доме вещи помнят, где они нужны.');
      const c = await choice(['«Пап, ты меня пугаешь»', '«Значит, я права?»']);
      if (c === 0) { await I('Пап, ты меня пугаешь.'); await say('kronos', 'Это я боюсь. Просто громко. Прости.'); } else { await I('Значит, я права?'); await say('kronos', 'Значит, ты моя дочь. Остальное… я пока не умею сказать так, чтобы это осталось в этой комнате.'); }
      await say('kronos', 'Таких, как ты описала, не бывает. Это запрещено. Не тебе: всем. Давно.'); await I('Запрещено быть?'); await say('kronos', '…Рождаться.');
      await say('kronos', 'Не повторяй этого вслух. Ни Афине, ни в школе, ни облакам. У этого города слух лучше моего.'); await I('Хорошо.'); await say('kronos', 'Дай часы. Те, с которыми тебя нашли.');
      await say(null, 'Он подносит песочные часы к уху и долго слушает.'); await say('kronos', 'Странно. Песок в них закончился ещё до твоего рождения.'); await I('Но они же работают.'); await say('kronos', 'Да. Работают.'); setTicking(true);
      await say('kronos', 'Ты устала. Погуляй по дому. Он тебя любит, он поэтому и скрипит.'); G.cine = null; end(); S.talked.add('kronos'); S.stage = 4; S.note();
      await wait(700); hold(); await flash(1, 800); cut([-34, 9, 128], [0, 24, 30], [-92, 44, 168]); await flash(0, 900); await wait(4800); await flash(1, 700); G.cine = null; flash(0, 900);
      const m = Math.round((performance.now() - G.t0) / 60000); $('endStats').textContent = `Дальше сюжет пока не идёт, но дом открыт.\nВремя: ${Math.max(1, m)} мин`; $('ending').hidden = false; ui.busy = true; $('endGo').onclick = () => { $('ending').hidden = true; ui.busy = false; toast('Кронос слеп. Попробуй подойти к нему по-разному: бегом, шагом и по воздуху', 6000); };
    },
    async kronosMenu(how) {
      if (how === 'run') await say('kronos', 'Топот. Или пожар, или дочь.'); else if (how === 'walk') await say('kronos', ['Слышу. Подходи.', 'Шаг короче обычного. Задумалась?', 'Левый каблук. Здравствуй ещё раз.'][S.ka = ((S.ka ?? -1) + 1) % 3]);
      const news = S.seenLooks.filter(l => l.tell && !l.told), o = []; if (news.length) o.push(['Рассказать, что я видела', () => scenes.describe(news)]); o.push(['Взять под руку и проводить', () => scenes.takeHand()]); if (S.mend < 2) o.push(['«Дом сегодня не тикает»', async () => { await run([['kronos', 'Солнечный календарь в ротонде потерял три стрелки. Они там, где время споткнулось: в библиотеке, в купальне, в гостиной.'], ['kronos', 'Твои часы их достанут. Держи и жди. Это всё, что я умею, и этому можно научить.']]); S.hands || (S.mend = 1); side(); end(); }]); o.push(['Ничего, просто зашла', async () => { await say('kronos', 'Хорошо. «Просто зашла» — мой любимый звук.'); end(); }]);
      const c = await choice(o.map(x => x[0])); await o[c][1]();
    },
    async describe(L) { // Нона — его глаза
      const T = L.slice(0, 3), c = T.length > 1 ? await choice(T.map(l => l.label)) : 0, l = T[c]; l.told = true; S.told++; await I(l.tell[0]); await say('kronos', l.tell[1]);
      if (S.told === 1) await say('kronos', 'Рассказывай мне ещё. Дом я помню, но помню таким, каким он был. А ты видишь, какой он есть.'); if (S.told === 4) { await say(null, 'Он улыбается. Нарисованные глаза остаются серьёзными.'); await say('kronos', 'Знаешь, так даже лучше. Я вижу всё, только с твоими шутками.'); } end();
    },
    async takeHand() { await say(null, 'Нона подставляет локоть. Кронос находит его не сразу.'); await say('kronos', 'Только не беги. Я считаю шаги: если собьюсь, придётся начинать дом сначала.'); end(); S.lead = { trail: [], seen: new Set(['study']), t: 0, warn: 0 }; quest('Под руку', `Веди отца куда хочешь, он расскажет, что слышит. Отпустить: ${key('E', 'кнопка «Действие»')}.`); },
    async letGo(why) { if (!S.lead) return; S.lead = null; const k = npc.kronos; k.path = null; k.face = k.head; k.calm = 1; await say('kronos', why || 'Дальше я сам. Вернусь по стенке, она знает дорогу.'); end(); S.back = true; S.note(); },

    async hand_library() { await think('Они встали на место. Сами. Как будто и не падали.'); await say(null, 'В дверце часов блестит часовая стрелка. На ней выгравирована книга.'); end(); },
    async hand_lily() { await think('Минуту назад она была мёртвая…'); await say(null, 'В раскрывшейся лилии лежит минутная стрелка. На ней выгравирован цветок.'); await think('Почему мне кажется, что небо треснуло?'); end(); },
    async hand_portrait() { await say('kamila', 'Женщина в лиловом капюшоне. Она улыбается так, будто её попросили не двигаться, а ей смешно.', { name: 'Портрет' }); await think('Я её не знаю.'); await think('Тогда почему у меня щиплет в носу?'); await say(null, 'За рамой спрятана секундная стрелка. На ней выгравирована звезда. На обороте портрета почерк отца: «Она просила не вешать. Я повесил туда, где не увижу». Имени нет.'); end(); },
    async finale() { // календарь собран
      setTense(0); setTicking(true); sfx.bell(); G.runHands = true; G.shake = .5; G.cine = { t: [0, 1, 0], yaw: .5, pitch: 44, dist: 21 }; await wait(2600); sfx.crack(); G.crack(); await flash(.9, 900); ui.busy = true;
      await say('klo', 'Дядя Кронос.', { name: '???' }); await say('klo', 'А куда деваются дети, которых отмотали назад?', { name: '???' }); hold(); G.cine = null; await flash(0, 1200); await think('…Кто это сказал?'); await think('В ротонде никого. Только тень от стрелки, и она идёт не в ту сторону.'); end(); S.mend = 2; side(); toast('Дом снова тикает');
    },
    async mosaicEarly() { await (S.hands ? I(`Здесь пустые пазы для трёх стрелок. У меня пока ${S.hands}.`) : I('Солнечный календарь. В детстве я засыпала на нём, потому что он тёплый. Сейчас холодный: трёх стрелок нет.')); S.mend ||= 1; side(); end(); },
    async dovecote() {
      if (!S.birds) { await say(null, 'Жёрдочки пустые. На полке записка почерком Афины: «Пятеро почтовых голубей разлетелись от грохота. Поздравления к выпуску у них».'); await think('Поздравления. Кому-то же они адресованы.'); S.birds = 1; side(); toast('Голуби прячутся по дому, в ротонде и в саду. Слушай воркование'); }
      else if (S.doves < 5) await think(`Вернулось ${S.doves}. Остальные где-то воркуют.`);
      else if (S.birds === 1) { await say(null, 'Пять голубей, пять писем. Четыре для соседей. Пятое без имени: «Звёздочке. Прости, что не дождалась, пока ты всё расскажешь. Я очень хочу послушать».'); await think('Звёздочкой меня никто не зовёт.'); await think('…Никто же?'); S.birds = 2; G.petals = true; side(); sfx.good(); toast('За Ноной теперь летят лепестки'); } else await think('Письмо лежит у меня под подушкой.'); end();
    },
    async chessWin() { S.chess = 2; side(); toast('Все три раунда! Афина хочет что-то сказать'); },
    async fall() { S.jumps++; if (G.realm === 'gate') return toast(['Энергия мягко вернула тебя наверх', 'Тёплая. Щекотная', 'И ещё раз'][S.jumps % 3]); if (S.jumps === 1) { await I('Когда падаешь, никто не спрашивает, кто ты.'); await I('…Ещё разок.'); end(); } else toast(['Крылья помнят дорогу домой', 'Облака сегодня мягкие', 'И ещё раз'][S.jumps % 3]); }
  };
  const placeP = async () => { S.blooms = new Set(); G.place('kamila', { x: 1.7, z: 63.6 }, { where: 'purg', face: -2.2 }); await G.travel('purg', { x: 0, z: 65, face: .9 }, 'kid'); };
  const place0 = async () => { G.place('kamila', { x: 1.6, z: 54 }, { where: 'gate', face: -1.3 }); G.place('athena', { x: 0, z: -46 }, { where: 'gate', face: 0, calm: 1 }); G.place('guard', { x: -5.5, z: -48 }, { where: 'gate', face: 0, calm: 1 }); G.place('guard2', { x: 5.5, z: -48 }, { where: 'gate', who: 'guard', face: 0, calm: 1 }); await G.travel('gate', { x: -1, z: 54.4, face: 1.3 }, 'kid'); };

  // что сейчас просит игра
  S.note = () => {
    if (S.stage === 2 && S.step < 2) return S.mem.size < 3 ? quest('Выпускной', `Речь ещё не началась. Пройдись по площади и попрощайся с ней: ${S.mem.size} из 3.`) : (sfx.bell1(), S.step = 1, quest('Колокол', 'Все строятся. Встань в строй перед помостом.'));
    if (S.stage === 3) return quest('Вечер дома', S.talked.has('athena') ? 'Отец наверху, в кабинете над входом. По парадной лестнице.' : 'Афина ждёт в парадном холле, отец у себя в кабинете наверху.');
    if (S.stage === 4) quest('Дома', 'Можно бегать, летать и рассматривать вещи. Отец слеп, но любит, когда ему рассказывают, что вокруг.');
  };
  S.onRewound = async id => { if (id === 'bridge') return scenes.bridge(); S.hands++; S.mend ||= 1; await scenes['hand_' + id](); toast(`Стрелка ${S.hands} из 3`); side(); if (S.hands === 2) setTense(1); if (S.hands === 3) { setTense(0); S.sw0 = G.swaps || 0; } };
  S.needTurn = () => S.hands === 3 && S.mend < 2 && (G.swaps || 0) === (S.sw0 || 0);
  S.mosaic = async () => { if (S.hands < 3) return scenes.mosaicEarly(); if (S.needTurn()) { await think('Стрелки встают, но тень падает мимо знаков.'); await think('Солнце не передвинуть. Значит, надо повернуть к нему дом.'); end(); toast(touch ? 'Поверни дом кнопкой справа' : 'Поверни дом: клавиша Q'); return; } const ok = await ui.puzzle(['book', 'lily', 'star'], G.setHands); if (ok) await scenes.finale(); };
  S.target = () => { const k = npc.kamila, t = (n, y = 0) => npc[n] && !npc[n].off ? [npc[n].x, npc[n].y + y, npc[n].z] : null;
    if (S.step === -3 && S.stage === 1) return (p => p && [p.x, p.y + 1, p.z])(G.realms.purg.spots.talk.find((_, i) => !S.blooms.has(i))); if (S.stage === 1) return S.step === 6 ? S.wait > 9 ? [0, 0, -4] : null : S.step === 3 ? [0, 0, 13] : S.step === 5 ? (p => p && [p.x, 0, p.z])(G.realms.gate.spots.posts.find((_, i) => !S.posts.has(i))) : t('kamila');
    if (S.stage === 2) return S.step === 1 ? [SQ.x, 0, SQ.z - 2] : S.step === 3 ? [LIFT.x, 1, LIFT.z] : S.step === 0 && S.mem.size < 3 ? (p => p && [p.x, 0, p.z])(S.looks.filter(l => l.mem && !S.mem.has(l.mem)).sort((a, b) => far(a.x, a.z) - far(b.x, b.z))[0]) : null;
    if (S.stage === 3) return S.talked.has('athena') ? t('kronos') : t('athena'); if (S.hands === 3 && S.mend < 2) return [0, 0, 0]; return null; };

  // каждый кадр: шаги сюжета, слух Кроноса, прогулка под руку
  let edgeT = 0; S.edge = () => { if (edgeT < 0 && !ui.busy) { edgeT = 9; toast('Поле бесконечное. Ноги сами поворачивают обратно'); } };
  S.tick = dt => {
    edgeT -= dt; const q = G.realms.gate; if (S.open) q.leaf.forEach((d, i) => d.rotation.y += ((i ? -1 : 1) * 1.9 - d.rotation.y) * (1 - Math.exp(-.7 * dt))); const v = Math.hypot(P.vx, P.vz);
    if (G.realm === 'purg' && !ui.busy) { if (S.step === -2 && P.z < -16) scenes.lake(); else if (S.step === -1 && P.z < -42) scenes.gateIntro(); else if (S.step === -3 && P.z < 30) { P.z = 30; if (edgeT < 0) { edgeT = 6; toast('Мама ещё в саду. Большие цветы тоже'); } } }
    if (G.realm === 'gate' && !ui.busy && P.ground) { if (S.step === 1 && far(1.4, 44.4) < 3.4) scenes.edge(); else if (S.step === 2 && P.z < 24 && P.z > 10) scenes.ruin(); else if (S.step === 4 && P.z < -5.5) scenes.terrace(); else if (S.step === 6) { S.wait += dt; if (S.wait > 1 && P.z > -6.2 || S.wait > 26) scenes.bow(); } if (S.step < 6 && P.z < -24.6) { P.z = -24.6; if (edgeT < 0) { edgeT = 6; toast('К самим воротам нельзя: заметят'); } } }
    if (G.realm === 'city' && !ui.busy && S.step === 1 && far(SQ.x, SQ.z - 2) < 7) scenes.ceremony();
    if (S.away && !ui.busy && far(npc.athena.x, npc.athena.z) > 26) { S.away = false; G.place('athena', at('athena', 6.4, 9.2), { where: null, face: -PI / 2 }); }
    const k = npc.kronos; if (G.realm || !k) return; const d = far(k.x, k.z), same = Math.abs(k.y - P.y) < 3.4;
    if (same && d < 15) { const noise = P.ground ? v > 8.4 ? 15 : v > 3 ? 9.5 : 0 : 0; S.quietT += dt; if (noise > d) { S.loud = v; if (!S.heard && !S.hint && !ui.busy && S.stage > 2) { S.hint = 1; toast('Кронос поворачивается на звук шагов'); } S.heard = true; S.quietT = 0; } if (S.quietT > 3.5) S.heard = false; if (!S.lead && !k.path) { if (S.heard && !ui.busy) k.face = Math.atan2(P.x - k.x, P.z - k.z); else if (!ui.busy && S.quietT > 8) k.face = PI; } } else { S.heard = false; S.quietT = 9; }
    if (S.back && d > 30) { S.back = false; G.place('kronos', at('study', .6, 12.4), { where: null, face: PI, calm: 1 }); }
    const L = S.lead; if (!L || ui.busy) return; L.t += dt; const T = L.trail, e = T.at(-1); if (d > 9) return scenes.letGo('Нона? …Ушла. Ничего, я подожду здесь.'); if (P.ground && (!e || Math.hypot(e.x - P.x, e.z - P.z) > .5)) T.push({ x: P.x, y: P.y, z: P.z }); if (!k.path && T.length > 3) { const p = T.splice(0, T.length > 6 ? 2 : 1).at(-1); k.path = [p]; k.wv = Math.max(4.6, Math.min(8.2, v)) * (T.length > 7 ? 1.3 : 1); }
    if (v > 8.6 && L.t > L.warn) { L.warn = L.t + 9; toast('Кронос: «Не беги. Я сбился на сорок втором»'); } const z = G.loc.z, w = ROOM_TALK[z]; if (w && !L.seen.has(z) && L.t > 2 && P.ground && v < 7) { L.seen.add(z); L.t = 0; (async () => { await run(w); if (z === 'garden') return scenes.letGo('Дальше порога мне нельзя. Барьер держится, пока я под этой крышей.'); end(); })(); }
  };
  const ROOM_TALK = { // что он слышит, когда его ведут
    hall: [['kronos', 'Здесь эхо в три хлопка. Когда тебя привели, было в четыре: дом ещё не привык.']], library: [['kronos', 'Бумага. Пыль. Том четыреста восьмой опять стоит вверх ногами, он от этого сопит.']], dining: [['kronos', 'Серебро звенит, хотя никто не ест. Это от Барьера. Не говори Афине, она его переложит.']], living: [['kronos', 'Огонь. Слева. Я его рисую по теплу: он всегда выходит лучше, чем был.']], pool: [['kronos', 'Вода. В ней слышно нас двоих. Иногда троих, но это отражение.'], ['me', 'Отражения не слышно, пап.'], ['kronos', '…Тебе виднее.']],
    bed: [['kronos', 'Твоя комната. Клей, краска, лепестки. Что сейчас на столе?'], ['me', 'Театр из картона. И солнце, но оно отклеилось.'], ['kronos', 'Солнца часто отклеиваются. Приклей, пока никто не видел.']], athena: [['kronos', 'Сталь и мята. Она опять точила копьё всю ночь.']], cross: [['kronos', 'Ротонда. Здесь у времени середина. Слышишь, как тихо? Это не тишина, это оно перелистывает.']], music: [['kronos', 'Рояль расстроен на полтона. Хаос играл на нём в последний раз. Хорошо играл, представляешь?']], sky: [['kronos', 'Здесь я последний раз видел звёзды. Они были… расскажи мне, какие они?'], ['me', 'Мелкие. Упрямые. Одна всё время подмигивает.'], ['kronos', 'Значит, не поменялись.']], winter: [['kronos', 'Это сажала Гея. Когда она ещё ходила в гости.'], ['me', 'А почему перестала?'], ['kronos', 'Её попросили остаться. Очень убедительно.']], dove: [['kronos', 'Голуби. Они единственные, кто приносит мне новости без печати.']], garden: [['kronos', 'Ветер. Значит, порог.']]
  };

  // вещи, которые можно рассмотреть; tell — как Нона опишет это отцу и что он ответит
  const look = (p, label, lines, tell, r = 2.6) => { const o = { x: p.x, y: p.y || 0, z: p.z, r, label, tell, act: async () => { for (const l of lines) await (Array.isArray(l) ? say(...l) : think(l)); if (!S.seenLooks.includes(o)) S.seenLooks.push(o); end(); } }; return o; };
  const spot = (where, p, label, act, o = {}) => ({ where, x: p.x, y: p.y || 0, z: p.z, r: 2.6, label, act, ...o }), gate = G.realms.gate, city = G.realms.city;
  const person = (n, label, act, when) => G.talk(n, label, act, when);
  S.looks = [
    ...G.realms.purg.spots.talk.map((p, i) => spot('purg', p, 'Полуистина', () => scenes.bloom(i), { when: () => S.step === -3 && !S.blooms.has(i), pri: .4, r: 2.8 })),
    spot('gate', gate.spots.spring, 'Родник', async () => { await I('Золотая водичка! Она тёплая и чуть-чуть поёт.'); if (S.step < 2) await say('kamila', 'Это энергия, звёздочка. Из неё всё и получилось. Раньше всех.'); end(); }, { r: 3.4 }),
    ...gate.spots.posts.map((p, i) => spot('gate', p, ['Левый пост', 'Правый пост', 'Посередине'][i], () => scenes.post(i), { when: () => S.step === 5 && !S.posts.has(i), pri: .5 })),
    person('kamila', 'Мама', async () => { await say('kamila', S.step === 5 ? 'Смотри на них, а не на меня. Я здесь.' : 'Иду, иду. Я рядом.'); end(); }, () => S.stage === 1 && !S.gone && !npc.kamila.path),
    ...[['fountain', 'Отражение'], ['board', 'Доска выпуска'], ['bench', 'Скамейка'], ['wall', 'Чёрточки на стене']].map(([k, l]) => spot('city', city.spots[k], l, async () => { await scenes['mem_' + k](); end(); const n = S.mem.size; S.mem.add(k); if (S.step === 0 && S.mem.size > n) S.note(); }, { mem: k, r: 3, pri: .6 })),
    ...city.posters.map(p => spot('city', p, 'Плакат', () => scenes.poster(p.i), { r: 2, pri: 1.5 })),
    spot('city', LIFT, 'Подняться в город богов', () => S.step === 3 ? scenes.lift() : scenes.liftEarly(), { y: .5, r: 4.6 }),
    ...Object.entries(CLASS).map(([n, c]) => person(n, c[2], async () => { await run(c[3]); end(); }, () => S.step !== 2)),
    person('ananael', 'Мисс Ананаэль', () => scenes.ananael()), person('barakiel', 'Профессор Баракиэль', () => scenes.barakiel()),
    person('minerva', 'Минерва', async () => { await run(S.step < 2 ? [['minerva', 'Терпение, дитя. Речь начинается, когда все молчат.']] : [['minerva', 'Нона. Я сегодня считала голоса.'], ['minerva', 'Иди домой. Поцелуй от меня отца в лоб, он всё равно не увидит, кто.']]); end(); }),
    ...[['library', 'Упавшие часы', 'Напольные часы упали. И половина библиотеки вместе с ними.'], ['lily', 'Увядшая лилия', 'Ещё утром она цвела.'], ['portrait', 'Разбитый портрет', 'Портрет разбился на мелкие кусочки. Я даже не помню, что здесь что-то висело.']].map(([id, l, t]) => ({ x: G.rewinds[id].x, y: 0, z: G.rewinds[id].z, r: 1, label: l, when: () => false, act: async () => { await I(t); end(); } })),
    { ...spot(null, at('dove', -5.4, 18), 'Голубятня', () => scenes.dovecote()), r: 3.2 },
    look(at('bed', -7.9, 5.6), 'Зеркало', ['Один глаз красный, другой голубой. И чёлка.', 'В школе говорили: «необычная внешность». Это такое вежливое слово.'], ['Я смотрелась в зеркало. Всё на месте, глаза по-прежнему разные.', 'Красный и голубой. Это я помню. Это я успел увидеть.']),
    look(at('bed', 5.2, 11), 'Эскизы', ['Декорации к выпускному. Их никто не просил.', 'Зато здесь видно, что я умею. Без всякого дара.'], ['У меня на столе эскизы декораций. Облака на ниточках.', 'На ниточках честнее. Настоящие тоже на чём-то держатся.']),
    look(at('bed', 7.6, 4), 'Макет сцены', ['Картонное солнце, занавес из старого платья. Если когда-нибудь меня попросят оформить бал, я готова.'], ['Я доклеила картонный театр.', 'Какая пьеса? …Не говори. Дай угадаю: все молчат, а потом кто-то спрашивает.']),
    look(at('study', -7.2, 4.4), 'Миры в бутылках', [[null, 'Три стеклянных шара. Внутри крошечные города, и в одном горит окно.'], 'Папа их не открывает. И не выбрасывает.'], ['В одном из твоих шаров горит окно.', 'Всё ещё? …Хорошо. Значит, там кто-то не спит.']),
    look(at('study', -3.4, 4.8), 'Стол отца', [['lucifer_young', 'Старая фотография лежит лицом вниз. Отец, совсем молодой, и ангел с белыми крыльями. Оба смеются.', { name: 'Фотография' }], 'Я никогда не видела, чтобы папа так смеялся.', [null, 'Нона кладёт фотографию обратно. Лицом вниз, как лежала.']], ['На столе фотография. Ты и какой-то ангел. Вы смеётесь.', '…Она всё ещё там. Я думал, что убрал. Положи её, как лежала, пожалуйста.']),
    look(at('study', 5, 7.2), 'Большие часы', ['Весь песок наверху. Он не падает.'], ['В больших часах песок стоит наверху.', 'Он не стоит. Он решает.']),
    look(at('study', -6.6, 10.6), 'Крылатый лев', [[null, 'Мраморный страж с львиной головой. Четыре крыла, и змея обвивает его столько раз, сколько у года кругов.'], 'В детстве я спрашивала, кто это. Папа отвечал: «Автопортрет».'], ['Твой лев пылится.', 'Это не пыль. Это возраст. Протри, если хочешь, он любит за ухом.']),
    look(at('library', 3.6, 5), 'Глобус', ['Земля. Там живут люди. Потом умирают и становятся нами. То есть ими.', 'Вчера там опять было землетрясение.'], ['На Земле опять трясёт.', 'Я слышал. Это Гея вздыхает.']),
    look(at('library', 5, 13.8), 'Хроники', ['Папины хроники. Том четыреста восьмой, а на полке два одинаковых четыреста девятых.', 'В одном из них вырваны страницы.'], ['В четыреста девятом томе вырваны страницы.', 'Я знаю. Я вырывал. …Не спрашивай сегодня.']),
    look(at('music', .2, 14), 'Рояль', [[null, 'Нона нажимает одну клавишу. Звук появляется раньше, чем она её касается.'], 'Так, с этим к папе.'], ['Рояль звучит раньше, чем я нажимаю.', 'Торопится. Поиграй ему что-нибудь медленное.']),
    look(at('sky', 0, 24.6), 'Барьер времени', ['Отсюда он занимает полнеба. Светится, как чужие окна.', 'Всё, что идёт к нам без спроса, он отматывает на несколько секунд назад. Шаг, и снова тот же шаг. Говорят, снаружи это сводит с ума.'], ['Барьер сегодня светится, как чужие окна.', 'Красиво? …Я держу его столько лет и ни разу не спросил, красивый ли он.']),
    look(at('sky', 0, 14.4), 'Армиллярная сфера', ['Каждое кольцо — чей-то день. Они идут с разной скоростью, и папа говорит, что так и надо.', 'Я в детстве придерживала одно пальцем. Был очень длинный вторник.'], ['Сфера крутится ровно.', 'А вторник? …Это я шучу. Я всё помню.']),
    look(at('winter', 0, 12.8), 'Фонтан зимнего сада', ['Этот сад сажала Гея. Поэтому он цветёт зимой, а летом обижается.', 'Я её никогда не видела. Говорят, занята.'], ['В зимнем саду всё цветёт.', 'Значит, она жива и сердится. Спасибо.']),
    look(at('salon', -7.4, 9), 'Туалетный столик', [[null, 'Девять одинаковых флаконов стоят по линейке. Десятое место пустое, и пыли на нём нет.'], 'Гостевая. Гостей у нас не бывает, но Афина держит её в боевой готовности.'], ['В гостевой девять флаконов и одно пустое место.', 'Десятый был с лавандой. Её хозяйка заходила всего раз.']),
    look(at('dining', 1, 6.6), 'Накрытый стол', ['Двенадцать приборов. Нас дома трое, и ужинаем мы по отдельности.', 'Но накрывают всё равно на всех.'], ['Стол накрыт на двенадцать.', 'Когда-то двенадцати не хватало.']),
    look(at('pool', 0, 16.6), 'Купель', ['Вода здесь помнит всех, кого в ней купали. Меня тоже.', 'Если долго смотреть, кажется, что нас там двое.'], ['В купели мне показалось, что нас двое.', '…Отойди от воды, пожалуйста. На сегодня.']),
    look(at('athena', -7, 8), 'Доспехи', ['Афина даёт им имена. Этот — Леонид.'], ['Доспех Леонид стоит ровно.', 'Он один в этом доме меня перестоит.']),
    look({ x: 0, z: 129 }, 'Край острова', ['Далеко внизу зелёное поле и белый город. Можно просто разбежаться и прыгнуть.', 'Афина думает, что я не прыгаю.'], ['С края виден белый город. Совсем маленький.', 'Отсюда всё маленькое. Поэтому боги так часто ошибаются.'], 2.6)
  ];
  for (const l of S.looks) if (l.mem) Object.defineProperty(l, 'pri', { get: () => S.mem.has(l.mem) ? 1.8 : .6 });
  S.scenes = scenes; return S;
}
