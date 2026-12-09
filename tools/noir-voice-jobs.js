// Собирает все тексты «Неонового дождя» для озвучки (Edge TTS) и раздаёт голоса.
// node tools/noir-voice-jobs.js  → tools/voice-jobs.json (для tools/noir-voice.py) и js/games/noir-vo.js (какие реплики озвучены)
// Светлана (медленно) — рассказчик: пролог, вступление, главы, концовки. Брайан — заметки и улики. Персонажи — свои голоса.
const fs = require('fs');
global.window = global; global.NOIR = { cases: {} }; global.document = {}; global.Store = { get: () => 0 };
for (const f of ['noir-case1', 'noir-case1b', 'noir-case2', 'noir-lore', 'noir-intro']) require(`../js/games/${f}.js`);

const SV = 'ru-RU-SvetlanaNeural', DM = 'ru-RU-DmitryNeural';
const V = {
  narr: [SV, '-12%', '+0Hz'],
  note: ['en-US-BrianMultilingualNeural', '+0%', '+0Hz'],
  // глава 1
  lina: [SV, '+0%', '+6Hz'],
  kai: [DM, '+6%', '+10Hz'],
  mark: ['en-US-AndrewMultilingualNeural', '-4%', '-3Hz'],
  tulip: ['en-AU-WilliamMultilingualNeural', '-6%', '-2Hz'],
  scholz: ['en-US-AvaMultilingualNeural', '-6%', '-2Hz'],
  gleb: [DM, '-4%', '-8Hz'],
  vera: [SV, '-16%', '-14Hz'],
  nikita: [DM, '-2%', '-15Hz'],
  noa: ['en-US-EmmaMultilingualNeural', '-14%', '-6Hz'],
  ash: ['ko-KR-HyunsuMultilingualNeural', '+6%', '+0Hz'],
  // глава 2
  lina2: [SV, '+2%', '+6Hz'],
  yan: ['it-IT-GiuseppeMultilingualNeural', '-2%', '+0Hz'],
  gromova: ['en-US-AvaMultilingualNeural', '-8%', '-6Hz'],
  n: [SV, '-12%', '+0Hz'],
};
const clean = (t) => String(t || '')
  .replace(/\{det\}/g, 'Хейм').replace(/\{emp\}/g, 'Марина')
  .replace(/\*/g, '').replace(/LINA·2/g, 'Лина-два').replace(/·/g, ',')
  .replace(/Д-р /g, 'Доктор ').replace(/\s+/g, ' ').trim();

const jobs = [], have = {};
const add = (cs, id, voice, text) => {
  const t = clean(text); if (!t || t.length < 2) return;
  const f = cs === 'c1' || id.startsWith('lore_') ? id : `${cs}_${id}`;
  jobs.push({ f, v: voice[0], r: voice[1], p: voice[2], t });
  if (!id.startsWith('lore_')) (have[cs] = have[cs] || []).push(id); else (have.c1 = have.c1 || []).push(id);
};

NOIR.lore.slides.forEach((s, i) => add('c1', `lore_${i}`, V.narr, s.text));
for (const cs of ['c1', 'c2']) {
  const C = NOIR.cases[cs];
  (C.intro || []).forEach(([, t], i) => add(cs, `intro${i}`, V.narr, t));
  for (const id in C.inter) C.inter[id].slides.forEach(([, t], i) => add(cs, `${id}_${i}`, V.narr, t));
  for (const k in (C.ending.text || {})) add(cs, `end_${k}`, V.narr, C.ending.text[k]);
  // заметки при осмотре
  for (const loc in C.locs) for (const H of C.locs[loc].hot || []) {
    if (H.talk || H.go || !H.txt) continue;
    const id = H.vo ? H.vo : H.id === 'diary' ? `diary_${H.set}` : `h_${loc}_${H.id}`;
    const voice = H.vo ? V.lina : V.note;
    if (typeof H.txt === 'object') { for (const r of ['det', 'emp']) if (H.txt[r]) add(cs, H.vo || H.id === 'diary' ? id : `${id}_${r}`, voice, H.txt[r]); }
    else add(cs, id, voice, H.txt);
  }
  // реплики персонажей
  for (const npc in C.dlg) for (const node in C.dlg[npc]) {
    const N = C.dlg[npc][node]; if (!N || typeof N !== 'object' || !N.t || !N.s) continue;
    const who = N.s === 'final' ? C.finalNpc || 'mark' : N.s;
    add(cs, `d_${npc}_${node}`, V[who] || V.narr, N.t);
  }
}
fs.writeFileSync(`${__dirname}/voice-jobs.json`, JSON.stringify(jobs, null, 0));
const list = {}; for (const k in have) list[k] = [...new Set(have[k])];
fs.writeFileSync(`${__dirname}/../js/games/noir-vo.js`, `'use strict';\n// какие реплики озвучены (собирается tools/noir-voice-jobs.js)\n(window.NOIR = window.NOIR || { cases: {} }).vo = ${JSON.stringify(list)};\n`);
const by = {}; jobs.forEach((j) => (by[j.v] = (by[j.v] || 0) + j.t.length));
console.log('реплик', jobs.length, 'знаков', jobs.reduce((a, j) => a + j.t.length, 0), by);
