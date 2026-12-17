'use strict';
// Шесть кооперативных приключений из папки adventures/: правила уровней (levels.mjs), ядро ходов (core.mjs)
// и экраны ролей (ui/puzzles.mjs) подготовлены заранее. Здесь — подключение к хабу: сеть, сохранение у ведущего,
// переход между главами, живая сцена (ходьба нажатием, прыжок героя).
(() => {
  const BASE = 'adventures/';
  // id в хабе, папка, название, подзаголовок, цвет, имена ролей, описание ролей
  const LIST = [
    ['pipbum', 'monster', 'Пип и Бум', 'праздник эха', '#ffba42', ['Пип', 'Бум'], ['бирюзовый пушистик', 'рыжий дракончик']],
    ['epochs', 'city', 'Город между эпохами', '1926 и 2026', '#ffcb93', ['Лео · 1926', 'Ева · 2026'], ['живёт в прошлом веке', 'живёт сейчас']],
    ['aurora', 'aurora', 'Экспедиция «Аврора»', 'полярная станция', '#82e5d8', ['Полярник', 'Оператор'], ['ходит по станции', 'на связи у пульта']],
    ['bureau', 'bureau', 'Бюро невозможных дел', 'пять папок', '#f1d4b3', ['Детектив', 'Архивист'], ['на месте происшествия', 'в архиве с документами']],
    ['keysbook', 'keys', 'Два ключа · новая книга', 'восемь страниц', '#f5cf75', ['Путник', 'Хранитель'], ['идёт по руинам', 'держит книгу']],
    ['sparks', 'maze', 'Четыре искры', 'слепой лабиринт', '#99d5bb', ['Ходок', 'Штурман'], ['с фонарём в темноте', 'с картой и лучами']],
  ];
  const FINALE = { monster: 'monster-end', aurora: 'aurora-end', bureau: 'bureau-end', city: 'city-now', keys: 'keys', maze: 'maze' };
  const url = (p) => new URL(BASE + p, document.baseURI).href;
  const ver = (p) => url(p) + '?v=' + CONFIG.version;
  const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const safe = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let shared = null;
  function kit() {
    if (shared) return shared;
    if (!document.querySelector('link[data-adv]')) {
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ver('ui/puzzles.css'); l.dataset.adv = '1'; document.head.appendChild(l);
    }
    const json = (p) => fetch(ver(p)).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
    shared = Promise.all([import(url('ui/puzzles.mjs')), import(url('core.mjs')), json('assets.json'), json('design.json'), json('labels.json')])
      .then(([ui, core, assets, design, labels]) => ({ ui, core, assets, design, labels }));
    shared.catch(() => { shared = null; });
    return shared;
  }

  function create(ctx, id, g) {
    const def = GAMES[id], seat = Math.max(0, def.roles.findIndex((r) => r.id === ctx.role)), host = ctx.isHost;
    const KEY = 'adv_' + g + '_1';
    const root = h(`<div class="adv adv-${g}"><div class="adv-msg">Открываем книгу…</div></div>`);
    ctx.ui.appendChild(root);
    root.advState = () => V; // для автотестов (tools)
    let K = null, levels = null, dead = false;
    let H = null; // только у ведущего: { n, open, st, next }
    let V = null; // что показываю: { n, open, next, view }
    let pend = null, menu = false, walkTo = null, lastX = {}, toastT = 0;

    Promise.all([kit(), import(url(g + '/levels.mjs'))]).then(([k, m]) => {
      if (dead) return; K = k; levels = m.default;
      if (host) {
        const saved = Store.get(KEY, null);
        if (saved && saved.st && levels[saved.n] && saved.st.id === levels[saved.n].id) {
          H = saved; H.st.run = rid(); H.st.seq = [0, 0]; H.st.vote = [false, false]; H.next = [false, false];
        } else H = { n: 0, open: 0, st: K.core.start(levels[0], rid()), next: [false, false] };
        push();
      } else if (V) draw(); else ctx.send({ adv: g, fetch: 1 });
    }).catch((e) => { console.error(e); root.innerHTML = '<div class="adv-msg">Не получилось загрузить игру. Проверьте интернет и зайдите ещё раз.</div>'; });

    // ---------- ведущий ----------
    function snap(i) { return { n: H.n, open: H.open, next: H.next.slice(), view: K.core.project(levels[H.n], H.st, i) }; }
    function push() {
      Store.set(KEY, H);
      V = snap(seat); pend = null; draw();
      ctx.send({ adv: g, v: snap(1 - seat) });
    }
    function go(n) {
      if (n < 0 || n >= levels.length || n > H.open) return;
      H.n = n; H.st = K.core.start(levels[n], rid()); H.next = [false, false]; menu = false; push();
    }
    function hostAct(i, d) {
      if (d.adv_cmd === 'next') {
        if (!H.st.done) return push();
        H.next[i] = true;
        if (H.next.every(Boolean)) return go(H.n + 1 < levels.length ? H.n + 1 : 0);
        return push();
      }
      if (d.adv_cmd === 'level') return go(d.n);
      const before = H.st;
      H.st = K.core.apply(levels[H.n], H.st, i, { run: d.run, seq: d.seq, action: d.action });
      if (H.st !== before) {
        if (H.st.done && H.n === H.open && H.n + 1 < levels.length) H.open = H.n + 1;
        if (!['hint', 'pause', 'resume', 'restart'].includes(d.action)) sound(d.action, i);
      }
      push();
    }

    // ---------- ход игрока ----------
    function act(action) {
      if (!V || pend) return;
      const d = { run: V.view.run, seq: V.view.seq, action };
      if (host) hostAct(seat, d); else { pend = action; ctx.send({ adv: g, a: d }); setTimeout(() => { if (pend === action) { pend = null; ctx.send({ adv: g, fetch: 1 }); } }, 2500); }
    }
    function cmd(c, n) {
      if (host) hostAct(seat, { adv_cmd: c, n }); else ctx.send({ adv: g, c: { adv_cmd: c, n } });
    }
    function sound(a, i) {
      try {
        if (a === 'left' || a === 'right' || ['north', 'south', 'east', 'west'].includes(a)) SFX.play('pop');
        else SFX.play('click');
      } catch (e) {}
    }

    // ---------- отрисовка ----------
    function draw() {
      if (!K || !V || dead) return;
      const lv = levels[V.n], v = V.view, D = K.design[g];
      let html = '';
      try { html = K.ui.puzzle({ view: v, seat, assets: K.assets, design: K.design, labels: K.labels, base: BASE, title: lv.title, difficulty: lv.difficulty }); }
      catch (e) { console.error(e); html = '<div class="adv-msg">Эта страница не открылась.</div>'; }
      const chapters = levels.map((l, k) => `<button data-adv="level" data-n="${k}" class="${k === V.n ? 'on' : ''}" ${k > V.open ? 'disabled' : ''}>${k + 1}. ${safe(l.title)}${k > V.open ? '' : k < V.open || (k === V.n && v.done) ? ' ✓' : ''}</button>`).join('');
      const last = V.n === levels.length - 1;
      const story = !v.done && (lv.story || lv.goal) ? `<p class="adv-story">${safe(lv.story || lv.goal)}${lv.story && lv.goal ? ' <b>' + safe(lv.goal) + '</b>' : ''}</p>` : '';
      let after = '';
      if (v.done) {
        const fin = last && K.assets.covers[FINALE[g]] ? `<img class="adv-fin" src="${BASE + K.assets.covers[FINALE[g]]}" alt="">` : '';
        const mine = V.next[seat], other = V.next[1 - seat];
        after = `<div class="adv-after">${fin}${last ? '<h3>Книга пройдена!</h3>' : ''}
          <button data-adv="next" class="adv-go${mine ? ' wait' : ''}" ${mine ? 'disabled' : ''}>${mine ? 'Ждём напарника…' : last ? 'Начать с первой главы' : 'Дальше — глава ' + (V.n + 2)}</button>
          ${other && !mine ? '<small>Напарник уже готов</small>' : ''}</div>`;
      }
      root.innerHTML = `<div class="adv-top"><span class="adv-name" style="color:${D.color}">${safe(def.title)}</span>
        <button data-adv="menu" class="adv-ch">Главы · ${V.n + 1}/${levels.length}</button></div>
        ${menu ? `<div class="adv-menu">${chapters}<small>Новая глава открывается, когда пройдена предыдущая. Главу меняют сразу оба.</small></div>` : ''}
        <div class="adv-wrap">${story}${html}${after}</div>`;
      if (g === 'monster') liveMonster(v);
      liveProps();
      const st = root.querySelector('.pk-stage'); if (st) st.classList.toggle('busy', !!pend);
    }

    // предмет в сцене нажимается так же, как кнопка с той же картинкой
    function liveProps() {
      const btns = [...root.querySelectorAll('.pk button[data-do]:not([disabled])')];
      root.querySelectorAll('.pk-stage img.pk-prop').forEach((img) => {
        const src = img.getAttribute('src'); if (/(pip|bum)-[a-z]+\.png/.test(src)) return;
        const b = btns.find((x) => { const i = x.querySelector('img'); return i && i.getAttribute('src') === src; });
        if (b) { img.classList.add('adv-use'); img.dataset.use = b.dataset.do; }
      });
    }

    // «Пип и Бум»: идти нажатием на кочку своей дорожки, прыжок героя вместо мгновенного переноса
    function liveMonster(v) {
      const stage = root.querySelector('.pk-stage'); if (!stage) return;
      const b = v.board || v, me = seat;
      // убрать кнопки «Влево/Вправо»: ходьба — нажатием на кочки (стрелки клавиатуры на ПК тоже работают)
      root.querySelectorAll('button[data-do="left"],button[data-do="right"]').forEach((el) => { const line = el.closest('.pk-line'); if (line && line.querySelectorAll('button').length === 2 && !line.querySelector('button:not([data-do="left"]):not([data-do="right"])')) line.remove(); });
      const y = me ? 6 : 42;
      for (let k = 0; k < 5; k++) {
        const pad = document.createElement('button');
        pad.className = 'adv-pad' + (k === b.x[me] ? ' here' : '') + (walkTo === k ? ' aim' : '');
        pad.style.left = (11 + k * 19) + '%'; pad.style.bottom = y + '%';
        pad.setAttribute('aria-label', 'Площадка ' + (k + 1));
        pad.dataset.pad = k; stage.appendChild(pad);
      }
      const hint = document.createElement('div'); hint.className = 'adv-hint';
      hint.textContent = 'Нажми на кочку своей дорожки — ' + (me ? 'Бум внизу' : 'Пип вверху');
      if (b.x[me] === 0 && !v.done && V.n === 0) stage.appendChild(hint);
      // прыжок: сравнить с прошлым положением
      stage.querySelectorAll('img.pk-prop').forEach((img) => {
        const m = /(pip|bum)-[a-z]+\.png/.exec(img.getAttribute('src') || ''); if (!m) return;
        const who = m[1], left = parseFloat(img.style.left), was = lastX[who];
        lastX[who] = left;
        if (was == null || was === left || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const dx = (was - left) / 100 * stage.clientWidth;
        img.animate([
          { transform: `translateX(calc(-50% + ${dx}px)) translateY(0)` },
          { transform: `translateX(calc(-50% + ${dx / 2}px)) translateY(-${stage.clientHeight * 0.12}px)`, offset: 0.5 },
          { transform: 'translateX(-50%) translateY(0)' },
        ], { duration: 280, easing: 'ease-out' });
      });
      // продолжить путь к выбранной кочке
      if (walkTo != null && !pend) {
        const x = b.x[me];
        if (x === walkTo) walkTo = null;
        else {
          const a = walkTo > x ? 'right' : 'left';
          if (v.commands.includes(a)) setTimeout(() => { if (!dead && walkTo != null) act(a); }, 230);
          else { walkTo = null; if (performance.now() - toastT > 1500) { toastT = performance.now(); ctx.toast('Дальше не пройти — нужна помощь друга', 1600); } }
        }
      }
    }

    root.addEventListener('click', (e) => {
      const sto = e.target.closest('.adv-story'); if (sto) { sto.classList.toggle('open'); return; }
      const use = e.target.closest('img.adv-use'); if (use) { walkTo = null; act(use.dataset.use); return; }
      const pad = e.target.closest('.adv-pad');
      if (pad) { walkTo = +pad.dataset.pad; draw(); return; }
      const a = e.target.closest('button[data-adv]');
      if (a) {
        const c = a.dataset.adv;
        if (c === 'menu') { menu = !menu; draw(); return; }
        if (c === 'level') { cmd('level', +a.dataset.n); return; }
        if (c === 'next') { cmd('next'); return; }
      }
      const b = e.target.closest('button[data-do]');
      if (b && !b.disabled) { walkTo = null; act(b.dataset.do); }
    });
    const onKey = (e) => {
      if (!V || g !== 'monster') return;
      const a = { ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
      if (a && V.view.commands.includes(a)) { e.preventDefault(); walkTo = null; act(a); }
    };
    addEventListener('keydown', onKey);

    return {
      onMsg(d) {
        if (!d || d.adv !== g) return;
        if (host) {
          if (!H) return; // ещё грузимся — гость спросит снова
          if (d.fetch) return push();
          if (d.a) return hostAct(1 - seat, d.a);
          if (d.c) return hostAct(1 - seat, d.c);
        } else if (d.v) {
          const old = V; V = d.v; pend = null;
          if (old && old.n !== V.n) { walkTo = null; lastX = {}; menu = false; }
          draw();
        }
      },
      resync() { if (host && H) push(); },
      destroy() { dead = true; removeEventListener('keydown', onKey); root.remove(); },
    };
  }

  LIST.forEach(([id, g, title, tag, color, names, descs]) => {
    let badge = null;
    GAMES[id] = {
      id, title, tagline: tag, icon: '✦', color,
      roles: names.map((n, i) => ({ id: 'r' + i, name: n, icon: i ? '◆' : '◇', desc: descs[i], ctrl: { pc: 'Мышь и клавиши', touch: 'Касание' } })),
      rules: ['У каждого свой экран: один видит то, чего не видит другой. Говорите вслух, что у вас есть.', 'Главы открываются по порядку. Прогресс хранится у того, кто создал комнату.'],
      create: (ctx) => create(ctx, id, g),
      miniature(gc, r, t) {
        if (!badge) { badge = new Image(); badge.src = BASE + g + '/assets/' + ({ monster: 'meadow', city: 'station-1926', aurora: 'station', bureau: 'museum', keys: 'slabs', maze: 'stone' })[g] + '.jpg'; }
        if (!badge.naturalWidth) return;
        gc.save(); gc.translate(0, -r * 0.7); gc.rotate(Math.sin(t) * 0.05);
        const s = Math.min(badge.naturalWidth, badge.naturalHeight);
        gc.beginPath(); gc.arc(0, 0, r * 0.73, 0, Math.PI * 2); gc.clip();
        gc.drawImage(badge, (badge.naturalWidth - s) / 2, (badge.naturalHeight - s) / 2, s, s, -r * 0.73, -r * 0.73, r * 1.46, r * 1.46);
        gc.lineWidth = r * 0.09; gc.strokeStyle = color; gc.stroke(); gc.restore();
      },
    };
  });
})();
