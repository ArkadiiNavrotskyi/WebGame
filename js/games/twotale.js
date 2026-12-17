'use strict';
// «История на двоих» — тест: Эйра и Гарок, «Мельница у Зимнего ручья», одна головоломка.
// Ход 0 (Claude): серая заготовка без картинок — физика, камера, головоломка, сеть, сенсорное управление.
// Картинки Codex подключаются позже по art/twotale/registry.json (см. «История на двоих/CLAUDE.md»).
// Сеть: каждый сам считает своего героя и шлёт позицию; состояние головоломки хранит и меняет только ведущий.
(() => {
  const TT = window.TwoTale, L = TT.LEVEL;
  const KEY = 'twotale_v1';
  const PHYS = {
    eira: { w: 56, h: 150, speed: 430, acc: 3400, dec: 4200, air: 2300, jumpH: 255, g: 2800 },
    garok: { w: 86, h: 190, speed: 370, acc: 2700, dec: 3600, air: 1800, jumpH: 160, g: 3000 },
  };
  const NAME = { eira: 'Эйра', garok: 'Гарок' };
  const TINT = { eira: '#9fdcff', garok: '#ffb04a' };
  const rid = () => Math.random().toString(36).slice(2, 10);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const toward = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
  // детерминированный случайный ряд для декораций (одинаковый у обоих игроков)
  const srand = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---------- атласы героев от Codex (art/twotale/registry.json) ----------
  const ART = 'art/twotale/';
  const SPRK = 150 / 280; // мировых единиц на пиксель атласа: Эйра 280 px = 150, Гарок 364 px ≈ 195
  let sprites = null;
  function loadSprites(half) {
    if (sprites) return sprites;
    const v = '?v=' + (window.CONFIG ? CONFIG.version : 0);
    sprites = fetch(ART + 'registry.json' + v).then((r) => (r.ok ? r.json() : [])).then((list) => Promise.all(list.filter((e) => e.kind === 'atlas').map((e) => new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        if (!half) return res([e.id, { img: im, k: 1, e }]);
        // на телефоне герой на экране ~130 px: половины разрешения хватает, а памяти нужно вчетверо меньше
        const c = document.createElement('canvas'); c.width = im.width >> 1; c.height = im.height >> 1;
        const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(im, 0, 0, c.width, c.height);
        res([e.id, { img: c, k: 0.5, e }]);
      };
      im.onerror = () => res(null);
      im.src = ART + e.file + v;
    })))).then((arr) => Object.fromEntries(arr.filter(Boolean)));
    sprites.catch(() => { sprites = null; });
    return sprites;
  }

  let cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    const s = document.createElement('style');
    s.textContent = `
.tt-ui{position:fixed;inset:0;pointer-events:none;z-index:5;font-family:inherit;color:#f4ecff}
.tt-goal{position:absolute;top:calc(env(safe-area-inset-top) + 12px);left:50%;transform:translateX(-50%);max-width:70vw;
  padding:7px 16px;border-radius:18px;background:rgba(18,16,44,.55);backdrop-filter:blur(4px);font-size:15px;text-align:center;
  border:1px solid rgba(255,255,255,.12);transition:opacity .4s}
.tt-reset{position:absolute;top:calc(env(safe-area-inset-top) + 10px);right:calc(env(safe-area-inset-right) + 12px);pointer-events:auto;
  width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(18,16,44,.55);color:#fff;font-size:20px}
.tt-joy{position:absolute;left:0;bottom:0;width:48%;height:78%;pointer-events:auto;touch-action:none}
.tt-knob{position:absolute;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:2px solid rgba(255,255,255,.25);
  background:radial-gradient(circle,rgba(255,255,255,.12),rgba(255,255,255,.02));display:none}
.tt-knob i{position:absolute;left:50%;top:50%;width:50px;height:50px;margin:-25px 0 0 -25px;border-radius:50%;background:rgba(255,255,255,.35)}
.tt-btn{position:absolute;pointer-events:auto;touch-action:none;border-radius:50%;border:2px solid rgba(255,255,255,.28);
  background:rgba(24,20,60,.5);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none}
.tt-jump{width:92px;height:92px;right:calc(env(safe-area-inset-right) + 22px);bottom:calc(env(safe-area-inset-bottom) + 26px);font-size:30px}
.tt-act{width:76px;height:76px;right:calc(env(safe-area-inset-right) + 128px);bottom:calc(env(safe-area-inset-bottom) + 70px);font-size:24px;opacity:.35;transition:opacity .2s,box-shadow .2s}
.tt-act.on{opacity:1;box-shadow:0 0 22px var(--tt-c)}
.tt-act small{position:absolute;top:100%;margin-top:4px;font-size:13px;white-space:nowrap;text-shadow:0 1px 3px #000}
.tt-key{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 18px);left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:14px;
  background:rgba(18,16,44,.55);font-size:15px;opacity:0;transition:opacity .2s}
.tt-key.on{opacity:1}
.tt-key b{display:inline-block;min-width:22px;padding:1px 6px;margin-right:6px;border-radius:6px;background:rgba(255,255,255,.18)}
`;
    document.head.appendChild(s);
  }

  // ---------------- декорации (заглушки до картинок Codex) ----------------
  function scenery() {
    const r = srand(7);
    const far = [], mid = [], firs = [], front = [], stars = [];
    for (let x = -2600; x < 4200; x += 120 + r() * 160) far.push([x, 560 - r() * 300]);
    for (let x = -1800; x < 5200; x += 70 + r() * 90) mid.push([x, 120 + r() * 160, 0.7 + r() * 0.6]);
    for (let x = -200; x < 5000; x += 160 + r() * 240) if (!(x > 2150 && x < 2400)) firs.push([x, 70 + r() * 90]);
    for (let x = -600; x < 7000; x += 260 + r() * 420) front.push([x, 0.8 + r() * 0.7, r() < 0.5 ? -1 : 1]);
    for (let i = 0; i < 90; i++) stars.push([r(), r() * 0.5, 0.5 + r() * 1.4, r() * 6]);
    return { far, mid, firs, front, stars };
  }

  function create(ctx) {
    css();
    const me = ctx.role || 'eira', other = me === 'eira' ? 'garok' : 'eira', host = ctx.isHost;
    const touch = !!ctx.me.touch;
    const cv = ctx.canvas, g = cv.getContext('2d');
    let W = 1, Hh = 1, dpr = 1, sc = 1, dead = false;
    const lite = touch; // на телефоне меньше частиц
    function resize() {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; Hh = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(Hh * dpr);
      sc = Hh / (W / Hh < 1.5 ? 1000 : 940); vign = null;
    }
    let vign = null;
    resize(); addEventListener('resize', resize);
    const S = scenery();
    let SPR = null;
    loadSprites(lite).then((s) => { if (!dead && Object.keys(s).length) SPR = s; }).catch(() => {});

    // ---------- состояние головоломки ----------
    let st = TT.newState(); st.run = rid();
    if (host) { const s = Store.get(KEY, null); if (s && s.steps && s.lift && !s.gate) { st = s; st.run = rid(); } }
    let liftPrev = st.lift.y;

    // ---------- герои ----------
    function hero(role) {
      const s = L.spawn[role];
      return { role, x: s.x, y: s.y, vx: 0, vy: 0, face: 1, ground: 'solid', coyote: 0, buf: 0, cut: false, castT: 0, landT: 0, phase: 0, anim: 'idle', cloak: 0, snaps: [] };
    }
    const A = hero(me), B = hero(other);
    function respawn(c) { const s = L.spawn[c.role]; Object.assign(c, { x: s.x, y: s.y, vx: 0, vy: 0, ground: 'solid' }); }

    // ---------- ввод ----------
    const keys = new Set(); let jumpEdge = false, joyX = 0, tJump = false;
    const JUMP = ['Space', 'KeyW', 'ArrowUp'], ACT = ['KeyE', 'KeyF', 'Enter'];
    function onKey(e) {
      if (dead) return;
      if (e.type === 'keydown') {
        if (JUMP.includes(e.code) && !keys.has(e.code)) jumpEdge = true;
        if (ACT.includes(e.code) && !e.repeat) doAction();
        keys.add(e.code);
        if (JUMP.includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault();
      } else keys.delete(e.code);
    }
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    const onBlur = () => { keys.clear(); joyX = 0; tJump = false; };
    addEventListener('blur', onBlur);
    function input() {
      let x = joyX;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      const r = { x: clamp(x, -1, 1), edge: jumpEdge, held: tJump || JUMP.some((k) => keys.has(k)) };
      jumpEdge = false;
      return r;
    }

    // ---------- интерфейс поверх холста ----------
    const ui = h(`<div class="tt-ui">
      <div class="tt-goal"></div>
      <button class="tt-reset" title="Начать заново">↺</button>
      ${touch ? '<div class="tt-joy"><div class="tt-knob"><i></i></div></div><div class="tt-btn tt-jump">⤒</div><div class="tt-btn tt-act"><span>✦</span><small></small></div>' : '<div class="tt-key"></div>'}
    </div>`);
    ctx.ui.appendChild(ui);
    const $goal = ui.querySelector('.tt-goal'), $act = ui.querySelector('.tt-act'), $key = ui.querySelector('.tt-key');
    if ($act) $act.style.setProperty('--tt-c', TINT[me]);
    ui.querySelector('.tt-reset').onclick = () => ctx.modal({
      title: 'Начать заново?', text: 'Головоломка вернётся в начало у вас обоих.',
      buttons: [{ label: 'Заново', onClick: () => (host ? doReset() : ctx.send({ k: 'reset' })) }, { label: 'Отмена', ghost: true }],
    });
    if (touch) {
      const joy = ui.querySelector('.tt-joy'), knob = ui.querySelector('.tt-knob'), dot = knob.firstChild;
      let jid = null, ox = 0, oy = 0;
      joy.addEventListener('pointerdown', (e) => { jid = e.pointerId; ox = e.clientX; oy = e.clientY; joy.setPointerCapture(jid); knob.style.display = 'block'; knob.style.left = ox + 'px'; knob.style.top = oy + 'px'; dot.style.transform = ''; e.preventDefault(); });
      joy.addEventListener('pointermove', (e) => {
        if (e.pointerId !== jid) return;
        const dx = clamp(e.clientX - ox, -55, 55);
        joyX = Math.abs(dx) < 10 ? 0 : clamp(dx / 45, -1, 1);
        dot.style.transform = `translate(${dx}px,${clamp(e.clientY - oy, -30, 30)}px)`;
      });
      const up = (e) => { if (e.pointerId !== jid) return; jid = null; joyX = 0; knob.style.display = 'none'; };
      joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up);
      const jb = ui.querySelector('.tt-jump');
      jb.addEventListener('pointerdown', (e) => { jumpEdge = true; tJump = true; jb.setPointerCapture(e.pointerId); e.preventDefault(); });
      const jup = () => { tJump = false; };
      jb.addEventListener('pointerup', jup); jb.addEventListener('pointercancel', jup);
      $act.addEventListener('pointerdown', (e) => { doAction(); e.preventDefault(); });
    }
    let shownAct = '', shownGoal = '';
    function updateUI(a) {
      const label = a && a.act ? a.label : '';
      if (label !== shownAct) {
        shownAct = label;
        if ($act) { $act.classList.toggle('on', !!label); $act.querySelector('small').textContent = label; $act.querySelector('span').textContent = label ? (me === 'eira' ? '❄' : '🔥') : '✦'; }
        if ($key) { $key.classList.toggle('on', !!label); if (label) $key.innerHTML = `<b>E</b>${label}`; }
      }
      const gl = TT.goal(st);
      if (gl !== shownGoal) { shownGoal = gl; $goal.textContent = gl; }
    }

    // ---------- реплики над героем ----------
    const says = [];
    function say(c, text, t = 2.6) { says.push({ c, text, t, max: t }); if (says.length > 3) says.shift(); }

    // ---------- действия и сеть ----------
    function doAction() {
      if (dead) return;
      const a = TT.available(me, A, st);
      if (!a) return;
      if (a.hint) { say(A, a.hint); return; }
      A.castT = 0.5;
      if (host) { if (!applyAct(me, a.act, a.id, A, 0)) say(A, '…'); }
      else ctx.send({ k: 'act', act: a.act, id: a.id || null, x: Math.round(A.x), y: Math.round(A.y) });
    }
    function applyAct(role, act, id, pos, slack) {
      const ev = TT.apply(st, role, act, id, pos, slack);
      if (!ev) return false;
      commit(ev); return true;
    }
    function commit(ev) {
      if (host) Store.set(KEY, st);
      playEvents(ev);
      ctx.send({ k: 'st', s: st, ev });
    }
    function doReset() {
      st = TT.newState(); st.run = rid(); liftPrev = st.lift.y; crackT = { s1: 0, s2: 0 }; finaleT = -1;
      Store.set(KEY, st); respawn(A);
      playEvents([{ e: 'reset' }]);
      ctx.send({ k: 'st', s: st, ev: [{ e: 'reset' }] });
    }
    function sendState() { if (host) ctx.send({ k: 'st', s: st }); }

    function onMsg(d) {
      if (!d || dead) return;
      if (d.k === 'p') { B.snaps.push({ t: performance.now(), ...d }); if (B.snaps.length > 10) B.snaps.shift(); return; }
      if (host) {
        if (d.k === 'act') { if (!applyAct(other, d.act, d.id, { x: d.x, y: d.y }, 50)) sendState(); }
        else if (d.k === 'hi') sendState();
        else if (d.k === 'reset') doReset();
        return;
      }
      if (d.k === 'st' && d.s) {
        const s = d.s;
        if (s.run !== st.run || s.rev > st.rev) {
          const ly = st.lift.y; st = s;
          if (Math.abs(ly - s.lift.y) < 60) st.lift.y = ly + (s.lift.y - ly) * 0.5;
          if (d.ev) playEvents(d.ev);
        } else if (s.rev === st.rev) {
          // сердцебиение ведущего: мягко подтянуть подъёмник
          const dy = s.lift.y - st.lift.y;
          st.lift.y += Math.abs(dy) > 60 ? dy : dy * 0.5;
        }
      }
    }
    if (!host) ctx.send({ k: 'hi' });

    // ---------- частицы ----------
    const parts = [];
    const MAXP = lite ? 220 : 520;
    function emit(n, o) {
      for (let i = 0; i < n && parts.length < MAXP; i++) {
        const a = (o.ang ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
        const sp = (o.sp || 200) * (0.4 + Math.random() * 0.8);
        parts.push({
          x: o.x + (Math.random() - 0.5) * (o.w || 0), y: o.y + (Math.random() - 0.5) * (o.h || 0),
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g ?? 0, life: 0, max: (o.life || 0.8) * (0.6 + Math.random() * 0.7),
          size: (o.size || 6) * (0.6 + Math.random() * 0.8), col: o.col, kind: o.kind || 'dot', drag: o.drag ?? 1.5, rot: Math.random() * 6,
        });
      }
    }
    const ICE = '#bfe9ff', FIRE = '#ffae45', GOLD = '#ffd77a';
    const waves = [];
    function wave(x, y, col, r = 260) { waves.push({ x, y, col, t: 0, r }); }
    let crystalT = st.crystal ? 1 : 0, gateT = st.gate ? 1 : 0, finaleT = -1, shake = 0;
    const flash = {}; // свечение ступеней/рун после события
    function playEvents(ev) {
      for (const e of ev) {
        const st0 = e.id && L.steps[e.id];
        switch (e.e) {
          case 'ignite':
            emit(60, { x: L.crystal.x, y: L.crystal.y - 60, sp: 420, col: FIRE, life: 1, size: 7, kind: 'spark', g: -200 });
            wave(L.crystal.x, L.crystal.y - 60, FIRE); SFX.play('magic'); SFX.tone(140, 0.8, { type: 'triangle', vol: 0.2, slide: 60 });
            break;
          case 'thaw':
            emit(40, { x: L.fall.x + 40, y: 620, w: 80, h: 540, sp: 60, col: '#e8f0ff', life: 2, size: 26, kind: 'steam', g: -40 });
            setTimeout(() => SFX.play('water'), 300);
            break;
          case 'freeze':
            emit(46, { x: st0.x + st0.w / 2, y: st0.y, w: st0.w, sp: 260, col: ICE, life: 0.9, size: 6, kind: 'shard', g: 300 });
            wave(st0.x + st0.w / 2, st0.y, ICE, 180); flash[e.id] = 1;
            SFX.tone(1568, 0.35, { vol: 0.12 }); SFX.tone(2093, 0.5, { vol: 0.08, when: 0.06 }); SFX.noise(0.25, { vol: 0.1, freq: 6000, type: 'highpass' });
            break;
          case 'melt':
            emit(30, { x: st0.x + st0.w / 2, y: st0.y, w: st0.w, sp: 70, col: '#eef4ff', life: 1.6, size: 24, kind: 'steam', g: -60 });
            emit(20, { x: st0.x + st0.w / 2, y: st0.y, w: st0.w, sp: 220, col: FIRE, life: 0.6, size: 5, kind: 'spark' });
            SFX.noise(0.7, { vol: 0.16, freq: 1800, sweep: -1200 });
            break;
          case 'crack':
            emit(10, { x: st0.x + st0.w / 2, y: st0.y, w: st0.w, sp: 160, col: ICE, life: 0.6, size: 4, kind: 'shard', g: 600 });
            SFX.tone(900, 0.08, { type: 'square', vol: 0.05 }); say(B.role === 'garok' ? B : A, 'Тяжеловат я для льда…', 2);
            break;
          case 'shatter':
            emit(34, { x: st0.x + st0.w / 2, y: st0.y, w: st0.w, sp: 300, col: ICE, life: 0.9, size: 6, kind: 'shard', g: 900 });
            SFX.play('splash');
            break;
          case 'lever': SFX.play('door'); SFX.tone(e.up ? 330 : 220, 0.2, { type: 'triangle', vol: 0.1 }); break;
          case 'rune': {
            const R = L.runes[e.id], col = e.id === 'c' ? ICE : FIRE;
            wave(R.x, R.y - 60, col, 220); flash['r' + e.id] = 1;
            emit(36, { x: R.x, y: R.y - 60, sp: 260, col, life: 1, size: 6, kind: e.id === 'c' ? 'shard' : 'spark', g: e.id === 'c' ? 200 : -200 });
            SFX.play('chime');
            break;
          }
          case 'gate':
            finaleT = 0; shake = 0.5;
            wave(L.gate.x + 35, 200, ICE, 900); setTimeout(() => wave(L.gate.x + 35, 200, GOLD, 900), 250);
            emit(lite ? 14 : 26, { x: L.gate.x + 35, y: 260, w: 120, h: 160, sp: 70, col: '#f2f4ff', life: 2.2, size: 26, kind: 'steam', g: -50 });
            SFX.play('win');
            break;
          case 'reset': respawn(A); finaleT = -1; parts.length = 0; break;
        }
      }
    }

    // ---------- физика ----------
    function solids() { const s = L.solids.slice(); if (!st.gate) s.push(L.gate); return s; }
    function platforms() {
      const p = [];
      for (const id in L.steps) if (st.steps[id] !== 'water') p.push({ ...L.steps[id], id });
      p.push({ x: L.lift.x, y: st.lift.y, w: L.lift.w, h: L.lift.h, id: 'lift' });
      return p;
    }
    const hits = (c, P, s) => c.x - P.w / 2 < s.x + s.w && c.x + P.w / 2 > s.x && c.y - P.h < s.y + s.h && c.y > s.y;
    function step(c, dt, inp) {
      const P = PHYS[c.role];
      const target = inp.x * P.speed;
      const speeding = target !== 0 && Math.sign(target) === Math.sign(c.vx || target) && Math.abs(target) >= Math.abs(c.vx);
      c.vx = toward(c.vx, target, (c.ground ? (speeding ? P.acc : P.dec) : P.air) * dt);
      if (inp.x) c.face = Math.sign(inp.x);
      c.coyote = c.ground ? 0.1 : c.coyote - dt;
      c.buf = inp.edge ? 0.14 : c.buf - dt;
      if (c.buf > 0 && c.coyote > 0) {
        c.vy = -Math.sqrt(2 * P.g * P.jumpH); c.buf = 0; c.coyote = 0; c.ground = null; c.cut = false;
        emit(6, { x: c.x, y: c.y, w: P.w, sp: 80, col: '#e8eefc', life: 0.5, size: 5, kind: 'dust', ang: -Math.PI / 2 });
        SFX.noise(0.12, { vol: 0.05, freq: 900 });
      }
      if (!inp.held && c.vy < 0 && !c.cut) { c.vy *= 0.45; c.cut = true; }
      c.vy = Math.min(1500, c.vy + P.g * (c.vy > 0 ? 1.35 : 1) * dt);

      const S = solids();
      c.x += c.vx * dt;
      for (const s of S) if (hits(c, P, s)) { c.x = c.vx > 0 || (c.vx === 0 && c.x < s.x + s.w / 2) ? s.x - P.w / 2 - 0.01 : s.x + s.w + P.w / 2 + 0.01; c.vx = 0; }

      const prevY = c.y, wasGround = c.ground, fallV = c.vy;
      c.y += c.vy * dt; c.ground = null;
      for (const s of S) if (hits(c, P, s)) {
        if (c.vy > 0) { c.y = s.y; c.vy = 0; c.ground = 'solid'; } else if (c.vy < 0) { c.y = s.y + s.h + P.h + 0.01; c.vy = 0; }
      }
      if (c.vy >= 0) for (const p of platforms()) {
        if (c.x + P.w / 2 > p.x && c.x - P.w / 2 < p.x + p.w && prevY <= p.y + 1 && c.y >= p.y) { c.y = p.y; c.vy = 0; c.ground = p.id; }
      }
      if (c.ground && !wasGround && fallV > 450) {
        c.landT = 0.2;
        emit(fallV > 900 ? 12 : 6, { x: c.x, y: c.y, w: P.w, sp: 120, col: '#e8eefc', life: 0.5, size: 6, kind: 'dust', ang: -Math.PI / 2, spread: 2.4 });
        SFX.noise(0.1, { vol: c.role === 'garok' ? 0.1 : 0.05, freq: c.role === 'garok' ? 500 : 1200 });
        if (c.role === 'garok' && fallV > 900) shake = Math.max(shake, 0.15);
      }
      if (c.y > L.bottom + 300) respawn(c);
    }
    function animOf(c) {
      if (c.castT > 0) return 'cast';
      if (!c.ground) return c.vy < -60 ? 'jump' : 'fall';
      if (c.landT > 0) return 'land';
      return Math.abs(c.vx) > 40 ? 'run' : 'idle';
    }

    // удалённый герой: показываем с задержкой 110 мс, между двумя снимками
    function remote(dt) {
      const sn = B.snaps; if (!sn.length) return;
      const rt = performance.now() - 110;
      let a = sn[0], b = sn[sn.length - 1];
      for (let i = 0; i < sn.length - 1; i++) if (sn[i].t <= rt && sn[i + 1].t >= rt) { a = sn[i]; b = sn[i + 1]; break; }
      let x, y;
      if (rt >= b.t) { const k = Math.min(0.15, (rt - b.t) / 1000); x = b.x + b.vx * k; y = b.y + Math.min(0, b.vy) * k; }
      else if (b === a) { x = a.x; y = a.y; }
      else { const k = clamp((rt - a.t) / (b.t - a.t), 0, 1); x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k; }
      if (b.on === 'lift') y = st.lift.y; // на подъёмнике — ровно по своему подъёмнику, без дрожи
      if (Math.hypot(x - B.x, y - B.y) > 400) { B.x = x; B.y = y; } else { B.x += (x - B.x) * Math.min(1, dt * 18); B.y += (y - B.y) * Math.min(1, dt * 18); }
      if (B.anim !== 'jump' && b.a === 'jump') emit(5, { x: B.x, y: B.y, w: PHYS[B.role].w, sp: 80, col: '#e8eefc', life: 0.5, size: 5, kind: 'dust' });
      if (b.a === 'land' && B.anim !== 'land') emit(6, { x: B.x, y: B.y, w: PHYS[B.role].w, sp: 110, col: '#e8eefc', life: 0.5, size: 6, kind: 'dust', spread: 2.4 });
      B.vx = b.vx; B.vy = b.vy; B.face = b.f; B.anim = b.a; B.ground = b.on;
      if (b.c && !B.castOn) B.castT = 0.5; // напарник колдует: проигрываем каст целиком у себя
      B.castOn = !!b.c;
    }

    // ---------- камера ----------
    const cam = { x: A.x + 200, y: 600, look: 0 };
    function camera(dt, snap) {
      const vw = W / sc, vh = Hh / sc;
      cam.look = toward(cam.look, A.face * (Math.abs(A.vx) > 60 ? 170 : 90), 420 * dt);
      let tx = A.x + cam.look, ty = A.y - 170;
      if (st.gate && finaleT >= 0 && finaleT < 3) { tx = tx * 0.5 + (L.gate.x + 35) * 0.5; }
      const k = snap ? 1 : 1 - Math.exp(-dt * 4), ky = snap ? 1 : 1 - Math.exp(-dt * 3);
      cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * ky;
      cam.x = vw >= L.w ? L.w / 2 : clamp(cam.x, vw / 2, L.w - vw / 2);
      cam.y = clamp(cam.y, L.top + vh / 2, L.bottom - vh / 2);
    }
    camera(0, true);

    // ---------- снег ----------
    const snow = [];
    for (let i = 0; i < (lite ? 70 : 170); i++) snow.push({ x: Math.random(), y: Math.random(), d: [0.35, 0.7, 1.25][i % 3], s: Math.random() * 6 });
    let camPrev = { x: cam.x, y: cam.y };

    // ---------- главный цикл ----------
    let sendT = 0, beatT = 0, crackT = { s1: 0, s2: 0 }, wheelA = 0, gearA = 0, T = 0, fps = 60;
    ctx.loop((dt) => {
      if (dead) return;
      T += dt; fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
      // подъёмник (у обоих одинаково)
      TT.liftStep(st, dt);
      const ldy = st.lift.y - liftPrev; liftPrev = st.lift.y;
      if (A.ground === 'lift') A.y += ldy;
      gearA += ldy * 0.02;
      if (TT.flowing(st)) wheelA += dt * 1.6;
      // свой герой
      A.castT -= dt; A.landT -= dt;
      step(A, dt, input());
      A.anim = animOf(A);
      if (A.anim === 'run') A.phase += dt * Math.abs(A.vx) / 38;
      remote(dt);
      if (B.anim === 'run') B.phase += dt * Math.abs(B.vx) / 38;
      B.castT -= dt;
      for (const c of [A, B]) { c.runD = (c.runD || 0) + (c.anim === 'run' ? Math.abs(c.vx) * dt : 0); c.airT = c.ground ? 0 : (c.airT || 0) + dt; }
      // позиция напарнику ~15 раз в секунду
      sendT -= dt;
      if (sendT <= 0) {
        sendT = 1 / 15;
        ctx.send({ k: 'p', x: Math.round(A.x), y: Math.round(A.y), vx: Math.round(A.vx), vy: Math.round(A.vy), f: A.face, a: A.anim, on: A.ground, c: A.castT > 0 ? 1 : 0 });
      }
      if (host) {
        // Гарок на льду: трещина, потом лёд рассыпается
        const G = me === 'garok' ? A : B;
        for (const id of ['s1', 's2']) {
          crackT[id] = G.ground === id ? crackT[id] + dt : 0;
          if ((crackT[id] > 0.35 && st.steps[id] === 'ice') || (crackT[id] > 1.0 && st.steps[id] === 'crack')) { const ev = TT.crack(st, id); if (ev) commit(ev); }
        }
        beatT -= dt;
        const moving = TT.flowing(st) && st.lift.y !== (st.lift.target === 'high' ? L.lift.high : L.lift.low);
        if (beatT <= 0) { beatT = moving ? 0.5 : 2; sendState(); }
      }
      crystalT = toward(crystalT, st.crystal ? 1 : 0, dt * 0.8);
      gateT = toward(gateT, st.gate ? 1 : 0, dt * 0.6);
      if (finaleT >= 0) {
        finaleT += dt;
        if (finaleT > 3.2 && finaleT - dt <= 3.2) ctx.modal({
          title: '✦ Мельница проснулась', text: 'Ворота открыты, тест пройден.<br><span style="font-size:13px">Это серая заготовка: картинки, свет и анимации появятся вместе с работой Codex.</span>',
          buttons: [{ label: 'Пройти ещё раз', onClick: () => (host ? doReset() : ctx.send({ k: 'reset' })) }, { label: 'В хаб', ghost: true, onClick: () => ctx.exit() }],
        });
      }
      for (const k in flash) flash[k] = Math.max(0, flash[k] - dt * 1.2);
      // атмосфера: искры у кристалла и рук Гарока, светлячки-снежинки у Эйры
      if (st.crystal && Math.random() < dt * 8) emit(1, { x: L.crystal.x, y: L.crystal.y - 70, w: 30, sp: 60, col: FIRE, life: 1.2, size: 4, kind: 'spark', g: -120 });
      for (const c of [A, B]) {
        const P = PHYS[c.role];
        if (c.role === 'garok' && Math.random() < dt * (c.castT > 0 ? 40 : 4)) emit(1, { x: c.x + c.face * 40, y: c.y - 95, sp: 50, col: FIRE, life: 0.8, size: 4, kind: 'spark', g: -150 });
        if (c.role === 'eira' && Math.random() < dt * (c.castT > 0 ? 40 : 3)) emit(1, { x: c.x + c.face * 26, y: c.y - 85, w: 20, sp: 40, col: ICE, life: 1, size: 4, kind: 'shard', g: 30 });
        if (c.anim === 'run' && c.ground && Math.random() < dt * 10) emit(1, { x: c.x - c.face * P.w / 2, y: c.y, sp: 60, col: '#e8eefc', life: 0.4, size: 4, kind: 'dust', ang: -Math.PI / 2 - c.face * 0.6, spread: 0.8 });
        c.cloak += ((-c.vx * 0.05 + (c.ground ? 0 : c.vy * 0.02)) - c.cloak) * Math.min(1, dt * 6);
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]; p.life += dt;
        if (p.life >= p.max) { parts.splice(i, 1); continue; }
        p.vx -= p.vx * p.drag * dt; p.vy += p.g * dt - p.vy * p.drag * dt * 0.5; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 3;
      }
      for (let i = waves.length - 1; i >= 0; i--) { waves[i].t += dt; if (waves[i].t > 1.2) waves.splice(i, 1); }
      for (let i = says.length - 1; i >= 0; i--) { says[i].t -= dt; if (says[i].t <= 0) says.splice(i, 1); }
      shake = Math.max(0, shake - dt);
      updateUI(TT.available(me, A, st));
      camera(dt);
      draw(dt);
    });

    // ================= рисование (серая заготовка в будущей палитре) =================
    function draw(dt) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // небо в сумерках
      const sky = g.createLinearGradient(0, 0, 0, Hh);
      sky.addColorStop(0, '#191a45'); sky.addColorStop(0.45, '#3d3f82'); sky.addColorStop(0.78, '#8a6f9c'); sky.addColorStop(1, '#d89a86');
      g.fillStyle = sky; g.fillRect(0, 0, W, Hh);
      for (const [x, y, s, ph] of S.stars) { g.globalAlpha = 0.35 + 0.35 * Math.sin(T * 1.3 + ph); g.fillStyle = '#fff'; g.fillRect(x * W, y * Hh * 0.8, s, s); }
      g.globalAlpha = 1;
      // луна
      g.globalCompositeOperation = 'lighter'; Glow.draw(g, W * 0.78 - cam.x * sc * 0.03, Hh * 0.2, Hh * 0.18, '#ffe6c0', 0.55); g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#fff4de'; g.beginPath(); g.arc(W * 0.78 - cam.x * sc * 0.03, Hh * 0.2, Hh * 0.04, 0, 7); g.fill();

      const sx = shake > 0 ? (Math.random() - 0.5) * 14 * shake : 0, sy = shake > 0 ? (Math.random() - 0.5) * 14 * shake : 0;
      const layer = (f, fn) => { g.save(); g.translate(W / 2 + sx, Hh / 2 + sy); g.scale(sc, sc); g.translate(-cam.x * f, -cam.y * (0.3 + 0.7 * f) - (1 - f) * 140); fn(); g.restore(); };
      // дальние горы (без контура, светлее — воздушная перспектива)
      layer(0.15, () => {
        g.fillStyle = '#7b78b5'; g.beginPath(); g.moveTo(-2700, 1300);
        for (const [x, y] of S.far) g.lineTo(x, y);
        g.lineTo(4300, 1300); g.fill();
        g.fillStyle = 'rgba(235,225,255,.5)';
        for (const [x, y] of S.far) if (y < 360) { g.beginPath(); g.moveTo(x - 50, y + 60); g.lineTo(x, y); g.lineTo(x + 50, y + 60); g.fill(); }
        g.fillStyle = 'rgba(216,154,134,.25)'; g.fillRect(-2700, 560, 7000, 800);
      });
      // средний лес
      layer(0.45, () => {
        g.fillStyle = '#4c4b88';
        for (const [x, hgt, s] of S.mid) fir(x, 760, hgt * 2.2 * s, '#4c4b88', null);
        g.fillStyle = 'rgba(160,150,210,.22)'; g.fillRect(-2000, 700, 8000, 600);
      });

      // ---- игровой слой ----
      g.save(); g.translate(W / 2 + sx, Hh / 2 + sy); g.scale(sc, sc); g.translate(-cam.x, -cam.y);
      // ели позади игровой зоны
      for (const [x, s] of S.firs) fir(x, 905, s * 3.2, '#33336a', 'rgba(232,238,252,.7)');
      drawMill(); drawWheel(); drawFall(); drawLiftFrame();
      drawGround();
      drawSteps(); drawLift(); drawLever(); drawCrystal(); drawRunes(); drawGate(); drawLanterns();
      drawHero(B); drawHero(A);
      drawParts(false);
      // свет поверх (сложение)
      g.globalCompositeOperation = 'lighter';
      for (const [x, y] of L.lanterns) Glow.draw(g, x, y - 150, 190 + Math.sin(T * 7 + x) * 6, '#ffb25c', 0.55);
      for (let i = 0; i < 5; i++) Glow.draw(g, L.mill.x + 70 + i * 70, 900 - 170, 70, '#ffc070', 0.35);
      if (crystalT > 0) Glow.draw(g, L.crystal.x, L.crystal.y - 60, 260 * crystalT, FIRE, 0.75 * crystalT);
      for (const c of [A, B]) {
        const glowA = c.castT > 0 ? 0.55 : 0.22;
        Glow.draw(g, c.x + c.face * (c.role === 'eira' ? 26 : 42), c.y - (c.role === 'eira' ? 85 : 95), (c.role === 'eira' ? 80 : 110) * (c.castT > 0 ? 1.4 : 1), TINT[c.role], glowA);
      }
      for (const k of ['c', 'w']) if (st.runes[k] || flash['r' + k]) Glow.draw(g, L.runes[k].x, L.runes[k].y - 60, 170 + 120 * (flash['r' + k] || 0), k === 'c' ? ICE : FIRE, 0.8);
      if (me === 'eira' && st.crystal) for (const id in L.steps) if (st.steps[id] === 'water') { const s = L.steps[id]; Glow.draw(g, s.x + s.w / 2, s.y, 70 + Math.sin(T * 3) * 10, ICE, 0.5); }
      for (const id in flash) if (L.steps[id] && flash[id]) { const s = L.steps[id]; Glow.draw(g, s.x + s.w / 2, s.y, 200, ICE, flash[id]); }
      if (gateT > 0) { Glow.draw(g, L.gate.x + 35, 220, 400 * gateT, ICE, 0.5 * gateT); Glow.draw(g, L.gate.x + 35, 240, 300 * gateT, GOLD, 0.5 * gateT); }
      drawParts(true);
      for (const w of waves) {
        const k = w.t / 1.2; g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = w.col; g.lineWidth = 10 * (1 - k) + 2;
        g.beginPath(); g.arc(w.x, w.y, w.r * (0.2 + k), 0, 7); g.stroke();
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      drawSays();
      g.restore();

      // передний план: тёмные ветки и сугробы (быстрее камеры)
      layer(1.3, () => {
        for (const [x, s, side] of S.front) {
          g.fillStyle = '#100f2a';
          // ниже линии земли при любом положении камеры: рамка кадра, а не помеха
          g.beginPath(); g.ellipse(x, 1160, 260 * s, 70 * s, 0, Math.PI, 0); g.fill();
        }
      });
      // снег на трёх глубинах
      const dxs = (cam.x - camPrev.x) * sc, dys = (cam.y - camPrev.y) * sc; camPrev = { x: cam.x, y: cam.y };
      g.fillStyle = '#fff';
      for (const f of snow) {
        f.x -= (dxs * f.d) / W; f.y -= (dys * f.d) / Hh;
        f.y += dt * 0.05 * f.d; f.x += Math.sin(T * 0.8 + f.s) * dt * 0.01;
        f.x -= Math.floor(f.x); f.y -= Math.floor(f.y);
        g.globalAlpha = 0.25 + f.d * 0.4; const r = 1 + f.d * 2.2;
        g.beginPath(); g.arc(f.x * W, f.y * Hh, r, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      // виньетка
      if (!vign) { vign = g.createRadialGradient(W / 2, Hh / 2, Hh * 0.35, W / 2, Hh / 2, Math.max(W, Hh) * 0.75); vign.addColorStop(0, 'rgba(10,8,30,0)'); vign.addColorStop(1, 'rgba(10,8,30,.55)'); }
      g.fillStyle = vign; g.fillRect(0, 0, W, Hh);
      partnerArrow();
    }

    function fir(x, base, hgt, col, snowCol) {
      const w = hgt * 0.42;
      g.fillStyle = col;
      for (let i = 0; i < 3; i++) {
        const y0 = base - hgt * (0.12 + i * 0.27), ww = w * (1 - i * 0.24);
        g.beginPath(); g.moveTo(x - ww, y0); g.lineTo(x, y0 - hgt * 0.46); g.lineTo(x + ww, y0); g.fill();
        if (snowCol) { g.fillStyle = snowCol; g.beginPath(); g.moveTo(x - ww * 0.45, y0 - hgt * 0.25); g.lineTo(x, y0 - hgt * 0.46); g.lineTo(x + ww * 0.45, y0 - hgt * 0.25); g.fill(); g.fillStyle = col; }
      }
      g.fillRect(x - hgt * 0.03, base - hgt * 0.14, hgt * 0.06, hgt * 0.14);
    }
    function snowBlock(s, stone) {
      g.fillStyle = stone; g.fillRect(s.x, s.y, s.w, s.h);
      g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = s.x + 30; x < s.x + s.w; x += 90) g.fillRect(x, s.y + 30, 50, 6);
      g.fillStyle = '#e9eefb'; g.beginPath(); g.moveTo(s.x - 6, s.y + 14);
      for (let x = s.x; x <= s.x + s.w; x += 40) g.quadraticCurveTo(x + 20, s.y - 10, x + 40, s.y + 8 + Math.sin(x) * 4);
      g.lineTo(s.x + s.w + 6, s.y + 14); g.lineTo(s.x + s.w + 6, s.y); g.lineTo(s.x - 6, s.y); g.fill();
      g.fillStyle = '#b9c6ee'; g.fillRect(s.x, s.y + 12, s.w, 4);
    }
    function drawGround() {
      for (const s of L.solids) {
        if (s.x < -300 && s.w < 1000) continue; if (s.x >= 4800) continue;
        snowBlock(s, s.id ? '#3f3b6d' : '#2b2a58');
      }
    }
    function drawMill() {
      const m = L.mill, top = 900 - m.h;
      g.fillStyle = '#3a376a'; g.fillRect(m.x, top, m.w, m.h);
      g.fillStyle = '#2c2a58'; g.beginPath(); g.moveTo(m.x - 30, top); g.lineTo(m.x + m.w / 2, top - 150); g.lineTo(m.x + m.w + 30, top); g.fill();
      g.fillStyle = '#e9eefb'; g.beginPath(); g.moveTo(m.x - 34, top + 4); g.lineTo(m.x + m.w / 2, top - 156); g.lineTo(m.x + m.w + 34, top + 4); g.lineTo(m.x + m.w + 10, top + 4); g.lineTo(m.x + m.w / 2, top - 130); g.lineTo(m.x - 10, top + 4); g.fill();
      for (let i = 0; i < 5; i++) { g.fillStyle = '#ffcf7e'; g.fillRect(m.x + 50 + i * 70, 900 - 200, 40, 56); g.fillStyle = '#3a376a'; g.fillRect(m.x + 68 + i * 70, 900 - 200, 4, 56); }
    }
    function drawWheel() {
      const w = L.wheel; g.save(); g.translate(w.x, w.y); g.rotate(wheelA);
      g.strokeStyle = '#6b4a3a'; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, w.r, 0, 7); g.stroke();
      g.lineWidth = 9; for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.lineTo(w.r, 0); g.stroke(); g.fillStyle = '#7d5a46'; g.fillRect(w.r - 6, -18, 30, 36); }
      g.restore(); g.fillStyle = '#4a3328'; g.beginPath(); g.arc(w.x, w.y, 18, 0, 7); g.fill();
    }
    function drawFall() {
      const f = L.fall, live = TT.flowing(st);
      if (!st.crystal || !live) {
        // скованный льдом (или остановленный ступенями) водопад
        g.fillStyle = st.crystal ? 'rgba(170,215,255,.55)' : 'rgba(205,232,255,.88)'; g.fillRect(f.x, f.top, f.w, f.bottom - f.top);
        g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3;
        for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(f.x + 12 + i * 18, f.top + 10); g.lineTo(f.x + 8 + i * 18, f.bottom - 20); g.stroke(); }
        if (!st.crystal) { g.fillStyle = 'rgba(225,242,255,.95)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(f.x - 20 + i * 22, f.top + 50); g.lineTo(f.x - 10 + i * 22, f.top + 50 + 40 + (i % 2) * 30); g.lineTo(f.x + i * 22, f.top + 50); g.fill(); } }
      } else {
        const gr = g.createLinearGradient(f.x, 0, f.x + f.w, 0);
        gr.addColorStop(0, 'rgba(110,170,255,.55)'); gr.addColorStop(0.5, 'rgba(190,225,255,.8)'); gr.addColorStop(1, 'rgba(110,170,255,.55)');
        g.fillStyle = gr; g.fillRect(f.x, f.top, f.w, f.bottom - f.top);
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3;
        for (let i = 0; i < 6; i++) {
          const off = (T * 520 + i * 97) % (f.bottom - f.top);
          g.beginPath(); g.moveTo(f.x + 8 + i * 13, f.top + off); g.lineTo(f.x + 8 + i * 13, f.top + Math.min(f.bottom - f.top, off + 90)); g.stroke();
        }
        if (Math.random() < 0.5) emit(1, { x: f.x + f.w / 2, y: f.bottom - 10, w: f.w, sp: 120, col: '#dff0ff', life: 0.6, size: 6, kind: 'dust', ang: -Math.PI / 2, spread: 1.6, g: 400 });
      }
      // метки-снежинки
      for (const id in L.steps) {
        if (st.steps[id] !== 'water') continue;
        const s = L.steps[id], cx = s.x + s.w / 2, on = st.crystal;
        g.save(); g.translate(cx, s.y - 6); g.rotate(T * 0.3);
        g.strokeStyle = on ? 'rgba(230,248,255,.95)' : 'rgba(190,210,240,.45)'; g.lineWidth = 3.5;
        for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 22); g.moveTo(0, 13); g.lineTo(7, 19); g.moveTo(0, 13); g.lineTo(-7, 19); g.stroke(); }
        g.restore();
        g.setLineDash([8, 8]); g.strokeStyle = on ? 'rgba(200,235,255,.35)' : 'rgba(200,235,255,.12)'; g.lineWidth = 2; g.strokeRect(s.x, s.y, s.w, s.h); g.setLineDash([]);
      }
    }
    function drawSteps() {
      for (const id in L.steps) {
        const s = L.steps[id], v = st.steps[id]; if (v === 'water') continue;
        const gr = g.createLinearGradient(0, s.y, 0, s.y + s.h + 20);
        gr.addColorStop(0, '#f2fbff'); gr.addColorStop(1, '#86c4f0');
        g.fillStyle = gr; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x + s.w, s.y); g.lineTo(s.x + s.w - 14, s.y + s.h); g.lineTo(s.x + s.w * 0.6, s.y + s.h + 26); g.lineTo(s.x + s.w * 0.35, s.y + s.h + 10); g.lineTo(s.x + 10, s.y + s.h); g.fill();
        g.strokeStyle = '#5a8fc4'; g.lineWidth = 2.5; g.stroke();
        if (v === 'crack') { g.strokeStyle = '#2f5d8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x + s.w * 0.3, s.y); g.lineTo(s.x + s.w * 0.42, s.y + 14); g.lineTo(s.x + s.w * 0.36, s.y + 26); g.moveTo(s.x + s.w * 0.42, s.y + 14); g.lineTo(s.x + s.w * 0.6, s.y + 20); g.stroke(); }
      }
    }
    function drawLiftFrame() {
      const l = L.lift;
      g.fillStyle = '#4a3a3a'; g.fillRect(l.x - 14, 160, 14, 740); g.fillRect(l.x + l.w, 160, 14, 740);
      g.fillStyle = '#5c4636'; g.fillRect(l.x - 30, 150, l.w + 60, 26);
      for (const gx of [l.x + 30, l.x + l.w - 30]) { g.save(); g.translate(gx, 163); g.rotate(gearA); g.strokeStyle = '#8a6a4a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(-18, 0); g.lineTo(18, 0); g.stroke(); } g.restore(); }
    }
    function drawLift() {
      const l = L.lift, y = st.lift.y;
      g.strokeStyle = '#9a8a7a'; g.lineWidth = 4; g.setLineDash([10, 6]);
      g.beginPath(); g.moveTo(l.x + 30, 176); g.lineTo(l.x + 30, y); g.moveTo(l.x + l.w - 30, 176); g.lineTo(l.x + l.w - 30, y); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#8a5d3c'; g.fillRect(l.x, y, l.w, l.h);
      g.fillStyle = '#6a442c'; for (let x = l.x + 20; x < l.x + l.w; x += 40) g.fillRect(x, y + 4, 4, l.h - 6);
      g.fillStyle = '#e9eefb'; g.fillRect(l.x, y - 4, l.w, 6);
    }
    function drawLever() {
      const v = L.lever, up = st.lift.target === 'high';
      g.fillStyle = '#5c4636'; g.fillRect(v.x - 24, v.y - 26, 48, 26);
      g.save(); g.translate(v.x, v.y - 22); g.rotate(up ? 0.7 : -0.7);
      g.strokeStyle = '#c9a36a'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -64); g.stroke();
      g.fillStyle = '#e0c48a'; g.beginPath(); g.arc(0, -66, 10, 0, 7); g.fill(); g.restore();
    }
    function drawCrystal() {
      const c = L.crystal, k = crystalT;
      g.fillStyle = '#3a3460'; g.fillRect(c.x - 40, c.y - 18, 80, 18);
      g.save(); g.translate(c.x, c.y - 18 - Math.sin(T * 2) * 3 * k);
      const col = k > 0 ? `rgb(${Math.round(142 + 113 * k)},${Math.round(160 + 14 * k)},${Math.round(200 - 131 * k)})` : '#8ea0c8';
      g.fillStyle = col; g.beginPath(); g.moveTo(0, -110); g.lineTo(26, -60); g.lineTo(18, 0); g.lineTo(-18, 0); g.lineTo(-26, -60); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(0, -110); g.lineTo(8, -60); g.lineTo(0, -4); g.lineTo(-10, -60); g.fill();
      g.restore();
    }
    function drawRunes() {
      for (const k of ['c', 'w']) {
        const r = L.runes[k], on = st.runes[k], col = k === 'c' ? ICE : FIRE;
        g.fillStyle = '#4a4578'; g.fillRect(r.x - 32, r.y - 120, 64, 120);
        g.fillStyle = '#e9eefb'; g.fillRect(r.x - 36, r.y - 126, 72, 10);
        g.strokeStyle = on ? col : 'rgba(200,200,230,.35)'; g.lineWidth = 5;
        g.beginPath(); g.arc(r.x, r.y - 62, 20, 0, 7); g.stroke();
        if (k === 'c') { g.beginPath(); g.moveTo(r.x, r.y - 90); g.lineTo(r.x, r.y - 34); g.moveTo(r.x - 24, r.y - 76); g.lineTo(r.x + 24, r.y - 48); g.moveTo(r.x + 24, r.y - 76); g.lineTo(r.x - 24, r.y - 48); g.stroke(); }
        else { g.beginPath(); g.moveTo(r.x, r.y - 92); g.quadraticCurveTo(r.x + 22, r.y - 60, r.x, r.y - 36); g.quadraticCurveTo(r.x - 22, r.y - 60, r.x, r.y - 92); g.stroke(); }
      }
    }
    function drawGate() {
      const gt = L.gate, x0 = gt.x - 40, x1 = gt.x + gt.w + 40;
      g.fillStyle = '#4a4578'; g.fillRect(x0, 60, 40, 280); g.fillRect(x1 - 40, 60, 40, 280);
      g.beginPath(); g.moveTo(x0, 70); g.quadraticCurveTo((x0 + x1) / 2, -40, x1, 70); g.lineTo(x1, 100); g.quadraticCurveTo((x0 + x1) / 2, 0, x0, 100); g.fill();
      g.fillStyle = '#e9eefb'; g.fillRect(x0 - 4, 54, 48, 10); g.fillRect(x1 - 44, 54, 48, 10);
      const lift = gateT * 230;
      g.save(); g.beginPath(); g.rect(gt.x - 4, 60, gt.w + 8, 280); g.clip();
      g.fillStyle = '#5c4636'; g.fillRect(gt.x, 100 - lift, gt.w, 240);
      g.strokeStyle = '#3c2a20'; g.lineWidth = 4; for (let x = gt.x + 12; x < gt.x + gt.w; x += 16) { g.beginPath(); g.moveTo(x, 100 - lift); g.lineTo(x, 340 - lift); g.stroke(); }
      g.strokeStyle = st.runes.c ? ICE : 'rgba(255,255,255,.2)'; g.lineWidth = 4; g.beginPath(); g.arc(gt.x + 22, 210 - lift, 10, 0, 7); g.stroke();
      g.strokeStyle = st.runes.w ? FIRE : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(gt.x + gt.w - 22, 210 - lift, 10, 0, 7); g.stroke();
      g.restore();
    }
    function drawLanterns() {
      for (const [x, y] of L.lanterns) {
        g.fillStyle = '#2a2440'; g.fillRect(x - 4, y - 150, 8, 150);
        g.fillStyle = '#3a3050'; g.fillRect(x - 16, y - 178, 32, 34);
        g.fillStyle = '#ffd38a'; g.fillRect(x - 10, y - 172, 20, 22);
      }
    }

    // герои-заглушки: силуэт, плащ с запаздыванием, наклон в беге, сжатие при приземлении
    // какой кадр атласа показать
    function frameOf(c) {
      const r = c.role;
      if (c.castT > 0) { const p = 1 - clamp(c.castT / 0.5, 0, 1); return [r + '_cast', p < 0.15 ? 0 : p < 0.32 ? 1 : p < 0.55 ? 2 : p < 0.8 ? 3 : 4]; }
      if (c.anim === 'jump' || c.anim === 'fall') return [r + '_jump', c.airT < 0.07 && c.vy < 0 ? 0 : c.vy < -350 ? 1 : c.vy < 250 ? 2 : 3];
      if (c.anim === 'land') return [r + '_jump', 4];
      if (c.anim === 'run') { const cyc = r === 'eira' ? 250 : 290; return [r + '_run', Math.floor(((c.runD || 0) % cyc) / cyc * 10)]; }
      return [r + '_idle', Math.floor(T * 7 + (r === 'eira' ? 0 : 3)) % 6];
    }
    function drawSprite(c) {
      const [id, f] = frameOf(c), s = SPR[id] || SPR[c.role + '_idle'];
      if (!s) return false;
      const e = s.e, cw = e.cell[0], ch = e.cell[1], col = f % e.grid[0], row = Math.floor(f / e.grid[0]);
      const P = PHYS[c.role];
      g.fillStyle = 'rgba(10,10,40,.28)'; g.beginPath(); g.ellipse(c.x, c.y, P.w * 0.75, 8, 0, 0, 7); g.fill();
      // мягкая подсветка сзади, чтобы силуэт не тонул в сумерках
      g.globalCompositeOperation = 'lighter'; Glow.draw(g, c.x, c.y - P.h * 0.55, P.h * 0.8, c.role === 'eira' ? '#8fb6ff' : '#ff9a4a', 0.12); g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(c.x, c.y);
      if (c.anim === 'land') g.scale(1.05, 0.95);
      g.rotate((c.vx / P.speed) * 0.03);
      g.scale((c.face || 1) * SPRK, SPRK);
      g.drawImage(s.img, col * cw * s.k, row * ch * s.k, cw * s.k, ch * s.k, -cw / 2, -e.baseline_y - 1, cw, ch);
      g.restore();
      return true;
    }
    function drawHero(c) {
      const P = PHYS[c.role], f = c.face || 1;
      if (SPR && drawSprite(c)) {
        if (c === B) { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 22px system-ui'; g.textAlign = 'center'; g.fillText(NAME[c.role], c.x, c.y - P.h - 40); }
        return;
      }
      const run = c.anim === 'run', bob = run ? Math.abs(Math.sin(c.phase)) * 6 : Math.sin(T * 2.2) * 1.5;
      let sxv = 1, syv = 1;
      if (c.anim === 'land' || c.landT > 0) { sxv = 1.12; syv = 0.88; }
      else if (c.anim === 'jump') { sxv = 0.94; syv = 1.07; }
      g.save(); g.translate(c.x, c.y); g.scale(sxv, syv);
      // тень
      g.fillStyle = 'rgba(10,10,40,.25)'; g.beginPath(); g.ellipse(0, 0, P.w * 0.7, 7, 0, 0, 7); g.fill();
      g.rotate((c.vx / P.speed) * 0.08); g.translate(0, -bob); g.scale(f, 1);
      const legA = run ? Math.sin(c.phase) * 0.6 : c.ground ? 0 : 0.35;
      if (c.role === 'eira') {
        // плащ
        g.fillStyle = '#3f4fa0'; g.beginPath(); g.moveTo(-6, -122); g.quadraticCurveTo(-30 + c.cloak * 0.4, -60, -34 + c.cloak - Math.sin(T * 3) * 3, -6); g.lineTo(6, -10); g.fill();
        g.strokeStyle = '#cfe0ff'; g.lineWidth = 5; g.lineCap = 'round';
        for (const s of [1, -1]) { g.beginPath(); g.moveTo(0, -40); g.lineTo(Math.sin(legA * s) * 22, -2); g.stroke(); }
        const dr = g.createLinearGradient(0, -100, 0, -10); dr.addColorStop(0, '#b9d6ff'); dr.addColorStop(1, '#5a74c8');
        g.fillStyle = dr; g.beginPath(); g.moveTo(-14, -104); g.lineTo(14, -104); g.lineTo(28 + legA * 6, -26); g.quadraticCurveTo(0, -18, -28 - legA * 6, -26); g.fill();
        g.fillStyle = '#d8e6ff'; g.fillRect(-12, -124, 24, 24);
        // руки
        g.strokeStyle = '#f3dccb'; g.lineWidth = 5;
        const cast = c.castT > 0 || c.anim === 'cast';
        g.beginPath(); g.moveTo(4, -118); g.lineTo(cast ? 30 : 12 + Math.sin(c.phase) * 8, cast ? -96 : -88); g.stroke();
        // коса и голова
        g.strokeStyle = '#eef2ff'; g.lineWidth = 9; g.beginPath(); g.moveTo(-8, -138); g.quadraticCurveTo(-24 + c.cloak * 0.3, -110, -18 + c.cloak * 0.5, -86); g.stroke();
        g.fillStyle = '#f3dccb'; g.beginPath(); g.arc(2, -140, 19, 0, 7); g.fill();
        g.fillStyle = '#eef2ff'; g.beginPath(); g.arc(-2, -146, 19, Math.PI * 0.9, Math.PI * 2.05); g.fill();
        g.fillStyle = '#bff0ff'; g.beginPath(); g.moveTo(-10, -158); g.lineTo(-4, -172); g.lineTo(2, -159); g.lineTo(8, -176); g.lineTo(13, -157); g.fill();
        g.fillStyle = '#2a2a50'; g.beginPath(); g.arc(11, -141, 2.6, 0, 7); g.fill();
      } else {
        g.fillStyle = '#4a3326';
        for (const s of [1, -1]) { g.save(); g.translate(s * 14, -58); g.rotate(legA * s * 0.8); g.fillRect(-11, 0, 22, 58); g.restore(); }
        g.fillStyle = '#7d5236'; roundRect(-42, -160, 84, 106, 26); g.fill();
        g.fillStyle = '#a8324a'; g.fillRect(-30, -160, 60, 18);
        g.fillStyle = '#b07a3a'; g.beginPath(); g.ellipse(-30, -150, 22, 16, 0, 0, 7); g.ellipse(32, -150, 22, 16, 0, 0, 7); g.fill();
        g.fillStyle = `rgba(255,190,90,${0.6 + 0.4 * Math.sin(T * 4)})`; for (const [x, y] of [[-12, -120], [8, -104], [-4, -86]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
        const cast = c.castT > 0 || c.anim === 'cast';
        g.strokeStyle = '#a78a68'; g.lineWidth = 16; g.lineCap = 'round';
        g.beginPath(); g.moveTo(26, -140); g.lineTo(cast ? 56 : 34 + Math.sin(c.phase) * 10, cast ? -112 : -84); g.stroke();
        g.fillStyle = '#b89a72'; g.beginPath(); g.arc(6, -180, 25, 0, 7); g.fill();
        g.fillStyle = '#d0612a'; g.beginPath(); g.moveTo(-14, -176); g.quadraticCurveTo(6, -122 + c.cloak * 0.2, 28, -176); g.fill();
        g.fillStyle = '#fff6e0'; g.fillRect(14, -178, 4, 8); g.fillRect(-2, -178, 4, 8);
        g.fillStyle = '#2a2016'; g.beginPath(); g.arc(18, -188, 3, 0, 7); g.fill();
      }
      g.restore();
      if (c === B) { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '600 22px system-ui'; g.textAlign = 'center'; g.fillText(NAME[c.role], c.x, c.y - P.h - 40); }
    }
    function roundRect(x, y, w, h2, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h2, r); g.arcTo(x + w, y + h2, x, y + h2, r); g.arcTo(x, y + h2, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

    function drawParts(add) {
      for (const p of parts) {
        const glow = p.kind === 'spark' || p.kind === 'shard';
        if (glow !== add) continue;
        const k = p.life / p.max, a = (1 - k) * (p.kind === 'steam' ? 0.18 : 1);
        g.globalAlpha = a;
        if (p.kind === 'steam') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * (0.6 + k * 1.4), 0, 7); g.fill(); }
        else if (p.kind === 'shard') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.beginPath(); g.moveTo(0, -p.size * 1.6); g.lineTo(p.size * 0.6, 0); g.lineTo(0, p.size * 1.6); g.lineTo(-p.size * 0.6, 0); g.fill(); g.restore(); }
        else if (p.kind === 'spark') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * (1 - k * 0.6), 0, 7); g.fill(); }
        else { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
    }
    function drawSays() {
      g.font = '600 26px system-ui'; g.textAlign = 'center';
      for (const s of says) {
        const P = PHYS[s.c.role], a = Math.min(1, s.t * 2, (s.max - s.t) * 4);
        const tw = g.measureText(s.text).width + 30, x = s.c.x, y = s.c.y - P.h - 70;
        g.globalAlpha = a; g.fillStyle = 'rgba(20,18,50,.78)'; roundRect(x - tw / 2, y - 30, tw, 44, 18); g.fill();
        g.fillStyle = '#f6f0ff'; g.fillText(s.text, x, y + 1);
      }
      g.globalAlpha = 1;
    }
    function partnerArrow() {
      if (!B.snaps.length) return;
      const px = (B.x - cam.x) * sc + W / 2, py = (B.y - PHYS[B.role].h / 2 - cam.y) * sc + Hh / 2;
      const m = 34; if (px > m && px < W - m && py > m && py < Hh - m) return;
      const x = clamp(px, m, W - m), y = clamp(py, m + 40, Hh - m), a = Math.atan2(py - y, px - x);
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = TINT[B.role]; g.globalAlpha = 0.85;
      g.beginPath(); g.moveTo(16, 0); g.lineTo(-10, -12); g.lineTo(-10, 12); g.fill(); g.restore();
      g.globalAlpha = 1; g.fillStyle = '#fff'; g.font = '600 13px system-ui'; g.textAlign = 'center';
      g.fillText(NAME[B.role], clamp(x, 40, W - 40), y + (y > Hh / 2 ? -20 : 30));
    }

    // первые реплики
    setTimeout(() => !dead && say(A, me === 'eira' ? 'Здесь даже ручей уснул…' : 'Холодно. Надо разбудить эту мельницу.', 3.2), 900);

    // для автотестов и проверки на телефоне
    window.__twotale = { get st() { return st; }, A, B, get fps() { return Math.round(fps); }, act: doAction, cam };

    return {
      onMsg,
      resync() { sendState(); },
      destroy() {
        dead = true;
        removeEventListener('resize', resize); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', onBlur);
        ui.remove(); delete window.__twotale;
      },
    };
  }

  GAMES.twotale = {
    id: 'twotale', title: 'История на двоих', tagline: 'тест: Мельница у Зимнего ручья', icon: '❄', color: '#9fdcff', landscape: true,
    roles: [
      { id: 'eira', name: 'Эйра', icon: '❄', desc: 'Принцесса мороза. Лёгкая, прыгает высоко, замораживает воду.', ctrl: { pc: 'A/D · пробел · E', touch: 'Джойстик · прыжок · ❄' } },
      { id: 'garok', name: 'Гарок', icon: '🔥', desc: 'Огненный орк. Тяжёлый и добрый, будит жар и топит лёд.', ctrl: { pc: 'A/D · пробел · E', touch: 'Джойстик · прыжок · 🔥' } },
    ],
    rules: ['У каждого свой герой и своя магия. Без другого не пройти.', 'Кнопка способности загорается, когда рядом есть с чем её использовать.', 'Ошибиться не страшно: любой шаг можно переиграть, а ↺ вернёт всё в начало.'],
    create,
    miniature(gc, r, t) {
      gc.save(); gc.translate(0, -r * 0.55);
      gc.globalCompositeOperation = 'lighter';
      Glow.draw(gc, -r * 0.28, 0, r * 0.55, '#9fdcff', 0.7); Glow.draw(gc, r * 0.28, 0, r * 0.55, '#ffb04a', 0.7);
      gc.globalCompositeOperation = 'source-over';
      gc.fillStyle = '#e6f6ff'; gc.beginPath(); gc.moveTo(-r * 0.28, -r * 0.34); gc.lineTo(-r * 0.14, 0); gc.lineTo(-r * 0.28, r * 0.2); gc.lineTo(-r * 0.42, 0); gc.fill();
      const fl = 1 + Math.sin(t * 6) * 0.08;
      gc.fillStyle = '#ffcf6a'; gc.beginPath(); gc.moveTo(r * 0.28, -r * 0.36 * fl); gc.quadraticCurveTo(r * 0.46, -r * 0.02, r * 0.28, r * 0.2); gc.quadraticCurveTo(r * 0.1, -r * 0.02, r * 0.28, -r * 0.36 * fl); gc.fill();
      gc.restore();
    },
  };
})();
