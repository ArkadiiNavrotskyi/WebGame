'use strict';
// Мягкие звуки «Неонового дождя»: электропиано, колокольчики и шорохи через тёплый фильтр и реверберацию.
// Тот же синтезатор SFX (его AudioContext, громкость и «без звука»), но своя цепочка и свои тембры —
// без резких квадратных и пилообразных волн.
window.NSFX = (() => {
  let bus = null;
  const ac = () => (typeof SFX !== 'undefined' ? SFX.ac : null);
  const off = () => !ac() || SFX.muted;

  // вход → тёплый срез верхов → (сухой + комнатное эхо) → мягкий компрессор → общий мастер
  function chain() {
    const c = ac(); if (!c) return null;
    if (bus && bus.c === c) return bus;
    const inp = c.createGain();
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = 0.5;
    const dry = c.createGain(); dry.gain.value = 0.85;
    const wet = c.createGain(); wet.gain.value = 0.32;
    const rev = c.createConvolver(); rev.buffer = impulse(c, 2.6, 2.4);
    const pre = c.createDelay(0.1); pre.delayTime.value = 0.025;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
    inp.connect(lp); lp.connect(dry); lp.connect(pre); pre.connect(rev); rev.connect(wet);
    dry.connect(comp); wet.connect(comp); comp.connect(SFX.master || c.destination);
    bus = { c, inp };
    return bus;
  }
  // стерео-хвост комнаты: шум с затуханием, верха гаснут быстрее
  function impulse(c, sec, decay) {
    const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / n; const k = 0.25 + 0.7 * t; lp = lp + (Math.random() * 2 - 1 - lp) * (1 - k); d[i] = lp * Math.pow(1 - t, decay); }
    }
    return b;
  }
  const out = () => { const b = chain(); return b && b.inp; };

  // плавная огибающая: мягкая атака, экспоненциальный хвост
  function env(g, t, vol, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setTargetAtTime(0.0001, t + attack, Math.max(0.02, (dur - attack) / 4));
  }

  // электропиано (FM, как «Родес»): тёплое, с лёгким «колокольчиком» в атаке
  function ep(f, dur = 0.9, { vol = 0.12, when = 0, bright = 1 } = {}) {
    if (off()) return; const c = ac(), o = out(); const t = c.currentTime + when;
    const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.type = 'sine'; mod.type = 'sine'; car.frequency.value = f; mod.frequency.value = f;
    mg.gain.setValueAtTime(f * 1.6 * bright, t); mg.gain.setTargetAtTime(f * 0.15, t, 0.08);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(o);
    env(g, t, vol, 0.006, dur);
    // лёгкий тремоло-призвук октавой выше
    const h = c.createOscillator(), hg = c.createGain(); h.type = 'sine'; h.frequency.value = f * 2.001; h.connect(hg); hg.connect(o); env(hg, t, vol * 0.12, 0.004, dur * 0.4);
    [car, mod, h].forEach((x) => { x.start(t); x.stop(t + dur * 1.6 + 0.1); });
  }
  // стеклянный колокольчик (FM с негармоничным отношением)
  function bell(f, dur = 1.6, { vol = 0.08, when = 0, ratio = 3.5 } = {}) {
    if (off()) return; const c = ac(), o = out(); const t = c.currentTime + when;
    const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
    car.frequency.value = f; mod.frequency.value = f * ratio;
    mg.gain.setValueAtTime(f * 2.2, t); mg.gain.setTargetAtTime(0, t, dur * 0.25);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(o);
    env(g, t, vol, 0.003, dur);
    [car, mod].forEach((x) => { x.start(t); x.stop(t + dur * 1.6 + 0.1); });
  }
  // мягкий тон (замена SFX.tone): резкие волны превращаются в тёплые, верха срезаны
  function tone(f, dur, { type = 'sine', vol = 0.3, when = 0, slide = 0, attack = 0.01 } = {}) {
    if (off()) return; const c = ac(), o = out(); const t = c.currentTime + when;
    const osc = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    osc.type = type === 'sine' ? 'sine' : 'triangle';
    lp.type = 'lowpass'; lp.frequency.value = Math.min(5000, Math.max(600, f * 3)); lp.Q.value = 0.3;
    osc.frequency.setValueAtTime(f, t); if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    const harsh = type === 'square' || type === 'sawtooth';
    osc.connect(lp); lp.connect(g); g.connect(o);
    env(g, t, vol * (harsh ? 0.6 : 0.75), Math.max(0.008, attack), dur);
    osc.start(t); osc.stop(t + dur * 1.6 + 0.1);
  }
  // мягкий шум (шелест, дождь, гром) — с плавной атакой, без щелчка
  function noise(dur, { vol = 0.3, freq = 1200, when = 0, q = 0.8, type = 'lowpass', sweep = 0, attack = 0.02 } = {}) {
    if (off()) return; const c = ac(), o = out(); const t = c.currentTime + when;
    const len = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b; }
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(Math.min(freq, 3500), t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, Math.min(freq, 3500) * sweep), t + dur);
    const g = c.createGain(); src.connect(f); f.connect(g); g.connect(o);
    env(g, t, vol * 0.6, Math.max(0.01, attack), dur);
    src.start(t); src.stop(t + dur + 0.1);
  }

  // ноты (Гц)
  const N = { A2: 110, D3: 146.8, F3: 174.6, A3: 220, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, G5: 784, A5: 880, B5: 987.8, C6: 1046.5, D6: 1174.7, E6: 1318.5 };
  const PENTA = [N.C5, N.D5, N.E5, N.G5, N.A5, N.C6, N.D6, N.E6];

  function play(name) {
    if (off()) return;
    switch (name) {
      // интерфейс: тихий тёплый «ток»
      case 'click': ep(N.A4 * 2, 0.2, { vol: 0.07, bright: 0.25 }); break;
      case 'tick': ep(N.E6, 0.08, { vol: 0.03, bright: 0.3 }); break;
      // новая реплика / уведомление: два мягких аккорда вверх
      case 'pop': ep(N.E5, 0.5, { vol: 0.07, bright: 0.6 }); ep(N.B5, 0.7, { vol: 0.06, when: 0.08, bright: 0.6 }); break;
      // улика / успех: арпеджио Cmaj9
      case 'chime': [N.C5, N.E5, N.G5, N.B5, N.D6].forEach((f, i) => ep(f, 1.2, { vol: 0.07, when: i * 0.075 })); bell(N.E6, 1.8, { vol: 0.025, when: 0.35 }); break;
      // решено: медленное арпеджио Fmaj9 → Cmaj7 и колокольчик
      case 'win':
        [N.F3, N.A3, N.C4, N.E4, N.G4].forEach((f, i) => ep(f * 2, 1.6, { vol: 0.07, when: i * 0.09 }));
        [N.C5, N.E5, N.G5, N.B5].forEach((f, i) => ep(f, 1.8, { vol: 0.06, when: 0.55 + i * 0.08 }));
        bell(N.C6, 2.4, { vol: 0.035, when: 0.9 }); break;
      // ошибка: тихий нисходящий минорный вздох, без «бзз»
      case 'fail': ep(N.D4, 0.6, { vol: 0.08, bright: 0.4 }); ep(N.A3, 0.9, { vol: 0.08, bright: 0.4, when: 0.16 }); break;
      // озарение / нейро: мерцание стеклянных колокольчиков
      case 'magic': for (let i = 0; i < 6; i++) bell(PENTA[Math.floor(Math.random() * PENTA.length)], 1.4, { vol: 0.03, when: i * 0.07, ratio: 2.76 }); break;
      // колокол (выбор, финал)
      case 'bell': bell(N.E5, 2.6, { vol: 0.09, ratio: 2.76 }); ep(N.E4, 1.8, { vol: 0.05 }); break;
      case 'bellLow': bell(N.A2 * 2, 3.2, { vol: 0.11, ratio: 1.4 }); ep(N.A2, 2.4, { vol: 0.08, bright: 0.5 }); bell(N.E5, 2.4, { vol: 0.02, when: 0.05, ratio: 2.76 }); break;
      // бумага/карточка: короткий мягкий шелест
      case 'card': noise(0.18, { vol: 0.3, freq: 2400, type: 'bandpass', q: 0.7, attack: 0.015 }); break;
      case 'whoosh': noise(0.6, { vol: 0.14, freq: 500, type: 'bandpass', sweep: 4, q: 0.9, attack: 0.12 }); break;
      // далёкий гром: только низ и долгий хвост
      case 'thunder': noise(3, { vol: 0.5, freq: 260, sweep: 0.35, attack: 0.25 }); tone(48, 2.4, { vol: 0.18, slide: 0.7, attack: 0.3 }); break;
      case 'coin': bell(N.B5, 0.6, { vol: 0.05 }); bell(N.E6, 0.9, { vol: 0.05, when: 0.07 }); break;
      case 'door': noise(1.2, { vol: 0.3, freq: 180, sweep: 0.5, attack: 0.05 }); tone(70, 1.2, { vol: 0.2, slide: 0.8 }); break;
      default: if (typeof SFX !== 'undefined') SFX.play(name);
    }
  }
  return { play, tone, noise, ep, bell };
})();
