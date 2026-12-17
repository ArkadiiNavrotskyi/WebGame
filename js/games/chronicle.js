'use strict';
// «Летопись на двоих»: Рассказчик раскладывает места и героев по трём кадрам,
// Летописец знает, чем должна кончиться история, и читает её вслух.
const Chronicle = (() => {
  const ART = 'art/chronicle/';
  const PLACES = {
    cave: ['Пещера дракона', 'в пещере дракона'], bridge: ['Мост', 'на мосту над пропастью'], harbor: ['Пристань', 'на пристани'],
    dungeon: ['Темница', 'в темнице'], balcony: ['Балкон', 'на балконе'], tavern: ['Таверна', 'в таверне'],
    throne: ['Тронный зал', 'в тронном зале'], market: ['Рынок', 'на рынке'], chapel: ['Часовня', 'в часовне'],
    tower: ['Башня мага', 'в башне мага'], garden: ['Сад', 'в саду'], forest: ['Поляна', 'на лесной поляне'],
  };
  const HEROES = { prince: 'Принц', princess: 'Принцесса', king: 'Король', queen: 'Королева', mage: 'Маг', witch: 'Ведьма', knight: 'Рыцарь', thief: 'Вор', dragon: 'Дракон', dog: 'Пёс', cat: 'Кошка' };
  const MOODS = ['prince', 'princess', 'king', 'queen', 'mage', 'witch', 'knight', 'thief'];

  // правило: место, кто нужен, условия по флагам, что меняется, текст, значки, лица
  const R = (at, who, t, i, o = {}) => ({ at, who, t, i, ...o });
  const CHAPTERS = [
    {
      title: 'Пропавшая корона',
      goal: 'Король снова в короне, а вор прощён.',
      places: ['cave', 'tavern', 'throne', 'dungeon', 'market', 'forest'],
      heroes: ['king', 'thief', 'knight', 'dragon', 'dog'],
      hints: ['Корона там, где спит золото.', 'Меч разбудит дракона. Тут нужны тихие руки.', 'Пусть вор сам отнесёт корону королю — и не попадёт в темницу.'],
      ends: [['pardon', 'Прощённый вор', 1], ['lord', 'Лорд в доспехах'], ['friend', 'Дракон и пёс'], ['sold', 'Корона уплыла']],
      rules: [
        R('cave', ['dragon', 'thief'], 'Дракон храпит. Вор на цыпочках вытаскивает корону из груды золота.', ['crown', 'gold'], { set: ['crown'], m: { thief: 'joy' } }),
        R('cave', ['dragon', 'knight'], 'Звон мечей! Рыцарь прогоняет дракона и забирает корону.', ['swords', 'crown'], { set: ['crownK'], m: { knight: 'joy' } }),
        R('cave', ['dragon', 'dog'], 'Пёс виляет хвостом. Дракон впервые за сто лет улыбается.', ['love'], { set: ['friend'] }),
        R('cave', ['dragon'], 'Дракон рычит, и все бегут прочь.', ['fire']),
        R('cave', [], 'Без хозяина пещера пуста: только эхо и пыль.', ['moon']),
        R('tavern', ['thief'], 'Вор хвастается короной. Вся таверна это видит.', ['eye', 'gold'], { need: ['crown'], m: { thief: 'joy' } }),
        R('market', ['thief'], 'Вор продаёт корону заезжему купцу. Ищи её теперь!', ['gold', 'heartbreak'], { need: ['crown'], set: ['sold'], unset: ['crown'], m: { thief: 'joy' } }),
        R('dungeon', ['thief', 'knight'], 'Рыцарь бросает вора в темницу.', ['chains'], { set: ['jailed'], m: { thief: 'sad', knight: 'angry' } }),
        R('dungeon', ['thief'], 'Вор сам заходит в темницу. Странный выбор.', ['chains'], { set: ['jailed'], m: { thief: 'sad' } }),
        R('throne', ['king', 'thief'], 'Вор опускается на колено и отдаёт корону. Король хохочет и прощает его.', ['crown', 'handshake'], { need: ['crown'], not: ['jailed'], set: ['pardon'], m: { king: 'joy', thief: 'joy' } }),
        R('throne', ['king', 'thief'], 'Корона вернулась, но вор в цепях. Король доволен, прощения нет.', ['crown', 'chains'], { need: ['crown'], m: { king: 'joy', thief: 'sad' } }),
        R('throne', ['king', 'knight'], 'Рыцарь кладёт корону к ногам короля и становится лордом.', ['crown', 'star'], { need: ['crownK'], set: ['lord'], m: { king: 'joy', knight: 'joy' } }),
        R('throne', ['king'], 'Король без короны мрачнее тучи.', ['anger'], { m: { king: 'angry' } }),
        R('forest', ['dog', 'thief'], 'Пёс хватает вора за плащ, но тот чешет его за ухом.', ['love'], { m: { thief: 'joy' } }),
      ],
    },
    {
      title: 'Свадьба в саду',
      goal: 'Принц и принцесса поженились.',
      places: ['balcony', 'garden', 'forest', 'tower', 'chapel', 'tavern'],
      heroes: ['prince', 'princess', 'witch', 'mage', 'cat'],
      hints: ['Сначала любовь, потом кольца.', 'Под каким окном поют серенады?', 'Не подпускайте ведьму к принцу — или найдите того, кто снимет чары.'],
      ends: [['wed', 'Свадьба', 1], ['wed2', 'Колдовской союз'], ['catwitch', 'Кошка ведьмы'], ['lost', 'Забытая любовь']],
      rules: [
        R('forest', ['witch', 'prince'], 'Ведьма угощает принца яблоком. Он забывает, кого любил.', ['apple', 'mask'], { set: ['curse'], m: { prince: 'sad', witch: 'joy' } }),
        R('tavern', ['witch', 'prince'], 'Ведьма подливает принцу зелья. Он забывает, кого любил.', ['potion', 'mask'], { set: ['curse'], m: { prince: 'sad', witch: 'joy' } }),
        R('balcony', ['prince', 'princess'], 'Принц смотрит на принцессу и не узнаёт её.', ['heartbreak'], { need: ['curse'], set: ['lost'], m: { prince: 'sad', princess: 'sad' } }),
        R('balcony', ['prince', 'princess'], 'Принц поёт под балконом. Принцесса смеётся и бросает розу.', ['love', 'lute'], { set: ['love'], m: { prince: 'joy', princess: 'joy' } }),
        R('tower', ['mage', 'prince'], 'Маг варит зелье. Память возвращается к принцу.', ['potion', 'star'], { need: ['curse'], unset: ['curse'], m: { mage: 'joy', prince: 'joy' } }),
        R('tower', ['mage', 'witch'], 'Маг и ведьма спорят о звёздах до утра… и влюбляются.', ['love', 'moon'], { set: ['wizards'], m: { mage: 'joy', witch: 'joy' } }),
        R('chapel', ['mage', 'witch'], 'В часовне тайно венчаются маг и ведьма.', ['ring', 'moon'], { need: ['wizards'], set: ['wed2'], m: { mage: 'joy', witch: 'joy' } }),
        R('garden', ['prince', 'princess'], 'Свадьба под цветами! Кольца, лепестки и слёзы радости.', ['ring', 'love'], { need: ['love'], not: ['curse'], set: ['wed'], m: { prince: 'joy', princess: 'joy' } }),
        R('chapel', ['prince', 'princess'], 'Тихое венчание при свечах.', ['ring', 'love'], { need: ['love'], not: ['curse'], set: ['wed'], m: { prince: 'joy', princess: 'joy' } }),
        R('garden', ['prince', 'princess'], 'Они смущённо молчат. Сначала должна случиться любовь.', ['hourglass']),
        R('*', ['cat', 'witch'], 'Кошка уходит жить к ведьме. Им вдвоём уютно.', ['moon'], { set: ['catwitch'], m: { witch: 'joy' } }),
      ],
    },
    {
      title: 'Тайна королевы',
      goal: 'Ведьма поймана, а королева помирилась с дочерью.',
      places: ['tower', 'bridge', 'harbor', 'throne', 'chapel', 'dungeon'],
      heroes: ['queen', 'princess', 'witch', 'knight', 'mage'],
      hints: ['Ведьму ловят там, где некуда свернуть.', 'Кто в доспехах, тот и ловит.', 'Мириться — в тронном зале, но только когда ведьма уже поймана.'],
      ends: [['peace', 'Прощение', 1], ['poison', 'Отравленный кубок'], ['fled', 'Ведьма исчезла'], ['known', 'Маг всё знает']],
      rules: [
        R('tower', ['queen', 'witch'], 'Ночью королева покупает у ведьмы флакон яда.', ['potion', 'skull'], { set: ['pact'], m: { queen: 'angry', witch: 'joy' } }),
        R('chapel', ['mage', 'queen'], 'Маг читает в глазах королевы её тайну.', ['eye'], { need: ['pact'], set: ['known'], m: { queen: 'sad' } }),
        R('bridge', ['knight', 'witch'], 'На узком мосту ведьме некуда бежать. Рыцарь хватает её.', ['chains', 'swords'], { not: ['fled'], set: ['caught'], m: { knight: 'joy', witch: 'angry' } }),
        R('harbor', ['witch'], 'Ведьма уплывает на чёрной лодке. Её больше никто не увидит.', ['moon', 'feather'], { not: ['caught'], set: ['fled'], m: { witch: 'joy' } }),
        R('dungeon', ['witch'], 'Ведьма в цепях. В темнице сыро и тихо.', ['chains'], { need: ['caught'], m: { witch: 'sad' } }),
        R('throne', ['queen', 'princess'], 'Королева протягивает дочери кубок… Принцесса засыпает вечным сном.', ['skull', 'tear'], { need: ['pact'], not: ['caught'], set: ['poison'], m: { princess: 'sad', queen: 'joy' } }),
        R('throne', ['queen', 'princess'], 'Королева опускается на колени и просит прощения. Дочь обнимает её.', ['handshake', 'tear'], { need: ['caught'], set: ['peace'], m: { queen: 'sad', princess: 'joy' } }),
        R('throne', ['queen', 'princess'], 'Мать и дочь не разговаривают. Между ними холод.', ['anger'], { m: { queen: 'angry', princess: 'angry' } }),
      ],
    },
  ];

  // прочитать три кадра: что случилось в каждом и какие концовки открылись
  function read(ch, panels) {
    const c = CHAPTERS[ch], flags = new Set();
    const out = panels.map(({ p, h }) => {
      const r = c.rules.find((r) => (r.at === p || r.at === '*') && r.who.every((x) => h.includes(x)) &&
        (r.need || []).every((f) => flags.has(f)) && !(r.not || []).some((f) => flags.has(f)));
      if (!r) return { t: h.map((x) => HEROES[x]).join(' и ') + ' ' + PLACES[p][1] + ': ничего особенного не случилось.', i: [], m: {} };
      (r.set || []).forEach((f) => flags.add(f)); (r.unset || []).forEach((f) => flags.delete(f));
      return { t: r.t, i: r.i, m: r.m || {} };
    });
    const ends = c.ends.filter(([f]) => flags.has(f)).map(([f]) => f);
    return { out, ends, win: ends.includes(c.ends.find((e) => e[2])[0]) };
  }

  const blank = () => [0, 1, 2].map(() => ({ p: null, h: [] }));
  const face = (k, mood) => `<img class="chr-face" src="${ART}faces/${k}${mood && MOODS.includes(k) ? '-' + mood : ''}.jpg" alt="${HEROES[k]}">`;
  const icon = (k) => `<img class="chr-ic" src="${ART}icons/${k}.png" alt="">`;

  function create(ctx) {
    const host = ctx.isHost, scribe = ctx.role === 'scribe', KEY = 'chronicle1';
    const root = h('<div class="chr"></div>'); ctx.ui.appendChild(root);
    const fresh = (n, keep) => ({ n, panels: blank(), res: null, hint: 0, open: keep?.open ?? 0, found: keep?.found ?? {}, menu: false, rev: (keep?.rev ?? 0) + 1 });
    let S = host ? Store.get(KEY, null) : null, pick = 0, menu = false;
    if (host && (!S || !S.panels)) S = fresh(0);

    function apply(d) {
      const c = CHAPTERS[S.n], P = S.panels;
      if (d.k === 'place' && c.places.includes(d.v) && P[d.at]) { P[d.at].p = d.v; S.res = null; }
      else if (d.k === 'hero' && c.heroes.includes(d.v) && P[d.at]) {
        const H = P[d.at].h, j = H.indexOf(d.v);
        if (j >= 0) H.splice(j, 1); else { H.push(d.v); if (H.length > 2) H.shift(); }
        S.res = null;
      } else if (d.k === 'clear' && P[d.at]) { P[d.at] = { p: null, h: [] }; S.res = null; }
      else if (d.k === 'read' && P.every((x) => x.p && x.h.length)) {
        S.res = read(S.n, P);
        const f = new Set(S.found[S.n] || []); S.res.ends.forEach((e) => f.add(e)); S.found[S.n] = [...f];
        if (S.res.win) S.open = Math.max(S.open, Math.min(S.n + 1, CHAPTERS.length - 1));
      } else if (d.k === 'hint') S.hint = Math.min(3, S.hint + 1);
      else if (d.k === 'next' && S.res?.win) S = fresh((S.n + 1) % CHAPTERS.length, S);
      else if (d.k === 'go' && d.v <= S.open && CHAPTERS[d.v]) S = fresh(d.v, S);
      else return;
      S.rev++; push();
    }
    function push() { Store.set(KEY, S); draw(); ctx.send({ chr: ctx.seed, s: S }); }
    function act(d) { SFX.play('pop'); if (host) apply(d); else ctx.send({ chr: ctx.seed, a: d }); }

    function draw() {
      if (!S) { root.innerHTML = '<div class="chr-wait">Открываем книгу…</div>'; return; }
      const c = CHAPTERS[S.n], res = S.res, found = S.found[S.n] || [];
      const panel = (x, j) => {
        const o = res?.out[j];
        return `<button class="chr-panel ${!scribe && pick === j && !res ? 'on' : ''} ${x.p ? '' : 'empty'}" data-panel="${j}">
          ${x.p ? `<img class="chr-bg" src="${ART}places/${x.p}.jpg" alt="">` : `<span class="chr-num">${j + 1}</span>`}
          <span class="chr-cast">${x.h.map((k) => face(k, o?.m[k])).join('')}</span>
          ${o ? `<span class="chr-icons">${o.i.map(icon).join('')}</span>` : ''}
          ${x.p ? `<span class="chr-place">${PLACES[x.p][0]}</span>` : ''}</button>`;
      };
      const P = S.panels, cur = P[pick];
      const goal = scribe
        ? `<div class="chr-goal"><b>Цель главы</b><p>${c.goal}</p>${c.hints.slice(0, S.hint).map((t) => `<p class="chr-hint">${t}</p>`).join('')}
           <small>Не читай цель вслух — намекай. Рассказчик раскладывает кадры.</small>
           ${S.hint < 3 ? `<button class="chr-btn ghost" data-do="hint">Подсказка ${S.hint}/3</button>` : ''}</div>`
        : `<div class="chr-goal"><b>Ты — Рассказчик</b><p>Нажми на кадр, затем выбери место и до двух героев. Чем закончится история, знает только Летописец.</p></div>`;
      const deck = !scribe && !res ? `<div class="chr-deck"><div class="chr-k">Кадр ${pick + 1}: место</div>
          <div class="chr-places">${c.places.map((p) => `<button data-place="${p}" class="${cur.p === p ? 'on' : ''}"><img src="${ART}places/${p}.jpg" alt=""><span>${PLACES[p][0]}</span></button>`).join('')}</div>
          <div class="chr-k">Кадр ${pick + 1}: герои · до двух</div>
          <div class="chr-heroes">${c.heroes.map((k) => `<button data-hero="${k}" class="${cur.h.includes(k) ? 'on' : ''}">${face(k)}<span>${HEROES[k]}</span></button>`).join('')}</div>
          ${cur.p || cur.h.length ? '<button class="chr-btn ghost" data-do="clear">Очистить кадр</button>' : ''}</div>` : '';
      const ready = P.every((x) => x.p && x.h.length);
      const story = res ? `<div class="chr-story">${res.out.map((o, j) => `<p><b>${j + 1}.</b> ${o.t}</p>`).join('')}
          ${res.win ? `<div class="chr-win"><img src="${ART}cover.jpg" alt=""><h3>Глава написана</h3></div>` : `<p class="chr-miss">История вышла другой. Рассказчик может переставить кадры.</p>`}
          ${res.ends.length ? `<div class="chr-ends">${res.ends.map((f) => `<span>${icon('star')}${c.ends.find((e) => e[0] === f)[1]}</span>`).join('')}</div>` : ''}
          ${res.win ? `<button class="chr-btn" data-do="next">${S.n + 1 < CHAPTERS.length ? 'Следующая глава' : 'Начать книгу заново'}</button>` : ''}</div>` : '';
      const readBtn = !res ? (scribe ? `<button class="chr-btn" data-do="read" ${ready ? '' : 'disabled'}>${ready ? 'Прочитать историю' : 'Ждём все три кадра'}</button>`
        : `<p class="chr-note">${ready ? 'Все кадры готовы — Летописец может читать.' : 'Заполни все три кадра.'}</p>`) : '';
      const menuHtml = menu ? `<div class="chr-menu">${CHAPTERS.map((x, j) => `<button data-go="${j}" ${j > S.open ? 'disabled' : ''}><b>${j + 1}. ${x.title}</b><span>Концовки ${(S.found[j] || []).length}/${x.ends.length}</span></button>`).join('')}</div>` : '';
      root.innerHTML = `<div class="chr-top"><span class="chr-title">Летопись · ${c.title}</span><button class="chr-ch" data-do="menu">Главы ${S.n + 1}/${CHAPTERS.length}</button></div>${menuHtml}
        <div class="chr-wrap">${goal}<div class="chr-book">${P.map(panel).join('')}</div>${story}${readBtn}${deck}
        <div class="chr-found">Найдено концовок: ${found.length}/${c.ends.length}</div></div>`;
    }

    root.onclick = (e) => {
      const b = e.target.closest('button'); if (!b || !S) return;
      if (b.dataset.do === 'menu') { menu = !menu; return draw(); }
      if (b.dataset.go != null) { menu = false; return act({ k: 'go', v: +b.dataset.go }); }
      if (b.dataset.panel != null) { if (!scribe && !S.res) { pick = +b.dataset.panel; draw(); } return; }
      if (scribe && (b.dataset.place || b.dataset.hero || b.dataset.do === 'clear')) return;
      if (b.dataset.place) return act({ k: 'place', at: pick, v: b.dataset.place });
      if (b.dataset.hero) return act({ k: 'hero', at: pick, v: b.dataset.hero });
      if (b.dataset.do === 'clear') return act({ k: 'clear', at: pick });
      if (b.dataset.do === 'read' && scribe) return act({ k: 'read' });
      if (b.dataset.do === 'hint' && scribe) return act({ k: 'hint' });
      if (b.dataset.do === 'next') return act({ k: 'next' });
    };

    if (host) push(); else { draw(); ctx.send({ chr: ctx.seed, fetch: 1 }); }
    return {
      onMsg(d) {
        if (d?.chr !== ctx.seed) return;
        if (host) { if (d.fetch) push(); else if (d.a) apply(d.a); return; }
        if (d.s && (!S || d.s.rev >= S.rev || d.s.n !== S.n)) { if (S && d.s.n !== S.n) pick = 0; S = d.s; draw(); }
      },
      resync() { if (host) push(); },
      destroy() { root.remove(); },
    };
  }
  return { CHAPTERS, read, create };
})();

if (typeof module !== 'undefined') module.exports = Chronicle;
else {
  let cover = null;
  GAMES.chronicle = {
    id: 'chronicle', title: 'Летопись на двоих', tagline: 'сказка в трёх кадрах', icon: '✦', color: '#e8b86a',
    roles: [
      { id: 'teller', name: 'Рассказчик', icon: '◇', desc: 'Раскладывает места и героев по кадрам', ctrl: { pc: 'Мышь', touch: 'Касание' } },
      { id: 'scribe', name: 'Летописец', icon: '◆', desc: 'Знает цель главы и читает историю', ctrl: { pc: 'Мышь', touch: 'Касание' } },
    ],
    rules: ['Летописец знает, чем должна закончиться глава, но не может трогать кадры. Намекайте, а не читайте цель.', 'Рассказчик кладёт в каждый из трёх кадров место и до двух героев. Порядок кадров важен.', 'Кроме главной концовки есть скрытые — собирайте их.'],
    create: (ctx) => Chronicle.create(ctx),
    miniature(gc, r, t) {
      if (!cover) { cover = new Image(); cover.src = 'art/chronicle/cover.jpg'; }
      if (!cover.naturalWidth) return;
      gc.save(); gc.translate(0, -r * 0.7); gc.rotate(Math.sin(t) * 0.05);
      const s = cover.naturalHeight;
      gc.beginPath(); gc.arc(0, 0, r * 0.73, 0, Math.PI * 2); gc.clip();
      gc.drawImage(cover, (cover.naturalWidth - s) / 2, 0, s, s, -r * 0.73, -r * 0.73, r * 1.46, r * 1.46);
      gc.lineWidth = r * 0.09; gc.strokeStyle = '#e8b86a'; gc.stroke(); gc.restore();
    },
  };
}
