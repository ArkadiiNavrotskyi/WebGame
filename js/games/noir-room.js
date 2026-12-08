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
        NoirGLB.load(`art/noir/models/${role}.glb?v=${CONFIG.version}`).then(({ root, clips }) => {
          if (this.dead) return;
          g.add(root); p.mixer = new T.AnimationMixer(root); p.acts = {};
          clips.forEach((c) => (p.acts[c.name] = p.mixer.clipAction(c)));
          if (p.acts.walk) p.acts.walk.timeScale = 1.7;
          p.cur = null; this.play(p, 'idle'); p.ready = true;
        }).catch((e) => console.warn('модель', role, e));
      });
    }
    play(p, name) {
      if (!p.acts || p.cur === name || !p.acts[name]) return;
      const a = p.acts[name]; a.reset().setEffectiveWeight(1).play();
      if (p.cur && p.acts[p.cur]) a.crossFadeFrom(p.acts[p.cur], 0.25, false);
      p.cur = name;
    }
    spawn() { for (const r in this.P) this.place(r, SPAWN[r][0], SPAWN[r][1], Math.PI); this.camC.set(0, 0.9, 2.5); }
    place(role, x, z, face) { const p = this.P[role]; p.pos.set(x, z); p.tgt = null; p.cb = null; if (face != null) p.face = p.rot = face; }
    walkTo(role, x, z, cb) {
      const p = this.P[role]; x = clamp(x, -BX, BX); z = clamp(z, -BZ, BZ);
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
    setLoc(id, L, hots) {
      const T = THREE; this.dispWorld(); const w = (this.world = new T.Group()); this.scene.add(w); this.hots = {}; this.locId = id;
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
      const vh = (port ? 6.2 / asp : Math.min(11.5, Math.max(8, 16.5 / asp))) / this.zoom;
      this.cam.left = (-vh * asp) / 2; this.cam.right = (vh * asp) / 2; this.cam.top = vh / 2; this.cam.bottom = -vh / 2; this.cam.updateProjectionMatrix();
      this.port = port;
    }
    zoomBy(f) { this.zoom = clamp(this.zoom * f, 0.75, 1.6); this.resize(this.W, this.H); }
    pick(cx, cy) {
      this.v2.set((cx / this.W) * 2 - 1, -(cy / this.H) * 2 + 1); this.ray.setFromCamera(this.v2, this.cam);
      const p = this.ray.ray.intersectPlane(this.plane, this.tmp); if (!p) return null;
      if (Math.abs(p.x) > RW / 2 || Math.abs(p.z) > RD / 2) return null;
      return [p.x, p.z];
    }
    project(v) { const p = this.tmp.copy(v).project(this.cam); return [((p.x + 1) / 2) * this.W, ((1 - p.y) / 2) * this.H]; }

    // ---------- Кадр ----------
    update(dt, t, me, focus, dlgSide) {
      for (const role in this.P) {
        const p = this.P[role];
        if (p.tgt) {
          const dx = p.tgt.x - p.pos.x, dz = p.tgt.y - p.pos.y, d = Math.hypot(dx, dz), step = 2.3 * dt;
          p.face = Math.atan2(dx, dz);
          if (d <= step) { p.pos.copy(p.tgt); this.arrive(p); } else p.pos.set(p.pos.x + (dx / d) * step, p.pos.y + (dz / d) * step);
        }
        let da = p.face - p.rot; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; p.rot += da * Math.min(1, dt * 10);
        p.g.position.set(p.pos.x, 0, p.pos.y); p.g.rotation.y = p.rot;
        p.talkT = Math.max(0, p.talkT - dt);
        this.play(p, p.tgt ? 'walk' : p.talkT > 0 ? 'talk' : 'idle');
        if (p.mixer) p.mixer.update(dt);
        p.ring.material.opacity = 0.35 + Math.sin(t * 3 + (role === 'det' ? 0 : 1.5)) * 0.15;
      }
      for (const id in this.hots) {
        const H = this.hots[id];
        if (H.gem) { H.gem.rotation.y = t * 1.6; H.gem.position.y += Math.sin(t * 2.2 + H.anchor.x) * 0.0015; if (!H.done) H.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.12); }
        if (H.bill) { H.bill.rotation.y = Math.PI / 4; }
      }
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
    render() { this.r.render(this.scene, this.cam); }
    dispose() {
      this.dead = true; this.dispWorld();
      this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      this.shadowTex.dispose();
    }
  }
  return Room;
})();
