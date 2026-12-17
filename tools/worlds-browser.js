// Local two-tab integration test. Chrome uses an isolated profile and pipe, no debugging port.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'worlds-'));
const dir=path.join(root,'скрины','Card Worlds');
fs.mkdirSync(dir,{recursive:true});
const server=http.createServer((req,res)=>{
  const name=decodeURIComponent(req.url.split('?')[0]);
  const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
  fs.readFile(file,(e,data)=>{
    if(e){res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream');res.end(data);
  });
});
const chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-background-networking','--remote-debugging-pipe','--user-data-dir='+profile,'--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-gpu'],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
chrome.stderr.on('data',d=>{if(/FATAL|denied/i.test(d))console.log(String(d).slice(0,240));});
let serial=0,buffer='',callbacks=new Map(),errors=[];
chrome.on('exit',c=>{console.log('Chrome exit',c);if(c)server.close();});
function call(method,params={},sessionId){
  return new Promise((resolve,reject)=>{
    const id=++serial;
    callbacks.set(id,x=>x.error?reject(Error(JSON.stringify(x.error))):resolve(x.result));
    chrome.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0');
  });
}
chrome.stdio[4].setEncoding('utf8');
chrome.stdio[4].on('data',d=>{
  const list=(buffer+d).split('\0');buffer=list.pop();
  for(const raw of list){
    const x=JSON.parse(raw);if(x.id){callbacks.get(x.id)?.(x);callbacks.delete(x.id);}
    if(x.method==='Runtime.exceptionThrown'){errors.push(x.params.exceptionDetails.exception?.description);console.log(errors.at(-1));}
  }
});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function tab(mobile){
  const {targetId}=await call('Target.createTarget',{url:'about:blank'});
  const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
  const run=(method,params)=>call(method,params,sessionId);
  await run('Runtime.enable');
  await run('Network.enable');
  await run('Network.setBlockedURLs',{urls:['https://*']});
  const size=(width,height)=>run('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:mobile?2:1});
  await size(...(mobile?[390,844]:[1440,900]));
  if(mobile)await run('Emulation.setTouchEmulationEnabled',{enabled:true});
  const ev=async expression=>{
    const r=await run('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||expression);
    return r.result.value;
  };
  const wait=async expr=>{
    for(let i=0;i<70;i++){if(await ev(expr))return;await sleep(80);}
    throw Error(expr+' timeout '+await ev('document.body.innerText.slice(0,460)'));
  };
  const shot=async name=>{
    await sleep(480);
    const {data}=await run('Page.captureScreenshot',{format:'jpeg',quality:91});
    fs.writeFileSync(path.join(dir,name+'.jpg'),Buffer.from(data,'base64'));
  };
  const tap=async cmd=>{
    const sel='button[data-do="'+cmd+'"]';
    const coords=await ev('(()=>{let b=document.querySelector('+JSON.stringify(sel)+'); if(!b||b.disabled)return null;b.scrollIntoView({block:"nearest",inline:"nearest"});let r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    assert(coords,cmd);
    if(mobile){
      await run('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[coords]});
      await run('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }else for(const type of ['mousePressed','mouseReleased'])await run('Input.dispatchMouseEvent',{type,...coords,button:'left',clickCount:1});
    await sleep(160);
  };
  await run('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?local=1'});
  await wait("typeof App!=='undefined' && !!App.ui");
  return {ev,shot,wait,size,tap};
}
async function test(){
  const a=await tab(false),b=await tab(true);
  await a.ev("App.me.name='Север';App.createRoom()");
  const code=await a.ev("App.net.code.text");
  await b.ev("App.me.name='Луна';App.joinRoom(RoomCode.parse("+JSON.stringify(code)+"))");
  await a.wait("App.screen==='hub'&&App.peer");
  for(const id of ['thrones','masque','astral']){
    console.log(id);
    await a.ev("App.propose('"+id+"')");
    await b.wait("document.body.innerText.includes('Играем!')");
    await b.ev("[...document.querySelectorAll('button')].find(b=>b.innerText.includes('Играем!')).click()");
    for(const t of [a,b]){await t.wait("!!document.querySelector('#ready')");await t.ev("document.querySelector('#ready').click()");}
    for(const t of [a,b])await t.wait("!!document.querySelector('.intro')");
    if(id==='thrones'){await a.tap('!hero:0');await b.tap('!hero:1');}
    for(const t of [a,b]){
      await t.wait("!!document.querySelector('.hand')");
      await t.tap('card:0');await t.tap('!swap:0');await t.tap('!ready');
    }
    for(const t of [a,b])await t.wait("!!document.querySelector('.table')");
    if(id==='thrones'){
      for(let i=0;i<14;i++){
        const t=await a.ev("document.querySelector('.control strong').innerText==='Ваш ход'")?a:b;
        let k=await t.ev("[...document.querySelectorAll('.cw-card.live')].sort((a,b)=>Number(!!b.querySelector('.stats'))-Number(!!a.querySelector('.stats')))[0]?.dataset.do");
        if(k){
          await t.tap(k);
          const choice=await t.ev("document.querySelector('.target:not(:disabled)')?.dataset.do");
          if(!choice)throw Error('no target '+k);
          await t.tap(choice);
        }else{await t.tap('pass');await t.tap('!pass');}
        if(await a.ev("document.querySelectorAll('.fighter').length>=5"))break;
      }
    }
    if(id==='masque'){
      for(const t of [a,b]){await t.tap('card:0');await t.tap('!play:0:1');await t.tap('!seal');}
      for(const t of [a,b])await t.tap('close');
    }
    if(id==='astral'){await a.tap('card:0');await a.tap('!play:0:0');}
    await b.wait("!document.querySelector('.toast')");
    for(const [t,n] of [[a,'pc'],[b,'iphone']]){
      await t.shot(id+'-'+n);
      console.log(n,await t.ev("[...document.querySelectorAll('.cw .table,.cw main,.cw footer,.cw .hand,.cw .fighter,.cw .planet')].map(e=>[e.className,e.clientWidth,e.clientHeight,e.scrollHeight]).slice(0,7)"));
    }
    await b.tap(await b.ev("document.querySelector('.cw-card.live')?.dataset.do||'card:0'"));await b.shot(id+'-card');await b.tap('close');await b.wait("!document.querySelector('.veil')");
    await b.size(390,680);
    await sleep(250);
    assert(await b.ev("[...document.querySelectorAll('.cw .hand,.cw main,.cw .table')].every(e=>e.scrollHeight<=e.clientHeight+2)"),id+' compact viewport');
    await b.size(844,390);await b.shot(id+'-wide');await b.size(390,844);
    // Finish both sides through the actual UI and local messaging.
    await a.ev('App.game.resync()');
    for(const t of [a,b])await t.ev(`window.bot=setInterval(()=>{
      const el=s=>document.querySelector('.cw '+s);
      if(el('[data-do="!again"]'))return clearInterval(bot);
      const click=s=>el(s)?.click();
      if(el('article')){
        if(el('article .target:not(:disabled)'))click('article .target:not(:disabled)');
        else if(el('[data-do="!pass"]'))click('[data-do="!pass"]');
        else click('article .close');
      }else if(el('[data-do="!seal"]:not(:disabled)'))click('[data-do="!seal"]');
      else if(el('.cw-card.live'))click('.cw-card.live');
      else click('[data-do="pass"]:not(:disabled)');
    },75)`);
    for(let n=0;n<90;n++){
      if(await a.ev("!!document.querySelector('.intro .primary')"))break;
      await sleep(500);
    }
    for(const t of [a,b]){
      await t.wait("!!document.querySelector('.intro .primary')");
      console.log(await t.ev("document.querySelector('.intro').innerText"));
      await t.tap('!again');
    }
    await b.wait("!!document.querySelector('.heroes,.hand')");
    await a.ev("App.net.send({t:'exit'});App.stopGame();App.showHub()");
    await b.wait("App.screen==='hub'");
  }
  assert.deepEqual(errors,[]);
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();chrome.kill()}));
