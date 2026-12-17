// Local two-tab integration test. Chrome uses an isolated profile and pipe, no debugging port.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const profile=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'worlds-'));
const dir=path.join(root,'adventures','preview');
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
  await run('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/adventures/START.html'});
  await wait("!!document.querySelector('figure')");
  return {ev,shot,wait,size,tap};
}
async function test(){
 for(const small of [false,true]){
  const t=await tab(small);
  if(!small)await t.shot('gallery');
  for(const id of ['monster','bureau','aurora','city','keys','maze']){
   await t.ev("selectGame('"+id+"');mode='logic';render()");
   await t.wait("[...document.images].every(x=>x.complete&&x.naturalWidth)");
   assert(await t.ev('document.documentElement.scrollWidth<=innerWidth+1'),id);
   if(id==='monster'||!small&&id==='city')await t.shot(id+(small?'-mobile':''));
  }
 }
 assert.deepEqual(errors,[]);
}
server.listen(0,'127.0.0.1',()=>test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.close();chrome.kill()}));
