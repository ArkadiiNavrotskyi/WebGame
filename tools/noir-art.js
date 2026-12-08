// Собирает art/noir/manifest.json из картинок в папке: игра «Неоновый дождь» берёт арт оттуда, а без него рисует эскизы.
// Запуск: node tools/noir-art.js
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'art', 'noir');
const rank = { '.webp': 3, '.jpg': 2, '.jpeg': 2, '.png': 1 };
const list = {};
for (const f of fs.readdirSync(dir)) {
  const ext = path.extname(f).toLowerCase(), key = path.basename(f, path.extname(f));
  if (!rank[ext]) continue;
  if (!list[key] || rank[ext] > rank[path.extname(list[key]).toLowerCase()]) list[key] = f;
}
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(list, null, 1) + '\n');
console.log(Object.keys(list).length ? Object.keys(list).sort().join(', ') : 'картинок пока нет');
