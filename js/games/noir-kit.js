'use strict';
// «Неоновый дождь»: ТЕСТ 2.5D — комната, собранная из отдельных нарисованных модулей
// (пол, две стены, мебель). Сборщик кладёт их в пространство по изометрии пола и даёт каждому предмету
// точную маску перекрытия по его силуэту: герой уходит за диван и выходит перед ним «по краю», а не по прямоугольнику.
(() => {
  const NOIR = (window.NOIR = window.NOIR || { cases: {} });
  const BASE = 'art/noir/kit/';
  const load = (n) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = `${BASE}${n}.png?v=${window.CONFIG ? CONFIG.version : 1}`; });
  const alphaOf = (im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  // крайние непрозрачные точки модуля
  const edges = (im) => {
    const a = alphaOf(im), W = im.width, H = im.height, op = (x, y) => a[(y * W + x) * 4 + 3] > 128;
    const colTop = (x) => { for (let y = 0; y < H; y++) if (op(x, y)) return y; return -1; };
    const colBot = (x) => { for (let y = H - 1; y >= 0; y--) if (op(x, y)) return y; return -1; };
    let x0 = 0; while (x0 < W && colTop(x0) < 0) x0++; let x1 = W - 1; while (x1 > 0 && colTop(x1) < 0) x1--;
    let yT = H, xT = 0; for (let x = x0; x <= x1; x++) { const t = colTop(x); if (t >= 0 && t < yT) { yT = t; xT = x; } }
    let yB = -1, xB = 0; for (let x = x0; x <= x1; x++) { const b = colBot(x); if (b > yB) { yB = b; xB = x; } }
    return { W, H, x0, x1, colTop, colBot, top: [xT, yT], bot: [xB, yB] };
  };

  // Сборка. spec: { W, H, floor: { w, B:[x,y] }, wallH, furnK, items: [{ n, u, v, k?, hot?, occ? }] }
  NOIR.buildKit = async (spec) => {
    const names = ['floor', 'wall_l', 'wall_r', ...new Set(spec.items.map((i) => i.n))];
    const IM = {}; (await Promise.all(names.map(load))).forEach((im, i) => (IM[names[i]] = im));
    const W = spec.W, H = spec.H, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.fillStyle = '#05050b'; g.fillRect(0, 0, W, H);
    // --- пол: верхняя грань ромба L-B-R-F (снизу у плиты есть толщина) ---
    const fe = edges(IM.floor), s = spec.floor.w / fe.W;
    const fL = [fe.x0, fe.colTop(fe.x0)], fR = [fe.x1, fe.colTop(fe.x1)], fB = fe.top;
    const ox = spec.floor.B[0] - fB[0] * s, oy = spec.floor.B[1] - fB[1] * s, P = (p) => [ox + p[0] * s, oy + p[1] * s];
    const B = P(fB), L = P(fL), R = P(fR), F = [L[0] + R[0] - B[0], L[1] + R[1] - B[1]];
    // --- стены: нижняя кромка модуля ложится на дальнюю кромку пола, вертикали остаются вертикалями ---
    const wall = (im, A0, A1) => {
      const e = edges(im), xa = e.x0 + 2, xb = e.x1 - 2, ya = e.colBot(xa), yb = e.colBot(xb);
      const a = (A1[0] - A0[0]) / (xb - xa), d = a * (spec.wallK || 1), b = ((A1[1] - A0[1]) - d * (yb - ya)) / (xb - xa);
      const e0 = A0[0] - a * xa, f0 = A0[1] - b * xa - d * ya;
      g.setTransform(a, b, 0, d, e0, f0); g.drawImage(im, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0);
      return { a, b, d, e0, f0, im };
    };
    const WL = wall(IM.wall_l, L, B), WR = wall(IM.wall_r, B, R);
    g.drawImage(IM.floor, ox, oy, fe.W * s, fe.H * s);
    // --- точка пола (u вдоль B→R, v вдоль B→L) → пиксель ---
    const at = (u, v) => [B[0] + (R[0] - B[0]) * u + (L[0] - B[0]) * v, B[1] + (R[1] - B[1]) * u + (L[1] - B[1]) * v];
    // --- мебель: от дальней к ближней, низ силуэта ставится в точку пола ---
    const items = spec.items.map((it) => ({ ...it, p: at(it.u, it.v) })).sort((x, y) => x.p[1] - y.p[1]);
    const out = { occ: [], block: [], at: {}, st: {}, lights: [], rain: [] };
    for (const it of items) {
      const im = IM[it.n], e = edges(im), k = (spec.furnK || 1) * s * (it.k || 1);
      const x = it.p[0] - e.bot[0] * k, y = it.p[1] - e.bot[1] * k + (it.lift || 0), w = im.width * k, h = im.height * k;
      g.drawImage(im, x, y, w, h);
      const bb = [x, y, x + w, y + h];
      if (it.occ !== false) {
        // маска перекрытия — сам силуэт предмета
        const m = document.createElement('canvas'); m.width = Math.max(2, Math.round(w / 2)); m.height = Math.max(2, Math.round(h / 2));
        const mg = m.getContext('2d'); mg.drawImage(im, 0, 0, m.width, m.height); mg.globalCompositeOperation = 'source-in'; mg.fillStyle = '#fff'; mg.fillRect(0, 0, m.width, m.height);
        out.occ.push({ mask: m, bb, base: [it.p[0], it.p[1]] });
      }
      if (it.block !== false) { const fh = Math.min(h * 0.42, (it.foot || 0.42) * h); out.block.push([[x + w * 0.08, y + h - fh], [x + w * 0.92, y + h - fh], [x + w * 0.92, y + h - 4], [x + w * 0.08, y + h - 4]]); }
      if (it.hot) { out.at[it.hot] = [x + w / 2, y + h * 0.25]; out.st[it.hot] = [it.p[0] + (it.sx || 0), it.p[1] + (it.sy == null ? 40 : it.sy)]; }
      if (it.light) out.lights.push({ at: [x + w * it.light[0], y + h * it.light[1]], r: it.light[2] || 140, c: it.light[3] || '#ffc27a', k: 0.28, lit: 0.35, flick: !!it.light[4] });
    }
    // окно: дождь по стеклу — вся стена с окном (шейдер сам выберет светлое синее стекло)
    const wr = (px, py) => [WR.a * px + WR.e0, WR.b * px + WR.d * py + WR.f0];
    out.rain.push([wr(95, 60), wr(400, 200), wr(400, 520), wr(95, 380)]);
    return { url: cv.toDataURL('image/jpeg', 0.92), size: [W, H], B, R, F, L, ...out };
  };

  // ---------- Тестовый «случай»: одна комната, без сюжета ----------
  NOIR.cases.ct = {
    id: 'ct', num: 'ТЕСТ', title: 'Комната 2.5D из модулей', ord: 9, navK: 'Тест', navT: 'Квартира 2.5D',
    cover: 'loc_apt', start: 'test', introGo: 'Войти', diary: false, accuseNeed: false, endK: 'ТЕСТ', voices: [],
    intro: [['loc_apt', 'Тестовая комната. Пол, стены и вся мебель — отдельные нарисованные модули, собранные в пространстве. Походите вокруг дивана, кресла и столика: герои должны прятаться за мебелью и выходить перед ней точно по краю.']],
    people: { det: { n: '{det}', p: 'p_det', c: '#5ee7ff' }, emp: { n: '{emp}', p: 'p_emp', c: '#ff5ec8' }, n: { n: '', c: '#9a9ab0' } },
    clues: {}, deductions: [], map: ['test'], dlg: {}, inter: {}, hints: [[() => true, 'Это тест: просто походите по комнате и посмотрите, как мебель закрывает героев.']],
    ending: { bg: 'loc_apt', q: '', opts: [], text: { none: '' }, after: '' },
    locs: {
      test: {
        n: 'Тест: квартира 2.5D', sub: 'комната из модулей', bg: 'loc_apt', pos: [0, 0], c: '#9fb8ff', sign: 'ТЕСТ', music: 'm_moil',
        open: () => true,
        art: { kit: {
          W: 1536, H: 1240, floor: { w: 1180, B: [790, 470] }, wallK: 1, furnK: 0.62,
          items: [
            { n: 'sofa', u: 0.1, v: 0.62, hot: 'sofa' },
            { n: 'flowers', u: 0.06, v: 0.24, k: 0.9 },
            { n: 'chair', u: 0.55, v: 0.42, hot: 'chair' },
            { n: 'table', u: 0.42, v: 0.66, hot: 'table', foot: 0.5 },
            { n: 'bar', u: 0.66, v: 0.05, hot: 'bar' },
            { n: 'lamp', u: 0.95, v: 0.1, hot: 'lamp', light: [0.3, 0.12, 170, '#ffc27a', 1] },
            { n: 'guitar', u: 0.3, v: 0.05, k: 0.9, hot: 'guitar' },
            { n: 'mic', u: 0.4, v: 0.08, k: 0.9 },
            { n: 'plant', u: 0.12, v: 0.95, k: 0.85 },
            { n: 'records', u: 0.7, v: 0.78, k: 0.8, occ: false, block: false },
          ],
        }, spawn: { det: [700, 1000], emp: [800, 1040] }, ppm: 150, tint: '#f2e8ee', amb: 0.82 },
        hot: [
          { id: 'sofa', x: 30, y: 50, t: 'Диван', r: '*', txt: 'Кожаный диван и плед с бахромой. Мебель здесь — отдельный объект: обойдите его сзади.' },
          { id: 'chair', x: 50, y: 50, t: 'Кресло', r: '*', txt: 'Бархатное кресло. Встаньте за ним — оно должно закрыть ноги.' },
          { id: 'table', x: 50, y: 60, t: 'Столик', r: '*', txt: 'Две чашки и листок с нотами.' },
          { id: 'bar', x: 70, y: 30, t: 'Бар', r: '*', txt: 'Бутылки, бокалы и красные лилии.' },
          { id: 'lamp', x: 90, y: 30, t: 'Лампа', r: '*', txt: 'Тёплая лампа под абажуром. Её свет живой и чуть мерцает.' },
          { id: 'guitar', x: 30, y: 30, t: 'Гитара', r: '*', txt: 'Гитара Лины.' },
        ],
      },
    },
  };
})();
