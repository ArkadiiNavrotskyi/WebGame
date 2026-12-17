// Автотест приключений в двух вкладках (?local=1): вставить в КАЖДУЮ вкладку, когда игра открыта.
// Проходит главы по adventures/<игра>/solutions.json через интерфейс: кочки/клавиши, кнопки data-do, «Дальше».
window.AdvDrive = async function (g, upto = 99) {
  window.__advPrev = null;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const SOL = await (await fetch('adventures/' + g + '/solutions.json?' + Date.now())).json();
  const log = []; let started = null, stuck = 0, lastKey = '';
  for (let t = 0; t < 6000; t++) {
    await sleep(120);
    const root = document.querySelector('.adv'); if (!root || !root.advState) continue;
    const V = root.advState(); if (!V || !V.view) continue;
    const seat = +root.querySelector('.pk').dataset.seat;
    if (started == null) started = V.n;
    if (V.n >= upto || V.n < (window.__advPrev ?? V.n)) return { ok: true, log, end: V.n };
    window.__advPrev = V.n;
    const v = V.view;
    if (v.done) {
      if (!log.includes('done ' + v.id)) log.push('done ' + v.id);
      const b = root.querySelector('button[data-adv="next"]:not([disabled])'); if (b) b.click();
      continue;
    }
    const sol = SOL[v.id]; if (!sol) return { ok: false, err: 'нет решения ' + v.id, log };
    const step = sol[v.rev]; if (!step) return { ok: false, err: 'решение кончилось ' + v.id + ' rev ' + v.rev, log };
    const [s, a] = step.split(':');
    const key = v.id + v.rev; if (key === lastKey) { if (++stuck > 60) return { ok: false, err: 'застряли ' + key + ' ' + step, cmds: v.commands, log }; } else { stuck = 0; lastKey = key; }
    if (+s !== seat || stuck % 15) continue;
    if (a === 'left' || a === 'right') {
      if (g === 'monster') { dispatchEvent(new KeyboardEvent('keydown', { key: a === 'left' ? 'ArrowLeft' : 'ArrowRight' })); continue; }
    }
    const btn = root.querySelector(`button[data-do="${a}"]`);
    if (!btn) return { ok: false, err: 'нет кнопки ' + a + ' в ' + v.id, cmds: v.commands, log };
    if (btn.disabled) continue;
    btn.click();
  }
  return { ok: false, err: 'время вышло', log };
};
