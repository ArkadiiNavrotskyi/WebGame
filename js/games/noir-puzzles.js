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
      const cv = $('canvas', el), g = cv.getContext('2d'); let v = o.v0, raf = 0, t0 = performance.now(), mine = null, lastSend = 0, pend = null;
      if (emp) {
        const f = $('.f', el), a = $('.a', el); f.value = v.f; a.value = v.a;
        const push = () => { mine = { f: +f.value, a: +a.value }; const out = () => ({ f: mine.f, am: mine.a }); const now = performance.now(); if (now - lastSend > 120) { lastSend = now; o.send('set', out()); } else { clearTimeout(pend); pend = setTimeout(() => { lastSend = performance.now(); o.send('set', out()); }, 130); } };
        f.oninput = push; a.oninput = push;
      }
      const draw = () => {
        const W = (cv.width = cv.clientWidth * 2), H = (cv.height = cv.clientHeight * 2), t = (performance.now() - t0) / 1000;
        g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2; for (let x = 0; x < W; x += W / 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
        const wave = (fq, am, col, noise, w) => {
          g.beginPath(); g.lineWidth = w; g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 14;
          for (let x = 0; x <= W; x += 4) { const u = x / W, y = H / 2 + Math.sin(u * Math.PI * 2 * fq + t * 2) * am * H * 0.42 + (noise ? (Math.sin(u * 91 + t * 13) + Math.sin(u * 37 - t * 7)) * noise * H * 0.05 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke(); g.shadowBlur = 0;
        };
        const cur = mine || v;
        if (!emp) wave(v.tf, v.ta, '#5ee7ff', 0, 5);
        wave(cur.f, cur.a, '#ff5ec8', emp ? Math.max(0, 1 - v.m) * 1.2 : 0.2, 4);
        raf = requestAnimationFrame(draw);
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
            $('.pz-ab.top', el).textContent = AB; $('.pz-ab.bot', el).textContent = shift(AB, v.s); $('.pz-k', el).textContent = `ключ ${v.s}`;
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
        c.innerHTML = `<i style="background-image:url('${img}');background-position:${[26.9, 50, 73.1][i % 3]}% ${Math.floor(i / 3) * 50}%"></i>`;
        if (emp) c.onclick = () => { o.sfx('tick'); o.send('rot', { i }); };
        box.appendChild(c); cells.push(c);
      }
      return {
        update(v, done) { v.r.forEach((q, i) => { cells[i].firstChild.style.transform = `rotate(${q * 90}deg)`; cells[i].classList.toggle('ok', !emp && !q); }); box.classList.toggle('done', !!done); },
        stop() {},
      };
    },
  };

  return P;
})();
