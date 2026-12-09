# Озвучка «Неонового дождя» через Edge TTS (бесплатно, без ключей): py tools/noir-voice.py [--only префикс]
# Берёт tools/voice-jobs.json, делает только новые и изменённые реплики (помнит их в tools/voice-hash.json).
import asyncio, json, hashlib, os, sys
import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art', 'noir', 'voice')
JOBS = json.load(open(os.path.join(ROOT, 'tools', 'voice-jobs.json'), encoding='utf-8'))
HF = os.path.join(ROOT, 'tools', 'voice-hash.json')
H = json.load(open(HF, encoding='utf-8')) if os.path.exists(HF) else {}
only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else ''
os.makedirs(OUT, exist_ok=True)

def key(j): return hashlib.md5(f"{j['v']}|{j['r']}|{j['p']}|{j['t']}".encode('utf-8')).hexdigest()

todo = [j for j in JOBS if j['f'].startswith(only) and (H.get(j['f']) != key(j) or not os.path.exists(os.path.join(OUT, j['f'] + '.mp3')))]
print('надо озвучить', len(todo), 'из', len(JOBS), flush=True)
sem = asyncio.Semaphore(4); done = [0]; bad = []

async def one(j):
    async with sem:
        p = os.path.join(OUT, j['f'] + '.mp3')
        for k in range(5):
            try:
                await edge_tts.Communicate(j['t'], j['v'], rate=j['r'], pitch=j['p']).save(p + '.tmp')
                if os.path.getsize(p + '.tmp') > 1000:
                    os.replace(p + '.tmp', p); H[j['f']] = key(j); done[0] += 1
                    if done[0] % 20 == 0:
                        print('готово', done[0], flush=True); json.dump(H, open(HF, 'w', encoding='utf-8'))
                    return
            except Exception as e:
                err = e
            await asyncio.sleep(2 + k * 3)
        bad.append(j['f'])

async def main():
    await asyncio.gather(*(one(j) for j in todo))
    json.dump(H, open(HF, 'w', encoding='utf-8'))
    print('итого', done[0], 'ошибок', len(bad), bad[:20], flush=True)

asyncio.run(main())
