# Пересобирает картинки «Неонового дождя» из исходников в честных цветах (без фильтра AgX),
# с качественным уменьшением (усреднение по площади) и лёгкой резкостью.
# Запуск: blender -b --python tools/noir-reproc.py -- <задания.txt>
# Строка задания:  jpg <исходник> <куда.jpg> <ширина> <высота> [качество]
#                  png <исходник.png с прозрачностью> <куда.png> <макс. сторона> [резкость 0..1]
import bpy, sys, numpy as np
bpy.context.scene.view_settings.view_transform = 'Standard'
bpy.context.scene.view_settings.look = 'None'

def load(p):
    im = bpy.data.images.load(p); w, h = im.size
    a = np.array(im.pixels[:], np.float32).reshape(h, w, 4)[::-1].copy(); bpy.data.images.remove(im); return a  # сверху вниз

def wmat(n_in, n_out):  # матрица усреднения по площади n_out × n_in
    s = n_in / n_out; M = np.zeros((n_out, n_in), np.float32)
    for i in range(n_out):
        a, b = i * s, (i + 1) * s; j0, j1 = int(a), min(n_in, int(np.ceil(b)))
        for j in range(j0, j1): M[i, j] = min(b, j + 1) - max(a, j)
        M[i] /= M[i].sum()
    return M

def resize(a, w, h):
    H, W = a.shape[:2]
    if (W, H) == (w, h): return a
    if w > W or h > H:  # увеличивать не нужно — оставляем как есть
        return a
    R, C = wmat(H, h), wmat(W, w)
    return np.einsum('ij,jkc->ikc', R, np.einsum('kj,ijc->ikc', C, a))

def blur(a):
    k = np.array([1, 4, 6, 4, 1], np.float32) / 16
    p = np.pad(a, ((2, 2), (2, 2), (0, 0)), mode='edge')
    t = sum(k[i] * p[:, i:i + a.shape[1]] for i in range(5)); return sum(k[i] * t[i:i + a.shape[0]] for i in range(5))

def sharpen(rgb, amt):
    if amt <= 0: return rgb
    return np.clip(rgb + (rgb - blur(rgb)) * amt, 0, 1)

def save(a, path, fmt, q=86):
    h, w = a.shape[:2]
    img = bpy.data.images.new('o', w, h, alpha=fmt == 'PNG')
    if a.shape[2] == 3: a = np.dstack([a, np.ones((h, w), np.float32)])
    img.pixels[:] = a[::-1].ravel()
    sc = bpy.context.scene; st = sc.render.image_settings; st.file_format = fmt
    st.color_mode = 'RGBA' if fmt == 'PNG' else 'RGB'
    if fmt == 'JPEG': st.quality = q
    else: st.compression = 90
    img.save_render(path, scene=sc); bpy.data.images.remove(img)

jobs = open(sys.argv[sys.argv.index('--') + 1], encoding='utf-8').read().splitlines()
for line in jobs:
    p = line.split('\t')
    if not p or not p[0] or p[0].startswith('#'): continue
    try:
        if p[0] == 'jpg':
            src, dst, w, h = p[1], p[2], int(p[3]), int(p[4]); q = int(p[5]) if len(p) > 5 else 86
            a = load(src)[..., :3]; H0, W0 = a.shape[:2]
            if abs(W0 / H0 - w / h) > 0.01:  # другие пропорции — сначала обрезаем по центру
                if W0 / H0 > w / h: cw = round(H0 * w / h); x0 = (W0 - cw) // 2; a = a[:, x0:x0 + cw]
                else: ch = round(W0 * h / w); y0 = (H0 - ch) // 2; a = a[y0:y0 + ch]
            r = resize(a, w, h)
            r = sharpen(r, 0.25 if r.shape[1] < a.shape[1] else 0)
            save(r, dst, 'JPEG', q); print('OK', dst.split('/')[-1], r.shape[1], r.shape[0])
        elif p[0] == 'png':
            src, dst, mx = p[1], p[2], int(p[3]); amt = float(p[4]) if len(p) > 4 else 0.35
            a = load(src)
            cols = a[..., 3].max(0) > 0.05; cx = int(np.average(np.arange(len(cols)), weights=a[..., 3].sum(0) + 1e-6))  # отрезать кусок соседа: от центра до пустого столбца
            lo = hi = cx
            while lo > 0 and cols[lo - 1]: lo -= 1
            while hi < len(cols) - 1 and cols[hi + 1]: hi += 1
            a = a[:, lo:hi + 1]; H, W = a.shape[:2]; s = min(1, mx / max(W, H)); w, h = max(1, round(W * s)), max(1, round(H * s))
            al = a[..., 3:4]; pm = a[..., :3] * al  # уменьшаем в премультиплицированном виде — без тёмной каймы
            rp, ra = resize(pm, w, h), resize(al, w, h)
            rgb = np.where(ra > 1e-4, rp / np.maximum(ra, 1e-4), 0); rgb = sharpen(np.clip(rgb, 0, 1), amt)
            save(np.dstack([rgb, np.clip(ra[..., 0], 0, 1)]), dst, 'PNG'); print('OK', dst.split('/')[-1], w, h)
    except Exception as e:
        print('FAIL', line, e)
