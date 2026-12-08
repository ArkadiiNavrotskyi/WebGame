# «Неоновый дождь» — картинки для Gemini

Игра уже работает с эскизами-заглушками. Каждая картинка, которую ты сделаешь, сразу заменит заглушку.

## Как сохранять

1. Генерируй в Gemini по промптам ниже. Промпты на английском: так результат стабильнее.
2. Сохраняй **ровно с таким именем**, как указано (например `bg_apt.png`), в папку `art/noir/`. Подойдут PNG, JPG и WEBP.
3. Скажи мне «картинки готовы». Я сожму их, обновлю `manifest.json` и залью на сайт.

**Размеры:** фоны и слайды 16:9 (1920×1080 или около того), портреты 3:4 (например 1200×1600).

**Если Gemini рисует надписи с ошибками**, добавь в конец промпта: `no readable text, no letters`.

---

## Общий стиль (вставляй в начало каждого промпта)

```
Painterly digital illustration, gritty noir RPG concept art: thick visible oil-paint brush strokes, expressionist shapes, slightly rough sketchy edges, muted desaturated base palette with vivid neon accents of hot magenta and electric cyan, cyberpunk Russian-inspired megacity "Lower Petrograd, 2089" in endless rain, wet reflective surfaces, heavy shadows, cinematic moody lighting, melancholic atmosphere, hand-painted look, not photorealistic, no watermark, no UI.
```

Чтобы все картинки были в одном стиле, сгенерируй сначала `cover`. Потом в каждом новом запросе прикладывай её к промпту и пиши: `match the style of the attached image`.

---

## Портреты (3:4) — `p_*.png`

Для каждого портрета добавь в конец: `Bust portrait, 3:4 vertical, head and shoulders, face lit by neon rim light from one side, dark blurred background, character looks slightly off-camera.`

| Файл | Кто | Промпт (после общего стиля) |
|---|---|---|
| `p_det.png` | Детектив (ты) | A tired male police detective of the neuro-crimes unit, early 30s, stubble, sharp intelligent eyes, one eye replaced by a subtle cyan glowing scanner implant, dark long trench coat with raised collar, wet hair from the rain. Calm, analytical, a little sad. |
| `p_emp.png` | Нейроэмпат (она) | A young woman neuro-empath, mid 20s, soft but piercing gaze, delicate glowing magenta neural filaments behind her ear and along the temple, dark hair with a few strands lit pink by neon, oversized dark coat, small earrings. She looks like she can hear other people's feelings. Warm, mysterious. |
| `p_lina.png` | Лина Вега, певица, жертва | A beautiful jazz singer in her late 20s, wavy dark-blue hair, elegant deep blue evening dress, small burned neural port with six dots behind her right ear, eyes completely calm and empty as if she forgot who she is, soft blue window light and rain shadows on her face. |
| `p_kai.png` | Кай, младший брат | A young man about 20, messy hair, courier jacket with reflective stripes and a delivery company patch, bruised knuckles visible near his face, red eyes from crying, anxious and guilty expression, warm orange streetlight. |
| `p_mark.png` | Марк Сорель, менеджер (злодей) | A charming music producer in his 50s, slicked-back silver hair, expensive dark velvet suit, heavy black-stone signet ring on the LEFT little finger, holding a thin cherry cigarillo in his LEFT hand with sweet smoke, fake friendly smile with cold eyes, golden warm light. |
| `p_tulip.png` | Тюльпан, андроид-бармен | A retro-styled polite android bartender, porcelain-white face plate with fine cracks, one optic lens shaped like a tulip flower glowing mint green, vintage bartender vest and bow tie, polishing a glass, gentle and a little melancholic. |
| `p_scholz.png` | Доктор Ирина Шольц | A strict female doctor in her 50s, silver bob haircut, round thin glasses reflecting teal light, pristine white coat with a small "Mnemosyne" clinic logo (abstract, no text), hiding fear behind professional calm, cold clinical teal lighting. |
| `p_gleb.png` | Глеб, санитар-барыга | A skinny nervous man in his 30s, medical scrubs under a cheap transparent raincoat, hood up, darting eyes, sweaty, holding a small medical device, acid-green market neon light. |

> **Совет:** если хочешь, чтобы детектив и нейроэмпат были похожи на вас, приложи к промпту ваше фото и допиши: `make the character look like the person in the attached photo`.

---

## Обложка и вступление (16:9)

| Файл | Промпт (после общего стиля) |
|---|---|
| `cover.png` | Wide cinematic key art: a detective in a trench coat and a young woman with glowing magenta neural filaments stand back to back on a rainy rooftop, below them an endless neon megacity with Cyrillic neon signs, a giant hologram of a singer in a blue dress fading like static in the sky. Leave the lower third darker and calmer for a title. |
| `intro_city.png` | A colossal cracked glass climate dome over a rainy cyberpunk Russian megacity at night, rain pouring through the cracks, flying cars with red tail lights, Soviet-style apartment blocks mixed with neon skyscrapers. |
| `intro_memory.png` | A shady memory shop: glass jars and vials on shelves, each glowing with a tiny moving scene inside (a first kiss, a childhood birthday, a snowy day), a price tag on each, a customer's hand reaching for one, magenta and cyan glow. |
| `intro_call.png` | A small dark police office at 3 AM, an old holographic phone ringing with a cyan glow, rain on the window, a cold cup of coffee, a case file labeled with a crossed-out face silhouette. |
| `intro_duo.png` | Split composition: left half a detective's cyan-tinted eye scanning objects with thin analytical lines, right half a woman's magenta-tinted closed eye with soft emotional ripples, both halves meeting in the middle like two pieces of one puzzle. |

---

## Сцены (16:9): точки в игре стоят по этим местам

Проценты — это место на картинке слева направо (x) и сверху вниз (y). Если предмет окажется в другом месте, не страшно: я передвину точки под твою картинку.

### `bg_apt.png` — квартира Лины, 34 этаж
```
Interior of a small stylish apartment on the 34th floor at night. RIGHT side (70-85%): a huge panoramic window with the rainy neon city, a young woman in a blue dress sitting on the windowsill looking out. CENTER-TOP (50%, 25%): a holographic news screen on the wall glowing. CENTER-BOTTOM (35-45%, 75%): a low coffee table with two teacups and a paper flyer. LEFT (20%, 45%): a shelf with an old brass music box. FAR LEFT edge (5-10%): the entrance door with an electronic lock, a young man in a courier jacket standing near it. Warm lamp light mixed with blue rain light.
```

### `bg_club.png` — джаз-клуб «Синий кит»
```
Interior of a smoky underground jazz club "Blue Whale" with a giant glowing whale neon sculpture on the ceiling. CENTER (50%, 55%): a small empty stage with a lonely microphone stand in a spotlight. LEFT (20-30%): a long bar counter with an android bartender. CENTER-TOP (45%, 25%): a large concert poster of a singer in a blue dress on the wall. RIGHT (70%): a VIP table with velvet chairs, an elegant older man in a dark suit sitting there; RIGHT-BOTTOM (82%, 75%): an ashtray with a cigarillo. FAR RIGHT edge (90%): a backstage door. FAR LEFT (8%, 30%): a spiral staircase up to an office. Deep blue and cyan atmosphere.
```

### `bg_dress.png` — гримёрка Лины
```
A cramped backstage dressing room: CENTER (50%, 35%): a big makeup mirror framed by round light bulbs, a business card tucked into the mirror frame on the left side (30%, 45%), dresses on a rack, flowers wilting in a vase, RIGHT-BOTTOM (70%, 78%): a small trash bin with torn paper. LEFT edge: a door ajar to the club. Pink and warm bulb light, a sense that a fight happened here.
```

### `bg_clinic.png` — клиника «Мнемозина»
```
A sterile futuristic memory clinic: LEFT (20%, 50%): a wall rack of neural extraction devices with one empty slot glowing red, CENTER-RIGHT (60%): a reception desk with a female doctor in a white coat, RIGHT-TOP (85%, 30%): a glass vault with hundreds of glowing memory vials. A reclining procedure chair with a neural crown in the middle background. Cold teal and white light, clean but creepy.
```

### `bg_market.png` — Рынок Снов под эстакадой
```
A black market under a huge concrete highway overpass in the rain: makeshift stalls with tarps, acid-green and pink neon, LEFT (20%, 60%): a stall with glowing jars of dreams, CENTER (55%, 50%): a skinny nervous seller behind a counter with medical devices, RIGHT-TOP (80%, 18%): an old security camera on a pole. Crowds of hooded silhouettes, steam from noodle carts, puddles reflecting neon.
```

### `bg_office.png` — кабинет Марка над клубом
```
A luxurious producer's office above the jazz club: a big window overlooking the club stage below, golden records on the walls, a holographic billboard outside showing "LINA-2" AI singer launching (stylized hologram woman made of light), CENTER (60%, 48%): a man in a velvet suit in a leather armchair with a glass in his left hand, cherry smoke. Warm golden light vs cold blue hologram.
```

### `bg_ending.png` — финал, рассвет
```
Dawn after the endless night: rain has thinned, pale pink and gold light breaks through clouds over the neon city, a young woman in a simple sweater sits by the panoramic window holding an old brass music box, her younger brother brings her a cup of tea, gentle hope. Softer, warmer palette than the rest of the game.
```

---

## Порядок (если делать не всё сразу)

1. `cover`, `bg_apt`, `p_lina`, `p_kai`, `p_det`, `p_emp` — их видно в первые 10 минут.
2. `bg_club`, `p_mark`, `p_tulip`, `bg_dress`.
3. `bg_clinic`, `p_scholz`, `bg_market`, `p_gleb`, `bg_office`.
4. `intro_*` и `bg_ending`.

Всего 21 картинка.
