// Local two-tab integration test. Chrome uses an isolated profile and pipe, no debugging port.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'worlds-'));
const dir=path.join(root,'скрины','Приключения');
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
const chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-background-networking','--remote-debugging-pipe','--user-data-dir='+profile,'--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--enable-unsafe-swiftshader'],{stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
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
  const size=(width,height)=>run('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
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
    await sleep(220);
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
  await a.wait("App.screen==='hub'");
  await a.size(1080,660);await b.size(390,844);
  const ids=process.argv.slice(2);
  for(const id of ids){
    await a.ev("App.propose('"+id+"')");
    await b.wait("document.body.innerText.includes('Играем!')");

    await b.ev("[...document.querySelectorAll('button')].find(b=>b.innerText.includes('Играем!')).click()");
    await a.wait("!!document.querySelector('#ready')");
    
    for(const t of [a,b])await t.ev("document.querySelector('#ready').click()");
    await sleep(1500);

    if(id==='tales'){
      await a.shot('book');await b.shot('phone');
      const paths=require('./tales-test');
      for(const [n,path] of paths.entries()){
        for(const [p,w,x] of path){
          for(const [t,cmd] of [[a,'p'+p],[b,'w'+w],[b,'a'+x],[b,'ok'],[a,'ok']]){
            await t.ev("document.querySelector('[data-tale=\""+cmd+"\"]').click()");
            await sleep(90);
          }
        }
        await b.wait("!!document.querySelector('[data-tale=next]')");
        if(!n)await b.shot('ending');
        await a.ev("document.querySelector('[data-tale=next]').click()");await sleep(250);
      }
    }

    if(['bomb','atlas'].includes(id)){
      const click=async(t,v)=>{await t.ev("document.querySelector('[data-nav=\""+v+"\"]').click()");await sleep(125)};
      await click(a,'relax');
      await b.shot(id+'-guide');await a.shot(id+'-operator');
      for(let level=0;level<8;level++){
        const z=await a.ev("Store.get('"+(id==='atlas'?'sky-grid':'protocol-grid')+"')");
        assert.equal(z.level,level);
        for(const [i,n] of z.order.entries()){
          const k=level%4,m=id==='atlas'&&level%2;
          const pos=m?n:id==='atlas'?z.grid.indexOf(n):k===1?n+2-2*(n%3):z.grid.indexOf(k===2?(n+2)%9:k===3?8-n:n);
          await click(m&&i%2?b:a,'pad'+pos);
        }
        await click(a,'lock');await click(b,'lock');
      }
      await b.wait("!!document.querySelector('[data-nav=menu]') && !document.querySelector('.pads') && !document.querySelector('.codes')");
    }
    const sel={cats:'[data-mode]',usquiz:'[data-mode]',lights:'[data-lv],[data-a]',cards:'#fsun',table:'[data-m]',constellation:'#modes .role',bomb:'[data-l]',maze:'[data-l]',starfall:'[data-l]'};
    if(sel[id])await a.ev("document.querySelector('"+sel[id]+"')?.click()");
    if(id==='cards')await b.ev("document.querySelector('#fmoon')?.click()");
    await a.ev("document.querySelector('[data-a=new],[data-l]')?.click()");
    await sleep(500);
    await a.ev("for(let i=0;i<10;i++)document.querySelector('[data-a=next]')?.click()");
    if(id==='usquiz'){await b.ev("document.querySelector('.us-card .btn.ghost:last-child').click()");await a.wait("App.game.S.i===2");}
    for(const [t,k] of [[a,4],[b,5]]){
      console.log(id,k,await t.ev("document.body.innerText.slice(0,130)"));
      await t.shot(id+k);
    }
    if(errors.length)throw Error(errors.join());await b.ev("App.stopGame();App.showHub()");
    await a.ev("App.stopGame();App.showHub()");
  }
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();chrome.kill()}));
