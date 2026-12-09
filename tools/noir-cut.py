# Вырезает персонажей с зелёного листа GPT (сетка колонок × рядов) для «Неонового дождя».
# Для каждого: n_<имя>.png — фигура в полный рост с прозрачным фоном, p_<имя>.jpg — портрет по плечи.
# Приставки к имени: «+имя» — просто вырезать в имя.png без портрета; «#имя» — то же, но убрать ВЕСЬ зелёный
# (для рамок, у которых зелёное внутри).
# Запуск (через Blender, у него есть numpy и чтение webp):
#   blender -b --python tools/noir-cut.py -- лист.webp art/noir 4 2 det,emp,lina,kai,mark,tulip,scholz,gleb
import bpy, sys, numpy as np
bpy.context.scene.view_settings.view_transform = 'Standard'  # иначе AgX выбеливает цвета при сохранении
a = sys.argv[sys.argv.index('--') + 1:]
src, out, cols, rows, names = a[0], a[1], int(a[2]), int(a[3]), a[4].split(',')
im = bpy.data.images.load(src); W, H = im.size
px = np.array(im.pixels[:], dtype=np.float32).reshape(H, W, 4)[::-1, :, :3]  # строки сверху вниз

def save(arr, path, fmt):
    h, w = arr.shape[:2]
    img = bpy.data.images.new('o', w, h, alpha=arr.shape[2] == 4)
    flat = arr[::-1] if arr.shape[2] == 4 else np.dstack([arr[::-1], np.ones((h, w), np.float32)])
    img.pixels[:] = flat.ravel()
    sc = bpy.context.scene; sc.render.image_settings.file_format = fmt
    sc.render.image_settings.color_mode = 'RGBA' if fmt == 'PNG' else 'RGB'
    if fmt == 'JPEG': sc.render.image_settings.quality = 88
    if fmt == 'PNG': sc.render.image_settings.compression = 90
    img.save_render(path, scene=sc); bpy.data.images.remove(img)

cw, ch = W // cols, H // rows
for k, name in enumerate(names):
    if not name or name == '-': continue
    plain = name[0] in '+#'; allg = name[0] == '#'; name = name.lstrip('+#')
    r, c = divmod(k, cols)
    cell = px[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw].copy()
    R, G, B = cell[..., 0], cell[..., 1], cell[..., 2]
    spill = G - np.maximum(R, B)
    key = spill > 0.12  # явно зелёный фон
    # фон — только зелёное, связанное с краем клетки (зелёные глаза андроида не пропадут)
    bg = np.zeros_like(key); bg[0, :] = key[0, :]; bg[-1, :] = key[-1, :]; bg[:, 0] = key[:, 0]; bg[:, -1] = key[:, -1]
    for _ in range(0 if allg else 2000):
        n = bg | np.roll(bg, 1, 0) | np.roll(bg, -1, 0) | np.roll(bg, 1, 1) | np.roll(bg, -1, 1)
        n &= key
        if (n == bg).all(): break
        bg = n
    if allg: bg = key
    else: bg = bg | (spill > 0.3)  # замкнутые «окна» фона (между рукой и телом) — тоже фон
    alpha = np.where(bg, 0.0, 1.0)
    # мягкий край: полупрозрачность по силе зелёного на границе
    edge = (~bg) & (np.roll(bg, 1, 0) | np.roll(bg, -1, 0) | np.roll(bg, 1, 1) | np.roll(bg, -1, 1))
    alpha[edge] = np.clip(1 - (spill[edge] - 0.02) / 0.2, 0.25, 1)
    # убрать зелёный отсвет (плащ-дождевик, края)
    m = np.maximum(R, B); G2 = np.where(G > m, m + (G - m) * 0.25, G); cell[..., 1] = G2
    # цвет под прозрачным фоном — от соседей, чтобы при сглаживании не было каймы
    col = cell.copy(); known = alpha > 0.5
    for _ in range(6):
        acc = np.zeros_like(col); cnt = np.zeros(known.shape, np.float32)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            kk = np.roll(known, (dy, dx), (0, 1)); acc += np.roll(col * known[..., None], (dy, dx), (0, 1)); cnt += kk
        new = (~known) & (cnt > 0); col[new] = acc[new] / cnt[new][:, None]; known |= new
    ys, xs = np.where(alpha > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    p = 3; y0, x0 = max(0, y0 - p), max(0, x0 - p); y1, x1 = min(ch, y1 + p), min(cw, x1 + p)
    rgba = np.dstack([col, alpha])[y0:y1, x0:x1]
    save(rgba, f'{out}/{name}.png' if plain else f'{out}/n_{name}.png', 'PNG')
    if plain: print('CUT', name, x1 - x0, y1 - y0); continue
    # портрет: голова и плечи на тёмном фоне
    fh = y1 - y0; top = y0; hy = top + int(fh * 0.12)
    row = alpha[top:hy]; hx = int(np.mean(np.where(row > 0.5)[1])) if (row > 0.5).any() else (x0 + x1) // 2
    ph = int(fh * 0.30); pw = int(ph * 0.75)
    py0 = max(0, top - int(fh * 0.02)); px0 = max(0, min(cw - pw, hx - pw // 2))
    al = alpha[py0:py0 + ph, px0:px0 + pw][..., None]; cc = col[py0:py0 + ph, px0:px0 + pw]
    hh_, ww_ = al.shape[:2]; yy = np.linspace(0, 1, hh_)[:, None, None]
    bgc = np.array([0.035, 0.03, 0.06]) * (1 - yy) + np.array([0.09, 0.05, 0.12]) * yy
    save(cc * al + bgc * (1 - al), f'{out}/p_{name}.jpg', 'JPEG')
    print('CUT', name, x1 - x0, y1 - y0, 'portrait', ww_, hh_)
