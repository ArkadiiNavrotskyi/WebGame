# «Неоновый дождь» — полный пакет промптов для GPT

Всего около 45 генераций. Всё дело №1: локации, персонажи, портреты, предметы, инвентарь, интерфейс, комиксные вставки, обложка.

---

## 0. Как работать

1. Открой в GPT **отдельный чат** и первым сообщением отправь «Стартовое сообщение» (раздел 1) вместе с двумя картинками:
   - `loc_street.png` — улица у «Синего кита», которая тебе понравилась (якорь стиля);
   - лист из 8 персонажей на зелёном фоне (якорь героев).
2. Дальше отправляй промпты по одному. Если GPT начинает «уплывать» по стилю, снова приложи `loc_street.png` и напиши: `Match the attached style exactly.`
3. Сохраняй каждую картинку **с указанным именем** в `art/noir/` (PNG или JPG) и кидай мне. Листы на зелёном фоне я сам разрежу на отдельные файлы.
4. Размеры в GPT:
   - **широкие** (локации, обложка, вставки) — 1536×1024;
   - **вертикальные** (портреты) — 1024×1536;
   - **квадратные** (листы предметов и иконок) — 1024×1024.
5. Если на картинке появились буквы или надписи, допиши: `No text, no letters anywhere.`

**Отмечай галочкой то, что готово.**

---

## 1. Стартовое сообщение (один раз в начале чата)

```
We are making all the art for a cyberpunk noir detective RPG called "Neon Rain". I will send you many prompts in this chat. For EVERY image keep exactly the same art direction:

STYLE: hand-painted oil illustration like concept art for narrative isometric RPGs: smooth confident painterly brush strokes, rich but readable colors, clear shapes, visible details even in shadows. Avoid mosaic/pixelated/noisy "AI texture" on surfaces — paint surfaces with broad smooth strokes instead. Not photorealistic, not 3D render, not anime, not pixel art.

WORLD: "Lower Petrograd, 2089" — a cyberpunk megacity grown on top of old Russian/Soviet and pre-revolution architecture: crumbling stucco facades, Soviet tiles, rusty pipes and cables, mixed with neon, holograms, implants and hover-cars. It always rains at night.

LIGHT & COLOR: night scenes with neon accents of electric cyan/blue and hot magenta, warm orange lamp light, wet reflective surfaces. Mid-tone readable lighting, never pitch black.

CAMERA FOR LOCATIONS: isometric three-quarter top-down view, camera looking down at about 40 degrees, the same angle as the first attached image (the street with the whale sign).

NEVER draw rain streaks, fog or falling snow in the images — the game animates them separately. NEVER add text, letters, logos, watermarks or UI unless I ask.

The first attached image is the STYLE ANCHOR for all locations. The second attached image is the CHARACTER ANCHOR: these 8 characters must always look the same (faces, hair, clothes, colors).
Reply "ready" and wait for my prompts.
```

---

## 2. Локации (1536×1024, изометрия)

К каждому промпту приложи `loc_street.png`. Можно и последнюю удачную локацию.

**Общие правила для каждой локации (вставляй в конец каждого промпта):**
```
Isometric three-quarter top-down view at ~40 degrees like the style anchor. Leave a clear open floor area in the middle where characters can walk. No people in the scene unless described. No rain streaks, no fog, no text. 1536x1024.
```

### ☐ `loc_street.png` — улица у «Синего кита»
Уже есть: это твоя картинка из GPT. Переименуй её.

### ☐ `loc_precinct.png` — отдел нейропреступлений (начало игры)
```
A cramped police office of the "Neuro-Crimes Unit" at 3 AM, shown as an isometric cutaway room (back two walls visible, front walls removed). LEFT: an old metal desk with a glowing cyan holographic phone, a cold cup of coffee, piles of case files. BACK WALL CENTER: a big cork evidence board with photos, red strings and pins (no readable text). RIGHT: a tall metal locker with a coat hanger and a mirror (a wardrobe for clothes), a coat rack with a wet trench coat. BACK WALL RIGHT: a large window with rainy neon city outside and a flickering pink neon reflection. A ceiling fan, a broken vending machine, Soviet-era green wall paint peeling under neon light. Door at the bottom-left edge.
```

### ☐ `loc_apt.png` — квартира Лины, 34 этаж
```
A small stylish apartment of a jazz singer on the 34th floor, isometric cutaway room. RIGHT: a huge panoramic window with the neon city far below, a wide windowsill with cushions where a young woman in a deep blue dress sits looking outside (the singer from the character anchor). CENTER: a low coffee table with TWO teacups (one full) and a paper flyer. LEFT WALL: a shelf with vinyl records and an old brass music box. BACK WALL CENTER: a holographic news screen glowing cyan. FAR LEFT: the entrance door with an electronic lock panel. A vintage microphone stand, a guitar on the wall, plants, warm lamp light mixed with blue light from the window.
```

### ☐ `loc_apt_dawn.png` — та же квартира на рассвете (финал)
Приложи `loc_apt.png` и напиши:
```
Repaint the attached apartment image EXACTLY (same layout, same objects, same camera) but at dawn: soft pink and golden sunrise light through the window, neon signs outside switched off, the room feels warm and hopeful. The singer sits on the windowsill holding the brass music box; a young man in a courier jacket brings her a cup of tea.
```

### ☐ `loc_club.png` — зал клуба «Синий кит»
```
Interior of an underground jazz club "Blue Whale", isometric cutaway. CENTER-BACK: a small round stage with a lonely vintage microphone stand in a spotlight, a piano. A giant glowing neon whale sculpture hangs from the ceiling. LEFT: a long art-deco bar counter with bottles glowing, an android bartender behind it (from the character anchor). RIGHT: a raised VIP booth with velvet sofas and a small table with an ashtray. BACK WALL: a large concert poster of the singer in a blue dress (no readable text). FAR RIGHT: a backstage door. FAR LEFT: a spiral iron staircase going up to an office. Round tables with candles, a few blurred silhouette patrons. Deep blue, cyan and warm gold.
```

### ☐ `loc_dress.png` — гримёрка Лины
```
A cramped backstage dressing room, isometric cutaway. BACK WALL CENTER: a big makeup mirror framed by round light bulbs, a business card tucked into the mirror frame. LEFT: a rack of stage dresses (mostly blue). RIGHT-FRONT: a small trash bin with torn paper pieces around it. A makeup table with cosmetics, wilting roses in a vase, a knocked-over chair (signs of a fight), posters. Door on the left edge leading to the club. Warm bulb light with a pink neon accent.
```

### ☐ `loc_office.png` — кабинет Марка над клубом
```
A luxurious music producer's office above the jazz club, isometric cutaway. BACK WALL: a big interior window overlooking the club stage below; golden records on the walls. CENTER: a heavy wooden desk with a leather armchair, a crystal glass of whiskey, an ashtray with cherry cigarillos. RIGHT: a large hologram projector showing a glowing woman made of blue light (an AI singer). LEFT: a safe, a bar cart, a spiral staircase coming up from below. Warm golden light vs cold blue hologram light.
```

### ☐ `loc_clinic.png` — клиника «Мнемозина»
```
A sterile futuristic memory clinic "Mnemosyne", isometric cutaway. LEFT WALL: a rack of neural extraction devices (metal crowns with cables) with one EMPTY slot glowing red. CENTER: a reclining procedure chair with a neural crown above it. RIGHT: a reception desk. BACK RIGHT: a glass vault wall with hundreds of small glowing memory vials (each with a tiny light inside). White tiles, teal light, clean but creepy, a potted plant that is clearly artificial.
```

### ☐ `loc_market.png` — Рынок Снов под эстакадой
```
A black market under a huge concrete highway overpass, isometric view. Makeshift stalls with tarps and cables, acid-green and pink neon. LEFT: a stall with shelves of glowing glass jars (bottled dreams). CENTER: a counter with medical devices and a skinny nervous seller in a transparent raincoat (from the character anchor). RIGHT-TOP: an old security camera on a pole. Steam from a noodle cart, hanging lanterns, puddles reflecting neon, concrete pillars with graffiti (no readable words). A few hooded silhouettes browsing.
```

### ☐ `loc_tower.png` — вход в башню «Неглинка» (улица у дома Лины)
```
The base of a tall residential tower "Neglinka" on a rainy street: a Soviet-era concrete entrance with a modern glass door and a holographic intercom, mailboxes, a hover-taxi stand with a glowing sign pole, a parked hover-taxi with yellow lights, a vending machine, a tiny shrine of candles and flowers. Puddles with neon reflections. Clear sidewalk in the middle.
```

---

## 3. Персонажи

### ☐ `sheet_chars.png` — главные герои (1536×1024)
Приложи свой лист из 8 персонажей и `loc_street.png`:
```
Redraw the attached 8-character lineup in the art style of the attached street image (smoother painterly strokes, same light), keeping every character's face, hair and clothes exactly the same. Camera from higher above, about 40 degrees down, like characters seen in an isometric game. Grid 4 columns x 2 rows, same order, same scale, full body head to shoes, clear empty space between characters. Perfectly flat solid pure green background #00FF00, no shadows, no floor, no text.
```

### ☐ `sheet_det_poses.png` — Детектив: 8 поз для ходьбы (1536×1024)
```
Character turnaround sheet of the detective from the character anchor (brown trench coat, cyan eye implant). 8 full-body poses in a grid 4 columns x 2 rows, same scale, camera ~40 degrees from above:
Row 1: facing down-left standing, facing down-right standing, facing up-left (back view) standing, facing up-right (back view) standing.
Row 2: walking down-left mid-step, walking down-right mid-step, walking up-left mid-step, walking up-right mid-step.
Clear empty space between poses, flat solid pure green background #00FF00, no shadows, no text.
```

### ☐ `sheet_emp_poses.png` — Нейроэмпат: 8 поз
```
Same turnaround sheet for the neuro-empath woman from the character anchor (dark coat, hair bun, glowing magenta neural filaments). 8 full-body poses in a grid 4 columns x 2 rows, same scale, camera ~40 degrees from above:
Row 1: facing down-left standing, facing down-right standing, facing up-left (back view) standing, facing up-right (back view) standing.
Row 2: walking down-left mid-step, walking down-right mid-step, walking up-left mid-step, walking up-right mid-step.
Clear empty space between poses, flat solid pure green background #00FF00, no shadows, no text.
```

### ☐ `sheet_npc.png` — второстепенные и массовка (1536×1024)
```
8 secondary characters for the same game, same style as the character anchor, grid 4x2, same scale, camera ~40 degrees from above, full body:
1. a tired police chief in his 60s, rumpled uniform with an old badge, mustache, holding a paper cup;
2. a jazz club patron woman in a sequin dress with a chrome arm;
3. a jazz club patron man in a retro suit with LED tattoos;
4. a street noodle vendor with an apron and steam goggles;
5. a hooded market buyer with a glowing jar in his hands;
6. an old homeless veteran with a cybernetic leg and a dog;
7. a clinic nurse in white with a tablet;
8. a hover-taxi driver leaning, cap and headset.
Clear empty space between them, flat solid pure green background #00FF00, no shadows, no text.
```

### ☐ `sheet_sit.png` — сидящие и особые позы (1536×1024)
```
8 special poses of characters from the character anchor, same style and scale, grid 4x2, full body, camera ~40 degrees from above:
1. the singer sitting on a windowsill hugging her knees, looking away;
2. the courier young man crouching, head in hands;
3. the producer sitting in a leather armchair, legs crossed, glass in his LEFT hand (draw the armchair too);
4. the android bartender behind a short piece of bar counter, polishing a glass (draw that counter piece);
5. the doctor sitting at a small desk (draw the desk);
6. the market seller behind a small counter with devices (draw the counter);
7. the producer in handcuffs, head down;
8. the singer standing and holding a small brass music box to her chest.
Clear empty space between them, flat solid pure green background #00FF00, no shadows, no text.
```

---

## 4. Портреты для диалогов (1024×1536, по одному)

К каждому приложи лист персонажей. В конец каждого промпта добавляй:
```
Painterly bust portrait (head and shoulders), 3:4 vertical, same face and clothes as in the character anchor, expressive face, strong neon rim light on one side, soft dark painterly background with abstract neon color shapes, no text.
```

| ☐ | Файл | Кто и какое настроение |
|---|---|---|
| ☐ | `p_det.png` | The detective, tired but sharp, cyan eye implant glowing, collar up, slight wry half-smile. |
| ☐ | `p_emp.png` | The neuro-empath woman, warm but piercing gaze, magenta neural filaments glowing at her temple, a strand of hair lit pink. |
| ☐ | `p_lina.png` | The singer, calm and EMPTY eyes as if she doesn't know who she is, a small burned neural port with six dots behind her right ear, blue window light. |
| ☐ | `p_kai.png` | The courier young man, red eyes from crying, bandaged knuckles raised near his face, guilty and angry. |
| ☐ | `p_mark.png` | The producer, charming fake smile with cold eyes, black signet ring on his LEFT little finger, cherry cigarillo smoke curling. |
| ☐ | `p_tulip.png` | The android bartender, cracked porcelain face, tulip-shaped optic glowing, polite melancholic tilt of the head. |
| ☐ | `p_scholz.png` | The doctor, professional calm hiding fear, teal light reflected in round glasses. |
| ☐ | `p_gleb.png` | The market seller, darting frightened eyes, sweat, hood up, green neon. |
| ☐ | `p_chief.png` | The police chief from the NPC sheet, exhausted, kind eyes, mustache, paper cup of coffee. |
| ☐ | `p_lina_happy.png` | The singer after the memory returns: tears and a brave smile, dawn light instead of neon. |

---

## 5. Комиксные вставки в диалогах (1536×1024)

Это кадры, которые всплывают поверх диалога в ключевые моменты. В конец каждого промпта добавляй:
```
Dramatic comic-book panel in the same painterly style, bold inked outlines, cinematic close-up framing, strong neon light, slightly torn paper edges around the panel on a dark background, no speech bubbles, no text.
```

| ☐ | Файл | Сцена |
|---|---|---|
| ☐ | `cx_call.png` | Close-up of a cyan holographic phone ringing on a messy desk at 3 AM, a hand reaching for it. |
| ☐ | `cx_contract.png` | A man's hand with a black signet ring on the little finger handing a contract to a woman's hand with blue nail polish; "just a formality". |
| ☐ | `cx_fight.png` | The singer screaming in fury at the producer in a dressing room, the mirror bulbs exploding with light behind her. |
| ☐ | `cx_wipe.png` | Silhouette of a man placing a glowing medical metal crown on the head of a sleeping woman, two teacups on the table, cherry smoke. |
| ☐ | `cx_snow.png` | Memory flashback: a little girl and her tiny brother catching snowflakes in a Soviet courtyard, soft warm colors, dreamy. |
| ☐ | `cx_deal.png` | Under a highway at night, a nervous seller gives a metal medical device to a man in a long coat who pays with his LEFT hand wearing a ring. |
| ☐ | `cx_box.png` | Close-up of an old brass music box opening, a tiny glowing cassette hidden under the comb, magenta light. |
| ☐ | `cx_arrest.png` | The detective snapping handcuffs on the producer's wrists, a blue AI-singer hologram glitching and dying behind them. |

---

## 6. Предметы и улики (1024×1024 листы)

### ☐ `sheet_evidence.png` — 16 улик
```
Item sheet for a detective game inventory, 16 separate objects in a neat grid 4x4, each object centered in its cell with empty space around it, same painterly style as the anchor, lit from top-left with a soft neon rim, three-quarter view, flat solid pure green background #00FF00, no shadows on the background, no text:
1 two porcelain teacups (one with a handle turned left), 2 an old brass music box, 3 a paper club flyer with a whale drawing, 4 a clinic business card, 5 torn pieces of a contract, 6 a medical neural extraction crown device, 7 a cherry cigarillo butt, 8 a heavy black signet ring,
9 a tiny vintage cassette tape, 10 a cracked tablet showing a taxi map, 11 a police badge with a cyan chip, 12 a security camera memory chip, 13 a small glass vial with a glowing snowflake memory inside, 14 a bloody bandage, 15 an electronic door lock panel, 16 a jazz microphone.
```

### ☐ `sheet_clothes_det.png` — одежда Детектива для куклы (1024×1024)
```
Clothing item sheet for a paper-doll inventory, 16 separate items in a grid 4x4, each item flat-lay three-quarter view centered in its cell with empty space, same painterly style, flat solid pure green background #00FF00, no text. Cyberpunk noir detective wardrobe:
1 a wide-brim fedora with a cyan LED band, 2 a wool flat cap, 3 aviator glasses with a HUD lens, 4 a cracked monocle scanner,
5 a long brown trench coat, 6 a black leather jacket with a police patch, 7 a rumpled white shirt with a loose tie, 8 a knitted vintage sweater,
9 dark trousers, 10 cargo pants with pockets, 11 heavy boots, 12 polished oxford shoes,
13 leather gloves with knuckle plates, 14 a pocket watch with a broken chain, 15 a flask, 16 a neural port implant chip.
```

### ☐ `sheet_clothes_emp.png` — одежда Нейроэмпата для куклы (1024×1024)
```
Clothing item sheet for a paper-doll inventory, 16 separate items in a grid 4x4, each item flat-lay three-quarter view centered in its cell with empty space, same painterly style, flat solid pure green background #00FF00, no text. Cyberpunk noir neuro-empath wardrobe:
1 a knitted beanie with glowing threads, 2 a hair clip with a magenta crystal, 3 round tinted glasses, 4 a neural tiara of thin glowing filaments,
5 an oversized dark coat, 6 a cropped holographic jacket, 7 a soft turtleneck sweater, 8 a silk blouse,
9 wide dark trousers, 10 a pleated skirt with tights, 11 platform boots, 12 white sneakers with LED soles,
13 fingerless gloves, 14 a locket on a chain, 15 a cassette player with headphones, 16 a ring with a moonstone.
```

### ☐ `sheet_icons.png` — иконки навыков и интерфейса (1024×1024)
```
Icon sheet for a game UI, 16 separate painterly emblem icons in a grid 4x4, each icon a round painted medallion centered in its cell with empty space, same painterly style with neon accents, flat solid pure green background #00FF00, no text:
1 LOGIC: a glowing cyan brain made of gears, 2 PERCEPTION: a cyan cybernetic eye, 3 PRESSURE: a clenched fist with orange sparks, 4 EMPATHY: a magenta heart made of light threads,
5 INTUITION: a violet crescent eye, 6 CHARM: a golden smiling mask, 7 dice: two ivory dice, 8 evidence board: a cork board with red string,
9 city map: a folded neon map, 10 inventory: a leather satchel, 11 journal: a notebook with a pen, 12 hint: a lit cigarette lighter flame,
13 success stamp: a green wax seal, 14 failure stamp: a red cracked wax seal, 15 support: two hands holding, 16 locked: a rusty padlock with neon glow.
```

---

## 7. Интерфейс: бумага и рамки (1024×1024)

### ☐ `sheet_ui.png`
```
UI texture sheet for a painterly noir game interface, 8 separate pieces in a grid 2 columns x 4 rows, each piece with empty space around it, flat solid pure green background #00FF00, no text:
1 a long horizontal strip of torn aged off-white paper with rough edges, 2 a long horizontal strip of torn black paper with rough edges,
3 a square piece of aged paper with tape on the corners, 4 a dark leather panel with stitched edges,
5 a rectangular frame of thin brushed metal with small rivets and a cyan neon edge, 6 the same frame with a magenta neon edge,
7 a strip of red police tape, 8 a polaroid photo frame (empty white frame, dark inside).
```

---

## 8. Обложка, вступление, финал (1536×1024)

| ☐ | Файл | Промпт |
|---|---|---|
| ☐ | `cover.png` | Epic key art: the detective and the neuro-empath stand back to back on a rainy rooftop edge, the huge neon megacity of Lower Petrograd below, a giant hologram of a singer in a blue dress glitching into static in the sky, a hover-car passing. Lower third darker and calmer for the game title. |
| ☐ | `intro_city.png` | A colossal cracked glass climate dome over a cyberpunk Russian megacity at night, neon skyscrapers among Soviet apartment blocks, hover-cars with red tail lights. Epic wide shot. |
| ☐ | `intro_memory.png` | A shady memory shop: glass jars glowing with tiny moving scenes inside (a first kiss, a birthday, snow), price tags without text, a hand reaching for one jar. |
| ☐ | `intro_call.png` | Wide shot of the police office at 3 AM from the precinct location, the holographic phone ringing, the detective's silhouette at the window. |
| ☐ | `intro_duo.png` | Split composition: left half the detective's cyan scanner eye analyzing objects with thin lines; right half the empath's closed eye with soft magenta emotional ripples; the halves meet in the middle like two puzzle pieces. |
| ☐ | `end_all.png` | The singer on a small club stage singing passionately with a guitar, tears and fire in her eyes, her brother clapping in the front row, warm golden light. |
| ☐ | `end_song.png` | The singer softly singing at the dawn window to her brother, peaceful, she doesn't remember the past but smiles, pink sunrise. |

---

## Порядок работы

1. **Сначала:** стартовое сообщение → `sheet_chars` → `loc_precinct` → `loc_apt` → `sheet_det_poses` → `sheet_emp_poses`. С этим я уже соберу первые сцены.
2. `loc_club`, `loc_dress`, `loc_office`, `sheet_sit`, портреты главных.
3. `loc_clinic`, `loc_market`, `loc_tower`, `sheet_npc`, остальные портреты.
4. Улики, одежда, иконки, интерфейс.
5. Вставки, обложка, вступление, финал, `loc_apt_dawn`.

Кидай картинки сюда по мере готовности, я буду сразу подключать.

---

## 9. Её телефон (iPhone, вертикально)

### Фоны «нейроэха» (1024×1536, вертикально)
Призрачные версии локаций, которые она видит своим даром. В конец каждого промпта добавляй:
```
Vertical 1024x1536. The same location as the attached image, but seen through the eyes of a neuro-empath: a ghostly memory-vision version — desaturated deep violet and black, objects drawn as glowing magenta and cyan outlines and soft light, translucent silhouettes of people from the past frozen mid-motion, floating particles of light, dreamy and slightly unsettling. Painterly style, no text.
```

| ☐ | Файл | Приложи | Что в эхе |
|---|---|---|---|
| ☐ | `echo_precinct.png` | `loc_precinct.png` | Faint silhouettes of past cops arguing at the evidence board. |
| ☐ | `echo_apt.png` | `loc_apt.png` | A ghostly man and the singer drinking tea at the table, she laughs; a dark shape of a medical crown above her head. |
| ☐ | `echo_club.png` | `loc_club.png` | The singer on stage singing defiantly, staring at the VIP booth where a ghostly man sits. |
| ☐ | `echo_dress.png` | `loc_dress.png` | The singer screaming at the producer, mirror bulbs bursting with light. |
| ☐ | `echo_clinic.png` | `loc_clinic.png` | Hundreds of tiny memories leaking from the vault like glowing fireflies. |
| ☐ | `echo_market.png` | `loc_market.png` | A cloud of strangers' dreams floating over the stalls; one dark thread leads to a man in a long coat. |

### ☐ `sheet_shards.png` — осколки воспоминаний (1024×1024)
```
Sheet of 9 separate "memory shard" cards in a grid 3x3, each a jagged broken-glass shaped painted card with a glowing magenta-cyan edge, each showing a tiny painterly scene inside, empty space around each, flat solid pure green background #00FF00, no text:
1 a woman pouring tea for a man, 2 a hand with a black signet ring on a teacup, 3 a door lock panel glowing green "open", 4 the woman's face shocked, 5 a metal medical crown being lifted from a bag, 6 the woman falling asleep in an armchair, 7 a brass music box being hidden on a shelf, 8 a taxi with yellow lights in the rain, 9 an empty room with a single cold teacup.
```

### ☐ `sheet_phone_ui.png` — детали её интерфейса (1024×1024)
```
Sheet of 9 separate UI pieces for a mobile game, grid 3x3, each piece centered with empty space around, same painterly cyberpunk-noir style, flat solid pure green background #00FF00, no text:
1 an anatomical glowing magenta heart, painterly, 2 a horizontal heartbeat ECG line in cyan with a sharp spike, 3 a round vintage radio tuning dial in brass with a glowing magenta needle, 4 a round fingerprint-like touch pad glowing magenta,
5 a cracked mirror shard frame, 6 a big round button made of brass with a magenta gem in the center, 7 a soft violet glowing ripple circle (sonar wave), 8 a red glitchy "lie" warning symbol: a mask cracking in half, 9 a green calm "truth" symbol: an open eye with a soft glow.
```

---

## 10. Интерфейс: дополнительно

### ☐ `logo.png` — логотип игры (1536×1024)
```
Game logo artwork on flat solid pure green background #00FF00: a glowing neon sign that reads "НЕОНОВЫЙ ДОЖДЬ" in Russian capital letters, hot magenta neon tubes with a cyan underline, slightly flickering broken tube on one letter, mounted on a rusty metal plate with rain drops, painterly style. The text must be spelled exactly: НЕОНОВЫЙ ДОЖДЬ.
```
Если GPT ошибётся в буквах, не страшно: сделаю логотип кодом.

### ☐ `ui_inventory_bg.png` — фон инвентаря (1536×1024)
```
Background for an inventory screen of a noir RPG, painterly: a dark police locker room wall with a tailor's mannequin in the center (empty, no clothes), a vertical paper measuring tape, pinned sketches of clothes, soft cyan light from the left and magenta from the right, darker edges for UI panels, no text.
```

### ☐ `ui_board_bg.png` — фон доски улик (1536×1024)
```
Top-down view of a big cork evidence board filling the whole image, empty pins and some loose red strings, coffee stains, a few blank paper notes and torn photos with nothing on them, warm desk lamp light from the top, painterly, no text.
```

### ☐ `ui_loading.png` — экран загрузки (1024×1536, вертикально)
```
Vertical loading screen art: the neuro-empath woman seen from behind, standing at a rainy window at night, her reflection in the glass shows the detective standing behind her, the neon city outside, painterly, lots of dark calm space at the bottom for a progress bar, no text.
```

### ☐ `sheet_stamps.png` — печати и метки (1024×1024)
```
Sheet of 9 separate stamps and markers, grid 3x3, painterly, flat solid pure green background #00FF00, empty space around each:
1 a round green rubber stamp imprint with a check mark, 2 a round red rubber stamp imprint with a cross, 3 a yellow paper sticky note, 4 a red pushpin, 5 a cyan holographic waypoint marker (glowing diamond with a vertical beam), 6 a magenta holographic marker,
7 a white chalk arrow on asphalt, 8 a glowing door/exit marker with an arrow, 9 a speech marker: a small glowing ellipsis bubble without letters.
```

---

## 11. Шрифты и эффекты (делаю сам, генерировать не нужно)

Шрифты: Libre Baskerville или PT Serif для текста, Oswald для заголовков и навыков, IBM Plex Mono для сканера, Rubik Glitch для глитч-акцентов. Эффекты: глитч, VHS-помехи, мерцание неона, живой дождь, пар, рваная бумага, печати, плёночные переходы, вибрация на iPhone.
