'use strict';
// «История на двоих» — тестовая локация «Мельница у Зимнего ручья».
// Здесь только данные уровня и правила головоломки (без рисования и сети), чтобы их можно было проверить в node.
// Координаты в мировых единицах: высота кадра ~1080, y растёт вниз, у героя (x, y) — середина ступней.
(() => {
  const LEVEL = {
    w: 4800, top: -120, bottom: 1080,
    solids: [
      { x: -400, y: 900, w: 5600, h: 400 },                 // снежный берег
      { x: -400, y: -1000, w: 400, h: 2400 },               // край мира слева
      { x: 4800, y: -1000, w: 400, h: 2400 },               // край мира справа
      { x: 2330, y: 340, w: 1235, h: 60, id: 'L1' },        // верхний уступ над ручьём
      { x: 3795, y: 340, w: 1005, h: 60, id: 'L2' },        // уступ у ворот
    ],
    fall: { x: 2250, w: 80, top: 340, bottom: 900 },        // водопад срывается с края L1
    steps: {                                                 // места, где Эйра может заморозить воду
      s1: { x: 2190, y: 700, w: 150, h: 26 },
      s2: { x: 2130, y: 520, w: 170, h: 26 },
    },
    crystal: { x: 1450, y: 900 },
    mill: { x: 1560, w: 400, h: 330 },
    wheel: { x: 2040, y: 770, r: 118 },
    lift: { x: 3565, w: 230, h: 28, low: 900, high: 340, speed: 230 },
    lever: { x: 3470, y: 340 },
    runes: { c: { x: 4150, y: 340 }, w: { x: 4390, y: 340 } },
    gate: { x: 4580, y: -400, w: 70, h: 740 },
    lanterns: [[620, 900], [1180, 900], [2700, 340], [3300, 340], [4000, 340], [4700, 340]],
    spawn: { eira: { x: 260, y: 900 }, garok: { x: 430, y: 900 } },
  };

  // Чем ближе, тем выше. Радиусы щедрые: управление не должно мешать головоломке.
  const RANGE = { crystal: 170, mark: 270, melt: 320, lever: 110, rune: 150 };

  function newState() {
    return {
      rev: 0, crystal: false,
      steps: { s1: 'water', s2: 'water' },  // water | ice | crack
      lift: { target: 'low', y: LEVEL.lift.low },
      runes: { c: false, w: false }, gate: false,
    };
  }

  const anyIce = (st) => Object.values(st.steps).some((s) => s !== 'water');
  // вода живая, только если кристалл согрел ручей и ни одна ступень не перегородила поток
  const flowing = (st) => st.crystal && !anyIce(st);

  // середина тела героя — от неё считаем расстояния
  const H = { eira: 150, garok: 190 };
  const dist = (pos, role, x, y) => Math.hypot(pos.x - x, pos.y - H[role] / 2 - y);
  const stepCenter = (id) => { const s = LEVEL.steps[id]; return [s.x + s.w / 2, s.y]; };

  // Что этот герой может сделать прямо здесь. Возвращает {act, id, label} или {hint} или null.
  function available(role, pos, st) {
    if (st.gate) return null;
    if (role === 'eira') {
      const L = LEVEL.lever;
      if (dist(pos, role, L.x, L.y - 40) < RANGE.lever) return { act: 'lever', label: 'Рычаг' };
      const R = LEVEL.runes.c;
      if (!st.runes.c && dist(pos, role, R.x, R.y - 60) < RANGE.rune) return { act: 'rune', id: 'c', label: 'Холодная руна' };
      // ближайшая метка-снежинка
      let best = null, bd = 1e9;
      for (const id of Object.keys(LEVEL.steps)) {
        const [x, y] = stepCenter(id), d = dist(pos, role, x, y);
        if (d < RANGE.mark && d < bd && st.steps[id] === 'water') { best = id; bd = d; }
      }
      if (best) return st.crystal ? { act: 'freeze', id: best, label: 'Заморозить' } : { hint: 'Водопад скован льдом. Сначала нужен жар.' };
      if (!st.runes.w && st.runes.c && dist(pos, role, LEVEL.runes.w.x, 280) < RANGE.rune) return { hint: 'Тёплую руну зажжёт только Гарок.' };
    } else {
      const C = LEVEL.crystal;
      if (!st.crystal && dist(pos, role, C.x, C.y - 60) < RANGE.crystal) return { act: 'ignite', label: 'Разжечь кристалл' };
      const R = LEVEL.runes.w;
      if (!st.runes.w && dist(pos, role, R.x, R.y - 60) < RANGE.rune) return { act: 'rune', id: 'w', label: 'Тёплая руна' };
      if (anyIce(st) && Math.abs(pos.x - (LEVEL.fall.x + LEVEL.fall.w / 2)) < RANGE.melt && pos.y > LEVEL.fall.top - 40) return { act: 'melt', label: 'Растопить лёд' };
      if (dist(pos, role, LEVEL.lever.x, 300) < RANGE.lever) return { hint: 'Рычаг тугой и тонкий. Это работа Эйры.' };
    }
    return null;
  }

  // Применить действие. Возвращает список событий (для эффектов и звука) или null, если действие не прошло.
  // pos — где герой стоит по мнению ведущего; slack — запас на задержку сети.
  function apply(st, role, act, id, pos, slack = 0) {
    const a = available(role, pos, st);
    let ok = a && a.act === act && (a.id || null) === (id || null);
    if (!ok && slack) { // гость мог чуть сдвинуться, пока сообщение летело: пробуем рядом
      for (const dx of [-slack, slack]) {
        const b = available(role, { x: pos.x + dx, y: pos.y }, st);
        if (b && b.act === act && (b.id || null) === (id || null)) { ok = true; break; }
      }
    }
    if (!ok) return null;
    const ev = [];
    if (act === 'ignite') { st.crystal = true; ev.push({ e: 'ignite' }, { e: 'thaw' }); }
    if (act === 'freeze') { st.steps[id] = 'ice'; ev.push({ e: 'freeze', id }); }
    if (act === 'melt') { for (const k of Object.keys(st.steps)) if (st.steps[k] !== 'water') { st.steps[k] = 'water'; ev.push({ e: 'melt', id: k }); } }
    if (act === 'lever') { st.lift.target = st.lift.target === 'low' ? 'high' : 'low'; ev.push({ e: 'lever', up: st.lift.target === 'high' }); }
    if (act === 'rune') {
      st.runes[id] = true; ev.push({ e: 'rune', id });
      if (st.runes.c && st.runes.w) { st.gate = true; ev.push({ e: 'gate' }); }
    }
    st.rev++;
    return ev;
  }

  // Тяжёлый Гарок на ледяной ступени: лёд трескается, потом рассыпается (ничего не теряется, ступень можно заморозить снова)
  function crack(st, id) {
    if (st.steps[id] === 'ice') { st.steps[id] = 'crack'; st.rev++; return [{ e: 'crack', id }]; }
    if (st.steps[id] === 'crack') { st.steps[id] = 'water'; st.rev++; return [{ e: 'shatter', id }]; }
    return null;
  }

  // Подъёмник едет, только пока крутится колесо. Считают обе стороны одинаково, ведущий иногда поправляет.
  function liftStep(st, dt) {
    const L = LEVEL.lift, goal = st.lift.target === 'high' ? L.high : L.low;
    if (!flowing(st) || st.lift.y === goal) return 0;
    const d = Math.sign(goal - st.lift.y) * Math.min(Math.abs(goal - st.lift.y), L.speed * dt);
    st.lift.y += d;
    return d;
  }

  // Подсказка-цель вверху экрана: что делать дальше, без готового решения
  function goal(st) {
    if (st.gate) return 'Ворота открыты ✦';
    if (!st.crystal) return 'Мельница спит. Ручей скован морозом.';
    if (st.lift.target === 'high' && st.lift.y > LEVEL.lift.high + 2 && !flowing(st)) return 'Подъёмник ждёт воды: колесо стоит, пока ступени во льду.';
    if (st.lift.y > LEVEL.lift.high + 2) return 'Наверх ведут два пути: по воде и на подъёмнике.';
    return 'Ворота откроются, когда загорятся обе руны.';
  }

  const api = { LEVEL, RANGE, H, newState, available, apply, crack, liftStep, flowing, anyIce, goal };
  if (typeof window !== 'undefined') window.TwoTale = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
