// «История на двоих»: проход всей головоломки двумя игроками и снимки для визуального прохода Codex.
// Ведущий — ПК 1920×1080 (Эйра), гость — телефон 844×390 с касанием (Гарок).
// node tools/twotale-shots.cjs  → «История на двоих/art/review/shots/NN_этап_pc.jpg / _phone.jpg»
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process'), http = require('node:http');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'История на двоих', 'art', 'review', 'shots'); fs.mkdirSync(out, { recursive: true });
const profile = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'tt-shots-'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(req.url.split('?')[0]);
  const file = path.resolve(root, '.' + (name === '/' ? '/index.html' : name));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream'); res.end(d); });
});
const chrome = spawn(process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--no-first-run', '--remote-debugging-pipe', '--user-data-dir=' + profile, '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio'], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'], windowsHide: true });
let serial = 0, buf = ''; const cbs = new Map(); const errors = [];
const call = (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++serial; cbs.set(id, (x) => (x.error ? no(Error(JSON.stringify(x.error))) : ok(x.result))); chrome.stdio[3].write(JSON.stringify({ method, params, id, sessionId }) + '\0'); });
chrome.stdio[4].setEncoding('utf8');
chrome.stdio[4].on('data', (d) => { const l = (buf + d).split('\0'); buf = l.pop(); for (const r of l) { const x = JSON.parse(r); if (x.id) { cbs.get(x.id)?.(x); cbs.delete(x.id); } if (x.method === 'Runtime.exceptionThrown') errors.push(x.params.exceptionDetails.exception?.description?.slice(0, 300)); } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function tab(url, w, h, mobile) {
  const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
  const run = (m, p) => call(m, p, sessionId);
  await run('Runtime.enable'); await run('Page.enable');
  await run('Emulation.setDeviceMetricsOverride', { width: w, height: h, mobile, deviceScaleFactor: mobile ? 2 : 1 });
  await run('Emulation.setFocusEmulationEnabled', { enabled: true }); // обе вкладки рисуют кадры, как два отдельных устройства
  if (mobile) await run('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await run('Page.navigate', { url }); await sleep(1500);
  const ev = async (expression) => { const r = await run('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || expression); return r.result.value; };
  const shot = async () => Buffer.from((await run('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).data, 'base64');
  return { ev, shot };
}

async function main() {
  const base = `http://127.0.0.1:${server.address().port}/?local=1`;
  const PC = await tab(base, 1920, 1080, false), PH = await tab(base, 844, 390, true);
  await PC.ev(`localStorage.removeItem('nn_twotale_v1')`);
  await PC.ev(`(()=>{const n=document.querySelector('input[placeholder="Твоё имя"]');n.value='Хейм';n.dispatchEvent(new Event('input'));[...document.querySelectorAll('button')].find(b=>/Создать/.test(b.textContent)).click()})()`);
  await sleep(1200);
  const code = await PC.ev('App.net.code.text');
  await PH.ev(`(()=>{const n=document.querySelector('input[placeholder="Твоё имя"]');n.value='Марина';n.dispatchEvent(new Event('input'));const c=document.querySelector('#code');c.value=${JSON.stringify(code)};c.dispatchEvent(new Event('input'));document.querySelector('#join').click()})()`);
  await sleep(2500);
  await PC.ev(`App.openRoles('twotale')`);
  for (let i = 0; i < 30; i++) {
    for (const T of [PC, PH]) await T.ev(`(()=>{const r=document.querySelector('#ready');if(r&&!/Жду/.test(r.textContent))r.click()})()`);
    await sleep(400);
    if ((await PC.ev('!!window.__twotale')) && (await PH.ev('!!window.__twotale'))) break;
  }
  const roles = [await PC.ev('__twotale.A.role'), await PH.ev('__twotale.A.role')];
  const E = roles[0] === 'eira' ? PC : PH, G = E === PC ? PH : PC;
  console.log('роли: ПК', roles[0], '· телефон', roles[1]);
  for (let i = 0; i < 100 && ((await PC.ev('!!document.querySelector(".tt-load")')) || (await PH.ev('!!document.querySelector(".tt-load")'))); i++) await sleep(200);
  await sleep(1200);

  const put = (T, x, y) => T.ev(`Object.assign(__twotale.A,{x:${x},y:${y},vx:0,vy:0})`);
  const act = (T) => T.ev(`__twotale.act()`);
  const st = () => PC.ev('JSON.stringify(__twotale.st)');
  let n = 0;
  async function snap(name, wait = 0) {
    if (wait) await sleep(wait);
    n++;
    const p = String(n).padStart(2, '0') + '_' + name;
    fs.writeFileSync(path.join(out, p + '_pc.jpg'), await PC.shot());
    fs.writeFileSync(path.join(out, p + '_phone.jpg'), await PH.shot());
    console.log('снято', p, '· fps ПК', await PC.ev('__twotale.fps'), 'телефон', await PH.ev('__twotale.fps'));
  }

  await snap('start');
  // 1. Гарок будит кристалл
  await put(G, 1420, 900); await put(E, 1250, 900); await sleep(1500);
  await act(G); await snap('crystal_fire', 450);
  await snap('waterfall_flows', 1400);
  // 2. Эйра морозит две ступени и поднимается
  await put(E, 2215, 900); await put(G, 1980, 900); await sleep(1400);
  await act(E); await snap('step1_forming', 120);
  await sleep(700); await put(E, 2265, 700); await sleep(500); await act(E); await sleep(700);
  await put(E, 2215, 520); await snap('eira_on_steps', 1300);
  console.log('  ступени:', await st());
  // 3. Гарок топит лёд и встаёт на подъёмник, Эйра наверху тянет рычаг
  await put(E, 3470, 340); await put(G, 2400, 900); await sleep(1200); await act(G); await snap('steps_melt', 300);
  await put(G, 3680, 900); await sleep(1200); await act(E); await snap('lift_rising', 1300);
  await sleep(1800); console.log('  подъёмник:', await st(), '· Гарок y =', Math.round(await G.ev('__twotale.A.y')), 'на', await G.ev('__twotale.A.ground'));
  // 4. Руны и ворота
  await put(E, 4150, 340); await put(G, 4390, 340); await sleep(1500);
  await act(E); await snap('rune_cold', 350);
  await act(G); await snap('gate_opening', 500);
  await snap('gate_open', 2000);
  const fin = JSON.parse(await st());
  console.log('  итог: ворота', fin.gate ? 'открыты' : 'ЗАКРЫТЫ', '· у гостя', JSON.parse(await PH.ev('JSON.stringify(__twotale.st)')).gate ? 'тоже' : 'НЕТ');
  if (errors.length) console.log('ошибки в консоли:', errors);
  console.log('готово:', out);
}
server.listen(0, '127.0.0.1', () => main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { server.close(); chrome.kill(); }));
