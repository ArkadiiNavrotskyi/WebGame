'use strict';
// Мини-игры «Неонового дождя». Каждая — на двоих: у одного рычаги, у другого — то, что нужно знать.
// Состояние v живёт у хоста (S.pz.v); init/act — чистые функции хоста, mount — интерфейс у каждого игрока.
//   init(H)            → начальное состояние (H — точка на сцене с параметрами pz)
//   act(v, r, m)       → меняет v по действию игрока r; вернуть true — решено
//   mount(el, o)       → строит интерфейс; o = { role, other, send(op, data), names, art, fill }; вернуть { update(v, done), stop() }
window.NoirPZ = (() => {
  const $ = (s, el) => el.querySelector(s);
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // 16 символов замка. Пока нет иконок из GPT (ic_<имя>.png) — рисуем знаком
  const GLY = [
    ['umbrella', '☂︎'], ['note', '♪'], ['moon', '☾'], ['star', '★'], ['heart', '♥︎'], ['bolt', 'ϟ'], ['crown', '♛'], ['rose', '✿'],
    ['hand', '✋︎'], ['skull', '☠︎'], ['whale', '◖'], ['key', '⚷'], ['eye', '◉'], ['drop', '♦︎'], ['snake', '§'], ['feather', '❦'],
  ];
  const glyph = (i, art) => { const [n, ch] = GLY[i]; return art.has(`ic_${n}`) ? `<img src="${art.url(`ic_${n}`)}" alt="">` : `<span>${ch}</span>`; };

  const P = {};

  // ---------- 1. Замок по символам: у детектива панель, у эмпата — эхо пальцев Лины ----------
  P.lock = {
    t: 'Взлом замка', who: { det: 'Набираешь код', emp: 'Слышишь код' },
    init: () => { const seq = shuffle([...Array(16).keys()]).slice(0, 4); return { seq, grid: shuffle([...Array(16).keys()]), in: 0, bad: 0, flash: 0 }; },
    act(v, r, m) {
      if (m.op !== 'tap' || r !== 'det') return false;
      if (m.g === v.seq[v.in]) { v.in++; return v.in >= v.seq.length; }
      v.in = 0; v.bad++; v.flash++; return false;
    },
    mount(el, o) {
      const det = o.role === 'det';
      el.innerHTML = det
        ? `<p class="pz-tip">Журнал замка запечатан кодом Лины: <b>4 символа</b>. Ты их не знаешь, но ${o.names.emp} слышит, как Лина его набирала. Слушай и жми по порядку.</p>
           <div class="pz-slots"></div><div class="pz-grid"></div>`
        : `<p class="pz-tip">Ты касаешься панели и слышишь эхо пальцев Лины. Опиши ${o.names.det} символы <b>по порядку</b>: он видит панель, но не знает код.</p>
           <div class="pz-slots"></div><div class="pz-echo"></div><p class="pz-sub">Эхо повторяется. Неправильный символ сбрасывает набор.</p>`;
      const slots = $('.pz-slots', el); let last = null, timer = null;
      if (det) {
        const g = $('.pz-grid', el);
        o.v0.grid.forEach((i) => { const b = document.createElement('button'); b.className = 'pz-g'; b.innerHTML = glyph(i, o.art); b.onclick = () => { o.sfx('tick'); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); o.send('tap', { g: i }); }; g.appendChild(b); });
      } else {
        const e = $('.pz-echo', el); let k = 0;
        const step = () => { const s = o.v0.seq; e.innerHTML = `<div class="pz-eg">${glyph(s[k % 4], o.art)}</div><small>${(k % 4) + 1} из 4</small>`; k++; };
        step(); timer = setInterval(step, 1500);
      }
      return {
        update(v) {
          slots.innerHTML = v.seq.map((_, i) => `<i class="${i < v.in ? 'on' : ''}"></i>`).join('');
          if (last && v.flash !== last.flash) { el.classList.remove('pz-bad'); void el.offsetWidth; el.classList.add('pz-bad'); o.sfx('fail'); }
          else if (last && v.in > last.in) o.sfx('pop');
          last = { ...v };
        },
        stop() { clearInterval(timer); },
      };
    },
  };

  // ---------- 2. Настройка эха: у эмпата ручки, у детектива — нужная волна на сканере ----------
  P.tune = {
    t: 'Настройка эха', who: { det: 'Видишь нужную волну', emp: 'Крутишь ручки' },
    init: () => ({ tf: 1.6 + Math.random() * 2.6, ta: 0.35 + Math.random() * 0.5, f: 1, a: 0.15, m: 0 }),
    act(v, r, m) {
      if (m.op !== 'set' || r !== 'emp') return false;
      v.f = Math.max(0.8, Math.min(5, +m.f || v.f)); v.a = Math.max(0.1, Math.min(1, +m.am || v.a)); // не «a»: это поле занято типом сообщения
      v.m = Math.max(0, 1 - Math.abs(v.f - v.tf) / 1.4 - Math.abs(v.a - v.ta) / 0.6);
      return v.m >= 0.92;
    },
    mount(el, o) {
      const emp = o.role === 'emp';
      el.innerHTML = `<p class="pz-tip">${emp
        ? `Эхо комнаты шумит. Подстрой частоту и силу, пока не поймаешь чувство Лины. <b>${o.names.det}</b> видит на сканере, какой должна быть волна, — слушай подсказки.`
        : `Сканер поймал след чувства — <b style="color:#5ee7ff">голубая волна</b>. Розовая — то, что сейчас слышит ${o.names.emp}. Подсказывай: чаще или реже, сильнее или тише.`}</p>
        <canvas class="pz-wave"></canvas><div class="pz-meter"><b></b><span></span></div>
        ${emp ? `<label class="pz-sl"><span>Частота</span><input type="range" min="0.8" max="5" step="0.01" class="f"></label>
        <label class="pz-sl"><span>Сила</span><input type="range" min="0.1" max="1" step="0.01" class="a"></label>` : ''}`;
      const cv = $('canvas', el), g = cv.getContext('2d'); const skin = !!getComputedStyle(el).getPropertyValue('--i-pzscope').trim(); let v = o.v0, raf = 0, t0 = performance.now(), mine = null, lastSend = 0, pend = null;
      if (emp) {
        const f = $('.f', el), a = $('.a', el); f.value = v.f; a.value = v.a;
        const push = () => { mine = { f: +f.value, a: +a.value }; const out = () => ({ f: mine.f, am: mine.a }); const now = performance.now(); if (now - lastSend > 120) { lastSend = now; o.send('set', out()); } else { clearTimeout(pend); pend = setTimeout(() => { lastSend = performance.now(); o.send('set', out()); }, 130); } };
        f.oninput = push; a.oninput = push;
      }
      const draw = () => {
        const W = (cv.width = cv.clientWidth * 2), H = (cv.height = cv.clientHeight * 2), t = (performance.now() - t0) / 1000;
        g.clearRect(0, 0, W, H); g.save(); if (skin) { g.beginPath(); g.rect(W * 0.08, H * 0.09, W * 0.84, H * 0.63); g.clip(); g.translate(W * 0.08, H * 0.09); g.scale(0.84, 0.63); } g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2; for (let x = 0; x < W; x += W / 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        const wave = (fq, am, col, noise, w) => {
          g.beginPath(); g.lineWidth = w; g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 14;
          for (let x = 0; x <= W; x += 4) { const u = x / W, y = H / 2 + Math.sin(u * Math.PI * 2 * fq + t * 2) * am * H * 0.42 + (noise ? (Math.sin(u * 91 + t * 13) + Math.sin(u * 37 - t * 7)) * noise * H * 0.05 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke(); g.shadowBlur = 0;
        };
        const cur = mine || v;
        if (!emp) wave(v.tf, v.ta, '#5ee7ff', 0, 5);
        wave(cur.f, cur.a, '#ff5ec8', emp ? Math.max(0, 1 - v.m) * 1.2 : 0.2, 4);
        g.restore(); raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
      const met = $('.pz-meter b', el), mt = $('.pz-meter span', el);
      return {
        update(nv, done) { v = nv; if (!emp || done) mine = null; met.style.width = `${Math.round(v.m * 100)}%`; mt.textContent = `совпадение ${Math.round(v.m * 100)}%`; },
        stop() { cancelAnimationFrame(raf); clearTimeout(pend); },
      };
    },
  };

  // ---------- 3. Кодовые барабаны (шкатулка): крутят оба, код ищут вместе ----------
  P.drum = {
    t: 'Кодовый замок', who: { det: 'Крутите вместе', emp: 'Крутите вместе' },
    init: (H) => ({ d: [0, 0, 0, 0], ans: H.code.ans }),
    act(v, r, m) { if (m.op !== 'd') return false; const i = m.i | 0; if (i < 0 || i > 3) return false; v.d[i] = (v.d[i] + (m.s > 0 ? 1 : 9)) % 10; return v.d.join('') === v.ans; },
    mount(el, o) {
      el.innerHTML = `<p class="pz-tip">Латунный замок на 4 цифры. Лина выбрала дату, которую не могла забыть. Барабаны крутите оба — видно сразу у двоих.</p><div class="pz-drums"></div>`;
      const box = $('.pz-drums', el);
      for (let i = 0; i < 4; i++) {
        const c = document.createElement('div'); c.className = 'pz-drum';
        c.innerHTML = `<button class="up" aria-label="больше"></button><div class="win"><b></b></div><button class="dn" aria-label="меньше"></button>`;
        $('.up', c).onclick = () => { o.sfx('tick'); o.send('d', { i, s: 1 }); }; $('.dn', c).onclick = () => { o.sfx('tick'); o.send('d', { i, s: -1 }); };
        box.appendChild(c);
      }
      // смахивание по барабану — тоже крутит (удобно на телефоне)
      box.querySelectorAll('.pz-drum').forEach((c, i) => { let y0 = null; c.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true }); c.addEventListener('touchend', (e) => { if (y0 == null) return; const dy = e.changedTouches[0].clientY - y0; if (Math.abs(dy) > 24) { o.sfx('tick'); o.send('d', { i, s: dy < 0 ? 1 : -1 }); } y0 = null; }); });
      const wins = [...el.querySelectorAll('.win b')];
      return { update(v) { v.d.forEach((n, i) => { if (wins[i].textContent !== String(n)) { wins[i].textContent = n; wins[i].classList.remove('roll'); void wins[i].offsetWidth; wins[i].classList.add('roll'); } }); }, stop() {} };
    },
  };

  // ---------- 4. Шифр Лины: у эмпата колесо, у детектива — шифровка и то, что из неё выходит ----------
  const AB = 'АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
  const shift = (s, k) => s.split('').map((ch) => { const i = AB.indexOf(ch); return i < 0 ? ch : AB[(i + k + AB.length * 4) % AB.length]; }).join('');
  P.cipher = {
    t: 'Шифр Лины', who: { det: 'Читаешь шифровку', emp: 'Крутишь колесо' },
    init: (H) => ({ c: shift(H.pz.text, H.pz.key), k: H.pz.key, s: 0, hint: H.pz.hint }),
    act(v, r, m) { if (m.op !== 'turn' || r !== 'emp') return false; v.s = (v.s + (m.s > 0 ? 1 : AB.length - 1)) % AB.length; return v.s === v.k; },
    mount(el, o) {
      const emp = o.role === 'emp';
      el.innerHTML = emp
        ? `<p class="pz-tip">Лина писала заметки своим шифром — сдвигом букв. Крути колесо, а <b>${o.names.det}</b> скажет, когда текст станет читаемым.</p>
           <p class="pz-sub">${o.v0.hint || ''}</p>
           <div class="pz-wheel"><div class="pz-ab top"></div><div class="pz-ab bot"></div></div>
           <div class="pz-turn"><button class="nr-btn alt" data-s="-1">Назад</button><b class="pz-k"></b><button class="nr-btn alt" data-s="1">Вперёд</button></div>`
        : `<p class="pz-tip">Сканер проявил запись на обороте. Буквы сдвинуты — колесо ключа у <b>${o.names.emp}</b>. Говори, когда текст оживёт.</p>
           <div class="pz-ct"><small>шифровка</small><b class="c"></b><small>что получается</small><b class="p"></b></div>`;
      if (emp) el.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => { o.sfx('tick'); o.send('turn', { s: +b.dataset.s }); }));
      return {
        update(v, done) {
          if (emp) {
            $('.pz-ab.top', el).textContent = AB; $('.pz-ab.bot', el).textContent = shift(AB, v.s); $('.pz-k', el).innerHTML = `<i style="--ks:${v.s}"></i><span>ключ ${v.s}</span>`;
            if (done) $('.pz-wheel', el).classList.add('ok');
          } else { $('.c', el).textContent = v.c; $('.p', el).textContent = shift(v.c, -v.s); if (done) $('.p', el).classList.add('ok'); }
        },
        stop() {},
      };
    },
  };

  // ---------- 5. Осколки памяти: эмпат поворачивает осколки, детектив видит, какие встали ----------
  P.shards = {
    t: 'Осколки памяти', who: { det: 'Видишь, что встало', emp: 'Собираешь память' },
    init: (H) => { let r; do { r = [...Array(9)].map(() => rnd(4)); } while (r.filter((x) => !x).length > 2); return { r, img: H.pz && H.pz.img }; },
    act(v, r, m) { if (m.op !== 'rot' || r !== 'emp') return false; const i = m.i | 0; if (i < 0 || i > 8) return false; v.r[i] = (v.r[i] + 1) % 4; return v.r.every((x) => !x); },
    mount(el, o) {
      const emp = o.role === 'emp', img = o.art.url(o.v0.img || 'intro_memory');
      el.innerHTML = `<p class="pz-tip">${emp
        ? `Чужое воспоминание рассыпалось. Нажимай на осколки, чтобы повернуть. <b>${o.names.det}</b> видит, какие уже на месте.`
        : `Сканер сверяет осколки с образцом: <b style="color:#5ee7ff">голубая рамка</b> — осколок встал. Подскажи ${o.names.emp}, какие ещё крутить.`}</p>
        <div class="pz-sh"></div>`;
      const box = $('.pz-sh', el), cells = [];
      for (let i = 0; i < 9; i++) {
        const c = document.createElement(emp ? 'button' : 'div'); c.className = 'pz-shc';
        const sq = /pzi_/.test(o.v0.img || ''); c.innerHTML = `<i style="background-image:url('${img}');${sq ? 'background-size:300% 300%;' : ''}background-position:${sq ? (i % 3) * 50 : [26.9, 50, 73.1][i % 3]}% ${Math.floor(i / 3) * 50}%"></i>`;
        if (emp) c.onclick = () => { o.sfx('tick'); o.send('rot', { i }); };
        box.appendChild(c); cells.push(c);
      }
      return {
        update(v, done) { v.r.forEach((q, i) => { cells[i].firstChild.style.transform = `rotate(${q * 90}deg)`; cells[i].classList.toggle('ok', !emp && !q); }); box.classList.toggle('done', !!done); },
        stop() {},
      };
    },
  };

  // ---------- 6. Рояль Лины: эмпат слышит мелодию и видит её контур, детектив играет на клавишах без подписей ----------
  const NOTE = [262, 294, 330, 349, 392, 440, 494, 523];
  const ping = (i, when = 0) => { if (typeof SFX === 'undefined' || !SFX.ac) return; SFX.tone(NOTE[i], 0.9, { type: 'triangle', vol: 0.22, when, attack: 0.005 }); SFX.tone(NOTE[i] * 2, 0.5, { type: 'sine', vol: 0.05, when }); };
  P.piano = {
    t: 'Рояль Лины', who: { det: 'Играешь', emp: 'Слышишь мелодию' },
    init: () => { const seq = [rnd(3) + 2]; while (seq.length < 6) { let n; do { n = Math.max(0, Math.min(7, seq[seq.length - 1] + rnd(5) - 2)); } while (n === seq[seq.length - 1]); seq.push(n); } return { seq, in: 0, bad: 0, last: null, k: 0 }; },
    act(v, r, m) {
      if (m.op !== 'key' || r !== 'det') return false; const k = m.i | 0; if (k < 0 || k > 7) return false;
      v.k++; v.last = k;
      if (k === v.seq[v.in]) { v.in++; return v.in >= v.seq.length; }
      v.in = k === v.seq[0] ? 1 : 0; v.bad++; return false;
    },
    mount(el, o) {
      const det = o.role === 'det', seq = o.v0.seq;
      el.innerHTML = det
        ? `<p class="pz-tip">Клавиши без подписей, ноты стёрты. Мелодию слышит только <b>${o.names.emp}</b> — она подскажет: выше, ниже, на сколько. Сыграй 6 нот подряд.</p>
           <div class="pz-slots">${seq.map(() => '<i></i>').join('')}</div><div class="pz-keys">${NOTE.map((_, i) => `<button class="pz-key" data-i="${i}"></button>`).join('')}</div>`
        : `<p class="pz-tip">Ты слышишь, как Лина играла это сотни раз. Включи мелодию и веди <b>${o.names.det}</b>: он видит клавиши, но не знает нот. Линия — как звучит мелодия.</p>
           <div class="pz-slots">${seq.map(() => '<i></i>').join('')}</div><svg class="pz-contour" viewBox="0 0 120 64" preserveAspectRatio="none">${NOTE.map((_, n) => `<line x1="0" x2="120" y1="${58 - n * 7}" y2="${58 - n * 7}"/>`).join("")}<polyline points="${seq.map((n, i) => `${10 + i * 20},${58 - n * 7}`).join(' ')}"/>${seq.map((n, i) => `<circle cx="${10 + i * 20}" cy="${58 - n * 7}" r="3.4"/>`).join('')}</svg>
           <div class="pz-turn"><button class="nr-btn alt" id="pzPlay"><i class="pz-spk"></i>Слушать мелодию</button></div><p class="pz-sub">Слева направо: первая клавиша — самая левая, восьмая — самая правая.</p>`;
      const slots = [...el.querySelectorAll('.pz-slots i')]; let lastK = 0;
      if (det) el.querySelectorAll('.pz-key').forEach((b) => (b.onclick = () => { ping(+b.dataset.i); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); o.send('key', { i: +b.dataset.i }); }));
      else $('#pzPlay', el).onclick = () => seq.forEach((n, i) => { ping(n, i * 0.42); const c = el.querySelectorAll('.pz-contour circle')[i]; setTimeout(() => { c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 380); }, i * 420); });
      return {
        update(v) {
          slots.forEach((x, i) => x.classList.toggle('on', i < v.in));
          if (v.k !== lastK) { if (!det && lastK && v.last != null) ping(v.last); lastK = v.k; }
        },
        stop() {},
      };
    },
  };

  // ---------- 7. Взлом облака: детектив видит лёд, эмпат ведёт «призрак» Лины по сетке, не видя ловушек ----------
  P.hack = {
    t: 'Чёрный лёд', who: { det: 'Видишь ловушки', emp: 'Ведёшь призрак' },
    init: () => {
      const n = 6, start = n * (n - 1), goal = n - 1;
      const ok = (tr) => { const seen = new Set([start]), q = [start]; while (q.length) { const c = q.shift(); if (c === goal) return true; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => { const x = (c % n) + dx, y = Math.floor(c / n) + dy, j = y * n + x; if (x < 0 || y < 0 || x >= n || y >= n || tr.includes(j) || seen.has(j)) return; seen.add(j); q.push(j); }); } return false; };
      let traps; do { traps = shuffle([...Array(n * n).keys()].filter((i) => i !== start && i !== goal && i !== start + 1 && i !== start - n)).slice(0, 13); } while (!ok(traps));
      return { n, traps, pos: start, start, goal, hits: 0, hit: -1, path: [start] };
    },
    act(v, r, m) {
      if (m.op !== 'mv' || r !== 'emp') return false;
      const d = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] }[m.d]; if (!d) return false;
      const x = (v.pos % v.n) + d[0], y = Math.floor(v.pos / v.n) + d[1]; if (x < 0 || y < 0 || x >= v.n || y >= v.n) return false;
      const j = y * v.n + x;
      if (v.traps.includes(j)) { v.hits++; v.hit = j; v.pos = v.start; v.path = [v.start]; return false; }
      v.pos = j; v.path.push(j); return j === v.goal;
    },
    mount(el, o) {
      const emp = o.role === 'emp', n = o.v0.n;
      el.innerHTML = `<p class="pz-tip">${emp
        ? `Ты ведёшь призрак Лины к ядру облака. Лёд невидим — ловушки видит только <b>${o.names.det}</b>. Шаг в ловушку — и всё сначала.`
        : `Ты видишь чёрный лёд — <b style="color:#ff5e7a">красные узлы</b>. Призрак ведёт <b>${o.names.emp}</b>, но она их не видит. Командуй: «вверх, вправо…»`}</p>
        <div class="pz-net" style="--n:${n}">${[...Array(n * n)].map((_, i) => `<i data-i="${i}"></i>`).join('')}</div>
        ${emp ? '<div class="pz-pad"><button data-d="u">↑</button><button data-d="l">←</button><button data-d="r">→</button><button data-d="d">↓</button></div>' : ''}<p class="pz-sub pz-hits"></p>`;
      const cells = [...el.querySelectorAll('.pz-net i')]; let hits = 0;
      if (emp) el.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { o.sfx('tick'); o.send('mv', { d: b.dataset.d }); }));
      return {
        update(v, done) {
          cells.forEach((c, i) => { c.className = ''; if (!emp && v.traps.includes(i)) c.classList.add('trap'); if (v.path.includes(i)) c.classList.add('path'); if (i === v.goal) c.classList.add('goal'); if (i === v.pos) c.classList.add('me'); });
          if (v.hits !== hits) { hits = v.hits; o.sfx('fail'); const c = cells[v.hit]; if (c) { c.classList.add('boom'); } el.querySelector('.pz-net').classList.remove('shake'); void el.offsetWidth; el.querySelector('.pz-net').classList.add('shake'); }
          el.querySelector('.pz-hits').textContent = v.hits ? `Срабатываний льда: ${v.hits}` : '';
          if (done) el.querySelector('.pz-net').classList.add('done');
        },
        stop() {},
      };
    },
  };

  // ---------- 8. Прошлое и настоящее: эмпат видит комнату в памяти Лины, детектив ищет отличия в настоящей ----------
  P.diff = {
    t: 'Тогда и сейчас', who: { det: 'Видишь настоящее', emp: 'Видишь её память' },
    init: (H) => ({ img: H.pz.img, past: H.pz.past, w: H.pz.w, h: H.pz.h, spots: H.pz.spots, found: [], miss: 0, tap: null }),
    act(v, r, m) {
      if (m.op !== 'tap' || r !== 'det') return false;
      const x = +m.x, y = +m.y; v.tap = [x, y, (v.tap ? v.tap[2] : 0) + 1];
      const i = v.spots.findIndex((p, j) => !v.found.includes(j) && Math.hypot(p.x - x, p.y - y) < 110);
      if (i < 0) { v.miss++; return false; }
      v.found.push(i); return v.found.length >= v.spots.length;
    },
    mount(el, o) {
      const emp = o.role === 'emp', V = o.v0, src = o.art.url(emp && V.past && o.art.has(V.past) ? V.past : V.img), real = !emp || (V.past && o.art.has(V.past));
      el.innerHTML = `<p class="pz-tip">${emp
        ? `Ты видишь комнату такой, какой её помнит Лина — тёплой, вчерашней. Призрачные метки — то, что было <b>тогда</b>. Расскажи <b>${o.names.det}</b>, где искать: он видит комнату сейчас.`
        : `Ты видишь комнату сейчас. <b>${o.names.emp}</b> видит её в памяти Лины. Нажимай туда, где, по её словам, что-то изменилось.`}</p>
        <div class="pz-room${emp && !real ? ' mem' : ''}" style="aspect-ratio:${V.w}/${V.h}"><img src="${src}" alt="">${V.spots.map((p, i) => `<div class="pz-spot${((emp && real && p.px ? p.px : p.x) / V.w) < 0.16 ? ' eL' : ((emp && real && p.px ? p.px : p.x) / V.w) > 0.84 ? ' eR' : ''}" data-i="${i}" style="left:${((emp && real && p.px ? p.px : p.x) / V.w) * 100}%;top:${((emp && real && p.py ? p.py : p.y) / V.h) * 100}%"><i></i><span></span></div>`).join('')}<b class="pz-tapfx"></b></div>
        <p class="pz-sub pz-cnt"></p>`;
      const room = $('.pz-room', el), spots = [...el.querySelectorAll('.pz-spot')], fx = $('.pz-tapfx', el); let tapN = 0;
      if (!emp) room.onclick = (e) => { const R = room.getBoundingClientRect(); o.sfx('tick'); o.send('tap', { x: Math.round(((e.clientX - R.left) / R.width) * V.w), y: Math.round(((e.clientY - R.top) / R.height) * V.h) }); };
      return {
        update(v, done) {
          spots.forEach((d, i) => { const f = v.found.includes(i); d.classList.toggle('ghost', emp && !f); d.classList.toggle('on', f); $('span', d).textContent = f ? v.spots[i].now : emp ? v.spots[i].then : ''; });
          $('.pz-cnt', el).textContent = `Найдено отличий: ${v.found.length} из ${v.spots.length}${v.miss ? ` · мимо: ${v.miss}` : ''}`;
          if (v.tap && v.tap[2] !== tapN) { tapN = v.tap[2]; fx.style.left = `${(v.tap[0] / V.w) * 100}%`; fx.style.top = `${(v.tap[1] / V.h) * 100}%`; fx.classList.remove('go'); void fx.offsetWidth; fx.classList.add('go'); }
          room.classList.toggle('done', !!done);
        },
        stop() {},
      };
    },
  };

  return P;
})();
