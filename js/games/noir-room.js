'use strict';
// «Неоновый дождь»: изометрическая 3D-комната. Пол, стены, окно с видом (картинка локации),
// мебель, точки осмотра, NPC-плоскости и два живых игрока (модели GLB) с анимациями ходьбы.
// Пока нет изометрических картинок из GPT, комната строится из кода по точкам дела.
window.NoirRoom = (() => {
  const RW = 12, RD = 10, WH = 3.2; // ширина (x), глубина (z), высота стен
  const BX = RW / 2 - 0.55, BZ = RD / 2 - 0.55; // где можно ходить
  const DIR = new Float32Array([1, 1.1, 1]); // откуда смотрит камера
  const RC = { det: '#5ee7ff', emp: '#ff5ec8', '*': '#ffd36b', go: '#cfd8ff', talk: '#ffe0a8' };
  const SPAWN = { det: [0.7, 3.3], emp: [-0.6, 3.7] };
  function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // крайние точки нарисованного модуля (по прозрачности или по яркости — для jpg на чёрном)
  function kEdges(im) {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const a = g.getImageData(0, 0, c.width, c.height).data, W = im.width, H = im.height, op = (x, y) => { const i = (y * W + x) * 4; return a[i + 3] > 128 && a[i] + a[i + 1] + a[i + 2] > 40; };
    const colTop = (x) => { for (let y = 0; y < H; y++) if (op(x, y)) return y; return -1; };
    const colBot = (x) => { for (let y = H - 1; y >= 0; y--) if (op(x, y)) return y; return -1; };
    let x0 = 0; while (x0 < W - 1 && colTop(x0) < 0) x0++; let x1 = W - 1; while (x1 > 0 && colTop(x1) < 0) x1--;
    let yT = H, xT = 0; for (let x = x0; x <= x1; x++) { const t = colTop(x); if (t >= 0 && t < yT) { yT = t; xT = x; } }
    let yB = -1, xB = 0; for (let x = x0; x <= x1; x++) { const b = colBot(x); if (b > yB) { yB = b; xB = x; } }
    return { W, H, x0, x1, colTop: (x) => colTop(clamp(Math.round(x), x0, x1)), colBot: (x) => colBot(clamp(Math.round(x), x0, x1)), top: [xT, yT], bot: [xB, yB] };
  }

  class Room {
    constructor(o) {
      const T = THREE; this.o = o; this.r = o.renderer; this.touch = o.touch;
      this.scene = new T.Scene(); this.scene.background = new T.Color('#05050b');
      this.cam = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 200);
      this.hemi = new T.HemisphereLight('#a8b4ff', '#1a0f24', 0.75); this.scene.add(this.hemi);
      this.key = new T.DirectionalLight('#ffffff', 0.75); this.key.position.set(6, 12, 9); this.scene.add(this.key);
      this.fill = new T.PointLight('#ff5ec8', 1.2, 16); this.fill.position.set(-4, 2.6, -2); this.scene.add(this.fill);
      this.glow = new T.PointLight('#5ee7ff', 1.1, 16); this.glow.position.set(3, 2.4, -3.5); this.scene.add(this.glow);
      this.world = null; this.hots = {}; this.P = {}; this.zoom = 1; this.camT = new T.Vector3(0, 0.9, 1.5); this.camC = this.camT.clone();
      this.ray = new T.Raycaster(); this.v2 = new T.Vector2(); this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0); this.tmp = new T.Vector3();
      this.shadowTex = this.canvasTex(64, 64, (g) => { const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(0,0,0,0.65)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 64, 64); });
      this.loadPlayers();
    }
    canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; }

    // ---------- Игроки ----------
    loadPlayers() {
      ['det', 'emp'].forEach((role) => {
        const T = THREE, g = new T.Group(), p = (this.P[role] = { role, g, pos: new T.Vector2(...SPAWN[role]), tgt: null, cb: null, face: Math.PI, rot: Math.PI, talkT: 0, ready: false });
        const sh = new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
        const ring = new T.Mesh(new T.RingGeometry(0.36, 0.42, 40), new T.MeshBasicMaterial({ color: RC[role], transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring); p.ring = ring;
        this.scene.add(g);
        // нарисованная фигура из GPT (n_det / n_emp) — плоская, всегда лицом к камере, «живёт» покачиванием
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.3, color: '#f2eff6' })); m.frustumCulled = false;
        m.rotation.y = Math.PI / 4; m.scale.set(0.001, 0.001, 1); g.add(m); p.bill = m; p.bw = 0.7; p.bh = 1.8; p.flip = 1; p.fx = 1; p.ph = Math.random() * 6;
        this.npcTex(role, RC[role], (tex) => { const im = tex.image; p.ar0 = im.width / im.height; p.bw = p.bh * p.ar0; p.idle = tex; m.material.map = tex; m.material.needsUpdate = true; p.ready = true; });
        // кадры ходьбы (лист из GPT, 4 кадра, идёт вправо): wd0..3 у детектива, we0..3 у эмпата
        const pre = role === 'det' ? 'wd' : 'we';
        if ([0, 1, 2, 3].every((i) => this.o.hasArt(pre + i))) {
          p.wf = []; let n = 0;
          [0, 1, 2, 3].forEach((i) => new THREE.TextureLoader().load(this.o.artUrl(pre + i), (t) => { t.anisotropy = 4; p.wf[i] = { t, ar: t.image.width / t.image.height }; if (++n === 4) p.wfOk = true; }));
        }
        sh.scale.set(0.9, 0.6, 1); sh.material.opacity = 0.9;
      });
    }
    play(p, name) {
      if (!p.acts || p.cur === name || !p.acts[name]) return; // для 3D-моделей; плоским фигурам не нужно
      const a = p.acts[name]; a.reset().setEffectiveWeight(1).play();
      if (p.cur && p.acts[p.cur]) a.crossFadeFrom(p.acts[p.cur], 0.25, false);
      p.cur = name;
    }
    spawn() {
      const pt = this.pt;
      if (this.kit) { for (const r in this.P) { const q = this.kit.spawn[r]; this.place(r, q[0], q[1], Math.PI); } this.camC.set(0, 1.1, 0); return; }
      for (const r in this.P) { const q = pt && (pt.spawn && pt.spawn[r] ? pt.spawn[r] : [pt.IW / 2, pt.IH * 0.8]), sp = pt ? this.img2w(q[0], q[1]) || this.img2w(q[0], q[1], true) : SPAWN[r]; this.place(r, sp[0], sp[1], Math.PI); }
      this.camC.set(0, 0.9, 2.5); if (pt) pt.pan = null;
    }
    place(role, x, z, face) { const p = this.P[role]; p.pos.set(x, z); p.tgt = null; p.cb = null; if (face != null) p.face = p.rot = face; }
    walkTo(role, x, z, cb) {
      if (this.P[role]) this.P[role].ringT = 1.2;
      const p = this.P[role];
      if (this.kit) [x, z] = this.kitFree(x, z); else if (this.pt) { const c = this.clampPaint(x, z); if (!c) return null; [x, z] = c; } else { x = clamp(x, -BX, BX); z = clamp(z, -BZ, BZ); }
      p.tgt = new THREE.Vector2(x, z); p.cb = cb || null;
      if (p.pos.distanceTo(p.tgt) < 0.08) this.arrive(p);
      return [x, z];
    }
    arrive(p) { p.tgt = null; const cb = p.cb; p.cb = null; if (cb) cb(); }
    faceTo(role, x, z) { const p = this.P[role]; p.face = Math.atan2(x - p.pos.x, z - p.pos.y); }
    talk(role, sec) { this.P[role].talkT = sec; }

    // ---------- Комната ----------
    // точка из старой 2D-разметки (проценты картинки) → место в комнате
    map(hx, hy) {
      const sx = (hx - 50) / 50, dn = (hy / 100 - 0.55) * 2;
      let x = (sx * 9 + dn * 8) / 2, z = (dn * 8 - sx * 9) / 2, wall = null, y = 0;
      if (hy < 33) { if (sx < -0.25) { wall = 'L'; x = -RW / 2 + 0.05; } else { wall = 'B'; z = -RD / 2 + 0.05; } y = 1.1 + (33 - hy) / 33 * 1.2; }
      x = clamp(x, -RW / 2 + 0.05, RW / 2 - 0.8); z = clamp(z, -RD / 2 + 0.05, RD / 2 - 0.8);
      return { x, z, y, wall };
    }
    setLoc(id, L, hots, paint) {
      this.pt = null; this.kit = null; this.scene.background = paint ? null : new THREE.Color('#05050b'); // поверх картинки фон сцены не рисуем
      Object.values(this.P).forEach((p) => { if (p.bill) { p.bill.material.depthTest = true; p.bill.material.depthWrite = true; p.bill.renderOrder = 0; } });
      if (paint && !paint.kit) return this.setPaint(id, L, hots, paint);
      if (this.fx) { this.fx.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.fx = null; }
      const T = THREE; this.dispWorld(); if (paint) { this.resize(this.W, this.H); return this.setKit(id, L, hots, paint); } const w = (this.world = new T.Group()); this.scene.add(w); this.hots = {}; this.locId = id;
      const R = rng(id), neon = new T.Color(L.c), neonS = L.c;
      this.fill.color.set(neonS); this.glow.color.set(['#5ee7ff', '#ff5ec8', '#ffd36b'][Math.floor(R() * 3)]);
      // пол
      const ft = this.canvasTex(512, 512, (g) => {
        g.fillStyle = '#0c0d16'; g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.05})`; g.fillRect(R() * 512, R() * 512, 2 + R() * 30, 1 + R() * 4); }
        g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); }
        g.globalAlpha = 0.18; g.fillStyle = neonS; for (let i = 0; i < 6; i++) { g.fillRect(R() * 512, R() * 512, 40 + R() * 90, 3); } g.globalAlpha = 1;
      });
      ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(2, 2);
      const floor = new T.Mesh(new T.PlaneGeometry(RW, RD), new T.MeshStandardMaterial({ map: ft, roughness: 0.32, metalness: 0.35 })); floor.rotation.x = -Math.PI / 2; w.add(floor);
      // стены
      const wt = this.canvasTex(512, 256, (g) => {
        const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#11121e'); gr.addColorStop(1, '#1a1726'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
        g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 3; for (let x = 0; x < 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
        for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.18})`; g.fillRect(R() * 512, R() * 256, 4 + R() * 12, 20 + R() * 120); }
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, 226, 512, 30);
      });
      const wm = new T.MeshLambertMaterial({ map: wt });
      const back = new T.Mesh(new T.PlaneGeometry(RW, WH), wm); back.position.set(0, WH / 2, -RD / 2); w.add(back);
      const left = new T.Mesh(new T.PlaneGeometry(RD, WH), wm); left.rotation.y = Math.PI / 2; left.position.set(-RW / 2, WH / 2, 0); w.add(left);
      // неоновая полоса по верху стен
      const nb = new T.MeshBasicMaterial({ color: neon });
      const s1 = new T.Mesh(new T.BoxGeometry(RW, 0.05, 0.05), nb); s1.position.set(0, WH - 0.15, -RD / 2 + 0.04); w.add(s1);
      const s2 = new T.Mesh(new T.BoxGeometry(0.05, 0.05, RD), nb); s2.position.set(-RW / 2 + 0.04, WH - 0.15, 0); w.add(s2);
      // окно с видом на город: картинка локации
      const winHot = hots.find((h) => h.wall === 'B'); const wx = winHot && winHot.x < 0 ? 2.2 : -1.2;
      const win = new T.Mesh(new T.PlaneGeometry(5.2, 2.1), new T.MeshBasicMaterial({ color: '#b9b9c8' })); win.position.set(wx, 1.7, -RD / 2 + 0.02); w.add(win);
      new T.TextureLoader().load(this.o.artUrl(L.bg), (tx) => { if (this.world !== w) { tx.dispose(); return; } win.material.map = tx; win.material.needsUpdate = true; });
      const fr = new T.MeshLambertMaterial({ color: '#07070c' });
      [[0, 1.05, 5.4, 0.12], [0, -1.05, 5.4, 0.12], [-2.6, 0, 0.12, 2.2], [2.6, 0, 0.12, 2.2], [0, 0, 0.07, 2.1], [-1.3, 0, 0.05, 2.1], [1.3, 0, 0.05, 2.1]].forEach(([x, y, ww, hh]) => { const b = new T.Mesh(new T.BoxGeometry(ww, hh, 0.1), fr); b.position.set(wx + x, 1.7 + y, -RD / 2 + 0.06); w.add(b); });
      // мебель: тёмные блоки с неоновыми гранями, подальше от точек и прохода
      const avoid = hots.filter((h) => !h.wall).map((h) => [h.x, h.z]).concat([[0, 3], [0, 0]]);
      const edgeM = new T.LineBasicMaterial({ color: neon, transparent: true, opacity: 0.4 }), bm = new T.MeshLambertMaterial({ color: '#141320' });
      const KINDS = [[0.5, 2.2, 1.6, 'wallL'], [2.2, 0.8, 0.9, 'any'], [1.2, 0.75, 1.2, 'any'], [0.9, 1.1, 0.5, 'wallB'], [0.6, 0.6, 0.6, 'any'], [2.6, 0.45, 0.9, 'wallB']];
      for (let i = 0, n = 0; i < 40 && n < 6; i++) {
        const [sx, sy, sz, at] = KINDS[Math.floor(R() * KINDS.length)];
        let x = (R() - 0.5) * (RW - 2), z = (R() - 0.5) * (RD - 2);
        if (at === 'wallL') x = -RW / 2 + sx / 2 + 0.05; if (at === 'wallB') z = -RD / 2 + sz / 2 + 0.05;
        if (avoid.some(([ax, az]) => Math.abs(ax - x) < sx / 2 + 1.1 && Math.abs(az - z) < sz / 2 + 1.1)) continue;
        const geo = new T.BoxGeometry(sx, sy, sz), m = new T.Mesh(geo, bm); m.position.set(x, sy / 2, z); w.add(m);
        const e = new T.LineSegments(new T.EdgesGeometry(geo), edgeM); e.position.copy(m.position); w.add(e);
        avoid.push([x, z]); n++;
      }
      // точки дела
      hots.forEach((h) => this.addHot(w, h));
    }
    addHot(w, h) {
      const T = THREE, col = new T.Color(RC[h.kind] || '#ffd36b'), H = { h, g: new T.Group() }; w.add(H.g); w = H.g;
      if (h.kind === 'talk') {
        // плоская фигура в рост: вырезанный персонаж из GPT (n_<имя>) или силуэт; пропорции — по картинке
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.3, color: '#e4e2ea' }));
        const fit = (tex) => { const im = tex.image, hgt = 1.8; m.scale.set(hgt * (im.width / im.height), hgt, 1); m.position.set(h.x, hgt / 2, h.z); m.material.map = tex; m.material.needsUpdate = true; };
        m.scale.set(0.001, 0.001, 1); this.npcTex(h.npc, h.color, fit); w.add(m); H.bill = m;
        const sh = new T.Mesh(new T.PlaneGeometry(1.2, 1.2), new T.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(h.x, 0.02, h.z); w.add(sh);
        H.anchor = new T.Vector3(h.x, 2.25, h.z);
      } else if (h.kind === 'go') {
        const door = new T.Group(); const dm = new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
        [[0, 2.15, 1.3, 0.07], [-0.62, 1.08, 0.07, 2.16], [0.62, 1.08, 0.07, 2.16]].forEach(([x, y, ww, hh]) => { const b = new T.Mesh(new T.BoxGeometry(ww, hh, 0.06), dm); b.position.set(x, y, 0); door.add(b); });
        const fill = new T.Mesh(new T.PlaneGeometry(1.2, 2.1), new T.MeshBasicMaterial({ color: '#020205' })); fill.position.set(0, 1.05, -0.01); door.add(fill);
        if (h.wall === 'L') { door.rotation.y = Math.PI / 2; door.position.set(-RW / 2 + 0.04, 0, h.z); } else if (h.wall === 'B') door.position.set(h.x, 0, -RD / 2 + 0.04);
        else { door.position.set(h.x, 0, h.z); door.rotation.y = Math.PI / 4; }
        w.add(door); H.door = door; H.anchor = new T.Vector3(door.position.x, 2.6, door.position.z);
      } else {
        const y = h.wall ? h.y : 0.95;
        if (!h.wall) {
          const geo = new T.BoxGeometry(0.8, 0.62, 0.55), t = new T.Mesh(geo, new T.MeshLambertMaterial({ color: '#1b1a28' })); t.position.set(h.x, 0.31, h.z); w.add(t);
          const e = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0.45 })); e.position.copy(t.position); w.add(e);
        }
        if (h.wall) { // на стене — светящаяся панель (экран, замок, постер)
          const pn = new T.Mesh(new T.PlaneGeometry(0.95, 0.62), new T.MeshBasicMaterial({ color: col.clone().multiplyScalar(0.22) }));
          if (h.wall === 'B') pn.position.set(h.x, y, -RD / 2 + 0.02); else { pn.rotation.y = Math.PI / 2; pn.position.set(-RW / 2 + 0.02, y, h.z); }
          w.add(pn); const e = new T.LineSegments(new T.EdgesGeometry(pn.geometry), new T.LineBasicMaterial({ color: col })); e.position.copy(pn.position); e.rotation.copy(pn.rotation); w.add(e);
        }
        const gem = new T.Mesh(new T.OctahedronGeometry(0.13), new T.MeshBasicMaterial({ color: col })); gem.position.set(h.x + (h.wall === 'L' ? 0.25 : 0), y, h.z + (h.wall === 'B' ? 0.25 : 0)); w.add(gem); H.gem = gem;
        const ring = new T.Mesh(new T.RingGeometry(0.2, 0.25, 32), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
        if (h.wall === 'B') ring.position.set(h.x, y, -RD / 2 + 0.03); else if (h.wall === 'L') { ring.rotation.y = Math.PI / 2; ring.position.set(-RW / 2 + 0.03, y, h.z); } else { ring.rotation.x = -Math.PI / 2; ring.position.set(h.x, 0.64, h.z); }
        w.add(ring); H.ring = ring;
        H.anchor = new T.Vector3(gem.position.x, y + 0.42, gem.position.z);
      }
      // куда подойти, чтобы осмотреть/поговорить
      const ax = h.wall === 'L' ? -RW / 2 + 1.0 : h.x, az = h.wall === 'B' ? -RD / 2 + 1.0 : h.z;
      const dx = 0.3 - ax, dz = 2 - az, d = Math.hypot(dx, dz) || 1, off = h.wall ? 0 : h.kind === 'talk' ? 1.0 : 0.85;
      H.stand = [ax + (dx / d) * off, az + (dz / d) * off]; H.look = [h.wall === 'L' ? -RW / 2 : h.x, h.wall === 'B' ? -RD / 2 : h.z];
      this.hots[h.id] = H;
    }
    setVis(id, on) { const H = this.hots[id]; if (H) H.g.visible = on; }
    setDone(id, done) { const H = this.hots[id]; if (!H || !H.gem) return; H.done = done; H.gem.material.opacity = done ? 0.35 : 1; H.gem.material.transparent = true; H.ring.visible = !done; }
    npcTex(npc, color, done) {
      // нарисованный силуэт-«голограмма», пока нет вырезанного персонажа из GPT
      const key = `n_${npc}`;
      if (this.o.hasArt(key)) { new THREE.TextureLoader().load(this.o.artUrl(key), (t) => { t.anisotropy = 4; done(t); }); return; }
      done(this.canvasTex(256, 500, (g, W, H) => {
        g.save(); g.translate(W / 2, 0);
        const body = new Path2D();
        body.ellipse(0, 68, 34, 42, 0, 0, Math.PI * 2);
        body.moveTo(-30, 118); body.quadraticCurveTo(-78, 124, -84, 190); body.lineTo(-74, 330); body.lineTo(-56, 330); body.lineTo(-52, 250);
        body.lineTo(-50, 488); body.lineTo(-10, 488); body.lineTo(0, 320); body.lineTo(10, 488); body.lineTo(50, 488); body.lineTo(52, 250); body.lineTo(56, 330); body.lineTo(74, 330); body.lineTo(84, 190); body.quadraticCurveTo(78, 124, 30, 118); body.closePath();
        const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#191826'); gr.addColorStop(1, '#0b0a12'); g.fillStyle = gr; g.fill(body);
        g.shadowColor = color; g.shadowBlur = 18; g.strokeStyle = color; g.lineWidth = 4; g.stroke(body); g.shadowBlur = 0;
        g.globalAlpha = 0.12; g.fillStyle = color; for (let y = 0; y < H; y += 6) g.fillRect(-90, y, 180, 2); g.globalAlpha = 1;
        g.restore();
      }));
    }
    dispWorld() {
      if (!this.world) return; this.scene.remove(this.world);
      this.world.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      this.world = null;
    }

    // ---------- Камера, ввод ----------
    resize(w, h) {
      this.W = w; this.H = h; const asp = w / h, port = asp < 0.9;
      const vh = (this.kit ? (port ? 8 / asp : Math.max(5.4, 9 / asp)) : port ? 6.2 / asp : Math.min(11.5, Math.max(8, 16.5 / asp))) / this.zoom;
      this.cam.left = (-vh * asp) / 2; this.cam.right = (vh * asp) / 2; this.cam.top = vh / 2; this.cam.bottom = -vh / 2; this.cam.updateProjectionMatrix();
      this.port = port;
    }
    // зум плавный: щипок/кнопки меняют цель, камера догоняет за доли секунды
    zoomBy(f) { this.zoomT = clamp((this.zoomT || this.zoom) * f, 0.6, 2.2); }
    zoomStep(dt) { const zt = this.zoomT || this.zoom; if (Math.abs(zt - this.zoom) < 0.001) return; this.zoom += (zt - this.zoom) * Math.min(1, dt * 9); if (Math.abs(zt - this.zoom) < 0.002) this.zoom = zt; this.resize(this.W, this.H); }
    pickPlayer(cx, cy) {
      let best = null, bd = 1e9;
      for (const r in this.P) {
        const p = this.P[r]; if (!p.ready) continue;
        const [fx, fy] = this.project(this.tmp.set(p.pos.x, 0, p.pos.y)), [hx, hy] = this.project(this.tmp.set(p.pos.x, p.bh, p.pos.y));
        const hw = Math.abs(fy - hy) * (p.bw / p.bh) * 0.45;
        if (cy < hy || cy > fy + 6 || Math.abs(cx - fx) > hw) continue;
        const d = Math.abs(cx - fx); if (d < bd) { bd = d; best = r; }
      }
      return best;
    }
    pick(cx, cy) {
      if (this.pt) { const pt = this.pt; return this.img2w((cx - pt.ox) / pt.s, (cy - pt.oy) / pt.s); }
      this.v2.set((cx / this.W) * 2 - 1, -(cy / this.H) * 2 + 1); this.ray.setFromCamera(this.v2, this.cam);
      const p = this.ray.ray.intersectPlane(this.plane, this.tmp); if (!p) return null;
      if (this.kit ? Math.abs(p.x) > this.kit.W / 2 || Math.abs(p.z) > this.kit.D / 2 : Math.abs(p.x) > RW / 2 || Math.abs(p.z) > RD / 2) return null;
      return [p.x, p.z];
    }
    project(v) { const p = this.tmp.copy(v).project(this.pt ? this.pcam : this.cam); return [((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H]; }

    // ---------- Кадр ----------
    update(dt, t, me, focus, dlgSide) {
      this.t = t; this.zoomStep(dt);
      for (const role in this.P) {
        const p = this.P[role];
        if (p.tgt) {
          const dx = p.tgt.x - p.pos.x, dz = p.tgt.y - p.pos.y, d = Math.hypot(dx, dz), step = 2.3 * dt;
          p.face = Math.atan2(dx, dz);
          if (d <= step) { p.pos.copy(p.tgt); this.arrive(p); } else p.pos.set(p.pos.x + (dx / d) * step, p.pos.y + (dz / d) * step);
        }
        let da = p.face - p.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; p.rot += da * Math.min(1, dt * 10);
        p.g.position.set(p.pos.x, 0, p.pos.y);
        p.talkT = Math.max(0, p.talkT - dt);
        // куда смотрит на экране: вправо по экрану = (x − z); разворот плавный, как переворот карточки
        const A0 = this.kit ? this.kit.az : Math.PI / 4, sx = (Math.sin(p.face) * Math.cos(A0) - Math.cos(p.face) * Math.sin(A0)) * 1.414; if (Math.abs(sx) > 0.3) p.flip = sx > 0 ? 1 : -1;
        p.fx += (p.flip - p.fx) * Math.min(1, dt * 12);
        const walk = !!p.tgt, ph = (p.ph += dt * (walk ? 9 : p.talkT > 0 ? 5 : 1.6));
        const bob = walk ? Math.abs(Math.sin(ph)) * 0.07 : p.talkT > 0 ? Math.abs(Math.sin(ph)) * 0.025 : 0;
        const br = walk ? 0 : Math.sin(ph) * 0.012; // дыхание
        if (p.bill) {
          const b = p.bill;
          // идёт — листаем кадры шагов, стоит — обычная фигура
          if (p.wfOk) {
            const fr = walk ? p.wf[Math.floor(ph / (Math.PI / 2)) % 4] : null, want = fr ? fr.t : p.idle;
            if (b.material.map !== want) { b.material.map = want; b.material.needsUpdate = true; }
            p.bw = p.bh * (fr ? fr.ar : p.ar0);
          }
          const w = p.bw * (1 - br * 0.5), hh = p.bh * (1 + br);
          b.scale.set(w * (Math.abs(p.fx) < 0.08 ? 0.08 : p.fx), hh, 1);
          b.position.set(0, hh / 2 + (p.wfOk && walk ? bob * 0.3 : bob), 0);
          b.rotation.set(0, A0, walk ? Math.sin(ph) * 0.045 : p.talkT > 0 ? Math.sin(ph * 0.5) * 0.02 : 0, 'YXZ');
        }
        p.ringT = Math.max(0, (p.ringT || 0) - dt);
        p.ring.material.opacity = p.ringT > 0 ? p.ringT * 0.5 : 0; p.ring.scale.setScalar(1 + (1 - Math.min(1, p.ringT)) * 0.3);
      }
      for (const id in this.hots) {
        const H = this.hots[id];
        if (H.gem) { H.gem.rotation.y = t * 1.6; H.gem.position.y += Math.sin(t * 2.2 + H.anchor.x) * 0.0015; if (!H.done) H.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12); }
        if (H.bill) { H.bill.rotation.y = Math.PI / 4; }
      }
      if (this.pt) { this.panPaint(dt, me, focus, dlgSide); return; }
      if (this.kit) { this.kitFrame(dt, me, focus, dlgSide); return; }
      // камера: следует за своим игроком; в диалоге — на собеседника, сдвиг от панели диалога
      const P = this.P[me]; const tx = focus ? (P.pos.x + focus[0]) / 2 : P.pos.x, tz = focus ? (P.pos.y + focus[1]) / 2 : P.pos.y;
      const fw = focus ? 0.85 : this.port ? 0.75 : 0.4; // насколько камера держится за игроком, а не за центром комнаты
      this.camT.set(clamp(-0.6 + (tx + 0.6) * fw, -3.5, 3.5), 0.9, clamp(-0.4 + (tz + 0.4) * fw, -2.5, 3.5));
      this.camC.lerp(this.camT, Math.min(1, dt * 3));
      const d = new THREE.Vector3(DIR[0], DIR[1], DIR[2]).normalize().multiplyScalar(40);
      this.cam.position.copy(this.camC).add(d); this.cam.lookAt(this.camC);
      // сдвиг кадра, чтобы герои не прятались под панелью диалога: [доля ширины, доля высоты]
      const sx = dlgSide ? dlgSide[0] : 0, sy = dlgSide ? dlgSide[1] : 0, k = Math.min(1, dt * 3);
      this.sh = this.sh || [0, 0]; this.sh[0] += (sx - this.sh[0]) * k; this.sh[1] += (sy - this.sh[1]) * k;
      this.cam.updateMatrixWorld();
      const right = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(this.cam.matrixWorld, 1);
      this.cam.position.addScaledVector(right, (this.cam.right - this.cam.left) * this.sh[0]).addScaledVector(up, (this.cam.top - this.cam.bottom) * this.sh[1]);
      this.cam.updateMatrixWorld();
    }
    render() {
      if (!this.pt) { this.r.render(this.scene, this.cam); return; }
      const r = this.r; r.autoClear = false; r.clear(); r.render(this.bgScene, this.bgCam); r.clearDepth(); r.render(this.scene, this.pcam); if (this.fx) r.render(this.fx.scene, this.bgCam); r.autoClear = true;
    }
    // где на экране фигура персонажа (для нажатия «поговорить»): центр по x, верх, ширина, высота в пикселях
    talkBox(id) {
      const H = this.hots[id], pt = this.pt; if (!H) return null;
      if (pt && H.img) { const k = pt.ppm * pt.s, x = H.img[0] * pt.s + pt.ox, y = H.img[1] * pt.s + pt.oy; return { x, top: y - 0.3 * k, w: 0.85 * k, h: 1.6 * k }; }
      if (!H.look) return null; const T = THREE;
      const [fx, fy] = this.project(new T.Vector3(H.look[0], 0, H.look[1])), [hx, hy] = this.project(new T.Vector3(H.look[0], 1.9, H.look[1])), h = fy - hy;
      return { x: (fx + hx) / 2, top: hy, w: Math.max(40, h * 0.42), h };
    }
    panBy(dx, dy) { const up = this.uPan || (this.uPan = [0, 0]); up[0] += dx; up[1] += dy; }
    panReset() { this.uPan = [0, 0]; }
    // экранные координаты метки точки
    hotXY(id) {
      const H = this.hots[id], pt = this.pt; if (!H) return [-999, -999];
      if (pt && H.img) return [H.img[0] * pt.s + pt.ox, H.img[1] * pt.s + pt.oy];
      return this.project(H.anchor);
    }

    // ================= Комната из модулей: настоящее 3D, камеру можно поворачивать =================
    // Пол и стены — плоскости в пространстве с нарисованными текстурами, мебель — вырезанные картинки,
    // которые стоят на полу и всегда смотрят в камеру. Кто кого закрывает — по точке на полу (как в 2.5D-играх).
    setKit(id, L, hots, A) {
      const T = THREE, K = A.kit, w = (this.world = new T.Group()); this.scene.add(w); this.hots = {}; this.locId = id;
      this.scene.background = new T.Color('#05050b');
      const W = K.room[0], D = K.room[1], kit = (this.kit = { W, D, az: Math.PI / 4, azT: Math.PI / 4, az0: Math.PI / 4, e: 0.55, items: [], lights: [], K, wallH: K.wallH || 3.4, spawn: K.spawn });
      Object.values(this.P).forEach((p) => { if (p.bill) { p.bill.material.depthTest = false; p.bill.material.depthWrite = false; } });
      const url = (n) => `${K.base}${n}?v=${window.CONFIG ? CONFIG.version : 1}`;
      const load = (n, cb) => new T.TextureLoader().load(url(n), (tx) => { if (this.world !== w) { tx.dispose(); return; } tx.anisotropy = 8; cb(tx); });
      // четырёхугольник: 4 точки в мире ↔ 4 пикселя картинки (для изометрии это точное аффинное соответствие)
      const quad = (P3, px, tx, ro) => {
        const g = new T.BufferGeometry(), im = tx.image;
        g.setAttribute('position', new T.Float32BufferAttribute(P3.flat(), 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(px.map(([x, y]) => [x / im.width, 1 - y / im.height]).flat(), 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide, depthTest: false, depthWrite: false, color: K.tint || '#ffffff' }));
        m.renderOrder = ro; m.frustumCulled = false; w.add(m); return m;
      };
      const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
      // пол: ромб B (дальний) R (правый) F (ближний) L (левый)
      load(K.floor, (tx) => {
        const e = kEdges(tx.image), B = e.top, Lp = [e.x0, e.colTop(e.x0)], R = [e.x1, e.colTop(e.x1)], F = [Lp[0] + R[0] - B[0], Lp[1] + R[1] - B[1]];
        kit.e = Math.asin(Math.min(0.9, Math.max(0.3, (R[1] - B[1]) / (R[0] - B[0])))); // наклон камеры — как у художника
        quad([[X0, 0, Z0], [X1, 0, Z0], [X1, 0, Z1], [X0, 0, Z1]], [B, R, F, Lp], tx, -3);
      });
      // стены: нижняя кромка картинки — по краю пола, высота — по пропорциям картинки
      const wall = (n, a, b, cut) => load(n, (tx) => {
        const e = kEdges(tx.image), ww = e.x1 - e.x0, xa = e.x0 + ww * cut[0], xb = e.x1 - ww * cut[1];
        const p = [[xa, e.colBot(xa)], [xb, e.colBot(xb)], [xb, e.colTop(xb)], [xa, e.colTop(xa)]], H = kit.wallH;
        const m = quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], H, b[1]], [a[0], H, a[1]]], p, tx, -2);
        (K.wallLights || []).filter((l) => l.n === n).forEach((l) => {
          const u = (l.px[0] - xa) / (xb - xa), bot = e.colBot(Math.round(l.px[0])), top = e.colTop(Math.round(l.px[0])), v = (bot - l.px[1]) / (bot - top);
          this.kitGlow(new T.Vector3(a[0] + (b[0] - a[0]) * u, H * v, a[1] + (b[1] - a[1]) * u), l);
        });
        return m;
      });
      wall(K.wallL, [X0, Z1], [X0, Z0], K.cutL || [0.03, 0.005]); // стена с дверью: от ближнего края к углу
      wall(K.wallR, [X0, Z0], [X1, Z0], K.cutR || [0.005, 0.03]); // стена с окном: от угла к правому краю
      // мебель
      const kf = K.ppm || 150;
      K.items.forEach((it) => {
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, color: K.tint || '#ffffff' }));
        m.visible = false; m.frustumCulled = false; w.add(m);
        const o = { it, m, ready: false, fp: it.fp || [0.3, 0.3], y: it.y || 0 };
        load(it.n, (tx) => {
          const im = tx.image, e = kEdges(im), s = (it.k || 1) / kf;
          o.w = im.width * s; o.h = im.height * s; o.c = [(e.bot[0] - im.width / 2) * s, (im.height / 2 - e.bot[1]) * s]; // точка касания пола в плоскости картинки
          if (it.flip) { o.c[0] = -o.c[0]; tx.wrapS = T.RepeatWrapping; tx.repeat.x = -1; }
          m.material.map = tx; m.material.needsUpdate = true; m.scale.set(o.w, o.h, 1); m.visible = true; o.ready = true;
          if (it.light) o.light = this.kitGlow(new T.Vector3(), { c: it.light[3] || '#ffc27a', r: it.light[2] || 1.6, k: it.light[4] || 0.32, flick: true }), (o.lp = it.light);
        });
        kit.items.push(o);
      });
      // точки осмотра
      hots.forEach((hh) => {
        const sp = (K.hots || {})[hh.id] || {}, it = K.items.find((x) => x.hot === hh.id);
        const x = sp.at ? sp.at[0] : it ? it.x : 0, z = sp.at ? sp.at[1] : it ? it.z : 0, fp = it && it.fp ? it.fp : [0.3, 0.3];
        const H = { h: hh, g: new T.Group() }; w.add(H.g);
        H.anchor = new T.Vector3(x, sp.y != null ? sp.y : (it ? (it.y || 0) + (it.lab || 1.1) : 1.2), z); H.look = [x, z];
        H.stand = sp.st || this.kitFree(x + fp[0] + 0.55, z + fp[1] + 0.55);
        this.hots[hh.id] = H;
      });
    }
    kitGlow(pos, l) {
      const T = THREE;
      this.glowTex = this.glowTex || this.canvasTex(128, 128, (g) => { const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.3, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); });
      const s = new T.Sprite(new T.SpriteMaterial({ map: this.glowTex, color: l.c || '#ffc27a', transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: l.k || 0.3 }));
      s.position.copy(pos); const r = l.r || 1.6; s.scale.set(r, r, 1); s.renderOrder = 9000; this.world.add(s);
      const g = { s, l, ph: Math.random() * 10 }; this.kit.lights.push(g); return g;
    }
    // ближайшая точка, где можно стоять (не в мебели, не за стенами)
    kitFree(x, z) {
      const k = this.kit, m = 0.4; x = clamp(x, -k.W / 2 + m, k.W / 2 - m); z = clamp(z, -k.D / 2 + m, k.D / 2 - m);
      for (const o of k.items) {
        if (o.it.solid === false) continue;
        const [fx, fz] = o.fp, dx = x - o.it.x, dz = z - o.it.z, ox = fx + 0.22 - Math.abs(dx), oz = fz + 0.22 - Math.abs(dz);
        if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; }
      }
      for (const [bx, bz, fx, fz] of k.K.blocks || []) { const dx = x - bx, dz = z - bz, ox = fx + 0.22 - Math.abs(dx), oz = fz + 0.22 - Math.abs(dz); if (ox > 0 && oz > 0) { if (ox < oz) x += Math.sign(dx || 1) * ox; else z += Math.sign(dz || 1) * oz; } }
      return [clamp(x, -k.W / 2 + m, k.W / 2 - m), clamp(z, -k.D / 2 + m, k.D / 2 - m)];
    }
    rotBy(d) { const k = this.kit; if (!k) return; k.azT = clamp(k.azT + d * 0.27, k.az0 - 0.54, k.az0 + 0.54); }
    kitFrame(dt, me, focus, side) {
      const T = THREE, k = this.kit, cam = this.cam;
      k.az += (k.azT - k.az) * Math.min(1, dt * 5);
      const P = this.P[me]; const tx = focus ? (P.pos.x + focus[0]) / 2 : P.pos.x, tz = focus ? (P.pos.y + focus[1]) / 2 : P.pos.y;
      const fw = focus ? 0.8 : this.port ? 0.7 : 0.35;
      this.camT.set(tx * fw, 1.1, tz * fw); this.camC.lerp(this.camT, Math.min(1, dt * 3));
      const ce = Math.cos(k.e), dir = new T.Vector3(Math.sin(k.az) * ce, Math.sin(k.e), Math.cos(k.az) * ce);
      cam.position.copy(this.camC).addScaledVector(dir, 40); cam.up.set(0, 1, 0); cam.lookAt(this.camC);
      const sx = side ? side[0] : 0, sy = side ? side[1] : 0, kk = Math.min(1, dt * 3);
      this.sh = this.sh || [0, 0]; this.sh[0] += (sx - this.sh[0]) * kk; this.sh[1] += (sy - this.sh[1]) * kk;
      cam.updateMatrixWorld();
      const right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      cam.position.addScaledVector(right, (cam.right - cam.left) * this.sh[0]).addScaledVector(up, (cam.top - cam.bottom) * this.sh[1]);
      cam.updateMatrixWorld();
      // мебель: плоскость лицом к камере, точка касания — на ближнем к камере углу «следа» на полу
      const sa = Math.sin(k.az), ca = Math.cos(k.az), depth = (x, z) => x * sa + z * ca;
      const tmp = new T.Vector3();
      for (const o of k.items) {
        if (!o.ready) continue; const it = o.it;
        const cx = it.x + Math.sign(sa) * o.fp[0] * (it.front === false ? 0 : 1), cz = it.z + Math.sign(ca) * o.fp[1] * (it.front === false ? 0 : 1);
        o.m.quaternion.copy(cam.quaternion);
        tmp.set(cx, o.y, cz).addScaledVector(right, -o.c[0]).addScaledVector(up, -o.c[1]);
        o.m.position.copy(tmp);
        o.d = depth(it.x, it.z);
        if (o.light) { const [lx, ly] = o.lp; o.light.s.position.copy(tmp).addScaledVector(right, (lx - 0.5) * o.w).addScaledVector(up, (0.5 - ly) * o.h); }
      }
      // порядок рисования: дальнее раньше; герой перед предметом, если ближайшая к нему точка следа предмета дальше героя
      const items = k.items.filter((o) => o.ready).sort((a, b) => a.d - b.d);
      items.forEach((o, i) => (o.m.renderOrder = 10 + i * 10));
      const actors = [];
      for (const r in this.P) actors.push({ x: this.P[r].pos.x, z: this.P[r].pos.y, m: this.P[r].bill, p: this.P[r] });
      for (const id in this.hots) { const H = this.hots[id]; if (H.bill) actors.push({ x: H.look[0], z: H.look[1], m: H.bill }); }
      actors.forEach((a) => {
        let ro = 5; const da = depth(a.x, a.z);
        items.forEach((o) => { const qx = clamp(a.x, o.it.x - o.fp[0], o.it.x + o.fp[0]), qz = clamp(a.z, o.it.z - o.fp[1], o.it.z + o.fp[1]); if (da >= depth(qx, qz) - 0.02) ro = Math.max(ro, o.m.renderOrder + 5); });
        a.ro = ro + da * 0.001;
      });
      actors.sort((a, b) => a.ro - b.ro).forEach((a, i) => { if (a.m) a.m.renderOrder = Math.floor(a.ro) + (i % 4) * 0.01 + 1; });
      // фигуры героев — тоже лицом к камере по горизонтали
      for (const r in this.P) if (this.P[r].bill) this.P[r].bill.rotation.y = k.az;
      // свет: дышит и чуть мерцает
      k.t = (k.t || 0) + dt;
      k.lights.forEach((g) => { const b = g.l.k || 0.3; g.s.material.opacity = b * (0.88 + Math.sin(k.t * 1.3 + g.ph) * 0.08 + (g.l.flick && Math.random() < 0.03 ? -0.15 : 0)); });
    }

    // ================= Нарисованная локация (изометрия из GPT) =================
    // Пол на картинке задан четырьмя углами: B — дальний, R — правый, F — ближний, L — левый.
    // Пол комнаты (x вдоль B→R, z вдоль B→L) переводится в пиксели картинки гомографией,
    // высота — вверх на ppm пикселей за метр (с той же перспективой). Герои — 3D поверх картинки.
    setPaint(id, L, hots, P) {
      const T = THREE; this.dispWorld(); const w = (this.world = new T.Group()); this.scene.add(w); this.hots = {}; this.locId = id;
      const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const pt = (this.pt = { ...P, IW: P.size ? P.size[0] : 1536, IH: P.size ? P.size[1] : 1024, s: 1, ox: 0, oy: 0, pan: null });
      pt.W = d(P.B, P.R) / P.ppm; pt.D = d(P.B, P.L) / P.ppm;
      // квадрат (u,v) → четырёхугольник (Heckbert): B=(0,0) R=(1,0) F=(1,1) L=(0,1)
      const [x0, y0] = P.B, [x1, y1] = P.R, [x2, y2] = P.F, [x3, y3] = P.L;
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
      const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
      const Hq = new T.Matrix3().set(x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1);
      const S = new T.Matrix3().set(1 / pt.W, 0, 0.5, 0, 1 / pt.D, 0.5, 0, 0, 1);
      pt.H = new T.Matrix3().multiplyMatrices(Hq, S); pt.Hi = pt.H.clone().invert();
      this.pcam = new T.Camera(); this.pcam.matrixAutoUpdate = false;
      // фон: картинка на плоскости в экранных координатах
      this.bgScene = this.bgScene || new T.Scene(); this.bgCam = this.bgCam || new T.OrthographicCamera(0, 1, 1, 0, -1, 1);
      if (!this.bgMesh) { this.bgMesh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#ffffff' })); this.bgScene.add(this.bgMesh); this.bgScene.background = new T.Color('#05050b'); }
      new T.TextureLoader().load(P.url, (tx) => { if (this.pt !== pt) { tx.dispose(); return; } if (this.bgMesh.material.map) this.bgMesh.material.map.dispose(); this.bgMesh.material.map = tx; this.bgMesh.material.needsUpdate = true; if (this.fx) this.fx.setMap(tx); });
      this.setFx(P);
      this.hemi.color.set('#ffe2c8'); this.hemi.intensity = 0.85; this.fill.color.set(L.c);
      hots.forEach((hh) => {
        const H = { h: hh, g: new T.Group() }; w.add(H.g);
        const at = P.at && P.at[hh.id], st = P.st && P.st[hh.id], ft = P.feet && P.feet[hh.id];
        if (hh.kind === 'talk' && ft && !(P.hide || []).includes(hh.npc)) {
          const [fx, fz] = this.img2w(ft[0], ft[1], true);
          const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.3, color: '#eeeaf0' })); m.frustumCulled = false;
          const fit = (tex) => { const im = tex.image, hgt = 1.8; m.scale.set(hgt * (im.width / im.height), hgt, 1); m.position.set(fx, hgt / 2, fz); m.material.map = tex; m.material.needsUpdate = true; };
          m.scale.set(0.001, 0.001, 1); this.npcTex(hh.npc, hh.color, fit); H.g.add(m); H.bill = m;
          const sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(fx, 0.01, fz); sh.frustumCulled = false; H.g.add(sh);
          H.anchor = new T.Vector3(fx, 1.58, fz); H.look = [fx, fz]; // метка разговора — кольцо вокруг головы
          H.stand = st ? this.img2w(st[0], st[1], true) : [fx + 0.7, fz + 0.7];
        } else {
          H.img = at || [pt.IW / 2, pt.IH / 2];
          H.look = this.img2w(H.img[0], H.img[1], true);
          H.stand = st ? this.img2w(st[0], st[1], true) : H.look;
          H.anchor = new T.Vector3(H.look[0], 1, H.look[1]);
        }
        this.hots[hh.id] = H;
      });
    }
    // пиксель картинки → точка на полу (x, z); free — без ограничения краями
    img2w(ix, iy, free) {
      const pt = this.pt, v = new THREE.Vector3(ix, iy, 1).applyMatrix3(pt.Hi); const x = v.x / v.z, z = v.y / v.z;
      if (free) return [x, z];
      return this.clampPaint(x, z);
    }
    w2img(x, z, y = 0) { const pt = this.pt, v = new THREE.Vector3(x, z, 1).applyMatrix3(pt.H); return [v.x / v.z, (v.y - pt.ppm * y) / v.z]; }
    clampPaint(x, z) {
      const pt = this.pt, m = 0.25;
      x = clamp(x, -pt.W / 2 + m, pt.W / 2 - m); z = clamp(z, -pt.D / 2 + m, pt.D / 2 - m);
      const [ix, iy] = this.w2img(x, z);
      if (ix < 30 || ix > pt.IW - 30 || iy > pt.IH - 12 || iy < 0) return null; // за краем картинки
      if (pt.block && pt.block.some((b) => (typeof b[0] === 'number' ? ix > b[0] && ix < b[2] && iy > b[1] && iy < b[3] : inPoly(ix, iy, b)))) return null; // мебель: прямоугольник или контур на полу
      return [x, z];
    }
    panPaint(dt, me, focus, side) {
      const pt = this.pt, SW = this.W, SH = this.H, P = this.P[me];
      // на телефоне стоя картинка видна шире (сверху и снизу — тёмные поля под шапку и панели)
      // отдалить можно до «вся картинка целиком», приблизить — примерно вдвое
      const cover = Math.max(SW / pt.IW, SH / pt.IH), fit = Math.min(SW / pt.IW, SH / pt.IH);
      const s = this.port ? (SH / pt.IH) * 0.86 * this.zoom : Math.max(fit, cover * this.zoom); pt.s = s;
      const tx = focus ? (P.pos.x + focus[0]) / 2 : P.pos.x, tz = focus ? (P.pos.y + focus[1]) / 2 : P.pos.y;
      const [ix, iy] = this.w2img(tx, tz, 0.9);
      const up = this.uPan || (this.uPan = [0, 0]); // сдвиг вида пальцем (осмотреться при зуме)
      let ox = SW / 2 - ix * s - (side ? side[0] * SW : 0) + up[0], oy = SH / 2 - iy * s + (side ? side[1] * SH : 0) + up[1];
      // картинка меньше экрана — по центру, больше — двигается за героем, но не открывает пустоту
      const fitC = (o, S, I) => (I < S ? (S - I) / 2 : clamp(o, S - I, 0));
      const cx = fitC(ox, SW, pt.IW * s), cy = fitC(oy, SH, pt.IH * s); if (this.dragging) { up[0] += cx - ox; up[1] += cy - oy; } ox = cx; oy = cy; // упёрлись в край — сдвиг не копится
      if (!pt.pan) pt.pan = [ox, oy]; const k = this.dragging ? 1 : Math.min(1, dt * 3); pt.pan[0] += (ox - pt.pan[0]) * k; pt.pan[1] += (oy - pt.pan[1]) * k;
      pt.ox = pt.pan[0]; pt.oy = pt.pan[1];
      // фон
      const bw = (pt.IW * s) / SW, bh = (pt.IH * s) / SH; this.bgMesh.scale.set(bw, bh, 1); this.bgMesh.position.set(pt.ox / SW + bw / 2, 1 - (pt.oy / SH + bh / 2), 0);
      // проекция мира в экран: гомография пола + высота
      const H = pt.H.elements; // по столбцам: [0]=h00 [3]=h01 [6]=h02 / [1]=h10 [4]=h11 [7]=h12 / [2]=h20 [5]=h21 [8]=h22
      const ax = (2 * s) / SW, kx = (2 * pt.ox) / SW - 1, ay = (2 * s) / SH, ky = 1 - (2 * pt.oy) / SH;
      const M = this.pcam.projectionMatrix;
      M.set(ax * H[0] + kx * H[2], 0, ax * H[3] + kx * H[5], ax * H[6] + kx * H[8],
        -ay * H[1] + ky * H[2], ay * pt.ppm, -ay * H[4] + ky * H[5], -ay * H[7] + ky * H[8],
        -0.45 / pt.W, 0, -0.45 / pt.D, 0,
        H[2], 0, H[5], H[8]);
      this.pcam.projectionMatrixInverse.copy(M).invert();
      this.pcam.matrixWorld.identity(); this.pcam.matrixWorldInverse.identity();
      if (this.fx) this.fxFrame(dt);
    }

    // ================= Объём и атмосфера нарисованной локации =================
    // occ  — мебель: многоугольник в пикселях картинки + точка пола (base), по которой решается «кто ближе».
    //        Кусок фона рисуется ПОВЕРХ героев с глубиной этой точки: кто стоит дальше — уходит за диван.
    // lights — лампы: тёплое мерцающее свечение поверх сцены и подсветка героев рядом.
    // rain  — окна: струйки дождя по стеклу (только на светлых синих пикселях — фигуры не задевает).
    setFx(P) {
      const T = THREE, pt = this.pt;
      if (this.fx) { this.fx.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.uniforms && o.material.uniforms.mask) o.material.uniforms.mask.value.dispose(); o.material.dispose(); } }); this.fx = null; }
      if (!P.occ && !P.lights && !P.rain) return;
      const fx = (this.fx = { scene: new T.Scene(), occ: [], lights: [], rain: [], motes: null, t: 0 });
      const VS = `uniform vec4 uRect; uniform vec4 uUV; uniform float uZ; varying vec2 vUv; varying vec2 vM;
        void main() { vec2 t = position.xy + 0.5; vM = t; vUv = mix(uUV.xy, uUV.zw, t); gl_Position = vec4(mix(uRect.xy, uRect.zw, t), uZ, 1.0); }`;
      const maskTex = (poly, bb, k) => this.canvasTex(Math.max(2, Math.round((bb[2] - bb[0]) * k)), Math.max(2, Math.round((bb[3] - bb[1]) * k)), (g) => {
        g.fillStyle = '#fff'; g.beginPath(); poly.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x - bb[0]) * k, (y - bb[1]) * k)); g.closePath(); g.fill();
      });
      const bbox = (poly) => [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))];
      const quad = (poly, frag, extra, opts, mk) => {
        const bb = mk ? mk.bb : bbox(poly), u = { map: { value: null }, mask: { value: mk ? new T.CanvasTexture(mk.mask) : maskTex(poly, bb, 0.5) }, uRect: { value: new T.Vector4() }, uUV: { value: new T.Vector4(bb[0] / pt.IW, 1 - bb[3] / pt.IH, bb[2] / pt.IW, 1 - bb[1] / pt.IH) }, uZ: { value: 0 }, uT: { value: 0 }, uRes: { value: new T.Vector2(pt.IW, pt.IH) }, ...extra };
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: frag, transparent: true, depthWrite: false, ...opts }));
        m.frustumCulled = false; fx.scene.add(m); return { m, u, bb };
      };
      const OCC = `uniform sampler2D map; uniform sampler2D mask; varying vec2 vUv; varying vec2 vM;
        void main() { float a = texture2D(mask, vM).r; if (a < 0.5) discard; gl_FragColor = vec4(texture2D(map, vUv).rgb, 1.0); }`;
      (P.occ || []).forEach((o) => { const q = quad(o.poly, OCC, {}, { depthTest: true, depthFunc: T.LessEqualDepth, transparent: false }, o.mask ? o : null); q.m.renderOrder = 1; q.base = this.img2w(o.base[0], o.base[1], true); fx.occ.push(q); });
      // дождь по стеклу: струйки + капли, только там, где за стеклом светлый синий город
      const RAIN = `uniform sampler2D map; uniform sampler2D mask; uniform float uT; uniform vec2 uRes; varying vec2 vUv; varying vec2 vM;
        float h(float n) { return fract(sin(n * 127.1) * 43758.5453); }
        void main() {
          if (texture2D(mask, vM).r < 0.5) discard;
          vec3 c = texture2D(map, vUv).rgb; float lum = dot(c, vec3(0.3, 0.55, 0.15));
          float glass = smoothstep(0.0, 0.08, c.b - c.r) * smoothstep(0.12, 0.3, lum);
          vec2 p = vec2(vUv.x, 1.0 - vUv.y) * uRes;
          float col = floor(p.x / 7.0), rnd = h(col);
          float y = fract(p.y / uRes.y * (1.5 + rnd) - uT * (0.08 + rnd * 0.12) + rnd * 7.0);
          float streak = smoothstep(0.0, 0.03, y) * (1.0 - smoothstep(0.03, 0.35, y)) * step(0.55, rnd) * (1.0 - abs(fract(p.x / 7.0) - 0.5) * 2.0);
          vec2 cell = floor(p / 9.0); float d = h(cell.x * 13.0 + cell.y * 71.0);
          float dot1 = step(0.93, d) * (1.0 - smoothstep(0.0, 2.2, length(fract(p / 9.0) * 9.0 - 4.5))) * (0.6 + 0.4 * sin(uT * 2.0 + d * 30.0));
          float a = glass * (streak * 0.45 + dot1 * 0.6);
          gl_FragColor = vec4(mix(c, vec3(0.85, 0.93, 1.0), 0.5) * a, 1.0);
        }`;
      (P.rain || []).forEach((poly) => { const q = quad(poly, RAIN, {}, { depthTest: false, blending: T.AdditiveBlending }); q.m.renderOrder = 2; fx.rain.push(q); });
      // свет ламп: мягкое тёплое пятно, чуть дышит и мерцает
      const glowTex = this.canvasTex(128, 128, (g) => { const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); });
      fx.glowTex = glowTex;
      (P.lights || []).forEach((L) => {
        const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: glowTex, color: L.c, transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, opacity: L.k || 0.3 }));
        m.renderOrder = 3; m.frustumCulled = false; fx.scene.add(m); fx.lights.push({ m, L, ph: Math.random() * 10 });
      });
      // пылинки в свете ламп
      const N = (P.lights || []).length ? 70 : 0;
      if (N) {
        const pos = new Float32Array(N * 3), seed = [];
        for (let i = 0; i < N; i++) { const L = P.lights[i % P.lights.length]; seed.push({ L, a: Math.random() * 6.28, d: Math.sqrt(Math.random()) * L.r * 0.8, y: Math.random(), sp: 0.15 + Math.random() * 0.3 }); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
        const dotT = this.canvasTex(32, 32, (c) => { const rg = c.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,240,210,1)'); rg.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = rg; c.fillRect(0, 0, 32, 32); });
        const pm = new T.Points(g, new T.PointsMaterial({ map: dotT, size: this.touch ? 4 : 5, sizeAttenuation: false, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthTest: false, depthWrite: false }));
        pm.frustumCulled = false; pm.renderOrder = 4; fx.scene.add(pm); fx.motes = { pm, seed };
      }
      fx.setMap = (tx) => { this.bgTex = tx; fx.occ.concat(fx.rain).forEach((q) => (q.u.map.value = tx)); };
      fx.tint = new T.Color(P.tint || '#f2eff6');
    }
    fxFrame(dt) {
      const fx = this.fx, pt = this.pt, SW = this.W, SH = this.H, t = (fx.t += dt), T = THREE;
      const ndc = (ix, iy) => [((ix * pt.s + pt.ox) / SW) * 2 - 1, 1 - ((iy * pt.s + pt.oy) / SH) * 2];
      const rect = (q) => { const [a, b] = ndc(q.bb[0], q.bb[3]), [c, d] = ndc(q.bb[2], q.bb[1]); q.u.uRect.value.set(a, b, c, d); };
      fx.occ.forEach((q) => { rect(q); q.u.uZ.value = this.tmp.set(q.base[0], 0, q.base[1]).project(this.pcam).z; q.m.visible = !!q.u.map.value; });
      fx.rain.forEach((q) => { rect(q); q.u.uT.value = t; q.m.visible = !!q.u.map.value; });
      const sx = (ix) => (ix * pt.s + pt.ox) / SW, sy = (iy) => 1 - (iy * pt.s + pt.oy) / SH;
      fx.lights.forEach((o) => {
        const L = o.L, fl = 1 + Math.sin(t * 1.3 + o.ph) * 0.06 + (L.flick ? (Math.sin(t * 23 + o.ph) * Math.sin(t * 7.1) > 0.85 ? -0.35 : 0) : 0);
        o.m.material.opacity = (L.k || 0.3) * fl; o.m.position.set(sx(L.at[0]), sy(L.at[1]), 0); o.m.scale.set((L.r * 2 * pt.s) / SW, (L.r * 2 * pt.s) / SH, 1);
      });
      if (fx.motes) {
        const a = fx.motes.pm.geometry.attributes.position;
        fx.motes.seed.forEach((m, i) => {
          m.y = (m.y + dt * m.sp * 0.08) % 1; const ang = m.a + Math.sin(t * 0.4 + i) * 0.4;
          const ix = m.L.at[0] + Math.cos(ang) * m.d, iy = m.L.at[1] + Math.sin(ang) * m.d * 0.6 + (0.5 - m.y) * m.L.r * 0.9;
          a.setXYZ(i, sx(ix), sy(iy), 0);
        });
        a.needsUpdate = true; fx.motes.pm.material.opacity = 0.45 + Math.sin(t * 0.7) * 0.1;
      }
      // герои подсвечены лампами рядом: темнее в углах, теплее у света
      const lightAt = (x, z) => {
        const [ix, iy] = this.w2img(x, z, 0.9), c = fx.tint.clone().multiplyScalar(pt.amb || 0.72);
        (pt.lights || []).forEach((L) => { const d = Math.hypot(ix - L.at[0], (iy - L.at[1]) * 1.2) / (L.r * 1.6); if (d < 1) c.add(new T.Color(L.c).multiplyScalar((1 - d) * (1 - d) * (L.lit || 0.5))); });
        return c;
      };
      for (const r in this.P) { const p = this.P[r]; if (p.bill) p.bill.material.color.copy(lightAt(p.pos.x, p.pos.y)); }
      for (const id in this.hots) { const H = this.hots[id]; if (H.bill && H.look) H.bill.material.color.copy(lightAt(H.look[0], H.look[1])); }
    }
    dispose() {
      this.dead = true; this.dispWorld();
      this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this.shadowTex.dispose();
    }
  }
  function inPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
  return Room;
})();
