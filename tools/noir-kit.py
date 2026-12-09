# Резчик модульного набора с ЧЁРНОГО фона (стены, пол, мебель — каждый предмет отдельно, с прозрачностью).
# blender -b --python tools/noir-kit.py -- <лист.png> <папка> [порог=0.05]
# Находит отдельные предметы (связные области), фон — тёмные пиксели, связанные с краем рамки предмета
# (тёмные места ВНУТРИ предмета остаются непрозрачными). Пишет kit_NN.png и kit.json с рамками.
import bpy, sys, os, json
import numpy as np

a = sys.argv[sys.argv.index('--') + 1:]
src, out = a[0], a[1]; thr = float(a[2]) if len(a) > 2 else 0.05
os.makedirs(out, exist_ok=True)
im = bpy.data.images.load(src); W, H = im.size
px = np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)[::-1]  # сверху вниз
lum = px[:, :, :3].max(axis=2)

def dil(m):
    d = m.copy(); d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]; return d

# 1) грубые области на уменьшенной сетке 4×4
S = 4; h, w = H // S, W // S
small = (lum[:h * S, :w * S] > thr).reshape(h, S, w, S).mean(axis=(1, 3)) > 0.08
small = dil(small)
lab = np.zeros((h, w), np.int32); n = 0
for y in range(h):
    for x in range(w):
        if small[y, x] and not lab[y, x]:
            n += 1; st = [(y, x)]; lab[y, x] = n
            while st:
                cy, cx = st.pop()
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        yy, xx = cy + dy, cx + dx
                        if 0 <= yy < h and 0 <= xx < w and small[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n; st.append((yy, xx))
res = []
for k in range(1, n + 1):
    ys, xs = np.nonzero(lab == k)
    if len(ys) < 40: continue
    x0, y0, x1, y1 = xs.min() * S - 6, ys.min() * S - 6, (xs.max() + 1) * S + 6, (ys.max() + 1) * S + 6
    x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
    # своя область (чтобы соседи в рамке не попали)
    own = np.kron((lab == k).astype(np.uint8), np.ones((S, S), np.uint8)).astype(bool)
    own = np.pad(own, ((0, H - own.shape[0]), (0, W - own.shape[1])))[y0:y1, x0:x1]
    for _ in range(3): own = dil(own)
    L = lum[y0:y1, x0:x1]; low = L <= thr
    bg = np.zeros_like(low); bg[0, :] = low[0, :]; bg[-1, :] = low[-1, :]; bg[:, 0] = low[:, 0]; bg[:, -1] = low[:, -1]
    bg |= ~own & low
    for _ in range(4000):
        nb = dil(bg) & low
        if (nb == bg).all(): break
        bg = nb
    al = (~bg & own).astype(np.float32)
    # мягкий край: на границе прозрачность по яркости
    edge = al.astype(bool) & dil(~al.astype(bool))
    al[edge] = np.clip(L[edge] / (thr * 2.5), 0.25, 1.0)
    crop = px[y0:y1, x0:x1].copy(); crop[:, :, 3] = al
    # обрезать по непрозрачному
    ys2, xs2 = np.nonzero(al > 0.1)
    cy0, cy1, cx0, cx1 = ys2.min(), ys2.max() + 1, xs2.min(), xs2.max() + 1
    crop = crop[cy0:cy1, cx0:cx1]; bx = [int(x0 + cx0), int(y0 + cy0), int(x0 + cx1), int(y0 + cy1)]
    i = len(res); name = f'kit_{i:02d}'
    oh, ow = crop.shape[:2]; o = bpy.data.images.new(name, ow, oh, alpha=True)
    o.pixels[:] = crop[::-1].ravel(); o.filepath_raw = os.path.join(out, name + '.png'); o.file_format = 'PNG'; o.save()
    res.append({'name': name, 'box': bx})
    print('KIT', name, bx)
json.dump(res, open(os.path.join(out, 'kit.json'), 'w'), indent=1)
