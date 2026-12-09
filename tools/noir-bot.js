// Бот-проходчик «Неонового дождя»: играет за обоих на хосте и ищет тупики.
// Запуск в консоли хоста (игра уже открыта, оба игрока в лобби игры):
//   await (await fetch('tools/noir-bot.js')).text().then(eval); await NoirBot.run('c1')
window.NoirBot = {
  async run(cs = 'c1', { maxSteps = 1500, log = false, fresh = true } = {}) {
    const g = App.game, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const A = (r, k, x = {}) => g.act({ a: 'act', r, k, ...x });
    if (fresh) { g.act({ a: 'act', r: 'det', k: 'case', cs }); g.S.ph = 'menu'; A('det', 'start', { cs }); }
    const C = g.C, seen = {}, trail = [];
    const sig = () => `${Object.keys(g.S.F).length}/${Object.keys(g.S.C).length}/${Object.keys(g.S.D).filter((k) => g.S.D[k].done).length}`;
    const work = (loc, d = 0) => C.locs[loc].hot.some((H) => g.has(H.need) && todo(loc, H, d));
    const todo = (loc, H, d = 0) => {
      const S = g.S;
      if (H.go) return d < 1 && C.locs[H.go] && C.locs[H.go].open(S.F) && work(H.go, d + 1);
      if (H.talk) return seen[H.talk] !== sig();
      if (H.code && g.has(H.code.need) && !S.F[H.code.set]) return true;
      const rr = H.r === '*' ? 'det' : H.r; return !S.I[`${loc}.${H.id}.${rr}`] || (H.pz && !S.F[`pz_${loc}_${H.id}`]);
    };
    for (let step = 0; step < maxSteps; step++) {
      const S = g.S; if (log) trail.push(`#${step} ${S.ph} ${S.loc} ${S.dlg ? S.dlg.npc + '.' + S.dlg.node : ''}`);
      if (S.ph === 'end') return { ok: true, steps: step, clues: `${Object.keys(S.C).length}/${Object.keys(C.clues).length}`, ded: Object.keys(S.D).filter((k) => S.D[k].done), choice: S.end && S.end.choice, rolls: S.st };
      if (S.ph === 'lore') { A('det', 'loreX'); continue; }
      if (S.ph === 'intro') { A('det', 'intro', { i: S.intro }); continue; }
      if (S.ph === 'inter') { A('det', 'inter', { i: S.it.i }); continue; }
      if (S.ph === 'ending') {
        if (!S.F[C.ending.gate || 'boxOpen']) { A('det', 'vote', { v: 'none' }); continue; }
        const v = C.ending.opts[0].id; if (!S.end.v.det) A('det', 'vote', { v }); if (!S.end.v.emp) A('emp', 'vote', { v }); await wait(3500); continue;
      }
      if (S.pz) { if (!S.pz.done) g.pzWin(S.pz); await wait(1900); continue; }
      if (S.chk) { if (!S.chk.res) { const R = Math.random; Math.random = () => 0.99; A(S.chk.r, 'roll'); Math.random = R; } await wait(2800); continue; }
      if (S.dlg) {
        const npc = S.dlg.npc, node = S.dlg.node, os = g.optsOf(npc, node);
        const pick = os.find((o) => o.act === 'arrest') || os.find((o) => o.cont) || os.find((o) => !o.end && !o.used && !o.act) || os.find((o) => o.end) || os[0];
        if (!pick) return { ok: false, why: `диалог без выходов: ${npc}.${node}` };
        trail.push(`${npc}.${node}→${pick.i}`); if (pick.end) seen[npc] = sig();
        g.choose(pick.r || 'det', pick.i);
        continue;
      }
      if (S.ph === 'scene' || S.ph === 'map') {
        if (S.ph === 'map') { const to = C.map.find((l) => C.locs[l].open(S.F) && work(l)) || S.loc; A('det', 'go', { loc: to }); continue; }
        const D = C.deductions.find((x) => g.has(x.need) && !(S.D[x.id] && S.D[x.id].done));
        if (D) { A('det', 'ded', { id: D.id, v: D.ok }); A('emp', 'ded', { id: D.id, v: D.ok }); continue; }
        const L = C.locs[S.loc], H = L.hot.find((x) => !x.go && g.has(x.need) && todo(S.loc, x)) || L.hot.find((x) => x.go && g.has(x.need) && todo(S.loc, x));
        if (H) {
          if (H.code && g.has(H.code.need) && !S.F[H.code.set]) { A('det', 'pzgo', { id: H.id }); continue; }
          if (H.talk) { seen[H.talk] = sig(); }
          A(H.r === 'emp' ? 'emp' : 'det', 'hot', { id: H.id }); continue;
        }
        const back = Object.keys(C.locs).find((l) => C.locs[l].open(S.F) && l !== S.loc && work(l));
        if (back) { A('det', 'go', { loc: back }); continue; }
        return { ok: false, why: `тупик в «${L.n}»`, F: Object.keys(S.F), clues: Object.keys(S.C), ded: S.D, trail: trail.slice(-12) };
      }
      return { ok: false, why: `неизвестная фаза ${S.ph}` };
    }
    return { ok: false, why: 'слишком много шагов', trail: trail.slice(-20) };
  },
};
