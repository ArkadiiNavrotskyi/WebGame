'use strict';
// «Неоновый дождь» — кибер-нуар детектив на двоих. 3D-город под дождём + нарисованные 2D-сцены,
// диалоги с внутренними голосами, броски навыков, доска улик и выводы, которые надо сделать вместе.
// Сюжет дела — в noir-case1.js. Картинки — art/noir/ (список в manifest.json), без них рисуются эскизы.
(() => {
  let threeP = null;
  const loadThree = () => { if (window.THREE) return Promise.resolve(); if (!threeP) threeP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = `lib/three.min.js?v=${CONFIG.version}`; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); return threeP; };

  const ROLE = {
    det: { n: 'Детектив', ic: '🕵️', c: '#5ee7ff', sk: { 'ЛОГИКА': 3, 'ВОСПРИЯТИЕ': 2, 'НАПОР': 2 }, verb: 'Сканер' },
    emp: { n: 'Нейроэмпат', ic: '🔮', c: '#ff5ec8', sk: { 'ЭМПАТИЯ': 3, 'ИНТУИЦИЯ': 2, 'ОБАЯНИЕ': 2 }, verb: 'Эхо' },
  };
  const ABOUT = {
    det: { power: 'Сканер', what: 'Видит то, что оставили вещи: следы, отпечатки, журналы замков. Проверяет факты и давит на допросах.', play: 'Ходит по сценам, осматривает улики, сканирует людей.' },
    emp: { power: 'Нейроэхо', what: 'Слышит то, что оставили люди: страх, ложь, эхо чувств в комнате. Чувствует, кто врёт.', play: 'Слушает эхо комнат, ловит ложь в диалогах, утешает и раскрывает.' },
  };
  const SKC = { 'ЛОГИКА': '#5ee7ff', 'ВОСПРИЯТИЕ': '#8fb6ff', 'НАПОР': '#ff9a5e', 'ЭМПАТИЯ': '#ff5ec8', 'ИНТУИЦИЯ': '#b48cff', 'ОБАЯНИЕ': '#ffd36b' };
  // эмоции, которые слышит нейроэмпат: название, цвет; картинка emo_<ключ> из GPT, если есть
  const EMO = { grief: ['Горе', '#7fa8ff'], guilt: ['Вина', '#b48cff'], fear: ['Страх', '#ff6b6b'], emptiness: ['Пустота', '#b8c4d8'], insight: ['Видение', '#5ee7ff'], hope: ['Надежда', '#ffd36b'], sadness: ['Грусть', '#8fb6ff'], lie: ['Ложь', '#ff9a5e'], leash: ['Власть', '#d45eff'], horror: ['Ужас', '#ff4f7a'], doubt: ['Сомнение', '#a9a3c0'], relief: ['Облегчение', '#7dffb5'], panic: ['Паника', '#ff5e5e'], crack: ['Трещина', '#ffb35e'], delusion: ['Самообман', '#e05ab0'], love: ['Нежность', '#ff8ac8'] };
  const emoSnd = (k) => {
    const T = (f, d, o) => NSFX.tone(f, d, o), N = (d, o) => NSFX.noise(d, o);
    switch (k) {
      case 'fear': T(62, 0.14, { vol: 0.45 }); T(58, 0.16, { vol: 0.35, when: 0.24 }); break;
      case 'panic': for (let i = 0; i < 4; i++) T(64, 0.1, { vol: 0.4, when: i * 0.17 }); break;
      case 'grief': T(196, 1.4, { vol: 0.1, attack: 0.3 }); T(233, 1.4, { vol: 0.07, attack: 0.4 }); break;
      case 'guilt': T(147, 1.2, { vol: 0.1, attack: 0.3 }); T(156, 1.2, { vol: 0.07, attack: 0.3 }); break;
      case 'emptiness': N(1.6, { vol: 0.05, freq: 3000, type: 'highpass' }); T(1320, 1.4, { vol: 0.025, attack: 0.5 }); break;
      case 'insight': NSFX.play('magic'); break;
      case 'hope': NSFX.play('chime'); break;
      case 'sadness': T(330, 1.1, { vol: 0.1, slide: 0.8, attack: 0.2 }); break;
      case 'lie': T(440, 0.7, { type: 'triangle', vol: 0.08 }); T(466, 0.7, { type: 'triangle', vol: 0.08 }); break;
      case 'leash': T(98, 0.6, { type: 'sawtooth', vol: 0.05 }); T(104, 0.6, { type: 'sawtooth', vol: 0.04 }); break;
      case 'horror': N(1.2, { vol: 0.12, freq: 400, sweep: 4 }); T(92, 1.2, { vol: 0.12 }); break;
      case 'doubt': T(392, 0.3, { vol: 0.08 }); T(370, 0.5, { vol: 0.08, when: 0.3 }); break;
      case 'relief': T(523, 0.5, { vol: 0.08 }); T(659, 0.8, { vol: 0.08, when: 0.2 }); break;
      case 'crack': N(0.25, { vol: 0.25, freq: 2500, type: 'highpass' }); break;
      case 'delusion': T(600, 1, { vol: 0.06, slide: 1.5 }); T(606, 1, { vol: 0.06, slide: 1.5 }); break;
      case 'love': T(523, 0.9, { vol: 0.06, attack: 0.2 }); T(659, 0.9, { vol: 0.06, attack: 0.2, when: 0.15 }); T(784, 1, { vol: 0.05, attack: 0.2, when: 0.3 }); break;
    }
  };
  // показания сканера к тем же состояниям: пульс, стресс %, два наблюдения
  const SCAN = { fear: [124, 72, 'зрачки расширены', 'микродрожь пальцев'], panic: [148, 94, 'испарина', 'дыхание сбито'], grief: [96, 58, 'голос срывается', 'слёзы на подходе'],
    guilt: [102, 64, 'взгляд уходит вниз', 'теребит рукав'], emptiness: [58, 4, 'зрачки не реагируют', 'мимика — ноль'], insight: [62, 10, 'фаза быстрого сна', 'в коре всплеск активности'],
    hope: [76, 22, 'зрачки сузились', 'дыхание выровнялось'], sadness: [70, 35, 'плечи опущены', 'голос тише обычного'], lie: [131, 81, 'задержка ответа 0,8 с', 'вероятность лжи 87%'],
    leash: [74, 18, 'голос ровный', 'уверен в своей власти'], horror: [138, 88, 'кровь отлила от лица', 'зрачки расширены'], doubt: [90, 45, 'взгляд в сторону', 'пауза перед ответом'],
    relief: [82, 30, 'пульс падает', 'плечи расслабились'], crack: [118, 70, 'пульс растёт', 'левая рука дрожит'], delusion: [71, 15, 'признаков лжи нет', 'он верит в то, что говорит'], love: [84, 20, 'зрачки расширены', 'улыбка настоящая'] };
  const SCAN_BOT = { sadness: [0, 30, 'кулеры замедлены', 'оптика гаснет на 0,4 с'] };
  const PZ_SKIN = ['pzk', 'pzk_on', 'pzd', 'pzd_up', 'pzpk', 'pzn', 'pzn_trap', 'pzn_core', 'pzghost', 'pzring', 'pzwheel', 'pzshard', 'pzscope', 'pzspk', 'pzpad', 'pzaim'];
const CLUE_KIND = { door: 'obj', cups: 'obj', port: 'obj', box: 'obj', cig: 'obj', missing: 'obj', time: 'obj', mark_left: 'obj',
    echo: 'voice', stage: 'voice', kai_mark: 'voice', gleb_says: 'voice', mark_lie: 'voice', fight: 'voice', tape: 'voice',
    lina_echo: 'mem', snow: 'mem', ad: 'doc', poster: 'doc', taxi: 'doc', card: 'doc', contract: 'doc', cam: 'doc', kai_debt: 'doc' };
  const DIFF = (dc) => (dc <= 7 ? 'Легко' : dc <= 8 ? 'Средне' : dc <= 9 ? 'Непросто' : dc <= 10 ? 'Сложно' : 'Очень сложно');
  // шанс 2d6 + бонус ≥ dc; 12 — всегда успех, 2 — всегда провал
  const chance = (need) => { let ok = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const s = a + b; if (s === 12 || (s !== 2 && s >= need)) ok++; } return Math.round((ok / 36) * 100); };
  const SAVE = 'noir_c1'; const saveKey = (cs) => (cs && cs !== 'c1' ? `noir_${cs}` : SAVE);

  // ================= Картинки =================
  const ART = { list: null, cache: {}, base: 'art/noir/' };
  ART.load = () => (ART.list ? Promise.resolve() : fetch(`${ART.base}manifest.json?v=${CONFIG.version}`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((j) => { ART.list = j || {}; }));
  // пока нет своей картинки — берём близкую по смыслу
  const ALIAS = { taxi: 'intro_duo', roof: 'loc_club', cover: 'loc_club', intro_call: 'loc_precinct', bg_apt: 'loc_apt', bg_club: 'loc_club', bg_ending: 'loc_apt' };
  ART.has = (k) => !!(ART.list && ART.list[k]);
  ART.url = (k0) => { const key = !ART.has(k0) && ALIAS[k0] && ART.has(ALIAS[k0]) ? ALIAS[k0] : k0; return ART.url0(key); };
  ART.url0 = (key) => (ART.list && ART.list[key] ? `${ART.base}${ART.list[key]}?v=${CONFIG.version}` : ART.cache[key] || (ART.cache[key] = key.startsWith('p_') ? paintPortrait(key) : paintBg(key)));

  // палитры эскизов: [верх, низ, неон]
  const PAL = {
    cover: ['#05030f', '#2a0a3a', '#ff3fa8'], intro_city: ['#03050f', '#10204a', '#5ee7ff'], intro_memory: ['#0a0414', '#3a0f4a', '#ff5ec8'],
    intro_call: ['#02060c', '#0a2238', '#7fa8ff'], intro_duo: ['#05050c', '#202040', '#ffd36b'],
    bg_apt: ['#0b1030', '#2a1b4a', '#7fa8ff'], bg_club: ['#020a1a', '#06304a', '#3fd0ff'], bg_dress: ['#1a0618', '#3a1030', '#ff7ab8'],
    bg_office: ['#140c04', '#3a2410', '#e8c27a'], bg_clinic: ['#02161a', '#0b3a3a', '#9dffea'], bg_market: ['#0a1402', '#203a08', '#c6ff5e'],
    bg_ending: ['#2a1a3a', '#c86a6a', '#ffd9a0'],
  };
  function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function paintBg(key) {
    const W = 1280, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const [c1, c2, neon] = PAL[key] || ['#05060c', '#1a1a30', '#5ee7ff']; const R = rng(key);
    let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // дальний город
    for (let layer = 0; layer < 3; layer++) {
      const base = H * (0.55 + layer * 0.12), alpha = 0.35 + layer * 0.25;
      for (let x = -20; x < W; ) {
        const bw = 40 + R() * 90, bh = 80 + R() * (260 - layer * 60);
        g.fillStyle = `rgba(4,5,12,${alpha})`; g.fillRect(x, base - bh, bw, bh + H);
        for (let wy = base - bh + 8; wy < base; wy += 12) for (let wx = x + 5; wx < x + bw - 6; wx += 9) if (R() < 0.18) { g.fillStyle = R() < 0.7 ? 'rgba(255,214,150,0.55)' : neon; g.globalAlpha = 0.25 + layer * 0.2; g.fillRect(wx, wy, 4, 5); g.globalAlpha = 1; }
        x += bw + 4;
      }
    }
    // неоновые пятна
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const x = R() * W, y = R() * H * 0.8, r = 80 + R() * 220; const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, neon + '55'); rg.addColorStop(1, neon + '00'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.globalCompositeOperation = 'source-over';
    // пол и отражения
    gr = g.createLinearGradient(0, H * 0.72, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.75)'); g.fillStyle = gr; g.fillRect(0, H * 0.72, W, H * 0.28);
    g.strokeStyle = neon + '22'; g.lineWidth = 1; for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(W / 2 + i * 30, H * 0.74); g.lineTo(W / 2 + i * 160, H); g.stroke(); }
    // дождь
    g.strokeStyle = 'rgba(180,200,255,0.16)'; for (let i = 0; i < 420; i++) { const x = R() * W, y = R() * H, l = 10 + R() * 26; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.18, y + l); g.stroke(); }
    // мазки «кистью»
    g.globalAlpha = 0.06; for (let i = 0; i < 160; i++) { g.fillStyle = R() < 0.5 ? '#000' : neon; g.save(); g.translate(R() * W, R() * H); g.rotate(R() * 3); g.fillRect(-60, -4, 120 + R() * 80, 8 + R() * 10); g.restore(); }
    g.globalAlpha = 1;
    return c.toDataURL('image/jpeg', 0.82);
  }
  function paintPortrait(key) {
    const W = 600, H = 800, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const P = (window.NOIR && NOIR.cases.c1.people) || {}; const who = Object.values(P).find((p) => p.p === key);
    const col = (who && who.c) || '#8fb6ff'; const R = rng(key);
    let gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#0a0b16'); gr.addColorStop(1, '#1b1028'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = 0.08; for (let i = 0; i < 90; i++) { g.fillStyle = R() < 0.5 ? col : '#000'; g.save(); g.translate(R() * W, R() * H); g.rotate(-0.6 + R() * 0.3); g.fillRect(-80, -6, 160, 12 + R() * 14); g.restore(); } g.globalAlpha = 1;
    const rg = g.createRadialGradient(W * 0.7, H * 0.3, 0, W * 0.7, H * 0.3, W * 0.8); rg.addColorStop(0, col + '66'); rg.addColorStop(1, col + '00'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // силуэт
    g.fillStyle = '#05050a'; g.beginPath(); g.ellipse(W / 2, H * 1.02, W * 0.48, H * 0.36, 0, Math.PI, 0); g.fill();
    g.fillRect(W * 0.43, H * 0.5, W * 0.14, H * 0.2);
    g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.17, H * 0.15, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = col; g.lineWidth = 5; g.shadowColor = col; g.shadowBlur = 24;
    g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.17, H * 0.15, 0, -1.3, 0.9); g.stroke();
    g.beginPath(); g.ellipse(W / 2, H * 1.02, W * 0.48, H * 0.36, 0, -1.15, -0.2); g.stroke(); g.shadowBlur = 0;
    g.fillStyle = col; g.globalAlpha = 0.9; g.font = '600 40px "Tektur", "Oxanium", sans-serif'; g.textAlign = 'center';
    g.fillText(who && who.n && !who.n.startsWith('{') ? who.n.toUpperCase() : key === 'p_det' ? 'ДЕТЕКТИВ' : 'НЕЙРОЭМПАТ', W / 2, H * 0.08 + 20);
    return c.toDataURL('image/jpeg', 0.85);
  }

  GAMES.noir = {
    id: 'noir', title: 'Неоновый дождь', icon: '🌧️', color: '#ff3fa8',
    tagline: 'Кибер-нуар детектив: 3D-город, живые диалоги, одно дело на двоих',
    roles: [
      { id: 'det', name: 'Детектив', icon: '🕵️', desc: 'Видит то, что оставили вещи. Сканер, логика и напор. Лучше играть с компьютера.', ctrl: { pc: 'мышь: осмотр, диалоги, город', touch: 'касания' } },
      { id: 'emp', name: 'Нейроэмпат', icon: '🔮', desc: 'Слышит то, что оставили люди: эхо чувств, ложь, страх. Обаяние и интуиция.', ctrl: { pc: 'мышь', touch: 'касания — всё крупно' } },
    ],
    landscape: false,
    rules: [
      'Дело №1 «Девушка, которая забыла дождь». Около двух часов. Прогресс сохраняется.',
      'У каждого свои навыки и <b>свои внутренние голоса</b>: их подсказки видишь только ты. Рассказывай о них второму!',
      'Цветные точки на сцене: <b style="color:#5ee7ff">голубые</b> осматривает Детектив, <b style="color:#ff5ec8">розовые</b> — Нейроэмпат, <b style="color:#ffd36b">золотые</b> — любой.',
      'Проверки навыков — бросок 2 кубиков. Второй игрок может <b>поддержать</b> (+2).',
      'На доске улик делайте выводы: ответы обоих должны совпасть.',
      'Мини-игры — на двоих: один видит, другой действует. Говорите голосом!',
      '<b>Метка «смотри сюда»</b>: зажми палец на сцене (на ПК — правый клик), и напарник увидит, куда ты показываешь.',
      'Люди помнят, как вы с ними говорили: доверие открывает новые реплики.',
    ],
    info() { const s2 = Store.get(saveKey('c2'), null), s = Store.get(SAVE, null); if (s2 && s2.ph && s2.ph !== 'menu') return s2.ph === 'end' ? 'глава 2 · начало пройдено' : 'глава 2 · в процессе'; return s && s.ph && s.ph !== 'menu' ? (s.ph === 'end' ? 'дело №1 раскрыто ✓ · открыта глава 2' : 'дело №1 · в процессе') : 'новое · кибер-нуар · 3D'; },
    create(ctx) { return new Noir(ctx); },
    // свой экран выбора ролей: обложка, логотип и две большие карточки героев
    rolesScreen(o) {
      const ROLES = GAMES.noir.roles, esc2 = o.esc;
      const card = (r, i) => {
        const mine = i === o.myIdx, R = ROLE[r.id], A = ABOUT[r.id], who = mine ? 'Ты' : esc2(o.peer.name || 'Друг');
        const touch = mine ? o.me.touch : o.peer.touch, ready = mine ? o.myReady : o.peerReady;
        return `<div class="nrr-card ${r.id}${mine ? ' mine' : ''}" style="--c:${R.c}">
          <div class="nrr-pic"><img data-art="p_${r.id}" alt=""><span class="nrr-who">${who}${ready ? ' · готов(а)' : ''}</span></div>
          <div class="nrr-body"><small>${esc2(A.power)}</small><h3>${esc2(r.name)}</h3><p>${esc2(A.what)}</p>
            <div class="nrr-sk">${Object.entries(R.sk).map(([k, v]) => `<div><span>${k}</span><i>${'<b></b>'.repeat(v)}${'<em></em>'.repeat(3 - v)}</i></div>`).join('')}</div>
            <p class="nrr-play">${esc2(A.play)}</p>
            <div class="nrr-ctrl">${touch ? 'Телефон: касания, всё крупно' : 'Компьютер: мышь и колесо'}</div></div></div>`;
      };
      const el = h(`<div class="nrr">
        <img class="nrr-bg" data-art="cover" alt=""><div class="nrr-shade"></div>
        <div class="nrr-in">
          <div class="nrr-head"><img class="nrr-logo" data-art="logo" alt="Неоновый дождь"><div class="nrr-case">Дело №1 · Девушка, которая забыла дождь</div></div>
          <div class="nrr-cards">${ROLES.map(card).join('')}</div>
          <div class="nrr-ready"><span>Ты: <b>${o.myReady ? 'готов(а)' : 'выбираешь'}</b></span><span>${esc2(o.peer.name || 'Друг')}: <b>${o.peerReady ? 'готов(а)' : 'выбирает'}</b></span></div>
          <div class="nrr-btns"><button class="nrr-btn" id="back">Назад</button><button class="nrr-btn" id="swap">Поменяться ролями</button><button class="nrr-btn main" id="ready">${o.myReady ? 'Ждём второго' : 'Готов'}</button></div>
          <details class="nrr-rules"><summary>Как играть</summary><ul>${GAMES.noir.rules.map((x) => `<li>${x}</li>`).join('')}</ul></details>
        </div></div>`);
      ART.load().then(() => el.querySelectorAll('[data-art]').forEach((im) => { const k = im.dataset.art; if (k === 'logo' && !ART.has('logo')) { im.replaceWith(h('<h1 class="nrr-title">НЕОНОВЫЙ ДОЖДЬ</h1>')); return; } im.onload = () => im.classList.add('in'); im.src = ART.url(k); }));
      return el;
    },
  };

  class Noir {
    constructor(ctx) {
      this.ctx = ctx; this.C = NOIR.cases.c1;
      this.role = ctx.role || (ctx.isHost ? 'det' : 'emp'); this.other = this.role === 'det' ? 'emp' : 'det';
      this.names = { [this.role]: ctx.me.name || 'Ты', [this.other]: ctx.peer.name || 'Друг' };
      this.S = null; this.t = 0; this.boardOpen = false; this.note = null; this.sel = null; this.logN = 0; this._dlgKey = null;
      this.build();
      ART.load().then(() => { this.artReady = true; if (this.S) this.render(true); });
      loadThree().then(() => this.init3d()).catch(() => {});
      if (ctx.isHost) { this.S = this.fresh(); this.S.ph = 'menu'; this.broadcast(); }
      ctx.loop((dt, t) => this.frame(dt, t));
      this.startAmb();
    }
    fill(s) { return String(s).replace(/\{det\}/g, this.names.det).replace(/\{emp\}/g, this.names.emp); }
    nm(r) { return esc(this.names[r]); }
    fresh(cs = 'c1') { return { cs, done: Store.get('nrDone', {}), ph: 'menu', intro: 0, loc: (NOIR.cases[cs] && NOIR.cases[cs].start) || 'apt', F: {}, C: {}, Co: [], N: { det: [], emp: [] }, U: {}, I: {}, dlg: null, chk: null, D: {}, end: null, st: { rolls: 0, ok: 0 }, n: 0 }; }

    // ================= Хост =================
    broadcast() { const S = this.S; S.n++; if (S.ph === 'end') { const d = Store.get('nrDone', {}); if (!d[S.cs]) { d[S.cs] = 1; Store.set('nrDone', d); } S.done = d; } this.ctx.send({ a: 'S', S }); if (S.ph !== 'menu' && S.ph !== 'lore') Store.set(saveKey(S.cs), S); this.apply(S); }
    ev(e) { this.ctx.send({ a: 'ev', e }); this.onEv(e); }
    ask(k, extra = {}) { const m = { a: 'act', r: this.role, k, ...extra }; if (this.ctx.isHost) this.act(m); else this.ctx.send(m); }
    onMsg(d) {
      if (d.a === 'S') this.apply(d.S);
      else if (d.a === 'ev') this.onEv(d.e);
      else if (d.a === 'act' && this.ctx.isHost) this.act(d);
      else if (d.a === 'pos') this.onPos(d);
      else if (d.a === 'ping') this.showPing(d);
    }
    has(need) {
      if (!need) return true; const S = this.S;
      return [].concat(need).every((n) => { const [k, v] = n.includes(':') ? n.split(':') : ['c', n]; if (k === 't') { const [, npc, op, x] = v.match(/^([a-z]+)([<>])([0-9]+)$/) || []; const t = this.trust(npc); return op === '>' ? t > +x : t < +x; }
        return k === 'f' ? !!S.F[v] : k === 'd' ? !!(S.D[v] && S.D[v].done) : !!S.C[v]; });
    }
    // ================= Доверие персонажей =================
    trust(npc) { const S = this.S; S.T = S.T || {}; const P = this.C.people[npc]; return S.T[npc] != null ? S.T[npc] : (P && P.tr0) || 50; }
    trustAdd(npc, d) {
      if (!d || !this.C.people[npc]) return; const S = this.S, was = this.trust(npc), now = Math.max(0, Math.min(100, was + d)); if (now === was) return;
      S.T[npc] = now; if (S.dlg) S.dlg.log.push({ s: 'tr', n: npc, d: now - was });
    }
    trustNpc() { const Dl = this.S.dlg; return Dl ? (Dl.npc === 'final' ? this.C.finalNpc || 'mark' : Dl.npc) : null; }
    addClue(id, by) {
      const S = this.S; if (!id || S.C[id] || !this.C.clues[id]) return;
      S.C[id] = by; S.Co.unshift(id); this.ev({ k: 'clue', id, by });
    }
    act(m) {
      const S = this.S, C = this.C, r = m.r; if (!S) return;
      switch (m.k) {
        case 'start': { const keep = this.S.n, cs = NOIR.cases[m.cs] ? m.cs : S.cs || 'c1'; this.S = this.fresh(cs); this.S.n = keep; this.S.ph = 'intro'; this.C = NOIR.cases[cs]; if (NOIR.lore && this.C.lore && !m.noLore) { this.S.ph = 'lore'; this.S.lo = 0; this.S.loNext = 'intro'; } break; }
        case 'lore': if (S.ph !== 'menu' || !NOIR.lore) return; S.ph = 'lore'; S.lo = 0; S.loNext = 'menu'; break;
        case 'loreN': if (S.ph !== 'lore' || m.i !== S.lo) return; S.lo++; if (S.lo >= NOIR.lore.slides.length) { S.ph = S.loNext || 'menu'; S.lo = 0; } break;
        case 'loreX': if (S.ph !== 'lore') return; S.ph = S.loNext || 'menu'; S.lo = 0; break;
        case 'case': { if (!NOIR.cases[m.cs] || (S.ph !== 'menu' && S.ph !== 'end')) return; const keep = S.n; this.S = this.fresh(m.cs); this.S.n = keep; this.C = NOIR.cases[m.cs]; break; }
        case 'cont': { const s = Store.get(saveKey(S.cs), null); if (s && s.ph && s.ph !== 'end') { s.n = S.n; s.chk = null; s.pz = null; this.S = s; } break; }
        case 'intro': if (S.ph !== 'intro' || m.i !== S.intro) return; S.intro++; if (S.intro >= C.intro.length) { S.ph = 'scene'; S.loc = C.start || 'apt'; this.chapter(C.firstCh || 'ch1'); } break;
        case 'map': if (S.ph !== 'scene' || S.dlg) return; S.ph = 'map'; break;
        case 'go': {
          const L = C.locs[m.loc]; if (!L || !L.open(S.F) || S.dlg || !(S.ph === 'map' || S.ph === 'scene')) return;
          S.ph = 'scene'; S.loc = m.loc; this.ev({ k: 'go', loc: m.loc }); break;
        }
        case 'hot': {
          if (S.ph !== 'scene' || S.dlg || S.pz) return;
          const H = C.locs[S.loc].hot.find((x) => x.id === m.id); if (!H || !this.has(H.need)) return;
          if (H.go) { const L = C.locs[H.go]; if (!L || !L.open(S.F)) return; S.loc = H.go; this.ev({ k: 'go', loc: H.go, sub: 1 }); break; }
          if (H.talk) { this.startDlg(H.talk); break; }
          if (H.r !== '*' && H.r !== r) return;
          if (S.pz) return;
          // точка с мини-игрой: сначала её надо решить вдвоём
          if (H.pz && window.NoirPZ && !S.F[`pz_${S.loc}_${H.id}`]) { S.pz = { id: H.pz.id, loc: S.loc, hot: H.id, by: r, v: NoirPZ[H.pz.id].init(H), done: 0 }; this.ev({ k: 'pz', r, id: H.pz.id }); break; }
          this.inspect(H, r);
          break;
        }
        case 'pzgo': {
          const H = C.locs[S.loc] && C.locs[S.loc].hot.find((x) => x.id === m.id);
          if (!H || !H.code || S.pz || S.F[H.code.set] || !this.has(H.code.need) || !window.NoirPZ) return;
          S.pz = { id: 'drum', loc: S.loc, hot: H.id, by: r, v: NoirPZ.drum.init(H), done: 0 }; this.ev({ k: 'pz', r, id: 'drum' }); break;
        }
        case 'pz': { const Z = S.pz; if (!Z || Z.done) return; if (NoirPZ[Z.id].act(Z.v, r, m)) this.pzWin(Z); break; }
        case 'pzx': if (!S.pz || S.pz.done) return; S.pz = null; break;
        case 'inter': {
          if (S.ph !== 'inter' || !S.it || m.i !== S.it.i) return; S.it.i++;
          if (S.it.i >= C.inter[S.it.id].slides.length) { S.ph = C.inter[S.it.id].after || 'scene'; S.it = null; }
          break;
        }
        case 'code': {
          const H = C.locs[S.loc] && C.locs[S.loc].hot.find((x) => x.id === m.id); if (!H || !H.code || S.F[H.code.set]) return;
          if (String(m.v) === H.code.ans) { S.F[H.code.set] = 1; this.addClue(H.code.clue, r); S.N.det.unshift({ t: H.t, x: H.code.ok }); S.N.emp.unshift({ t: H.t, x: H.code.ok }); this.ev({ k: 'code', ok: 1, r, txt: H.code.ok }); }
          else { this.ev({ k: 'code', ok: 0, r }); return; }
          break;
        }
        case 'opt': this.choose(r, m.i); return;
        case 'roll': {
          const K = S.chk; if (!K || K.res || K.r !== r) return;
          const d1 = 1 + Math.floor(Math.random() * 6), d2 = 1 + Math.floor(Math.random() * 6), sk = ROLE[K.r].sk[K.sk] || 0;
          const tot = d1 + d2 + sk + K.sup, ok = d1 + d2 === 12 || (d1 + d2 !== 2 && tot >= K.dc);
          K.res = { d1, d2, sk, tot, ok }; S.st.rolls++; if (ok) S.st.ok++;
          S.dlg.log.push({ s: 'chk', r: K.r, sk: K.sk, dc: K.dc, ok, tot });
          const TRK = { 'НАПОР': [-5, -15], 'ЭМПАТИЯ': [12, -5], 'ОБАЯНИЕ': [12, -5], 'ИНТУИЦИЯ': [5, 0], 'ЛОГИКА': [0, -5], 'ВОСПРИЯТИЕ': [0, -5] }[K.sk] || [0, 0];
          this.trustAdd(this.trustNpc(), ok ? TRK[0] : TRK[1]);
          const id = K.id; setTimeout(() => { const S2 = this.S; if (!S2.chk || S2.chk.id !== id) return; S2.chk = null; this.enter(ok ? K.ok : K.no, K.r); this.broadcast(); }, 2600);
          break;
        }
        case 'sup': { const K = S.chk; if (!K || K.res || K.r === r || K.sup) return; K.sup = 2; break; }
        case 'leave': if (S.dlg && !S.chk) S.dlg = null; break;
        case 'ded': {
          const D = C.deductions.find((x) => x.id === m.id); if (!D || !this.has(D.need)) return;
          const st = (S.D[D.id] = S.D[D.id] || {}); if (st.done) return;
          st[r] = m.v; st.msg = null;
          if (st.det != null && st.emp != null) {
            if (st.det === st.emp && st.det === D.ok) {
              st.done = 1; this.ev({ k: 'ded', id: D.id, ok: 1 });
              if (D.ch) this.chapter(D.ch);
              if (C.accuseNeed !== false && (C.accuseNeed || ['D3', 'D4', 'D5']).every((id) => S.D[id] && S.D[id].done) && !S.F.accuse) { S.F.accuse = 1; this.ev({ k: 'accuse' }); this.chapter('ch3'); }
            } else if (st.det === st.emp) { st.det = st.emp = null; st.msg = 'wrong'; this.ev({ k: 'ded', id: D.id, ok: 0 }); }
            else st.msg = 'diff';
          }
          break;
        }
        case 'vote': {
          if (S.ph !== 'ending') return; const E = S.end;
          if (m.v === 'none') { if (S.F[C.ending.gate || 'boxOpen']) return; E.choice = 'none'; S.ph = 'end'; break; }
          if (E.v[r]) return; E.v[r] = m.v; if (E.v.det && E.v.emp) { E.split = E.v.det !== E.v.emp; E.choice = E.split ? C.ending.splitChoice || 'lina' : E.v.det; this.ev({ k: 'reveal' }); setTimeout(() => { if (this.S.ph === 'ending') { this.S.ph = 'end'; this.broadcast(); } }, 3200); }
          break;
        }
        case 'note': if (S.ph !== 'end') return; S.notes = S.notes || {}; S.notes[r] = String(m.txt || '').trim().slice(0, 400); break;
        case 'menu': if (S.ph === 'end') { this.S = this.fresh(S.cs); this.S.n = S.n; Store.set(saveKey(S.cs), null); } break;
        default: return;
      }
      this.broadcast();
    }
    inspect(H, r) {
      const S = this.S, key = `${S.loc}.${H.id}.${r}`, txt = H.txt && typeof H.txt === 'object' ? H.txt[r] : H.txt;
      if (!S.I[key]) { S.I[key] = 1; if (txt) S.N[r].unshift({ t: H.t, x: txt }); }
      if (H.set) S.F[H.set] = 1;
      this.addClue(H.clue, r);
      this.ev({ k: 'insp', r, loc: S.loc, id: H.id });
    }
    pzWin(Z) {
      const S = this.S, H = this.C.locs[Z.loc].hot.find((x) => x.id === Z.hot); Z.done = 1;
      this.ev({ k: 'pzok', id: Z.id });
      setTimeout(() => {
        const S2 = this.S; if (this.dead || S2.pz !== Z) return; S2.pz = null;
        if (Z.id === 'drum') { S2.F[H.code.set] = 1; this.addClue(H.code.clue, Z.by); S2.N.det.unshift({ t: H.t, x: H.code.ok }); S2.N.emp.unshift({ t: H.t, x: H.code.ok }); this.ev({ k: 'code', ok: 1, r: Z.by, txt: H.code.ok }); }
        else { S2.F[`pz_${Z.loc}_${Z.hot}`] = 1; if (S2.loc === Z.loc) this.inspect(H, Z.by); }
        this.broadcast();
      }, 1700);
    }
    // интерлюдия-глава: слайды между частями дела
    chapter(id) { const S = this.S; if (!this.C.inter[id] || S.F[`ch_${id}`]) return; S.F[`ch_${id}`] = 1; S.ph = 'inter'; S.it = { id, i: 0 }; S.dlg = null; S.pz = null; }
    startDlg(npc) {
      const D = this.C.dlg[npc]; if (!D) return;
      this.S.dlg = { npc, node: null, log: [], k: (this.S.dlg ? this.S.dlg.k : 0) + 1 + Math.floor(Math.random() * 1000) };
      this.enter(D.start, null);
    }
    enter(id, by) {
      const S = this.S, Dl = S.dlg; if (!Dl) return;
      const D = this.C.dlg[Dl.npc], N = D[id]; if (!N) { S.dlg = null; return; }
      Dl.node = id;
      // возврат к уже сказанному (кнопка «Дальше» ведёт обратно к началу разговора): фразу не повторяем — сразу оставшиеся вопросы
      const seen = (Dl.seen = Dl.seen || {}); if (seen[id]) return; seen[id] = 1;
      const em = (N.v || []).find((v) => v[0] === 'emp' && v[3]);
      if (em) { S.EM = S.EM || { det: {}, emp: {} }; const who = Dl.npc === 'final' ? this.C.finalNpc || 'mark' : Dl.npc; S.EM.emp[`${who}:${em[3]}`] = 1; S.EM.det[`${who}:${em[3]}`] = 1; }
      Dl.log.push({ s: N.s, t: N.t, n: id, ...(em ? { sc: em[3] } : {}), ...(N.te ? { te: N.te } : {}) });
      if (N.tr) this.trustAdd(this.trustNpc(), N.tr);
      (N.v || []).forEach(([r, sk, t, e]) => Dl.log.push(e ? { s: 'v', r, sk, t, e } : { s: 'v', r, sk, t }));
      if (N.clue) this.addClue(N.clue, by || (N.v && N.v[0] ? N.v[0][0] : this.role));
      if (N.set) [].concat(N.set).forEach((f) => (S.F[f] = 1));
    }
    optsOf(npc, id) {
      const D = this.C.dlg[npc], N = D[id]; if (!N) return [];
      if (N.o) return N.o.map((o, i) => ({ ...o, i, used: !!this.S.U[`${npc}.${id}.${i}`] })).filter((o) => (!o.used || o.end || o.act) && this.has(o.need) && !(o.not && this.has(o.not)));
      return [{ t: 'Дальше', go: N.next || D.start, i: 0, cont: 1 }];
    }
    choose(r, i) {
      const S = this.S, Dl = S.dlg; if (!Dl || S.chk) return;
      const o = this.optsOf(Dl.npc, Dl.node).find((x) => x.i === i); if (!o) return;
      if (o.r && o.r !== r) return;
      if (!o.cont) { S.U[`${Dl.npc}.${Dl.node}.${i}`] = 1; Dl.log.push({ s: r, t: o.t }); }
      if (o.tr) this.trustAdd(this.trustNpc(), o.tr);
      if (o.clue) this.addClue(o.clue, r);
      if (o.set) [].concat(o.set).forEach((f) => (S.F[f] = 1));
      if (o.ck) { S.chk = { id: Math.random(), r: o.r || r, sk: o.ck[0], dc: o.ck[1], sup: 0, ok: o.ok, no: o.no }; }
      else if (o.end) S.dlg = null;
      else if (o.act === 'arrest') { S.dlg = null; S.ph = 'ending'; S.end = { v: {} }; this.ev({ k: 'arrest' }); this.chapter(o.ch || this.C.endCh || 'ch4'); }
      else this.enter(o.go, r);
      this.broadcast();
    }

    // ================= События =================
    onEv(e) {
      const me = e.r === this.role || e.by === this.role;
      switch (e.k) {
        case 'clue': {
          const c = this.C.clues[e.id];
          if (e.by === this.role) { this.toast(`${this.clueIc(e.id)}Улика: <b>${esc(c.t)}</b>`); NSFX.play('chime'); }
          else this.toast(`${this.clueIc(e.id)}${this.nm(e.by)} ${this.sx(e.by, 'нашёл', 'нашла')}: <b>${esc(c.t)}</b>`);
          this.pulse('#nrBoard'); break;
        }
        case 'insp': {
          const H = this.C.locs[e.loc].hot.find((x) => x.id === e.id);
          if (me) { NSFX.play(e.r === 'det' ? 'tick' : 'magic'); this.showNote(e.loc, e.id); this.voice(H.vo ? H.vo : H.id === 'diary' ? `diary_${H.set}` : `h_${e.loc}_${H.id}${H.txt && typeof H.txt === 'object' ? `_${this.role}` : ''}`); }
          else this.toast(`${this.nm(e.r)} осматривает: «${esc(H.t)}»`);
          break;
        }
        case 'code': if (e.ok) { NSFX.play('win'); this.note = null; this.renderNote(); this.showText('Шкатулка открыта', e.txt); } else if (me) { NSFX.play('fail'); this.toast('Шкатулка не открылась. Код другой.'); } break;
        case 'go': NSFX.play('whoosh'); this.fadeFlash(); break;
        case 'pz': if (!me) this.toast(`${this.nm(e.r)} зовёт: нужна твоя помощь`); NSFX.play('magic'); this.note = null; this.renderNote(); break;
        case 'pzok': NSFX.play('win'); break;
        case 'ded': NSFX.play(e.ok ? 'magic' : 'fail'); if (!e.ok) this.toast('Вы сошлись, но вывод неверный. Перечитайте улики.'); break;
        case 'accuse': setTimeout(() => { if (this.dead || this.S.ph !== 'scene' || this.C.inter.ch3) return; NSFX.play('bellLow'); this.showText('Пазл сложился', 'Марк Сорель. Он был у Лины, у него был экстрактор, и у него была причина. Кабинет Марка — над залом «Синего кита». Пора поговорить начистоту.'); }, 900); break;
        case 'arrest': NSFX.play('thunder'); break;
        case 'reveal': NSFX.play('bellLow'); break;
      }
    }

    // ================= Интерфейс =================
    build() {
      const el = (this.el = h(`<div class="nr ph-load">
        <div class="nr-view"><div class="nr-frame"><img class="nr-bg" alt=""><div class="nr-hots"></div></div><canvas class="nr-rain"></canvas><div class="nr-vig"></div><div class="nr-flash"></div></div>
        <div class="nr-top">
          <div class="nr-loc"><b></b><span></span></div>
          <div class="nr-btns">
            <button class="nr-tb" id="nrMap"><span>Город</span></button>
            <button class="nr-tb" id="nrBoard"><span>Улики</span><i class="nr-badge"></i></button>
            <button class="nr-tb" id="nrHint"><span>Подсказка</span></button>
          </div>
        </div>
        <img class="nr-bigp" alt="">
        <div class="nr-role"></div>
        <div class="nr-dlg"><button class="nr-grab" aria-label="Свернуть"><i></i></button><div class="nr-dp"><img alt=""><div><b></b><span></span><div class="nr-tr"><i><u></u></i><small></small></div></div></div><div class="nr-scroll"><div class="nr-log"></div><div class="nr-chk"></div><div class="nr-opts"></div><div class="nr-pad"></div></div></div>
        <div class="nr-cmap"><div class="cm-in"><img alt=""><div class="cm-pins"></div></div></div>
        <div class="nr-mapui"><div class="nr-mapsel"></div><div class="nr-places"></div></div>
        <div class="nr-ov"></div>
        <div class="nr-note"></div>
        <div class="nr-pcard"></div>
        <div class="nr-pz"></div>
        <div class="nr-board"></div>
      </div>`));
      this.ctx.ui.appendChild(el);
      this.q = (s) => el.querySelector(s);
      this.rainCv = this.q('.nr-rain');
      this.q('#nrMap').onclick = () => { NSFX.play('click'); if (this.S.ph === 'map') { const L = this.C.locs[this.S.loc]; this.ask('go', { loc: L.parent || this.S.loc }); } else this.ask('map'); };
      this.q('#nrBoard').onclick = () => { NSFX.play('click'); this.boardOpen = !this.boardOpen; this.renderBoard(); };
      this.q('#nrHint').onclick = () => { const S = this.S; const hnt = this.C.hints.find(([f]) => f(S.F, S.C)); this.showText('Подсказка', hnt ? hnt[1] : 'Вы на верном пути.', true); NSFX.play('magic'); };
      this.q('.nr-log').onclick = () => this.skipType();
      this.q('.nr-role').innerHTML = `Ты — <b style="color:${ROLE[this.role].c}">${ROLE[this.role].n}</b>`;
    }
    toast(s, ms) { this.ctx.toast(s, ms || 3200); }
    pulse(sel) { const b = this.q(sel); if (!b) return; b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
    fadeFlash() { const f = this.q('.nr-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }

    apply(S) {
      const prev = this.S; this.S = S; const C2 = NOIR.cases[S.cs || 'c1'] || NOIR.cases.c1, caseCh = C2 !== this.C; this.C = C2; if (caseCh) { this._ovKey = null; this._hotsK = null; }
      if (prev && prev.ph !== S.ph && this.boardOpen) { this.boardOpen = false; this.renderBoard(); }
      if (S.ph !== 'scene' && this.note) { this.note = null; this.renderNote(); }
      if (prev && prev.ph !== S.ph && S.ph !== 'scene' && S.ph !== 'map') { const nb = this.q('.nr-note'); nb.classList.remove('on'); nb.innerHTML = ''; }
      this.render(caseCh || !prev || prev.ph !== S.ph || prev.loc !== S.loc);
    }
    render(big) {
      const S = this.S, C = this.C, el = this.el; if (!S) return;
      el.className = `nr ph-${S.ph}${S.dlg ? ' talking' : ''}`;
      const L = C.locs[S.loc];
      this.q('.nr-loc b').textContent = S.ph === 'map' ? 'Нижний Петроград' : L.n;
      this.q('.nr-loc span').textContent = S.ph === 'map' ? 'выберите, куда ехать' : L.sub;
      this.q('#nrMap span').textContent = S.ph === 'map' ? 'Назад' : 'Город';
      this.q('#nrMap').style.display = C.map.length > 1 && ((S.ph === 'scene' && !S.dlg) || S.ph === 'map') ? '' : 'none';
      const open = C.deductions.filter((D) => this.has(D.need) && !(S.D[D.id] && S.D[D.id].done)).length;
      const b = this.q('.nr-badge'); b.textContent = open || ''; b.style.display = open ? '' : 'none';
      if (S.ph === 'scene') this.renderScene(big);
      this.renderDlg();
      this.renderMapUI();
      this.renderOv(); this.renderNotes();
      if (this.boardOpen) this.renderBoard();
      if (this.note) this.renderNote();
      this.renderPz();
    }
    renderPz() {
      const S = this.S, Z = S && S.ph === 'scene' ? S.pz : null, box = this.q('.nr-pz');
      if (!Z || !window.NoirPZ) { if (this.pzM) this.pzM.stop(); this.pzM = null; this.pzK = null; box.classList.remove('on'); box.innerHTML = ''; return; }
      const key = `${Z.id}.${Z.loc}.${Z.hot}`, D = NoirPZ[Z.id], HZ = ((this.C.locs[Z.loc] && this.C.locs[Z.loc].hot.find((x) => x.id === Z.hot)) || {}).pz || {};
      if (this.pzK !== key) {
        if (this.pzM) this.pzM.stop(); this.pzK = key;
        box.innerHTML = `<div class="pz ${this.role}${ART.has('pzf_' + this.role) ? ' framed' : ''}" style="--c:${ROLE[this.role].c};${PZ_SKIN.filter((k) => ART.has(k)).map((k) => `--i-${k}:url('${new URL(ART.url(k), location.href).href}')`).join(';')}${ART.has('pzf_' + this.role) ? `;--i-frame:url('${new URL(ART.url('pzf_' + this.role), location.href).href}')` : ''}">${ART.has('pzi_' + Z.id) ? `<div class="pz-art" style="background-image:url('${new URL(ART.url('pzi_' + Z.id), location.href).href}')"></div>` : ''}<div class="pz-h"><small>${esc(D.who[this.role])}</small><b>${esc(HZ.t || D.t)}</b></div><div class="pz-b"></div>
          <div class="pz-won">Получилось</div><div class="pz-f"><button class="nr-btn ghost" id="pzX">Отложить</button></div></div>`;
        box.classList.add('on');
        this.pzM = D.mount($('.pz-b', box), { role: this.role, other: this.other, names: { det: this.nm('det'), emp: this.nm('emp') }, art: ART, v0: Z.v, send: (op, d) => this.ask('pz', { op, ...d }), sfx: (n) => NSFX.play(n) });
        $('#pzX', box).onclick = () => { NSFX.play('click'); this.ask('pzx'); };
        const tip = HZ.tip && HZ.tip[this.role], tp = $('.pz-tip', box); if (tip && tp) tp.innerHTML = esc(this.fill(tip)).replace(/\*([^*]+)\*/g, '<b>$1</b>');
      }
      this.pzM.update(Z.v, Z.done); $('.pz', box).classList.toggle('won', !!Z.done);
    }

    // ---------- Сцена ----------
    isoOn() { return !!(this.room && this.ready3 && this.S && this.S.ph === 'scene'); }
    // 3D-комната: метки над предметами, ходьба к точке, затем действие
    renderIso(L) {
      const S = this.S, R = this.room; this.el.classList.add('iso');
      const key = `${S.cs}:${S.loc}|${this.artReady ? 1 : 0}`;
      if (this._isoKey !== key) {
        const newLoc = !this._isoKey || this._isoKey.split('|')[0] !== `${S.cs}:${S.loc}`; this._isoKey = key;
        const A = L.art;
        const paint = A && A.kit ? A : A && ART.list && ART.list[A.img] ? { ...A, url: ART.url(A.img) } : null;
        R.setLoc(S.loc, L, L.hot.map((H) => {
          const npc = H.talk === 'final' ? this.C.finalNpc || 'mark' : H.talk, p = npc ? this.C.people[npc] : null;
          return { id: H.id, ...R.map(H.x, H.y), kind: H.go ? 'go' : H.talk ? 'talk' : H.r, npc, color: p && p.c, name: p && p.n };
        }), paint);
        if (newLoc || paint) R.spawn();
        this.rotUI(!!(A && A.kit));
        // при входе все подписи видны 3,5 с, дальше — только рядом или при наведении
        if (newLoc) { const hb = this.q('.nr-hots'); hb.classList.add('peek'); clearTimeout(this._peek); this._peek = setTimeout(() => hb.classList.remove('peek'), 3500);  if (!Store.get('nrPingTip', 0)) { Store.set('nrPingTip', 1); setTimeout(() => this.toast(this.ctx.me.touch ? 'Совет: зажми палец на сцене — напарник увидит метку «смотри сюда»' : 'Совет: правый клик по сцене — напарник увидит метку «смотри сюда»'), 5000); } }
      }
      const box = this.q('.nr-hots');
      L.hot.forEach((H) => R.setVis(H.id, this.has(H.need)));
      box.innerHTML = L.hot.filter((H) => this.has(H.need)).map((H) => {
        const cls = H.go ? 'go' : H.talk ? 'talk' : H.r;
        const done = !H.go && !H.talk && (H.r === '*' ? S.I[`${S.loc}.${H.id}.${this.role}`] : S.I[`${S.loc}.${H.id}.${H.r}`]);
        R.setDone(H.id, !!done);
        const mine = H.r === '*' || H.r === this.role;
        return `<button class="nr-hot ${cls}${done ? ' done' : ''}${mine ? '' : ' theirs'}" data-id="${H.id}"><i></i><span>${esc(H.t)}</span></button>`;
      }).join('');
      box.querySelectorAll('.nr-hot').forEach((bt) => (bt.onclick = () => {
        const H = L.hot.find((x) => x.id === bt.dataset.id);
        if (!H.go && !H.talk && H.r !== '*' && H.r !== this.role) { NSFX.play('fail'); this.toast(`Это может осмотреть только ${ROLE[H.r].n} — ${this.nm(H.r)}. Попроси!`); return; }
        NSFX.play('click'); const RH = R.hots[H.id], loc = S.loc;
        // телефон: подпись видна только у нажатой метки
        box.querySelectorAll('.nr-hot.tap').forEach((x) => x.classList.remove('tap')); bt.classList.add('tap'); clearTimeout(this._tapT); this._tapT = setTimeout(() => bt.classList.remove('tap'), 2600);
        this.myWalk(RH.stand[0], RH.stand[1], () => {
          R.faceTo(this.role, RH.look[0], RH.look[1]);
          if (this.S.ph === 'scene' && this.S.loc === loc && !this.S.dlg) this.ask('hot', { id: H.id });
        });
      }));
      this.hotEls = [...box.querySelectorAll('.nr-hot')].map((b) => ({ b, id: b.dataset.id }));
      this.layoutFrame();
    }
    // кнопки поворота комнаты (только в комнате из модулей) + клавиши Q / E
    rotUI(on) {
      let rb = this.q('.nr-rot');
      if (!on) { if (rb) rb.remove(); return; }
      if (rb) return;
      rb = h('<div class="nr-rot"><button data-d="-1" aria-label="Повернуть влево">‹</button><span>поворот</span><button data-d="1" aria-label="Повернуть вправо">›</button></div>');
      this.el.appendChild(rb);
      rb.addEventListener('pointerdown', (e) => e.stopPropagation());
      rb.querySelectorAll('button').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); if (this.room) this.room.rotBy(+b.dataset.d); }));
      if (!this._rotKey) { this._rotKey = (e) => { if (!this.room || !this.room.kit || !this.isoOn() || /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return; const k = e.key.toLowerCase(); if (k === 'q' || k === 'й') this.room.rotBy(-1); if (k === 'e' || k === 'у') this.room.rotBy(1); }; addEventListener('keydown', this._rotKey); }
    }
    myWalk(x, z, cb) {
      if (this.room.panReset) this.room.panReset(); // пошли — камера снова за героем
      const R = this.room, to = R.walkTo(this.role, x, z, cb), p = R.P[this.role].pos;
      if (!to) { if (cb) cb(); return; } // туда не пройти (мебель, край) — действуем с места
      const [tx, tz] = to;
      this.ctx.send({ a: 'pos', r: this.role, loc: this.S.loc, x: p.x, z: p.y, tx, tz }); this._hb = 0;
    }
    onPos(d) {
      const R = this.room; if (!R || !this.S || d.loc !== this.S.loc || d.r === this.role) return;
      const p = R.P[d.r], far = Math.hypot(p.pos.x - d.x, p.pos.y - d.z);
      if (far > 1.6) R.place(d.r, d.x, d.z);
      if (d.tx != null) R.walkTo(d.r, d.tx, d.tz); else if (!p.tgt && far > 0.3) R.walkTo(d.r, d.x, d.z);
    }
    // ---------- Метка «смотри сюда»: долгое нажатие (телефон) или правый клик (ПК) ----------
    sendPing(cx, cy) {
      const R = this.room; if (!R || !R.pt) return; const pt = R.pt;
      const d = { a: 'ping', r: this.role, loc: this.S.loc, ix: (cx - pt.ox) / pt.s, iy: (cy - pt.oy) / pt.s };
      this.ctx.send(d); this.showPing(d);
    }
    showPing(d) {
      if (!this.S || d.loc !== this.S.loc || !this.isoOn()) return;
      const me = d.r === this.role, el = h(`<div class="nr-ping ${d.r}" style="--c:${ROLE[d.r].c}"><i></i><i></i><b>${me ? 'Метка для напарника' : esc(this.nm(d.r)) + ': смотри сюда'}</b></div>`);
      this.el.appendChild(el); (this.pings = this.pings || []).push({ el, ix: d.ix, iy: d.iy, t: 0 });
      NSFX.bell(me ? 1318.5 : 987.8, 1.4, { vol: 0.05, ratio: 2.76 }); if (!me) { NSFX.bell(1318.5, 1.6, { vol: 0.04, when: 0.12, ratio: 2.76 }); if (navigator.vibrate) navigator.vibrate([30, 60, 30]); }
    }
    pingFrame(dt) {
      if (!this.pings || !this.pings.length) return; const pt = this.room && this.room.pt;
      this.pings = this.pings.filter((p) => { p.t += dt; if (p.t > 4.5 || !pt || !this.isoOn()) { p.el.remove(); return false; }
        const x = p.ix * pt.s + pt.ox, b = p.b || (p.b = p.el.querySelector('b')), w = b.offsetWidth / 2 + 8; p.el.style.left = `${x}px`; b.style.transform = `translateX(calc(-50% + ${Math.max(w, Math.min(innerWidth - w, x)) - x}px))`; p.el.style.top = `${p.iy * pt.s + pt.oy}px`; if (p.t > 3.8) p.el.classList.add('out'); return true; });
    }
    tapFx(x, y) { const t = h('<div class="nr-tap"></div>'); t.style.left = `${x}px`; t.style.top = `${y}px`; this.el.appendChild(t); setTimeout(() => t.remove(), 600); }
    drawIso(dt, t) {
      const R = this.room, S = this.S; let focus = null, side = null;
      if (S.dlg) {
        const H = this.C.locs[S.loc].hot.find((x) => x.talk === S.dlg.npc), RH = H && R.hots[H.id];
        if (RH) { focus = RH.look; ['det', 'emp'].forEach((r) => { if (!R.P[r].tgt) R.faceTo(r, focus[0], focus[1]); }); }
        side = R.port ? [0, -0.26] : [0.21, 0];
      } else if (R.port) side = [0, 0.1]; // на телефоне сцена чуть ниже: сверху шапка
      R.update(dt, t, this.role, focus, side); R.render(); this.pingFrame(dt);
      if (this.hotEls) {
        const W = innerWidth, top = R.port ? 150 : 100, touch = this.ctx.me.touch;
        const put = [];
        for (const o of this.hotEls) {
          // персонаж: невидимая область во весь рост — нажал на фигуру = разговор
          if (o.b.classList.contains('talk')) { const B = R.talkBox(o.id); if (!B) continue; const st = o.b.style; st.transform = ''; st.left = `${Math.round(B.x)}px`; st.top = `${Math.round(B.top)}px`; st.width = `${Math.round(B.w)}px`; st.height = `${Math.round(B.h)}px`; continue; }
          const [x0, y0] = R.hotXY(o.id); if (!o.w) { o.w = o.b.offsetWidth / 2 + 6; o.hh = o.b.offsetHeight + 2; } // метка не уходит за край экрана
          // телефон: метка стоит ровно в своей точке сцены — без раздвигания и подсветки, целые пиксели (не дрожит при зуме)
          if (touch) { const hide = x0 < -30 || x0 > W + 30 || y0 < -30 || y0 > innerHeight + 30; if (o.hid !== hide) { o.hid = hide; o.b.style.visibility = hide ? 'hidden' : ''; } if (!hide) o.b.style.transform = `translate3d(${Math.round(x0)}px,${Math.round(y0)}px,0) translate(-50%,${o.b.classList.contains('talk') ? -50 : -100}%)`; continue; }
          const off = x0 < -10 || x0 > W + 10 || y0 > innerHeight + 10 || y0 < 40; o.b.style.visibility = off ? 'hidden' : ''; if (off) continue; // точка за краем экрана
          const RH = R.hots[o.id], me = R.P[this.role] && R.P[this.role].pos;
          if (RH && me && RH.stand) o.b.classList.toggle('near', Math.hypot(RH.stand[0] - me.x, RH.stand[1] - me.y) < 2.4);
          const x = Math.max(o.w, Math.min(W - o.w, x0)); let y = Math.max(top, y0);
          // метки не налезают друг на друга: сдвигаем вверх
          for (let k = 0; k < 4; k++) { const hit = put.find((q) => Math.abs(q.x - x) < q.w + o.w - 8 && Math.abs(q.y - y) < o.hh); if (!hit) break; y = hit.y - o.hh; }
          // упёрлись в шапку с кнопками — тогда раздвигаем вниз
          if (y < top) { y = Math.max(top, y0); for (let k = 0; k < 6; k++) { const hit = put.find((q) => Math.abs(q.x - x) < q.w + o.w - 8 && Math.abs(q.y - y) < o.hh); if (!hit) break; y = hit.y + o.hh; } }
          put.push({ x, y, w: o.w });
          o.b.style.left = `${x}px`; o.b.style.top = `${y}px`;
        }
      }
      // раз в 2 секунды — где я стою (на случай потерянного сообщения)
      this._hb = (this._hb || 0) + dt;
      if (this._hb > 2) { this._hb = 0; const p = R.P[this.role]; if (!p.tgt) this.ctx.send({ a: 'pos', r: this.role, loc: S.loc, x: p.pos.x, z: p.pos.y }); }
    }
    renderScene(big) {
      if (this.room && this.ready3) return this.renderIso(this.C.locs[this.S.loc]);
      const S = this.S, L = this.C.locs[S.loc], img = this.q('.nr-bg'), url = ART.url(L.bg);
      if (img.dataset.k !== L.bg + (this.artReady ? 1 : 0)) { img.dataset.k = L.bg + (this.artReady ? 1 : 0); img.classList.remove('in'); img.onload = () => img.classList.add('in'); img.src = url; }
      const box = this.q('.nr-hots');
      box.innerHTML = L.hot.filter((H) => this.has(H.need)).map((H) => {
        const cls = H.go ? 'go' : H.talk ? 'talk' : H.r;
        const done = !H.go && !H.talk && (H.r === '*' ? S.I[`${S.loc}.${H.id}.${this.role}`] : S.I[`${S.loc}.${H.id}.${H.r}`]);
        const mine = H.r === '*' || H.r === this.role;
        const p = H.talk ? this.C.people[H.talk === 'final' ? this.C.finalNpc || 'mark' : H.talk] : null;
        return `<button class="nr-hot ${cls}${done ? ' done' : ''}${mine ? '' : ' theirs'}" data-id="${H.id}" style="left:${H.x}%;top:${H.y}%">
          ${p ? `<img src="${ART.url(p.p)}" alt="">` : '<i></i>'}<span>${esc(H.t)}</span></button>`;
      }).join('');
      box.querySelectorAll('.nr-hot').forEach((bt) => (bt.onclick = () => {
        const H = L.hot.find((x) => x.id === bt.dataset.id);
        if (!H.go && !H.talk && H.r !== '*' && H.r !== this.role) { NSFX.play('fail'); this.toast(`Это может осмотреть только ${ROLE[H.r].n} — ${this.nm(H.r)}. Попроси!`); return; }
        NSFX.play('click'); this.ask('hot', { id: H.id });
      }));
      this.layoutFrame();
    }
    layoutFrame() {
      // сцена 16:9 «cover»: точки привязаны к картинке, а не к экрану
      const f = this.q('.nr-frame'), W = innerWidth, H = innerHeight;
      if (this.room && this.ready3) { f.style.cssText = 'left:0;top:0;width:100%;height:100%'; return; }
      let w = W, hh = (W * 9) / 16; if (hh < H) { hh = H; w = (H * 16) / 9; }
      const fl = (W - w) / 2, ft = (H - hh) / 2;
      f.style.width = `${w}px`; f.style.height = `${hh}px`; f.style.left = `${fl}px`; f.style.top = `${ft}px`;
      // на узком экране края картинки обрезаны — точки не должны уходить за экран
      const L = this.C.locs[this.S.loc], my = 64;
      this.q('.nr-hots').querySelectorAll('.nr-hot').forEach((b) => {
        const H0 = L.hot.find((x) => x.id === b.dataset.id); if (!H0) return;
        const half = Math.max(30, b.offsetWidth / 2 + 8), x = Math.max(half, Math.min(W - half, fl + (H0.x / 100) * w)) - fl, y = Math.max(my, Math.min(H - 50, ft + (H0.y / 100) * hh)) - ft;
        b.style.left = `${x}px`; b.style.top = `${y}px`;
      });
    }
    showNote(loc, id) { this.note = { loc, id }; this.renderNote(); }
    renderNote() {
      const box = this.q('.nr-note'); if (!this.note) { box.classList.remove('on'); box.innerHTML = ''; return; }
      const S = this.S, H = this.C.locs[this.note.loc].hot.find((x) => x.id === this.note.id); if (!H) return;
      const txt = H.txt && typeof H.txt === 'object' ? H.txt[this.role] : H.txt;
      const codeUI = H.code && S.C[H.code.need] && !S.F[H.code.set];
      const c = H.clue && this.C.clues[H.clue];
      box.innerHTML = `<div class="nr-card ${this.role}"><div class="nr-k">${ROLE[this.role].verb} · ${esc(H.t)}</div>
        <p>${esc(this.fill(txt || ''))}</p>
        ${S.F[H.code && H.code.set] ? `<p class="nr-ok">${esc(H.code.ok)}</p>` : ''}
        ${c ? `<div class="nr-got">${this.clueIc(H.clue)}В доску улик: <b>${esc(c.t)}</b></div>` : ''}
        ${codeUI ? `<div class="nr-code"><button class="nr-btn" id="nrCode">Крутить барабаны замка</button></div>` : ''}
        <button class="nr-btn ghost" id="nrNoteX">Понятно</button></div>`;
      box.classList.add('on');
      $('#nrNoteX', box).onclick = () => { NSFX.play('click'); this.note = null; this.renderNote(); };
      if (codeUI) $('#nrCode', box).onclick = () => { NSFX.play('click'); this.note = null; this.renderNote(); this.ask('pzgo', { id: H.id }); };
    }
    showText(title, text, holo) {
      const box = this.q('.nr-note');
      box.innerHTML = `<div class="nr-card${holo ? ' holo' : ''}"><div class="nr-k">${esc(title)}</div><p>${esc(this.fill(text))}</p><button class="nr-btn ghost" id="nrNoteX">Понятно</button></div>`;
      box.classList.add('on'); this.note = null;
      $('#nrNoteX', box).onclick = () => { NSFX.play('click'); box.classList.remove('on'); box.innerHTML = ''; };
    }

    // ---------- Диалог ----------
    renderDlg() {
      const S = this.S, Dl = S.dlg, box = this.q('.nr-dlg');
      if (!Dl || S.ph !== 'scene') { this._dlgKey = null; return; }
      const P = this.C.people[Dl.npc === 'final' ? this.C.finalNpc || 'mark' : Dl.npc], log = this.q('.nr-log');
      if (this._dlgKey !== Dl.k) {
        this._dlgKey = Dl.k; this.logN = 0; log.innerHTML = ''; this.skipType(); box.classList.remove('min');
        const gb = $('.nr-grab', box); if (!gb.onclick) gb.onclick = () => { NSFX.play('click'); box.classList.toggle('min'); };
        $('.nr-dp img', box).src = ART.url(P.p); const bp = this.q('.nr-bigp'); bp.classList.remove('in'); bp.onload = () => bp.classList.add('in'); bp.src = ART.url(P.p); $('.nr-dp b', box).textContent = P.n; $('.nr-dp span', box).textContent = P.sub || '';
        box.style.setProperty('--npc', P.c);
      }
      const fresh = this.logN > 0 || Dl.log.length <= 3;
      for (; this.logN < Dl.log.length; this.logN++) {
        const e = Dl.log[this.logN]; log.appendChild(this.logLine(e, fresh, this.logN, Dl.log));
        if (fresh && this.room && (e.s === 'det' || e.s === 'emp')) this.room.talk(e.s, 2.6);
        const vk = `${Dl.k}:${this.logN}`; // каждая строка разговора звучит один раз, даже если окно перерисовали
        if (fresh && e.n && e.t && !(this._voSaid = this._voSaid || new Set()).has(vk)) { this._voSaid.add(vk); this._dlgVo = `d_${Dl.npc}_${e.n}`; }
      }
      if (this._dlgVo) { this.voice(this._dlgVo); this._dlgVo = null; }
      const tn = this.trustNpc(), tv = this.trust(tn), tb = $('.nr-tr', box);
      tb.style.setProperty('--tv', tv + '%'); tb.style.setProperty('--tc', tv < 25 ? '#ff6b6b' : tv < 45 ? '#ffb35e' : tv < 65 ? '#d8d2e6' : '#7dffb5');
      $('small', tb).textContent = `Доверие: ${tv < 25 ? 'враждебен' : tv < 45 ? 'насторожен' : tv < 65 ? 'нейтрален' : tv < 85 ? 'доверяет' : 'откровенен'}`;
      this.renderChk(); this.renderOpts(); this.dlgDown(true);
    }
    // лента диалога прокручивается вниз, пока игрок сам не листнул вверх
    dlgDown(force) {
      const sc = this.q('.nr-scroll'); if (!sc) return;
      // низкий экран (телефон лёжа): новая реплика собеседника — вверху, варианты ответа — под ней
      if (force && innerHeight < 520) {
        const ls = [...sc.querySelectorAll('.nr-log > .nr-l:not(.me):not(.trl):not(.ck):not(.vo)')], last = ls[ls.length - 1];
        if (last) { sc.scrollTop += last.getBoundingClientRect().top - sc.getBoundingClientRect().top - 6; return; }
      }
      if (!force && innerHeight < 520) return; // пока печатается — не уводим реплику вниз
      if (force || sc.scrollHeight - sc.scrollTop - sc.clientHeight < 140) sc.scrollTop = sc.scrollHeight;
    }
    sx(r, m, f) { return r === 'emp' ? f : m; } // Хейм — он, Марина — она
    logLine(e, anim, i, all) {
      const P = this.C.people;
      if (e.s === 'v') {
        // подсказка про мысль напарника — один раз за разговор, без повторов
        if (e.r !== this.role && all && all.slice(0, i).some((x) => x.s === 'v' && x.r === e.r)) return h('<div class="nr-l vo other" hidden></div>');
        if (e.r !== this.role) return h(`<div class="nr-l vo other"><i>${this.nm(e.r)}: внутренний голос что-то шепнул — спроси!</i></div>`);
        const E = e.e && EMO[e.e];
        const d = h(`<div class="nr-l vo${E ? ' emo' : ''}" style="--sk:${SKC[e.sk] || '#fff'}${E ? `;--ec:${E[1]}` : ''}">${E ? `<figure class="nr-emo">${ART.has('emo_' + e.e) ? `<img src="${ART.url('emo_' + e.e)}" alt="">` : '<i></i>'}<figcaption>${E[0]}</figcaption></figure>` : ''}<div><b>${esc(e.sk)}</b> — <span></span></div></div>`);
        this.type($('span', d), this.fill(e.t), anim); if (E && anim) setTimeout(() => emoSnd(e.e), 150); return d;
      }
      if (e.s === 'tr') { const p = P[e.n] || {}; return h(`<div class="nr-l trl ${e.d > 0 ? 'up' : 'dn'}"><i>${e.d > 0 ? '+' : '−'}${Math.abs(e.d)}</i> ${esc(p.n || '')} ${e.d > 0 ? 'доверяет вам больше' : 'доверяет вам меньше'}</div>`); }
      if (e.s === 'chk') return h(`<div class="nr-l ck ${e.ok ? 'ok' : 'no'}"><b style="color:${SKC[e.sk] || '#fff'}">${esc(e.sk)}</b> <em>[${DIFF(e.dc)}: ${e.ok ? 'Успех' : 'Провал'}]</em> <small>${e.tot} против ${e.dc}</small></div>`);
      if (e.s === 'det' || e.s === 'emp') return h(`<div class="nr-l me"><b style="color:${ROLE[e.s].c}">${this.nm(e.s).toUpperCase()}</b> — ${esc(this.fill(e.t))}</div>`);
      const p = P[e.s] || P.n;
      const d = h(`<div class="nr-l"><b style="color:${p.c}">${esc(p.n).toUpperCase()}</b>${p.n ? ' — ' : ''}<span></span></div>`);
      this.type($('span', d), this.fill(e.t), anim);
      if (e.te && this.role === 'emp') { const q = h(`<div class="nr-true"><small>ЧТО ОН ЧУВСТВУЕТ НА САМОМ ДЕЛЕ</small><span></span></div>`); this.type($('span', q), `«${this.fill(e.te)}»`, anim); d.appendChild(q); }
      if (e.sc && SCAN[e.sc]) d.appendChild(this.scanBox(e.s, e.sc, anim));
      return d;
    }
    // сканер детектива: видит только детектив; эмпату — намёк спросить напарника
    scanBox(npc, k, anim) {
      if (this.role !== 'det') return h(`<div class="nr-scan other">${esc(this.nm('det'))}: сканер что-то зафиксировал — спроси.</div>`);
      const [bpm, st, a, b] = npc === 'tulip' && SCAN_BOT[k] ? SCAN_BOT[k] : SCAN[k];
      const dur = bpm ? (60 / bpm) * 2 : 3, col = st > 75 ? '#ff6b6b' : st > 45 ? '#ffb35e' : '#5ee7ff';
      if (anim) setTimeout(() => { if (bpm) for (let i = 0; i < 3; i++) NSFX.tone(1760, 0.05, { type: 'square', vol: 0.035, when: i * (60 / bpm) }); else NSFX.tone(220, 0.3, { type: 'sawtooth', vol: 0.03 }); }, 300);
      return h(`<div class="nr-scan" style="--sc:${col};--dur:${dur}s"><svg viewBox="0 0 120 28" preserveAspectRatio="none"><polyline points="0,16 18,16 24,16 28,6 32,24 36,12 40,16 58,16 64,16 68,6 72,24 76,12 80,16 98,16 104,16 108,6 112,24 116,12 120,16"/></svg>
        <div class="sx"><b>${bpm ? `ПУЛЬС ${bpm}` : 'ПУЛЬС —'}</b><span>стресс ${st}%</span><i><u style="width:${st}%"></u></i></div><em>${esc(a)} · ${esc(b)}</em></div>`);
    }
    type(span, text, anim) {
      if (!anim) { span.textContent = text; return; }
      this.typing = this.typing || [];
      this.typing.push({ span, text, i: 0 });
      this.q('.nr-opts').classList.add('wait');
    }
    skipType() { (this.typing || []).forEach((t) => (t.span.textContent = t.text)); this.typing = []; const o = this.q('.nr-opts'); if (o) o.classList.remove('wait'); }
    renderChk() {
      const S = this.S, K = S.chk, box = this.q('.nr-chk');
      if (!K) { box.innerHTML = ''; box.className = 'nr-chk'; this._chkId = null; return; }
      const mine = K.r === this.role, sk = ROLE[K.r].sk[K.sk] || 0, pc = chance(K.dc - sk - K.sup);
      const key = `${K.id}:${K.sup}:${!!K.res}`; if (this._chkKey === key) return; this._chkKey = key;
      box.className = 'nr-chk on';
      box.innerHTML = `<div class="nr-ckh"><b style="color:${SKC[K.sk]}">${esc(K.sk)}</b> · ${DIFF(K.dc)} (${K.dc}) · навык +${sk}${K.sup ? ' · поддержка +2' : ''} · шанс <b>${pc}%</b></div>
        <div class="nr-dice"><i class="die">?</i><i class="die">?</i><span class="nr-res"></span></div>
        <div class="nr-ckb">${K.res ? '' : mine ? `<button class="nr-btn" id="nrRoll">Бросить кубики</button>${K.sup ? `<span class="nr-sup">${this.nm(this.other)} поддерживает</span>` : `<span class="nr-sup dim">${this.nm(this.other)} может поддержать</span>`}`
          : `${K.sup ? '<span class="nr-sup">Ты поддерживаешь: +2</span>' : '<button class="nr-btn alt" id="nrSup">Поддержать +2</button>'}<span class="nr-sup dim">бросает ${this.nm(K.r)}</span>`}</div>`;
      if ($('#nrRoll', box)) $('#nrRoll', box).onclick = () => { NSFX.play('card'); this.ask('roll'); };
      if ($('#nrSup', box)) $('#nrSup', box).onclick = () => { NSFX.play('pop'); this.ask('sup'); };
      if (K.res) {
        const dice = box.querySelectorAll('.die'), res = $('.nr-res', box); let n = 0;
        const iv = setInterval(() => { n++; dice[0].textContent = 1 + Math.floor(Math.random() * 6); dice[1].textContent = 1 + Math.floor(Math.random() * 6); NSFX.play('tick');
          if (n > 9) { clearInterval(iv); dice[0].textContent = K.res.d1; dice[1].textContent = K.res.d2; res.innerHTML = `${K.res.d1}+${K.res.d2}+${K.res.sk}${K.sup ? '+2' : ''} = <b>${K.res.tot}</b> · ${K.res.ok ? '<em class="ok">УСПЕХ</em>' : '<em class="no">ПРОВАЛ</em>'}`; NSFX.play(K.res.ok ? 'win' : 'fail'); box.classList.add(K.res.ok ? 'ok' : 'no'); } }, 80);
      }
    }
    renderOpts() {
      const S = this.S, Dl = S.dlg, box = this.q('.nr-opts');
      if (S.chk) { box.innerHTML = ''; return; }
      const os = this.optsOf(Dl.npc, Dl.node);
      box.innerHTML = os.map((o, n) => {
        const mine = !o.r || o.r === this.role;
        const tag = o.ck ? `<em style="color:${SKC[o.ck[0]]}">[${esc(o.ck[0])} · ${DIFF(o.ck[1])}]</em> ` : '';
        const who = '';
        return `<button class="nr-opt${mine ? '' : ' theirs'}${o.end ? ' end' : ''}${o.ck ? ' ck' : ''}" data-i="${o.i}"${o.ck ? ` style="--sk:${SKC[o.ck[0]]}"` : ''}><span class="n">${n + 1}</span>${who}<span class="t">${tag}${esc(this.fill(o.t))}${mine ? '' : ` <small>только ${ROLE[o.r].n.toLowerCase()}</small>`}</span></button>`;
      }).join('');
      box.querySelectorAll('.nr-opt').forEach((b) => (b.onclick = () => {
        if (b.classList.contains('theirs')) { NSFX.play('fail'); this.toast(`Этот вариант выбирает ${this.nm(this.other)}`); return; }
        NSFX.play('click'); this.skipType(); this.ask('opt', { i: +b.dataset.i });
      }));
    }

    // ---------- Город (интерфейс) ----------
    renderMapUI() {
      const S = this.S, C = this.C; if (S.ph !== 'map') return;
      const L = C.locs[S.loc]; const cur = L.parent || S.loc;
      if (!this.sel || !C.locs[this.sel].open(S.F)) this.sel = cur;
      this.q('.nr-places').innerHTML = C.map.map((id) => {
        const P = C.locs[id], op = P.open(S.F);
        return `<button class="nr-place${op ? '' : ' locked'}${id === this.sel ? ' sel' : ''}" data-id="${id}" style="--c:${P.c}"><b>${op ? esc(P.n) : '???'}</b><span>${op ? (id === cur ? 'вы здесь' : esc(P.sub)) : 'ещё не известно'}</span></button>`;
      }).join('');
      this.q('.nr-places').querySelectorAll('.nr-place').forEach((b) => (b.onclick = () => { if (b.classList.contains('locked')) { NSFX.play('fail'); return; } NSFX.play('pop'); this.sel = b.dataset.id; this.renderMapUI(); }));
      this.renderCMap(cur);
      const P = C.locs[this.sel];
      this.q('.nr-mapsel').innerHTML = `<b style="color:${P.c}">${esc(P.n)}</b><span>${esc(P.sub)}</span><button class="nr-btn" id="nrGo">Ехать →</button>`;
      $('#nrGo', this.q('.nr-mapsel')).onclick = () => { NSFX.play('click'); this.ask('go', { loc: this.sel }); };
    }

    // нарисованная карта города: метки мест поверх картины, на узком экране листается пальцем
    renderCMap(cur) {
      const S = this.S, C = this.C, M = C.mapArt, on = !!(M && ART.has(M.img)); this.el.classList.toggle('cmap', on); if (!on) return;
      const box = this.q('.nr-cmap'), inn = $('.cm-in', box), img = $('img', inn);
      if (!img.src) img.src = ART.url(M.img);
      const fit = () => { const W = box.clientWidth, H = box.clientHeight, ar = M.w / M.h, w = Math.max(W, H * ar), h = w / ar; inn.style.width = `${w}px`; inn.style.height = `${h}px`; inn.style.top = `${Math.min(0, (H - h) / 2)}px`; };
      fit(); if (!this._cmapRs) { this._cmapRs = () => { if (this.S && this.S.ph === 'map') { fit(); this._cmapPl && this._cmapPl(); } }; addEventListener('resize', this._cmapRs); }
      $('.cm-pins', inn).innerHTML = C.map.map((id) => {
        const P = C.locs[id], op = P.open(S.F), [x, y] = M.pins[id];
        return `<button class="cm-pin${op ? '' : ' locked'}${id === this.sel ? ' sel' : ''}${id === cur ? ' here' : ''}" data-id="${id}" style="left:${(x / M.w) * 100}%;top:${(y / M.h) * 100}%;--c:${P.c}"><i></i><span><b>${op ? esc(P.n) : '???'}</b><small>${op ? (id === cur ? 'вы здесь' : esc(P.sub)) : 'ещё не известно'}</small></span></button>`;
      }).join('');
      // метки не залезают под заголовок и нижнюю панель (на горизонтальном телефоне карта обрезана сверху и снизу)
      const place = () => { const H = box.clientHeight, t = parseFloat(inn.style.top) || 0, h = inn.offsetHeight, lo = 86, hi = H - (H < 500 ? 150 : 190); inn.querySelectorAll('.cm-pin').forEach((b) => { const [, y] = M.pins[b.dataset.id], sy = t + (y / M.h) * h; b.style.top = `${Math.max(lo, Math.min(hi, sy)) - t}px`; }); };
      place(); this._cmapPl = place;
      inn.querySelectorAll('.cm-pin').forEach((b) => (b.onclick = () => { if (b.classList.contains('locked')) { NSFX.play('fail'); this.toast('Сюда пока нет зацепок.'); return; } NSFX.play('pop'); if (this.sel === b.dataset.id && b.dataset.id !== cur) { this.ask('go', { loc: this.sel }); return; } this.sel = b.dataset.id; this.renderMapUI(); }));
      // на телефоне — прокрутить к выбранному месту
      const k = this.sel + ':' + box.clientWidth; if (this._cmapK !== k) { this._cmapK = k; const [x] = M.pins[this.sel]; box.scrollLeft = (x / M.w) * inn.offsetWidth - box.clientWidth / 2; }
    }

    // ---------- Оверлеи: меню, вступление, финал ----------
    renderOv() {
      const S = this.S, C = this.C, box = this.q('.nr-ov');
      const key = `${S.cs}:${S.ph}:${S.intro}:${S.lo || 0}:${S.it ? S.it.id + S.it.i : ''}:${S.ph === 'ending' ? JSON.stringify(S.end) : ''}:${this.artReady}`;
      if (this._ovKey === key) return; this._ovKey = key;
      if (S.ph === 'menu') {
        const sv = Store.get(saveKey(S.cs), null), can = sv && sv.ph && sv.ph !== 'end' && sv.ph !== 'menu';
        box.innerHTML = `<div class="nr-cover"><img src="${ART.url(C.cover)}" alt=""><div class="nr-ttl"><small>КИБЕР-НУАР ДЛЯ ДВОИХ</small>${ART.has('logo') ? `<img class="nr-logo" src="${ART.url('logo')}" alt="Неоновый дождь">` : '<h1>НЕОНОВЫЙ ДОЖДЬ</h1>'}<h2>Дело №${C.num}. ${esc(C.title)}</h2>
          <p>Ты — <b style="color:${ROLE[this.role].c}">${ROLE[this.role].n}</b>. ${this.nm(this.other)} — ${ROLE[this.other].n.toLowerCase()}.</p>
          <div class="nr-row"><button class="nr-btn big" id="nrStart">${can ? 'Начать заново' : 'Открыть дело'}</button>${can ? '<button class="nr-btn big alt" id="nrCont">Продолжить</button>' : ''}</div>
          ${this.caseNav()}
          <p class="dim nr-credit">Музыка: Kevin MacLeod (incompetech.com), CC BY 4.0 · версия ${CONFIG.version}</p>
          <p class="dim">Лучше в наушниках и с голосовой связью. Часть правды всегда у второго.</p></div></div>`;
        $('#nrStart', box).onclick = () => { NSFX.play('thunder'); this.ask('start'); };
        if ($('#nrCont', box)) $('#nrCont', box).onclick = () => { NSFX.play('click'); this.ask('cont'); };
        box.querySelectorAll('[data-cs]').forEach((b) => (b.onclick = () => { NSFX.play('click'); this.ask('case', { cs: b.dataset.cs }); }));
        box.querySelectorAll('[data-lore]').forEach((b) => (b.onclick = () => { NSFX.play('click'); this.ask('lore'); }));
      } else if (S.ph === 'lore') {
        const L = NOIR.lore.slides, i = Math.min(S.lo || 0, L.length - 1), sl = L[i], last = i === L.length - 1, img = ART.has(sl.img) ? sl.img : sl.fb;
        box.innerHTML = `<div class="nr-slide nr-lore"><img src="${ART.url(img)}" alt="" style="--p:${sl.pos != null ? sl.pos : 50}%"><div class="nr-cap">${sl.part ? `<div class="nr-chap"><small>${esc(sl.part[0])}</small><b>${esc(sl.part[1])}</b></div>` : ''}<p></p>
          <div class="nr-row lore-f"><button class="nr-btn" id="nrNext">${last ? (S.loNext === 'intro' ? 'К делу' : 'В меню') : 'Дальше'}</button><button class="nr-btn ghost" id="nrSkip">Пропустить</button><span class="lore-n">${i + 1} / ${L.length}</span></div></div></div>`;
        const p = $('p', box), full = this.fill(sl.text); let k = 0;
        clearInterval(this._iv); this._iv = setInterval(() => { k += 2; p.textContent = full.slice(0, k); if (k >= full.length) clearInterval(this._iv); }, 24);
        $('.nr-slide', box).onclick = (e) => { if (e.target.tagName !== 'BUTTON') { clearInterval(this._iv); p.textContent = full; } };
        $('#nrNext', box).onclick = () => { NSFX.play('click'); this.ask('loreN', { i }); };
        $('#nrSkip', box).onclick = () => { NSFX.play('click'); this.ask('loreX'); };
        if (last) Store.set('nrLoreSeen', 1);
        this.voice(`lore_${i}`);
        const nx = L[i + 1]; if (nx) new Image().src = ART.url(ART.has(nx.img) ? nx.img : nx.fb); // следующий слайд — заранее, без мигания
      } else if (S.ph === 'intro') {
        const [img, text] = C.intro[S.intro];
        box.innerHTML = `<div class="nr-slide"><img src="${ART.url(img)}" alt=""><div class="nr-cap"><p></p><button class="nr-btn" id="nrNext">${S.intro === C.intro.length - 1 ? esc(C.introGo || 'Войти в квартиру') : 'Дальше'}</button></div></div>`;
        const p = $('p', box), full = this.fill(text); let i = 0;
        clearInterval(this._iv); this._iv = setInterval(() => { i += 2; p.textContent = full.slice(0, i); if (i >= full.length) clearInterval(this._iv); }, 28);
        $('.nr-slide', box).onclick = (e) => { if (e.target.id !== 'nrNext') { clearInterval(this._iv); p.textContent = full; } };
        $('#nrNext', box).onclick = () => { NSFX.play('click'); this.ask('intro', { i: S.intro }); };
        this.voice(`intro${S.intro}`);
      } else if (S.ph === 'inter' && S.it) {
        const I = C.inter[S.it.id], [img, text] = I.slides[S.it.i], last = S.it.i === I.slides.length - 1;
        box.innerHTML = `<div class="nr-slide"><img src="${ART.url(img)}" alt=""><div class="nr-cap">${S.it.i === 0 ? `<div class="nr-chap"><small>${esc(I.n)}</small><b>${esc(I.t)}</b></div>` : ''}<p></p><button class="nr-btn" id="nrNext">${last ? esc(I.go || 'Продолжить') : 'Дальше'}</button></div></div>`;
        const p = $('p', box), full = this.fill(text); let i = 0;
        clearInterval(this._iv); this._iv = setInterval(() => { i += 2; p.textContent = full.slice(0, i); if (i >= full.length) clearInterval(this._iv); }, 28);
        $('.nr-slide', box).onclick = (e) => { if (e.target.id !== 'nrNext') { clearInterval(this._iv); p.textContent = full; } };
        $('#nrNext', box).onclick = () => { NSFX.play('click'); this.ask('inter', { i: S.it.i }); };
        this.voice(`${S.it.id}_${S.it.i}`);
      } else if (S.ph === 'ending') {
        // тайный выбор: свой вариант видно, чужой — только факт, что выбор сделан
        const E = C.ending, mine = S.end.v[this.role], theirs = S.end.v[this.other], both = mine && theirs;
        const pick = (id) => E.opts.find((o) => o.id === id) || {};
        box.innerHTML = `<div class="nr-slide"><img src="${ART.url(E.bg)}" alt=""><div class="nr-cap wide"><div class="nr-k">ТАЙНЫЙ ВЫБОР</div><p>${esc(E.q)}</p>
          ${S.F[E.gate || 'boxOpen'] ? (both
            ? `<div class="nr-reveal"><div><small>${this.nm('det')}</small><b>${esc(pick(S.end.v.det).t)}</b></div><div><small>${this.nm('emp')}</small><b>${esc(pick(S.end.v.emp).t)}</b></div></div><p class="dim">${S.end.split ? esc(E.split || '') : 'Вы выбрали одно и то же.'}</p>`
            : `<div class="nr-votes">${E.opts.map((o) => `<button class="nr-vote${mine === o.id ? ' mine' : ''}" data-v="${o.id}"${mine ? ' disabled' : ''}><b>${esc(o.t)}</b><span>${esc(o.d)}</span><small>${mine === o.id ? 'твой выбор' : ''}</small></button>`).join('')}</div>
              <p class="dim">${mine ? `Ждём: ${this.nm(this.other)} ещё решает…` : theirs ? `${this.nm(this.other)} уже ${this.sx(this.other, 'выбрал', 'выбрала')}. Что — узнаешь, когда решишь ${this.sx(this.role, 'сам', 'сама')}.` : 'Не показывайте друг другу экран. Выбор откроется, когда решите оба.'}</p>`)
          : `<p class="dim">${esc(E.noBox)}</p><button class="nr-btn" data-v="none">Дальше</button>`}</div></div>`;
        box.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { NSFX.play('pop'); this.ask('vote', { v: b.dataset.v }); }));
      } else if (S.ph === 'end') {
        const E = C.ending, nc = Object.keys(S.C).length, all = Object.keys(C.clues).length, ch = E.text[S.end.choice] ? S.end.choice : 'none';
        const dn = C.deductions.filter((D) => S.D[D.id] && S.D[D.id].done).length, pg = [1, 2, 3, 4, 5, 6].filter((i) => S.F[`pg${i}`]).length;
        const fr = Object.keys(C.people).filter((n) => C.people[n].tr0 != null && n !== (C.finalNpc || 'mark')).filter((n) => this.trust(n) > 64).map((n) => C.people[n].n.split(' ')[0]);
        box.innerHTML = `<div class="nr-slide"><img src="${ART.url(E.bg)}" alt=""><div class="nr-cap wide nr-final"><div class="nr-k">${esc(C.endK || `ДЕЛО №${C.num} ЗАКРЫТО`)}</div>
          <div class="nr-duo">${this.nm('det')} <i>&amp;</i> ${this.nm('emp')}</div>
          ${S.end.split ? `<p class="dim">${esc(E.split)}</p>` : ''}<p>${esc(E.text[ch])}</p>${S.F.gaveDream && E.gift ? `<p class="nr-gift">${esc(E.gift)}</p>` : ''}
          <div class="nr-stats"><span>Улик<b>${nc}/${all}</b></span><span>Выводов<b>${dn}/${C.deductions.length}</b></span><span>Проверок<b>${S.st.ok}/${S.st.rolls}</b></span>${C.diary !== false ? `<span>Дневник Лины<b>${pg}/6</b></span>` : ''}</div>
          ${fr.length ? `<p class="dim">Вам доверились: ${esc(fr.join(', '))}</p>` : ''}
          <div class="nr-notes"></div>
          <p class="dim">${esc(this.fill(E.after))}</p><div class="nr-row"><button class="nr-btn alt" id="nrCard">Открытка на память</button>${C.next && NOIR.cases[C.next] ? `<button class="nr-btn" data-cs="${C.next}">${esc(NOIR.cases[C.next].navK)}: ${esc(NOIR.cases[C.next].navT)} →</button>` : ''}<button class="nr-btn${C.next ? ' ghost' : ''}" id="nrAgain">Сыграть заново</button><button class="nr-btn ghost" id="nrHub">В хаб</button></div></div></div>`;
        NSFX.play('win'); this.voice(`end_${ch}`);
        $('#nrAgain', box).onclick = () => this.ask('menu');
        box.querySelectorAll('[data-cs]').forEach((b) => (b.onclick = () => { NSFX.play('thunder'); this.ask('case', { cs: b.dataset.cs }); }));
        $('#nrCard', box).onclick = () => { NSFX.play('card'); this.postcard(); };
        this._notesK = null;
        $('#nrHub', box).onclick = () => this.ctx.exit();
      } else box.innerHTML = '';
    }

    // выбор главы в меню: следующая открыта после финала предыдущей (но играть можно и раньше)
    caseNav() {
      const S = this.S, C = this.C, done = S.done || {}, list = Object.values(NOIR.cases).filter((c) => c.navT).sort((a, b) => a.ord - b.ord);
      if (list.length < 2) return '';
      const seen = Store.get('nrLoreSeen', 0);
      return `<div class="nr-chaps">${NOIR.lore ? `<button class="nr-chap-b lore" data-lore="1"><small>Пролог</small><b>${esc(NOIR.lore.title)}</b><span>${seen ? 'смотрели' : 'около 5 минут'}</span></button>` : ''}${list.map((c) => `<button class="nr-chap-b${c === C ? ' on' : ''}" data-cs="${c.id}"${c === C ? ' disabled' : ''}><small>${esc(c.navK)}</small><b>${esc(c.navT)}</b><span>${done[c.id] ? 'пройдено' : c.prev && !done[c.prev] ? 'лучше после предыдущей' : c === C ? 'выбрано' : 'открыто'}</span></button>`).join('')}</div>`;
    }

    // ---------- Финал: записки друг другу ----------
    renderNotes() {
      const S = this.S, box = this.q('.nr-ov .nr-notes'); if (!S || S.ph !== 'end' || !box) return;
      const N = S.notes || {}, mine = N[this.role], theirs = N[this.other], k = JSON.stringify(N);
      if (this._notesK === k) return; const first = this._notesK != null && theirs && !(JSON.parse(this._notesK)[this.other]); this._notesK = k;
      const other = this.nm(this.other);
      box.innerHTML = (theirs ? `<div class="nr-letter" style="--c:${ROLE[this.other].c}"><small>Записка · ${esc(other)}</small><p></p></div>` : '')
        + (mine ? `<p class="nr-sent">Записка передана — ${esc(other)} уже читает.</p>`
          : `<div class="nr-write"><small>Оставь записку ${this.other === 'emp' ? 'напарнице' : 'напарнику'}: ${esc(other)} увидит её на своём экране, и она попадёт на открытку.</small><textarea maxlength="400" rows="3" placeholder="Пара слов после дела…"></textarea><button class="nr-btn">Передать записку</button></div>`);
      if (theirs) { const p = $('.nr-letter p', box); if (first || !this._lettered) { this._lettered = 1; NSFX.play('chime'); let i = 0; clearInterval(this._lv); this._lv = setInterval(() => { i++; p.textContent = theirs.slice(0, i); if (i >= theirs.length) clearInterval(this._lv); }, 45); } else p.textContent = theirs; }
      const ta = $('.nr-write textarea', box);
      if (ta) { ta.value = this._draft || ''; ta.oninput = () => (this._draft = ta.value); $('.nr-write .nr-btn', box).onclick = () => { const t = ta.value.trim(); if (!t) { ta.focus(); return; } NSFX.play('pop'); this.ask('note', { txt: t }); }; }
    }

    // ---------- Открытка на память: картинка, которую можно сохранить ----------
    async postcard() {
      const S = this.S, C = this.C, E = C.ending, W = 1080, H = 1350;
      const ld = (k) => new Promise((ok) => { if (!ART.has(k)) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = ART.url(k); });
      const [bg, pd, pe] = await Promise.all([ld(E.bg), ld('p_det'), ld('p_emp')]);
      try { await document.fonts.load('700 60px Orbitron'); await document.fonts.load('600 30px "Exo 2"'); } catch (e) {}
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      g.fillStyle = '#07060f'; g.fillRect(0, 0, W, H);
      if (bg) { const s = Math.max(W / bg.width, H / bg.height); g.globalAlpha = 0.85; g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s); g.globalAlpha = 1; }
      let gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(5,4,12,0.75)'); gr.addColorStop(0.35, 'rgba(5,4,12,0.25)'); gr.addColorStop(0.62, 'rgba(5,4,12,0.7)'); gr.addColorStop(1, 'rgba(5,4,12,0.95)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // дождь
      g.strokeStyle = 'rgba(180,210,255,0.13)'; g.lineWidth = 2; for (let i = 0; i < 160; i++) { const x = Math.random() * W, y = Math.random() * H, l = 20 + Math.random() * 40; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.18, y + l); g.stroke(); }
      g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      const glow = (txt, x, y, font, col, blur) => { g.font = font; g.shadowColor = col; g.shadowBlur = blur; g.fillStyle = col; g.fillText(txt, x, y); g.shadowBlur = blur / 3; g.fillStyle = '#fff'; g.fillText(txt, x, y); g.shadowBlur = 0; };
      glow('НЕОНОВЫЙ ДОЖДЬ', W / 2, 120, '900 78px Orbitron, "Russo One", sans-serif', '#ff3fa8', 34);
      g.font = '600 30px Oxanium, "Exo 2", sans-serif'; g.fillStyle = '#5ee7ff'; g.shadowColor = '#5ee7ff'; g.shadowBlur = 14; g.fillText(`ДЕЛО №${C.num} ЗАКРЫТО`, W / 2, 176); g.shadowBlur = 0;
      // два полароида
      const pol = (im, cx, cy, rot, name, role, col) => {
        g.save(); g.translate(cx, cy); g.rotate(rot); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 40; g.shadowOffsetY = 16;
        g.fillStyle = '#f4efe6'; g.fillRect(-200, -250, 400, 500); g.shadowColor = 'transparent';
        g.fillStyle = '#111'; g.fillRect(-176, -226, 352, 392);
        if (im) { const s = Math.max(352 / im.width, 392 / im.height); g.save(); g.beginPath(); g.rect(-176, -226, 352, 392); g.clip(); g.drawImage(im, -im.width * s / 2, -226 + (392 - im.height * s) * 0.2, im.width * s, im.height * s); g.restore(); }
        g.fillStyle = col; g.fillRect(-176, 166, 352, 4);
        g.fillStyle = '#2a2230'; g.font = 'italic 700 40px Georgia, serif'; g.fillText(name, 0, 214); g.font = '600 20px Oxanium, sans-serif'; g.fillStyle = '#6b6175'; g.fillText(role, 0, 240);
        g.restore();
      };
      pol(pd, W / 2 - 205, 500, -0.07, this.nm('det'), 'ДЕТЕКТИВ', '#5ee7ff');
      pol(pe, W / 2 + 205, 520, 0.06, this.nm('emp'), 'НЕЙРОЭМПАТ', '#ff5ec8');
      glow('&', W / 2, 560, '700 96px Georgia, serif', '#ffd36b', 30);
      // финал и счёт
      const ch = (E.opts.find((o) => o.id === (S.end && S.end.choice)) || {}).t;
      let y = 840; g.fillStyle = '#efe8f6'; g.font = '600 34px "Exo 2", sans-serif';
      if (ch) { g.fillText(`Финал: ${ch}`, W / 2, y); y += 50; }
      const nc = Object.keys(S.C).length, all = Object.keys(C.clues).length, dn = C.deductions.filter((D) => S.D[D.id] && S.D[D.id].done).length;
      g.font = '600 26px Oxanium, sans-serif'; g.fillStyle = '#a9a3c0'; g.fillText(`улик ${nc}/${all}   ·   выводов ${dn}/${C.deductions.length}   ·   проверок ${S.st.ok}/${S.st.rolls}`, W / 2, y); y += 70;
      // записки
      const N = S.notes || {};
      for (const r of ['det', 'emp']) { if (!N[r]) continue;
        g.font = 'italic 32px Georgia, serif'; g.fillStyle = '#fff6ea'; g.shadowColor = ROLE[r].c; g.shadowBlur = 10;
        const lines = []; let line = ''; for (const w of ('«' + N[r] + '»').split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 200 && line) { lines.push(line); line = w; } else line = t; } lines.push(line);
        lines.slice(0, 3).forEach((l, i) => g.fillText(l + (i === 2 && lines.length > 3 ? '…' : ''), W / 2, y + i * 42)); g.shadowBlur = 0;
        y += Math.min(3, lines.length) * 42 + 4; g.font = '600 22px Oxanium, sans-serif'; g.fillStyle = ROLE[r].c; g.fillText('— ' + this.nm(r), W / 2, y); y += 56; }
      // подпись
      g.font = '600 24px Oxanium, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillText(`Нижний Петроград  ·  ${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}`, W / 2, H - 50);
      const url = cv.toDataURL('image/jpeg', 0.92), box = this.q('.nr-pcard');
      box.innerHTML = `<div class="nr-post"><img src="${url}" alt="Открытка"><p class="dim">${this.ctx.me.touch ? 'Зажми картинку, чтобы сохранить в фото' : 'Можно сохранить на компьютер'}</p><div class="nr-row"><button class="nr-btn" id="nrSave">Сохранить</button><button class="nr-btn ghost" id="nrPx">Закрыть</button></div></div>`;
      box.classList.add('on'); box.onclick = (e) => { if (e.target === box) { box.classList.remove('on'); box.innerHTML = ''; } };
      $('#nrPx', box).onclick = () => { box.classList.remove('on'); box.innerHTML = ''; };
      $('#nrSave', box).onclick = () => cv.toBlob(async (b) => {
        const name = `neon-rain-${C.num}.jpg`, file = new File([b], name, { type: 'image/jpeg' });
        try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Неоновый дождь' }); return; } } catch (e) { return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      }, 'image/jpeg', 0.92);
    }

    // ---------- Доска улик ----------
    // ================= Доска: нейроинтерфейс (улики, выводы, заметки) =================
    clueIc(id) { if (ART.has('c_' + id)) return `<img class="nr-cic it" src="${ART.url('c_' + id)}" alt="">`; const k = { obj: 'uk_iobj', voice: 'uk_ivoice', mem: 'uk_imem', doc: 'uk_idoc' }[this.clueKind(id)]; return ART.has(k) ? `<img class="nr-cic" src="${ART.url(k)}" alt="">` : ''; }
    clueKind(id) { const c = this.C.clues[id]; return (c && c.k) || CLUE_KIND[id] || 'obj'; }
    renderBoard() {
      const box = this.q('.nr-board'), S = this.S, C = this.C;
      if (!this.boardOpen) { box.classList.remove('on'); box.innerHTML = ''; return; }
      box.classList.add('on');
      const tab = this.tab || 'clues', flt = this.flt || 'all', role = this.role;
      const KD = { obj: ['Вещи', 'uk_tech', 'uk_iobj', '#5ee7ff'], voice: ['Голоса', 'uk_neuro', 'uk_ivoice', '#ff5ec8'], mem: ['Память', 'uk_mem', 'uk_imem', '#b48cff'], doc: ['Документы', 'uk_doc', 'uk_idoc', '#ffb35e'] };
      const img = (k) => (ART.has(k) ? `url('${new URL(ART.url(k), location.href).href}')` : 'none');
      const doneN = C.deductions.filter((D) => S.D[D.id] && S.D[D.id].done).length;
      const openN = C.deductions.filter((D) => this.has(D.need) && !(S.D[D.id] && S.D[D.id].done)).length;
      let body = '';
      if (tab === 'clues') {
        const ids = S.Co.filter((id) => flt === 'all' || this.clueKind(id) === flt);
        body = `<div class="bd-chips"><button data-f="all" class="${flt === 'all' ? 'on' : ''}">Все <i>${S.Co.length}</i></button>${Object.entries(KD).map(([k, d]) => { const n = S.Co.filter((id) => this.clueKind(id) === k).length; return `<button data-f="${k}" class="${flt === k ? 'on' : ''}" style="--kc:${d[3]}"><span style="background-image:${img(d[2])}"></span>${d[0]} <i>${n}</i></button>`; }).join('')}</div>
          <div class="bd-grid">${ids.map((id) => { const c = C.clues[id], by = S.C[id], k = this.clueKind(id), d = KD[k];
            return `<button class="bd-card ${k}" data-c="${id}" style="--kc:${d[3]};--fr:${img(d[1])}"><span class="em${ART.has('c_' + id) ? ' it' : ''}" style="background-image:${ART.has('c_' + id) ? img('c_' + id) : img(d[2])}"></span><b>${esc(c.t)}</b><small>${by === role ? this.sx(role, 'нашёл ты', 'нашла ты') : this.nm(by)}</small></button>`; }).join('') || '<p class="dim">Пока пусто. Осматривайте сцены и говорите с людьми.</p>'}</div>`;
      } else if (tab === 'ded') {
        body = `<div class="bd-ded">${C.deductions.map((D, n) => {
          const st = S.D[D.id] || {}, ready = this.has(D.need);
          const chips = D.need.map((id) => { const have = !!S.C[id], k = this.clueKind(id); return `<span class="bd-chip${have ? ' on' : ''}" style="--kc:${KD[k][3]}"><i style="background-image:${img(KD[k][2])}"></i>${have ? esc(C.clues[id].t) : '???'}</span>`; }).join('');
          const head = `<div class="bd-q"><em>${String(n + 1).padStart(2, '0')}</em><b>${esc(D.q)}</b></div><div class="bd-need">${chips}</div>`;
          if (!ready) return `<div class="bd-d locked">${head}<p class="dim">Не хватает улик: ${D.need.filter((id) => !S.C[id]).length}</p></div>`;
          if (st.done) return `<div class="bd-d done">${head}<div class="bd-ans">${esc(D.opts[D.ok])}</div><p class="dim">${esc(D.win)}</p></div>`;
          return `<div class="bd-d open">${head}<div class="nr-dops">${D.opts.map((o, i) => `<button class="nr-dop${st[role] === i ? ' mine' : ''}${st[this.other] === i ? ' theirs' : ''}" data-d="${D.id}" data-i="${i}">${esc(o)}${st[this.other] === i ? `<small>${this.nm(this.other)}</small>` : ''}</button>`).join('')}</div>
            ${st.msg === 'diff' ? '<p class="warn">Ваши ответы разные — договоритесь!</p>' : st.msg === 'wrong' ? '<p class="warn">Вы сошлись, но это неверно. Подумайте ещё.</p>' : ''}</div>`;
        }).join('')}</div>`;
      } else {
        // заметки: у эмпата — карта услышанных эмоций, у детектива — журнал сканера
        const seen = Object.keys((S.EM && S.EM[role]) || {});
        const top = role === 'emp'
          ? `<div class="bd-sec">Эмоциональная карта</div><div class="bd-emos">${seen.length ? seen.map((k) => { const [npc, e] = k.split(':'), E = EMO[e], P = C.people[npc] || {}; return E ? `<div class="bd-emo" style="--ec:${E[1]}">${ART.has('emo_' + e) ? `<img src="${ART.url('emo_' + e)}" alt="">` : '<i></i>'}<b>${E[0]}</b><small>${esc(P.n || '')}</small></div>` : ''; }).join('') : '<p class="dim">Говори с людьми — здесь соберутся чувства, которые ты услышала.</p>'}</div>`
          : `<div class="bd-sec">Журнал сканера</div><div class="bd-scans">${seen.length ? seen.map((k) => { const [npc, e] = k.split(':'), Q = SCAN[e], P = C.people[npc] || {}; return Q ? `<div class="bd-scan" style="--sc:${Q[1] > 75 ? '#ff6b6b' : Q[1] > 45 ? '#ffb35e' : '#5ee7ff'}"><b>${esc(P.n || '')}</b><span>${npc === 'tulip' ? 'пульса нет' : `пульс ${Q[0]}`} · стресс ${Q[1]}%</span><em>${esc(Q[2])}</em><i><u style="width:${Q[1]}%"></u></i></div>` : ''; }).join('') : '<p class="dim">Говори с людьми — сканер запишет пульс и признаки лжи.</p>'}</div>`;
        const notes = S.N[role].map((n) => `<div class="bd-note"><b>${esc(n.t)}</b><p>${esc(this.fill(n.x))}</p></div>`).join('') || '<p class="dim">Здесь будут твои заметки об осмотренном.</p>';
        body = top + `<div class="bd-sec">Осмотрено</div>` + notes;
      }
      box.innerHTML = `<div class="bd ${role}"><div class="bd-h"><div class="bd-t"><small>НЕЙРОИНТЕРФЕЙС · ${role === 'det' ? 'СКАНЕР' : 'ЭМПАТИЯ'}</small><b>Дело №${C.num}</b></div><button class="bd-x" id="nrBX" aria-label="Закрыть"><i></i></button></div>
        <div class="bd-tabs"><button data-t="clues" class="${tab === 'clues' ? 'on' : ''}">Улики<i>${S.Co.length}</i></button><button data-t="ded" class="${tab === 'ded' ? 'on' : ''}">Выводы<i>${doneN}/${C.deductions.length}</i>${openN ? '<u></u>' : ''}</button><button data-t="notes" class="${tab === 'notes' ? 'on' : ''}">Заметки</button></div>
        <div class="bd-b">${body}</div><div class="bd-full"></div></div>`;
      const B = $('.bd', box);
      $('#nrBX', box).onclick = () => { NSFX.play('click'); this.boardOpen = false; this.renderBoard(); };
      box.querySelectorAll('[data-t]').forEach((x) => (x.onclick = () => { NSFX.play('click'); this.tab = x.dataset.t; this.renderBoard(); }));
      box.querySelectorAll('[data-f]').forEach((x) => (x.onclick = () => { NSFX.play('click'); this.flt = x.dataset.f; this.renderBoard(); }));
      box.querySelectorAll('.nr-dop').forEach((x) => (x.onclick = () => { NSFX.play('pop'); this.ask('ded', { id: x.dataset.d, v: +x.dataset.i }); }));
      // карточка улики крупно
      box.querySelectorAll('[data-c]').forEach((x) => (x.onclick = () => {
        NSFX.play('card'); const id = x.dataset.c, c = C.clues[id], by = S.C[id], k = this.clueKind(id), d = KD[k], F = $('.bd-full', B);
        F.innerHTML = `<div class="bd-big ${k}" style="--kc:${d[3]};--fr:${img(d[1])}"><span class="em${ART.has('c_' + id) ? ' it' : ''}" style="background-image:${ART.has('c_' + id) ? img('c_' + id) : img(d[2])}"></span><small>${d[0]}</small><b>${esc(c.t)}</b>
          <p>${by === role ? esc(this.fill(c.d)) : `<i>Эту улику ${this.sx(by, 'нашёл', 'нашла')} ${this.nm(by)}. Подробности — у напарника: спроси голосом.</i>`}</p><button class="nr-btn ghost">Закрыть</button></div>`;
        F.classList.add('on'); F.onclick = (e) => { if (e.target === F || e.target.tagName === 'BUTTON') { F.classList.remove('on'); F.innerHTML = ''; } };
      }));
    }

    // ================= 3D-город =================
    init3d() {
      if (this.dead) return;
      const T = THREE, touch = this.ctx.me.touch, cv = this.ctx.canvas;
      const r = (this.renderer = new T.WebGLRenderer({ canvas: cv, antialias: !touch }));
      // телефон: фон — картинка 1536 px, выше 1.5 рендерить нет смысла, а iPhone 12 так держит 60 fps
      this.dpr = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2); r.setPixelRatio(this.dpr); this.perf = { n: 0, sum: 0 };
      const sc = (this.scene = new T.Scene()); sc.background = new T.Color('#04050c'); sc.fog = new T.FogExp2('#0a0d1c', 0.021);
      this.cam = new T.PerspectiveCamera(48, 1, 0.1, 400);
      sc.add(new T.HemisphereLight('#5a6ab8', '#0a0814', 0.55));
      const dl = new T.DirectionalLight('#8ea0ff', 0.35); dl.position.set(-20, 40, 10); sc.add(dl);
      const cnv = (w, hh, f) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; f(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; };
      // земля с улицами
      const gt = cnv(512, 512, (g, w) => { g.fillStyle = '#07080f'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(94,231,255,0.18)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, w); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } g.fillStyle = 'rgba(255,94,200,0.12)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * w, 6, 2); });
      gt.wrapS = gt.wrapT = T.RepeatWrapping; gt.repeat.set(5, 5);
      const ground = new T.Mesh(new T.PlaneGeometry(240, 240), new T.MeshStandardMaterial({ color: '#0c0f1c', roughness: 0.4, metalness: 0.3, emissive: '#ffffff', emissiveMap: gt, emissiveIntensity: 0.9 }));
      ground.rotation.x = -Math.PI / 2; sc.add(ground);
      // окна
      const winTex = [0, 1, 2].map((k) => cnv(64, 128, (g, w, hh) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, hh); for (let y = 4; y < hh; y += 8) for (let x = 3; x < w; x += 7) if (Math.random() < 0.28 + k * 0.06) { g.fillStyle = Math.random() < 0.75 ? ['#ffd59a', '#9fd8ff', '#ff9ad8'][k] : '#ffffff'; g.globalAlpha = 0.4 + Math.random() * 0.6; g.fillRect(x, y, 4, 4); } g.globalAlpha = 1; }));
      winTex.forEach((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; });
      const mats = {}; const matFor = (k, hgt) => { const hb = Math.max(1, Math.round(hgt / 6)); const id = `${k}:${hb}`; if (!mats[id]) { const t = winTex[k].clone(); t.needsUpdate = true; t.repeat.set(1, hb * 0.5); mats[id] = new T.MeshStandardMaterial({ color: '#0b0d18', roughness: 0.7, metalness: 0.2, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.1 }); } return mats[id]; };
      const box = new T.BoxGeometry(1, 1, 1);
      const spots = this.C.map.map((id) => this.C.locs[id].pos);
      const NEON = ['#ff3fa8', '#5ee7ff', '#c6ff5e', '#ffd36b', '#b48cff'];
      for (let gx = -54; gx <= 54; gx += 7) for (let gz = -54; gz <= 54; gz += 7) {
        if (spots.some(([x, z]) => Math.hypot(gx - x, gz - z) < 6)) continue;
        if (Math.random() < 0.12) continue;
        const far = Math.hypot(gx, gz), hgt = far > 36 ? 3 + Math.random() * 6 : 4 + Math.random() * (far < 14 ? 12 : 24);
        const w = 3.5 + Math.random() * 2.2, d = 3.5 + Math.random() * 2.2;
        const m = new T.Mesh(box, matFor(Math.floor(Math.random() * 3), hgt)); m.scale.set(w, hgt, d); m.position.set(gx + (Math.random() - 0.5) * 1.5, hgt / 2, gz + (Math.random() - 0.5) * 1.5); sc.add(m);
        if (Math.random() < 0.35) { const s = new T.Mesh(box, new T.MeshBasicMaterial({ color: NEON[Math.floor(Math.random() * NEON.length)] })); const side = Math.random() < 0.5; s.scale.set(side ? w + 0.1 : 0.14, 0.22, side ? 0.14 : d + 0.1); s.position.set(m.position.x + (side ? 0 : w / 2), hgt - 0.3, m.position.z + (side ? d / 2 : 0)); sc.add(s); }
      }
      // вывески
      const signTex = (text, col) => cnv(512, 128, (g, w, hh) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, hh); g.font = '700 70px "Russo One", "Orbitron", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(text, w / 2, hh / 2); g.shadowBlur = 0; g.fillStyle = '#ffffff'; g.globalAlpha = 0.55; g.fillText(text, w / 2, hh / 2); });
      const sign = (text, col, x, y, z, ry, sz = 6) => { const m = new T.Mesh(new T.PlaneGeometry(sz, sz / 4), new T.MeshBasicMaterial({ map: signTex(text, col), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; sc.add(m); return m; };
      [['ЛАПША 24', '#ffd36b'], ['ПАМЯТЬ В КРЕДИТ', '#5ee7ff'], ['SOREL REC', '#e8c27a'], ['LINA·2', '#ff3fa8'], ['ОТЕЛЬ', '#c6ff5e'], ['СНЫ ОПТОМ', '#b48cff'], ['24/7', '#ff9a5e'], ['ИМПЛАНТЫ', '#5ee7ff']]
        .forEach(([t, c], i) => { const a = (i / 8) * Math.PI * 2 + 0.3, rr = 22 + (i % 3) * 9; sign(t, c, Math.cos(a) * rr, 9 + (i % 4) * 4, Math.sin(a) * rr, -a + Math.PI / 2, 7); });
      // места дела
      this.pins = [];
      this.C.map.forEach((id) => {
        const L = this.C.locs[id], [x, z] = L.pos, col = new T.Color(L.c), g = new T.Group(); g.position.set(x, 0, z);
        const hgt = 10 + (id === 'apt' ? 16 : 4);
        const b = new T.Mesh(box, matFor(1, hgt)); b.scale.set(6, hgt, 6); b.position.y = hgt / 2; g.add(b);
        const beam = new T.Mesh(new T.CylinderGeometry(0.7, 1.6, 70, 20, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); beam.position.y = 35; g.add(beam);
        const ring = new T.Mesh(new T.RingGeometry(4, 4.6, 48), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
        const sg = sign(L.sign, L.c, 0, hgt + 2.2, 0, 0, 9); sc.remove(sg); g.add(sg);
        const pl = new T.PointLight(col, 2.2, 26); pl.position.set(0, 4, 0); g.add(pl);
        const hit = new T.Mesh(new T.CylinderGeometry(5, 5, hgt + 6, 8), new T.MeshBasicMaterial({ visible: false })); hit.position.y = (hgt + 6) / 2; hit.userData.id = id; g.add(hit);
        sc.add(g); this.pins.push({ id, g, beam, ring, sign: sg, hit, b });
      });
      // дождь
      const N = touch ? 1400 : 3200, pos = new Float32Array(N * 6); this.rain3 = { N, pos, v: new Float32Array(N) };
      for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 120, y = Math.random() * 60, z = (Math.random() - 0.5) * 120; pos.set([x, y, z, x - 0.12, y - 1.2, z], i * 6); this.rain3.v[i] = 28 + Math.random() * 14; }
      const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.BufferAttribute(pos, 3));
      this.rainMesh = new T.LineSegments(rg, new T.LineBasicMaterial({ color: '#9fb4e8', transparent: true, opacity: 0.38 })); sc.add(this.rainMesh);
      // летающие машины
      this.cars = [];
      for (let i = 0; i < (touch ? 10 : 18); i++) {
        const g = new T.Group(); const body = new T.Mesh(box, new T.MeshStandardMaterial({ color: '#15182a', metalness: 0.6, roughness: 0.4 })); body.scale.set(1.6, 0.5, 0.8); g.add(body);
        const tl = new T.Mesh(box, new T.MeshBasicMaterial({ color: '#ff2a4a' })); tl.scale.set(0.1, 0.15, 0.7); tl.position.x = -0.82; g.add(tl);
        const hl = new T.Mesh(box, new T.MeshBasicMaterial({ color: '#cfefff' })); hl.scale.set(0.1, 0.12, 0.6); hl.position.x = 0.82; g.add(hl);
        const ax = Math.random() < 0.5, lane = (Math.floor(Math.random() * 14) - 7) * 7 + 3.5, alt = 9 + Math.random() * 16, sp = (8 + Math.random() * 10) * (Math.random() < 0.5 ? 1 : -1);
        g.position.set(ax ? Math.random() * 120 - 60 : lane, alt, ax ? lane : Math.random() * 120 - 60); g.rotation.y = ax ? (sp > 0 ? 0 : Math.PI) : (sp > 0 ? -Math.PI / 2 : Math.PI / 2);
        sc.add(g); this.cars.push({ g, ax, sp });
      }
      // камера: облёт и перетаскивание
      this.orb = { a: 0.6, r: 46, y: 46, ta: 0.6, tr: 46, ty: 46, tx: 0, tz: 0, x: 0, z: 0, drag: null };
      const ray = new T.Raycaster(), mv = new T.Vector2();
      cv.addEventListener('pointerdown', (this._pd = (e) => { if (!this.S || this.S.ph !== 'map') return; this.orb.drag = { x: e.clientX, y: e.clientY, a: this.orb.ta, moved: 0 }; }));
      addEventListener('pointermove', (this._pm = (e) => { const D = this.orb.drag; if (!D) return; const dx = e.clientX - D.x; D.moved = Math.max(D.moved, Math.abs(dx) + Math.abs(e.clientY - D.y)); this.orb.ta = D.a - dx * 0.006; }));
      addEventListener('pointerup', (this._pu = (e) => {
        const D = this.orb.drag; this.orb.drag = null; if (!D || D.moved > 8 || !this.S || this.S.ph !== 'map') return;
        mv.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mv, this.cam);
        const hit = ray.intersectObjects(this.pins.map((p) => p.hit))[0]; if (!hit) return;
        const id = hit.object.userData.id; if (!this.C.locs[id].open(this.S.F)) { NSFX.play('fail'); this.toast('Сюда пока нет зацепок.'); return; }
        NSFX.play('pop'); this.sel = id; this.renderMapUI();
      }));
      cv.addEventListener('wheel', (this._wh = (e) => { if (this.S && this.S.ph === 'map') { this.orb.tr = Math.max(28, Math.min(70, this.orb.tr + e.deltaY * 0.03)); this.orb.ty = this.orb.tr; } }), { passive: true });
      // изометрическая комната с живыми игроками (если что-то не так — остаётся 2D-сцена)
      try {
        this.room = new NoirRoom({ renderer: r, touch, artUrl: (k) => ART.url(k), hasArt: (k) => !!(ART.list && ART.list[k]) });
        let pd = null; const touches = new Map(); let pinch = 0;
        const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
        cv.addEventListener('pointerdown', (this._rpd = (e) => {
          if (!this.isoOn()) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touches.size === 2) { pinch = gap(); pd = null; clearTimeout(this._lp); } else if (touches.size === 1) { pd = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY }; const p0 = pd; clearTimeout(this._lp); if (e.button === 0) this._lp = setTimeout(() => { if (pd === p0 && !this.S.dlg) { pd = null; this.sendPing(p0.x, p0.y); } }, 480); }
        }));
        // два пальца — приблизить/отдалить комнату
        cv.addEventListener('pointermove', (this._rpm = (e) => {
          if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (touches.size === 2 && pinch) { const g2 = gap(); this.room.zoomBy(g2 / pinch); pinch = g2; }
          if (pd && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 12) clearTimeout(this._lp);
          // один палец ведёт — сдвигаем вид (осмотреть локацию при зуме); идти — коротким нажатием
          if (pd && touches.size === 1 && (this.room.dragging || Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 12)) { this.room.dragging = 1; this.room.panBy(e.clientX - pd.lx, e.clientY - pd.ly); pd.lx = e.clientX; pd.ly = e.clientY; }
        }));
        cv.addEventListener('pointercancel', (this._rpc = (e) => { touches.delete(e.pointerId); pinch = 0; this.room.dragging = 0; }));
        cv.addEventListener('pointerup', (this._rpu = (e) => {
          touches.delete(e.pointerId); if (touches.size < 2) pinch = 0; clearTimeout(this._lp); this.room.dragging = 0;
          const p = pd; pd = null; if (!p || !this.isoOn() || this.S.dlg || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12) return;
          const who = this.room.pickPlayer(e.clientX, e.clientY); if (who) { this.showPlayer(who); return; }
          const at = this.room.pick(e.clientX, e.clientY); if (!at) return;
          this.myWalk(at[0], at[1]); this.tapFx(e.clientX, e.clientY);
        }));
        cv.addEventListener('contextmenu', (e) => { if (!this.isoOn() || this.S.dlg) return; e.preventDefault(); pd = null; this.sendPing(e.clientX, e.clientY); });
        cv.addEventListener('wheel', (this._rwh = (e) => { if (this.isoOn()) this.room.zoomBy(e.deltaY > 0 ? 0.92 : 1.08); }), { passive: true });
      } catch (e) { console.warn('комната', e); this.room = null; }
      this._resize = () => this.resize(); addEventListener('resize', this._resize); this.resize();
      this.ready3 = true;
      if (this.S && this.S.ph === 'scene') this.render(true);
    }
    // карточка героя по нажатию на фигуру: портрет, имя игрока, роль, навыки
    showPlayer(role) {
      const R = ROLE[role], A = ABOUT[role], box = this.q('.nr-pcard'), me = role === this.role;
      NSFX.play('pop');
      box.innerHTML = `<div class="nr-pc" style="--c:${R.c}"><div class="nr-pc-pic"><img src="${ART.url('p_' + role)}" alt=""></div>
        <div class="nr-pc-body"><small>${me ? 'Это ты' : 'Напарник'} · ${esc(A.power)}</small><h3>${this.nm(role)}</h3><b class="nr-pc-role">${R.n}</b>
        <p>${esc(A.what)}</p><div class="nrr-sk">${Object.entries(R.sk).map(([k, v]) => `<div><span>${k}</span><i>${'<b></b>'.repeat(v)}${'<em></em>'.repeat(3 - v)}</i></div>`).join('')}</div>
        <button class="nr-btn alt">Закрыть</button></div></div>`;
      box.classList.add('on');
      box.onclick = (e) => { if (e.target === box || e.target.closest('button')) { box.classList.remove('on'); box.innerHTML = ''; } };
    }
    resize() {
      if (this.renderer) { const w = innerWidth, hh = innerHeight; this.renderer.setSize(w, hh, false); this.cam.aspect = w / hh; this.cam.fov = hh < 500 ? 56 : w / hh < 0.9 ? 80 : 48; this.cam.updateProjectionMatrix(); if (this.room) this.room.resize(w, hh); }
      if (this.S && this.S.ph === 'scene') this.layoutFrame();
      const c = this.rainCv; if (c) { const d = Math.min(devicePixelRatio || 1, 1.5); c.width = innerWidth * d; c.height = innerHeight * d; }
    }

    // ================= Кадр =================
    frame(dt, t) {
      this.t = t; const S = this.S;
      const now = performance.now(); if (!(now - (this._mt || 0) < 250)) { this._mt = now; if (!this.amb) this.startAmb(); this.musicTick(); }
      // печатная машинка в диалоге
      if (this.typing && this.typing.length) {
        const cur = this.typing[0]; cur.i += Math.max(1, Math.round(dt * 70)); cur.span.textContent = cur.text.slice(0, cur.i);
        if (cur.i >= cur.text.length) { this.typing.shift(); if (!this.typing.length) this.q('.nr-opts').classList.remove('wait'); }
        this.dlgDown();
        const log = this.q('.nr-log'); log.scrollTop = log.scrollHeight;
      }
      if (!S) return;
      const cv = this.ctx.canvas, map = S.ph === 'map' && this.ready3 && !this.el.classList.contains('cmap'), iso = this.isoOn();
      cv.style.visibility = map || iso ? 'visible' : 'hidden';
      // качество под телефон: начинаем с чёткой картинки (2×), если кадр тяжёлый — плавно снижаем
      if ((map || iso) && this.renderer && this.dpr > 1 && dt < 0.1) {
        const P = this.perf; P.n++; P.sum += dt;
        if (P.n >= 120) { const fps = P.n / P.sum; P.n = 0; P.sum = 0; if (fps < 40) { this.dpr = Math.max(1, this.dpr - 0.25); this.renderer.setPixelRatio(this.dpr); this.resize(); } }
      }
      if (map) this.draw3d(dt, t);
      else if (S.ph === 'scene') { if (iso) this.drawIso(dt, t); this.drawRain(dt, t); }
    }
    draw3d(dt, t) {
      const O = this.orb, S = this.S;
      if (!O.drag) O.ta += dt * 0.04;
      const sel = this.sel && this.C.locs[this.sel].pos;
      O.tx = sel ? sel[0] * 0.55 : 0; O.tz = sel ? sel[1] * 0.55 : 0;
      const k = Math.min(1, dt * 2.5); O.a += (O.ta - O.a) * k; O.r += (O.tr - O.r) * k; O.y += (O.ty - O.y) * k; O.x += (O.tx - O.x) * k; O.z += (O.tz - O.z) * k;
      this.cam.position.set(O.x + Math.cos(O.a) * O.r, O.y, O.z + Math.sin(O.a) * O.r); this.cam.lookAt(O.x, 4, O.z);
      this.pins.forEach((p) => {
        const op = this.C.locs[p.id].open(S.F), on = p.id === this.sel;
        p.beam.visible = op; p.ring.material.opacity = op ? 0.5 + Math.sin(t * 3) * 0.3 : 0.15; p.sign.material.opacity = op ? 1 : 0.15;
        p.ring.scale.setScalar(on ? 1.2 + Math.sin(t * 4) * 0.08 : 1); p.beam.material.opacity = on ? 0.3 : 0.12;
        p.sign.lookAt(this.cam.position.x, p.sign.getWorldPosition(new THREE.Vector3()).y, this.cam.position.z);
      });
      const R = this.rain3, pos = R.pos;
      for (let i = 0; i < R.N; i++) { const o = i * 6, d = R.v[i] * dt; pos[o + 1] -= d; pos[o + 4] -= d; if (pos[o + 4] < 0) { const y = 55 + Math.random() * 8; pos[o + 1] = y; pos[o + 4] = y - 1.2; } }
      this.rainMesh.geometry.attributes.position.needsUpdate = true;
      this.rainMesh.position.set(O.x, 0, O.z);
      this.cars.forEach((c) => { const p = c.g.position; if (c.ax) { p.x += c.sp * dt; if (p.x > 64) p.x = -64; if (p.x < -64) p.x = 64; } else { p.z += c.sp * dt; if (p.z > 64) p.z = -64; if (p.z < -64) p.z = 64; } });
      if (!this.el.classList.contains('cmap')) this.renderer.render(this.scene, this.cam);
    }
    drawRain(dt, t) {
      const c = this.rainCv; if (!c || !c.width) return; const g = c.getContext('2d'), W = c.width, H = c.height;
      if (!this.drops) this.drops = Array.from({ length: this.ctx.me.touch ? 90 : 180 }, () => ({ x: Math.random(), y: Math.random(), l: 0.02 + Math.random() * 0.05, v: 0.9 + Math.random() * 0.8 }));
      g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(190,210,255,0.22)'; g.lineWidth = 1;
      g.beginPath();
      for (const d of this.drops) { d.y += d.v * dt; if (d.y > 1.05) { d.y = -0.05; d.x = Math.random(); } const x = d.x * W, y = d.y * H; g.moveTo(x, y); g.lineTo(x - d.l * H * 0.15, y + d.l * H); }
      g.stroke();
    }

    // ================= Звук: дождь =================
    startAmb() {
      const ac = SFX.ac; if (!ac || this.amb) return;
      try {
        const out = ac.createGain(); out.gain.value = SFX.muted ? 0 : 1; out.connect(SFX.master || ac.destination);
        const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        const rain = ac.createBufferSource(); rain.buffer = buf; rain.loop = true;
        const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 0.4;
        const rg = ac.createGain(); rg.gain.value = 0.05; rain.connect(bp); bp.connect(rg); rg.connect(out); rain.start();
        this.amb = { out, nodes: [rain] }; // гул неона убран: пользователю режет слух — только дождь
        // запись дождя (CC0, OpenGameArt): как загрузится — плавно заменяет синтезированный шум
        fetch(`art/noir/audio/a_rain.mp3?v=${CONFIG.version}`).then((x) => x.arrayBuffer()).then((ab) => new Promise((ok, no) => ac.decodeAudioData(ab, ok, no))).then((b) => {
          if (this.dead || !this.amb) return;
          const src = ac.createBufferSource(); src.buffer = b; src.loop = true; const g = ac.createGain(); g.gain.value = 0;
          // в записи низкий рокот (почти половина громкости ниже 150 Гц) — срезаем, остаётся шелест дождя
          const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320; hp.Q.value = 0.5; const hp2 = ac.createBiquadFilter(); hp2.type = 'highpass'; hp2.frequency.value = 320; hp2.Q.value = 0.5;
          src.connect(hp); hp.connect(hp2); hp2.connect(g); g.connect(out); src.start();
          g.gain.setTargetAtTime(0.12, ac.currentTime, 1.2); rg.gain.setTargetAtTime(0, ac.currentTime, 1.2); this.amb.nodes.push(src); this.amb.rain = g;
        }).catch(() => {});
      } catch (e) { this.amb = null; }
    }

    // ================= Музыка: свой трек у каждой части, плавная смена =================
    // нуар-джаз Kevin MacLeod (incompetech.com, CC BY 4.0). Спокойное — по локациям, напряжённое — в саспенс-моменты
    trackFor(S) {
      if (!S) return null;
      if (S.ph === 'menu' || S.ph === 'end') return 'm_docks_sax';
      if (S.ph === 'ending') return 'm_dames'; // тайное голосование — напряжение
      if (S.ph === 'lore' || S.ph === 'intro' || S.ph === 'inter') return 'm_docks_piano';
      if (S.ph === 'map') return 'm_hardboiled';
      if (S.ph === 'scene') {
        // саспенс: финальный разговор / обвинение — «Dances and Dames», загадка — одинокий контрабас
        const Dl = S.dlg; if (Dl && (Dl.npc === 'final' || /^f\d/.test(Dl.node || ''))) return 'm_dames';
        if (S.pz) return 'm_basswalk';
        const L = this.C.locs[S.loc]; if (L && L.music) return L.music;
        return { apt: 'm_coolvibes', club: 'm_venice', dress: 'm_roulette', office: 'm_mystery', clinic: 'm_acidjazz', market: 'm_study', precinct: 'm_docks_piano', studio: 'm_rhodes' }[S.loc] || 'm_coolvibes';
      }
      return 'm_docks_piano';
    }
    // Тихий мягкий фон под голосом (синтез, без файлов): тёплый аккорд Am9 ↔ Fmaj7 на синусах
    padTick(on) {
      const ac = SFX.ac, kind = 0; if (!ac) return; // фон отключён: пользователю режет слух — под голосом только дождь
      if (!this.pad && on && kind) {
        try {
          const out = ac.createGain(); out.gain.value = 0; out.connect(SFX.master || ac.destination);
          const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 1 ? 650 : 420; lp.Q.value = 0.4; lp.connect(out);
          const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.07; lg.gain.value = kind === 1 ? 150 : 90; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
          // 1: Am9 ↔ Fmaj7, тёплые треугольники с лёгкой расстройкой; 2: ре-гул (D2 + A2 + D3), синусы с медленной «волной»
          const CH = kind === 1 ? [[110, 164.8, 196, 246.9, 261.6], [87.3, 130.8, 164.8, 220, 261.6]] : [[73.4, 110, 146.8], [73.4, 110, 146.8]];
          const oscs = [];
          CH[0].forEach((fq, i) => [-5, 5].forEach((dt) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = fq; o.detune.value = dt; g.gain.value = (kind === 1 ? 0.16 : 0.3) / (1 + i * 0.35); o.connect(g); g.connect(lp); o.start(); oscs.push({ o, i }); }));
          this.pad = { out, oscs, nodes: [lfo, ...oscs.map((x) => x.o)], CH, k: 0, t: 0, kind };
        } catch (e) { this.pad = null; }
      }
      const P = this.pad; if (!P) return;
      const vol = on ? 0.045 : 0;
      P.out.gain.setTargetAtTime(vol, ac.currentTime, on ? 1.4 : 0.9);
      // аккорд меняется раз в ~12 с, мягко
      if (on && (P.t += 1) % 48 === 0) { P.k = 1 - P.k; P.oscs.forEach(({ o, i }) => o.frequency.setTargetAtTime(P.CH[P.k][i], ac.currentTime, 2.5)); }
    }
    musicTick() {
      const ac = SFX.ac; if (!ac) return;
      if (!this.mus) {
        try {
          const bus = ac.createGain(); bus.gain.value = 0; bus.connect(SFX.master || ac.destination);
          const mk = () => { const el = new Audio(); el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', ''); const g = ac.createGain(); g.gain.value = 0; ac.createMediaElementSource(el).connect(g); g.connect(bus); return { el, g }; };
          this.mus = { bus, ch: [mk(), mk()], cur: 0, track: null, want: false };
          // iPhone пускает звук только после касания: «разогреваем» оба плеера на первом нажатии
          this._mu = () => { const V = this.vo; if (V && V.pend && !SFX.muted) { V.pend = 0; V.on = 1; const q = V.el.play(); if (q) q.catch(() => (V.on = 0)); } this.mus.ch.forEach((c, i) => { if (!c.el.src) return; const p = c.el.play(); if (p) p.catch(() => {}); if (i !== this.mus.cur) setTimeout(() => c.el.pause(), 60); }); };
          addEventListener('pointerdown', this._mu); addEventListener('touchend', this._mu);
        } catch (e) { this.mus = { off: 1 }; }
      }
      const M = this.mus; if (M.off) return;
      const S = this.S || {}, speaking = this.vo && this.vo.on && !this.vo.el.paused, scene = S.ph === 'scene';
      // музыка возвращается только через 3 с тишины — чтобы не «накатывала» между фразами
      if (speaking) this._talkT = performance.now(); const talk = speaking || performance.now() - (this._talkT || 0) < 3000;
      let mv = { menu: 0.25, lore: 0, intro: 0.32, inter: 0.32, map: 0.45, scene: 0.34, ending: 0.45, end: 0.45 }[S.ph] || 0.4;
      if (scene && S.dlg) mv *= 0.6; if (S.pz) mv *= 0.5;
      // пока звучит голос — музыка уходит совсем, остаётся только дождь
      if (talk) mv = 0;
      M.bus.gain.setTargetAtTime(SFX.muted ? 0 : mv, ac.currentTime, talk ? 0.35 : 0.9);
      this.padTick(talk && !SFX.muted);
      if (this.amb) {
        this.amb.out.gain.setTargetAtTime(SFX.muted ? 0 : 1, ac.currentTime, 0.3);
        // дождь: на улице слышнее, в помещении еле-еле за окном
        // в прологе дождя нет; в остальной игре дождь тише (×0.7)
        let rv = S.ph === 'lore' ? 0 : 0.7 * (scene ? ({ market: 0.2, apt: 0.1, office: 0.07, club: 0.035, dress: 0.04, clinic: 0.035, studio: 0.05 }[S.loc] ?? 0.08) : S.ph === 'map' ? 0.16 : 0.08);
        if (talk) rv *= 0.8;
        if (this.amb.rain) this.amb.rain.gain.setTargetAtTime(rv, ac.currentTime, 0.8);
      }
      // в сценах трек играет один раз, потом тишина 40–90 с — только дождь и шаги
      const cur = M.ch[M.cur];
      const tense = /^m_(dames|basswalk)$/.test(M.track || ''); // саспенс — по кругу, без пауз
      cur.el.loop = !scene || tense;
      if (M.track && cur.el.ended && !M.gap) M.gap = performance.now() + 40000 + Math.random() * 50000;
      if (M.gap && performance.now() > M.gap) { M.gap = 0; cur.el.currentTime = 0; cur.g.gain.setValueAtTime(0, ac.currentTime); cur.g.gain.setTargetAtTime(1, ac.currentTime, 2); const q = cur.el.play(); if (q) q.catch(() => {}); }
      if (this.vo && this.vo.on && SFX.muted) this.hush();
      if (this.vo && this.vo.on && this.S && this.S.ph === 'scene' && /^(intro|ch)/.test(this.vo.id || '')) this.hush();
      const want = this.trackFor(this.S); if (!want || want === M.track) return;
      M.track = want; const old = M.ch[M.cur]; M.cur = 1 - M.cur; const nw = M.ch[M.cur];
      M.gap = 0; nw.el.loop = this.S.ph !== 'scene' || /^m_(dames|basswalk)$/.test(want);
      nw.el.src = `art/noir/audio/${want}.mp3?v=${CONFIG.version}`; nw.el.currentTime = 0; const p = nw.el.play(); if (p) p.catch(() => {});
      nw.g.gain.cancelScheduledValues(ac.currentTime); nw.g.gain.setTargetAtTime(1, ac.currentTime, 0.9);
      old.g.gain.cancelScheduledValues(ac.currentTime); old.g.gain.setTargetAtTime(0, ac.currentTime, 0.7);
      clearTimeout(old.t); old.t = setTimeout(() => { if (this.mus && this.mus.ch[this.mus.cur] !== old) old.el.pause(); }, 4000);
    }
    // ================= Озвучка (Microsoft Edge TTS: Светлана — рассказчик, Брайан — заметки, у персонажей свои голоса; tools/noir-voice-jobs.js) =================
    // музыка приглушается, пока звучит голос; новая реплика обрывает старую
    voice(id) {
      const ac = SFX.ac; if (!ac || !id) return; const cs = id.startsWith('lore_') ? 'c1' : (this.C && this.C.id) || 'c1', have = NOIR.vo && NOIR.vo[cs];
      if (have) { if (!(this._voS = this._voS || {})[cs]) this._voS[cs] = new Set(have); if (!this._voS[cs].has(id)) return; } else if (cs !== 'c1') return;
      if (cs !== 'c1') id = `${cs}_${id}`;
      try {
        if (!this.vo) { const el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', ''); const g = ac.createGain(); g.gain.value = 1.4; ac.createMediaElementSource(el).connect(g); g.connect(SFX.master || ac.destination); this.vo = { el, g }; el.onended = () => (this.vo.on = 0); }
        const V = this.vo; if (V.id === id && V.on) return;
        V.id = id; V.el.pause(); if (SFX.muted) return;
        V.el.src = `art/noir/voice/${id}.mp3?v=${CONFIG.version}`; V.on = 1; V.pend = 0; const p = V.el.play(); if (p) p.catch(() => { V.on = 0; V.pend = 1; });
      } catch (e) {}
    }
    hush() { if (this.vo) { this.vo.el.pause(); this.vo.on = 0; this.vo.id = null; } }
    resync() { if (this.ctx.isHost && this.S) this.broadcast(); }
    destroy() {
      this.dead = true; clearInterval(this._iv);
      if (this.amb) { try { this.amb.out.gain.setTargetAtTime(0, SFX.ac.currentTime, 0.2); this.amb.nodes.forEach((n) => n.stop(SFX.ac.currentTime + 1)); } catch (e) {} }
      if (this.mus && !this.mus.off) { try { this.mus.bus.gain.setTargetAtTime(0, SFX.ac.currentTime, 0.3); const ch = this.mus.ch; setTimeout(() => ch.forEach((c) => { c.el.pause(); c.el.removeAttribute('src'); }), 1200); } catch (e) {} }
      if (this._mu) { removeEventListener('pointerdown', this._mu); removeEventListener('touchend', this._mu); }
      if (this.vo) { this.vo.el.pause(); this.vo.el.removeAttribute('src'); }
      if (this.pad) { try { this.pad.out.gain.setTargetAtTime(0, SFX.ac.currentTime, 0.2); this.pad.nodes.forEach((n) => n.stop(SFX.ac.currentTime + 1)); } catch (e) {} this.pad = null; }
      if (this._resize) removeEventListener('resize', this._resize);
      if (this._pm) { removeEventListener('pointermove', this._pm); removeEventListener('pointerup', this._pu); }
      const cv = this.ctx.canvas; cv.style.visibility = '';
      if (this._pd) cv.removeEventListener('pointerdown', this._pd);
      if (this._wh) cv.removeEventListener('wheel', this._wh);
      if (this._rpd) { cv.removeEventListener('pointerdown', this._rpd); cv.removeEventListener('pointerup', this._rpu); cv.removeEventListener('pointermove', this._rpm); cv.removeEventListener('pointercancel', this._rpc); cv.removeEventListener('wheel', this._rwh); }
      if (this.room) this.room.dispose();
      if (this.renderer) {
        this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); if (m.emissiveMap) m.emissiveMap.dispose(); m.dispose(); }); });
        this.renderer.dispose(); this.renderer.forceContextLoss && this.renderer.forceContextLoss();
      }
    }
  }
})();
