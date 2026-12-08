'use strict';
// Мини-загрузчик GLB для двух моделей игроков: сетка со скелетом, цвета вершин, анимации.
// Полный GLTFLoader не нужен: модели экспортирует наш скрипт Blender, формат известен.
window.NoirGLB = (() => {
  const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const bufs = {};
  const fetchBuf = (url) => bufs[url] || (bufs[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }));

  // toon-градиент: 4 ступени света — «нарисованный» вид вместо пластика
  let grad = null;
  const gradient = () => {
    if (grad) return grad;
    const c = document.createElement('canvas'); c.width = 4; c.height = 1; const g = c.getContext('2d');
    ['#3a3a3a', '#808080', '#c8c8c8', '#ffffff'].forEach((col, i) => { g.fillStyle = col; g.fillRect(i, 0, 1, 1); });
    grad = new THREE.CanvasTexture(c); grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.generateMipmaps = false;
    return grad;
  };

  function parse(buf) {
    const T = THREE, dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('не GLB');
    let o = 12, json = null, bin = null;
    while (o < buf.byteLength) {
      const len = dv.getUint32(o, true), type = dv.getUint32(o + 4, true), s = o + 8;
      if (type === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, s, len)));
      else if (type === 0x004e4942) bin = buf.slice(s, s + len);
      o = s + len;
    }
    const acc = (i, toFloat) => {
      const a = json.accessors[i], v = json.bufferViews[a.bufferView], Ty = CT[a.componentType], n = NC[a.type], sz = Ty.BYTES_PER_ELEMENT;
      const off = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || n * sz;
      let arr;
      if (st === n * sz) arr = new Ty(bin.slice(off, off + a.count * n * sz));
      else { arr = new Ty(a.count * n); const src = new Uint8Array(bin); for (let k = 0; k < a.count; k++) arr.set(new Ty(src.slice(off + k * st, off + k * st + n * sz).buffer), k * n); }
      if (toFloat && a.normalized) { const m = a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : a.componentType === 5120 ? 127 : 32767; const f = new Float32Array(arr.length); for (let k = 0; k < arr.length; k++) f[k] = arr[k] / m; arr = f; }
      return { arr, n };
    };
    const joints = new Set(); (json.skins || []).forEach((s) => s.joints.forEach((j) => joints.add(j)));
    const mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: gradient() });
    const makeMesh = (nd) => {
      const p = json.meshes[nd.mesh].primitives[0], A = p.attributes, g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(acc(A.POSITION).arr, 3));
      if (A.NORMAL != null) g.setAttribute('normal', new T.BufferAttribute(acc(A.NORMAL).arr, 3)); else g.computeVertexNormals();
      if (A.COLOR_0 != null) {
        // цвета в GLB линейные, а рендер выводит как есть — переводим в sRGB один раз здесь
        const c = acc(A.COLOR_0, true), cnt = c.arr.length / c.n, rgb = new Float32Array(cnt * 3);
        for (let k = 0; k < cnt; k++) for (let ch = 0; ch < 3; ch++) { const x = c.arr[k * c.n + ch]; rgb[k * 3 + ch] = x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; }
        g.setAttribute('color', new T.BufferAttribute(rgb, 3));
      }
      if (A.JOINTS_0 != null) { const j = acc(A.JOINTS_0); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(Uint16Array.from(j.arr), 4)); }
      if (A.WEIGHTS_0 != null) g.setAttribute('skinWeight', new T.BufferAttribute(acc(A.WEIGHTS_0, true).arr, 4));
      if (p.indices != null) { const ix = acc(p.indices).arr; g.setIndex(new T.BufferAttribute(ix instanceof Uint8Array ? Uint16Array.from(ix) : ix, 1)); }
      const m = nd.skin != null ? new T.SkinnedMesh(g, mat) : new T.Mesh(g, mat);
      m.frustumCulled = false; // анимированная сетка выходит за исходную рамку
      return m;
    };
    const objs = json.nodes.map((nd, i) => {
      const ob = nd.mesh != null ? makeMesh(nd) : joints.has(i) ? new T.Bone() : new T.Object3D();
      ob.name = T.PropertyBinding.sanitizeNodeName(nd.name || `n${i}`);
      if (nd.matrix) new T.Matrix4().fromArray(nd.matrix).decompose(ob.position, ob.quaternion, ob.scale);
      if (nd.translation) ob.position.fromArray(nd.translation);
      if (nd.rotation) ob.quaternion.fromArray(nd.rotation);
      if (nd.scale) ob.scale.fromArray(nd.scale);
      return ob;
    });
    json.nodes.forEach((nd, i) => (nd.children || []).forEach((c) => objs[i].add(objs[c])));
    const root = new T.Group();
    json.scenes[json.scene || 0].nodes.forEach((i) => root.add(objs[i]));
    root.updateMatrixWorld(true);
    json.nodes.forEach((nd, i) => {
      if (nd.skin == null) return;
      const sk = json.skins[nd.skin], bones = sk.joints.map((j) => objs[j]), ib = acc(sk.inverseBindMatrices).arr;
      objs[i].bind(new T.Skeleton(bones, bones.map((b, k) => new T.Matrix4().fromArray(ib, k * 16))), objs[i].matrixWorld);
    });
    const clips = (json.animations || []).map((an) => new T.AnimationClip(an.name, -1, an.channels.map((ch) => {
      const s = an.samplers[ch.sampler], P = ch.target.path; if (P === 'weights') return null;
      const node = objs[ch.target.node], Tr = P === 'rotation' ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack;
      const tr = new Tr(`${node.name}.${P === 'rotation' ? 'quaternion' : P === 'translation' ? 'position' : 'scale'}`, Array.from(acc(s.input).arr), Array.from(acc(s.output, true).arr));
      if (s.interpolation === 'STEP') tr.setInterpolation(T.InterpolateDiscrete);
      return tr;
    }).filter(Boolean)));
    return { root, clips, mat };
  }

  return { load: (url) => fetchBuf(url).then(parse) };
})();
