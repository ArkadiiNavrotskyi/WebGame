'use strict';
(() => {
  const E=CardWorlds;
  window.GAMES ||= {};
  const btn=(cmd,content,cls='',disabled=false)=>`<button class="${cls}" data-do="${cmd}" ${disabled?'disabled':''}>${content}</button>`;
  // Boundaries measured on the atlas. The nebula rows have different heights.
  function crop(sheet,n){
    const j=Math.floor(n/4),rows=sheet==='stars'?[0,305,594,906,1254]:[0,313,627,940,1254];
    const top=rows[j]+3,h=rows[j+1]-top-3;
    return 'background-size:405% '+(125400/h)+'%;background-position:'+((n%4*313.5+2)*100/(1254-1254/4.05))+'% '+(top*100/(1254-h))+'%';
  }
  const art=(sheet,n,cls='')=>`<i class="cw-art ${cls}" style="background-image:url(art/worlds/${sheet}.jpg);${crop(sheet,n)}"></i>`;
  const sigils={
    heart:'M12 21C-7 9 7 -2 12 6C17 -2 31 9 12 21',
    mana:'M12 1L21 11L12 23L3 11Z M3 11H21L12 17Z',
    blade:'M3 21L9 15M4 12L12 20M8 14L16 3L22 2L21 8L10 16Z',
    history:'M3 11A9 9 0 1 1 5 18M3 5V11H9M12 6V13L16 15',
    sound:'M9 18V5L20 3V16M9 18A3 3 0 1 1 3 18A3 3 0 1 1 9 18M20 16A3 3 0 1 1 14 16A3 3 0 1 1 20 16',
    help:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M9 9Q9 6 12 6Q18 7 12 12V14M12 17V18',
    mountain:'M1 19L10 4L19 19ZM13 9L16 6L23 19H19M6 11L10 13L13 10',
    sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
    tree:'M12 2L5 11H8L3 18H21L16 11H19ZM12 18V23',
    deck:'M4 3H17V19H4ZM8 22H20V6'
  };
  const icon=k=>`<svg viewBox="0 0 24 24" class="cw-${k}" aria-hidden="true"><path d="${sigils[k]}"/></svg>`;
  function music(id){
    let ac,interval,n=0;
    const tones={thrones:[0,7,12,15,14,7,3,10],masque:[0,12,15,7,8,3,10,14],astral:[0,7,14,19,23,14,7,16]}[id];
    const volume=[0.55,0.45];
    function tone(key,time,len,level){
      if(!ac||ac.state==='closed')return;
      const voice=ac.createOscillator(),gain=ac.createGain();
      voice.type=id==='masque'?'triangle':'sine';
      voice.frequency.value=110*2**(key/12);
      voice.connect(gain);gain.connect(ac.destination);
      gain.gain.setValueAtTime(0,time);
      gain.gain.linearRampToValueAtTime(level,time+Math.min(.17,len/5));
      gain.gain.exponentialRampToValueAtTime(.0001,time+len);
      voice.start(time);voice.stop(time+len+.01);
    }
    function step(){
      const bass=[0,-4,-2,-5][Math.floor(n/8)%4];
      if(n%4===0)tone(bass,ac.currentTime,3.7,.06*volume[0]);
      tone(bass+12+tones[n++%8],ac.currentTime,2.4,.046*volume[0]);
    }
    return {volume, start(){
      if(!ac&&window.AudioContext){
        ac=new AudioContext();step();interval=setInterval(step,id==='astral'?900:id==='masque'?490:680);
      }
      if(ac?.state==='suspended')ac.resume();
    },chime(){if(ac) [19,26].forEach((k,i)=>tone(k,ac.currentTime+i*.09,.37,volume[1]*.08));},
    end(){clearInterval(interval);ac?.close();}};
  }
  function create(ctx,id){
    const me=ctx.isHost?0:1,them=1-me,T=id==='thrones',M=id==='masque',A=id==='astral';
    const [title,,bg]=E.games[id],cards=E.cards[id],sound=music(id);
    const root=document.createElement('section');
    root.className='cw '+id;
    root.style.setProperty('--back',`url("../art/worlds/${bg}.jpg")`);
    ctx.ui.appendChild(root);
    const master=ctx.isHost?E.init(id):null;
    let s,p,q,m=[],panel='',busy=false,oldLeft=0,retry;
    const request=()=>ctx.send({world:id,seed:ctx.seed,request:true});
    const picture=(n,cls)=>art((T&&n>=32)||(M&&n>=16)?'extra':T?n<16?'army':'magic':M?'mask':'stars',n%16,cls);
    function sync(resync=false){
      receive(E.view(master,0));
      ctx.send({world:id,seed:ctx.seed,state:E.view(master,1),resync});
    }
    function receive(state){
      const prev=s;
      const scroll=root.querySelector('article')?.scrollTop;
      const changed=s&&(s.round!==state.round||s.phase!==state.phase||s.winner!==state.winner||s.match!==state.match);
      if(changed){panel='';sound.chime();}
      if(busy&&state.p[me].seq!==p.seq)busy=false;
      if(!busy)clearTimeout(retry);
      s=state;p=s.p[me];q=s.p[them];m=E.moves(s,me);
      render();
      if(!changed&&scroll&&root.querySelector('article'))root.querySelector('article').scrollTop=scroll;
      if(!prev||s.phase!=='game'||s.winner!==null)return;
      const pulse=(selector,cls)=>root.querySelectorAll(selector).forEach(el=>el.classList.add(cls));
      if(prev.phase==='draft'||p.hand.length>prev.p[me].hand.length)pulse('.cw-card','dealt');
      if(changed&&M&&prev.phase==='game'){
        panel='reveal';render();pulse('.noble','reveal');
      }else if(changed&&T)pulse('.fighter','strike');
      else if(T){
        for(const who of [me,them])s.p[who].lanes.forEach((l,j)=>{
          if(JSON.stringify(l)!==JSON.stringify(prev.p[who].lanes[j]))
            pulse('.lane:nth-child('+(j+1)+') .'+(who===me?'you':'rival'),'reveal');
        });
      }else if(A){
        E.planets.forEach((name,j)=>{
          if([me,them].some(who=>E.sum(s.p[who].orbits[j])!==E.sum(prev.p[who].orbits[j])))
            pulse('.planet:nth-child('+(j+2)+') i','reveal');
        });
      }
    }
    function send(move){
      if(!m.includes(move)||busy)return;
      panel='';sound.chime();
      if(master){E.act(master,me,move,p.seq,s.match);sync();}
      else{
        busy=true;retry=setTimeout(request,4500);ctx.send({world:id,seed:ctx.seed,move,seq:p.seq,match:s.match});
        render();
      }
    }
    function onMsg(d){
      if(!d||d.world!==id||d.seed!==ctx.seed)return;
      if(master){
        if(d.request)sync(true);
        else if(E.act(master,1,d.move,d.seq,d.match))sync();
        else ctx.send({world:id,seed:ctx.seed,state:E.view(master,1),retry:true});
      }else if(d.state){
        if(s&&(d.state.match<s.match||(s.match===d.state.match&&d.state.p.some((x,i)=>x.seq<s.p[i].seq))))return;
        if(d.retry||d.resync)busy=false;
        receive(d.state);
      }
    }
    const stats=u=>`<span class="stats"><b>${icon('blade')}${u.a}</b><b>${icon('heart')}${u.h}</b></span>`;
    const gem=c=>`<span class="gem">${A?c.value:c.cost}</span>`;
    function card(n,k){
      const c=cards[n],ok=s.phase==='draft'||m.some(x=>x.startsWith('play:'+k+':'));
      return btn('card:'+k,`${picture(c.art)}${gem(c)}<strong>${c.name}</strong>${c.a?stats(c):`<small>${c.kind}</small>`}`,'cw-card '+(ok?'live':''));
    }
    const hand=()=>`<div class="hand">${p.hand.map(card).join('')}</div>`;
    function journal(last=false){
      return s.log.filter(l=>!last||l.r===s.round-1).map(l=>`<div class="entry"><span>${l.r} · ${l.i===me?'Вы':'Соперник'}</span>${l.msg}</div>`).join('')||'Здесь появятся ваши ходы';
    }
    function player(who){
      const x=s.p[who],mine=who===me,name=mine?ctx.me.name:ctx.peer.name;
      return `<div class="player ${mine?'you':'rival'}">
        ${picture(T?x.hero*4:M?5+who:8+who)}
        <div><strong>${esc(name|| (mine?'Вы':'Соперник'))}</strong>
        <span>${T?E.heroes[x.hero][0]:M?who?'Дом Ворона':'Дом Розы':'Хранитель'}</span></div>
        <b>${T?icon('heart')+x.hp:M?'✦ '+E.score(x,s.p[1-who],s.winner!==null):'✦ '+x.owned.length+'/4'}</b>
        <b>${M&&!mine?'':icon('mana')+(A?x.charge:x.mana)}</b>
        <b>${icon('deck')}${mine?x.hand.length:x.hand}</b>
        </div>`;
    }
    function battalion(who,j){
      const l=s.p[who].lanes[j],site=l.site;
      return `<div class="battalion ${who===me?'you':'rival'}">
        <div>${[0,1].map(k=>{
          const u=l.units[k];
          return u?btn(`unit:${who}:${j}:${k}`,picture(u.id)+stats(u),'fighter'):`<span class="vacant">◇</span>`;
        }).join('')}</div>
        ${btn('site:'+who+':'+j,site===null?'◇':site===-1?'Тайна':picture(cards[site].art)+'<span>'+cards[site].name+'</span>','site')}
        <b class="hit">${icon('blade')}${E.attack(l,j,s.round)}</b></div>`;
    }
    function board(){
      if(T)return `<div class="lanes">${E.lanes.map((l,j)=>`<div class="lane">
        ${battalion(them,j)}
        ${btn('lane:'+j,icon(['mountain','sun','tree'][j])+l,'terrain')}
        ${battalion(me,j)}</div>`).join('')}</div>`;
      if(M)return `<div class="court">${E.nobles.map((name,j)=>btn('noble:'+j,
        picture(j)+`<strong>${name}</strong><span class="pair"><b>${p.influence[j]}</b>◆<b>${q.influence[j]}</b></span>`,'noble '+(s.focus[0]===j?'lit':''))).join('')}</div>
        <div class="orders">${p.plan.map(c=>cards[c.id].name+' → '+E.nobles[c.j]).join(' • ')||'Выберите карту и адресата'}</div>
        <div class="orders">Цель · ${p.goal.map(j=>E.nobles[j]).join(' и ')}${p.hint!=null?' · В руке врага — '+cards[p.hint].name:''}</div>`;
      return `<div class="cosmos"><svg viewBox="0 0 300 300" preserveAspectRatio="none"><path d="M100 50H200L250 150L200 250H100L50 150ZM100 50L200 250M100 250L200 50M50 150H250"/></svg>
      ${E.planets.map((name,j)=>{
        const owner=p.owned.includes(j)?'Ваша':q.owned.includes(j)?'Чужая':'';
        return btn('planet:'+j,picture(j)+`<strong>${name} · ${s.targets[j]}</strong><span class="pair">${owner||`<b>${E.sum(p.orbits[j])}</b>◇<b>${E.sum(q.orbits[j])}</b>`}</span>`,'planet '+(owner?owner==='Ваша'?'claimed':'taken':''));
      }).join('')}</div>`;
    }
    function draft(){
      if(!p.chosen)return `<div class="intro"><em>Выберите героя</em><div class="heroes">${E.heroes.map(([name,deck,power,desc],k)=>btn('!hero:'+k,picture(4*k)+`<strong>${name}</strong><small>${deck}</small><p>${desc}</p>`,'hero')).join('')}</div></div>`;
      return `<div class="intro"><em>${T?E.heroes[p.hero][1]:'Стартовая рука'}</em>
        <p>${p.ready?'Ждём второго игрока…':p.swapped?'Замена сделана':'Нажмите на карту, чтобы изучить её. Можно заменить одну.'}</p>
        ${hand()}${btn('!ready',p.ready?'Готово':'Начать партию','primary',p.ready)}</div>`;
    }
    function popup(){
      if(!panel)return '';
      const [what,...rest]=panel.split(':'),[k,j,b]=rest.map(Number);
      let c,body='',buttons='',sub='',inspect;
      let heading='';
      function choices(prefix,names){
        return names.map((n,x)=>btn('!'+prefix+x,n,'target',!m.includes(prefix+x))).join('');
      }
      if(what==='card'){
        c=cards[p.hand[k]];
        if(!c){panel='';return '';}
        if(s.phase==='draft'){
          if(m.includes('swap:'+k))buttons=btn('!swap:'+k,'Заменить карту','primary');
        }else{
          const targets=T?E.lanes.map((n,x)=>n+' · '+E.cost(c,x)):M?E.nobles:E.planets.map((n,x)=>n+' '+(E.sum(p.orbits[x])+c.value)+' / '+s.targets[x]);
          if(m.some(x=>x.startsWith('play:'+k+':'))){
            sub=M?'Кому адресовать?':A?'Сумма после хода':'Выберите рубеж · цена в мане';
            buttons=choices('play:'+k+':',targets);
          }else sub=!m.length?'Ожидаем соперника':!A&&c.cost>p.mana?'Не хватает ресурса или подходящей цели':M?'План заполнен':'Сейчас нет подходящей цели';
        }
      }else if(what==='unit'){
        const u=s.p[k].lanes[j].units[b];if(!u)return '';
        c=cards[u.id];inspect=u;
        if(k===me&&m.some(x=>x.startsWith('move:'+j+':'+b+':'))){
          sub='Переместить за 1 ману';
          buttons=choices('move:'+j+':'+b+':',E.lanes);
        }
      }else if(what==='site'){
        c=cards[s.p[k].lanes[j].site];
        if(!c){heading='Укрепление';body=s.p[k].lanes[j].site===-1?'Здесь спрятана ловушка.':'Свободное место для строения или ловушки.';}
      }else if(what==='lane'){
        heading=E.lanes[k];body=['Бойцы получают +1 здоровья при выходе.','Пара бойцов наносит на 1 урон больше.','Магия стоит на 1 ману меньше.'][k]+' Число у меча показывает общий удар с учётом бонусов до раскрытия ловушек.';
      }else if(what==='power'){
        const h=E.heroes[p.hero];heading=h[2];body=h[3];buttons=choices('power:',E.lanes);
      }else if(what==='noble'){
        heading=E.nobles[k]+(s.focus[0]===k?' · '+E.festivals[k]:'');body=picture(k,'portrait')+'Любимая карта — «'+cards[k].name+'». Она приносит дополнительное влияние.'+(s.focus[0]===k?' Сейчас все карты здесь приносят ещё +1.':'');
      }else if(what==='planet'){
        heading=E.planets[k]+' · '+s.targets[k];
        const line=x=>x.orbits[k].map(v=>v.name+' '+v.value).join(' + ')||'—';
        body=`${E.gifts[k]}<p>Вы · ${line(p)}<br>Соперник · ${line(q)}</p>`;
        for(const t of ['minus','plus'])if(m.includes(t+':'+k))buttons+=btn('!'+t+':'+k,(t==='plus'?'+1':'−1')+' за заряд','target');
        if(m.some(x=>x.startsWith('fly:'+k+':')))buttons+='<p>Переместить последнюю карту</p>'+choices('fly:'+k+':',E.planets);
      }else if(what==='reveal'){
        heading='Раскрытие · '+(s.round-1);body=journal(true);buttons=btn('close','К следующему раунду','primary');
      }else if(what==='history'){heading='Летопись';body=journal();}
      else if(what==='help'){heading='Как играть';body=E.rules[id].map(r=>'<p>'+r+'</p>').join('');}
      else if(what==='sound'){
        heading='Звук';body=['Музыка','Эффекты'].map((n,x)=>`<label>${n}<input type="range" min="0" max="100" data-vol="${x}" value="${100*sound.volume[x]}"></label>`).join('');
      }else if(what==='pass'){
        heading=T?'Завершить раунд?':'Завершить ход?';body=T?'После паса вы ждёте соперника до боя. До двух единиц маны перейдут в следующий раунд.':'Оставшиеся действия сгорят.';
        buttons=btn('!pass',T?'Пас':'Завершить','primary');
      }
      if(c){
        heading=c.name;
        body=`<div class="showcard">${picture(c.art)}${gem(c)}${c.a?stats(inspect||c):''}</div><em>${c.kind}</em><p>${c.desc}</p>`;
      }
      return `<div class="veil" data-do="close"><article role="dialog" aria-modal="true" aria-label="${heading}">
        ${btn('close','×','close')}<h2>${heading}</h2>${body}
        ${sub?'<div class="sub">'+sub+'</div>':''}<div class="choices">${buttons}</div></article></div>`;
    }

    function game(){
      const can=m.length>0&&!busy;
      const prompt=busy?'Отправка…':!can?'Ход соперника':M?'План · '+p.plan.length+'/3':A?'Действия · '+p.actions:'Ваш ход';
      const detail=T?E.weather[(s.round-1)%3]:M?' +1 · '+E.nobles[s.focus[0]]:'Резонанс';
      const actions=M?btn('!undo','Отменить','minor',!m.includes('undo'))+btn('!seal','Запечатать','primary',!m.includes('seal')):
        (T?btn('power',icon('mana')+'2 · '+E.heroes[p.hero][2],'minor',!m.some(x=>x.startsWith('power:'))):'')+
        btn('pass',T?'Пас':'Конец хода','primary',!m.includes('pass'));
      return `<div class="table">
        <aside>${player(them)}<div class="chronicle"><em>Летопись</em>${journal()}</div>${player(me)}</aside>
        <main>${board()}</main>
        <footer><div class="control"><strong>${prompt}</strong>${actions}</div>${hand()}</footer>
      </div><div class="season">${detail}</div>`;
    }
    function result(){
      const points=x=>T?Math.max(0,x.hp):A?x.owned.length:E.score(x,x===p?q:p,true);
      return `<div class="intro"><em>${s.winner===2?'Ничья':s.winner===me?'Победа':'Поражение'}</em>
        <h2>${points(p)} · ${points(q)}</h2>${M?'<p>Цели соперника · '+q.goal.map(j=>E.nobles[j]).join(', ')+'</p>':''}
        <p>${q.again?'Соперник предлагает реванш':'Раунд '+s.round}</p>
        ${btn('!again',p.again?'Ждём ответа…':'Реванш','primary',p.again)}
        ${btn('exit','К островам','minor')}</div>`;
    }
    function render(){
      oldLeft=root.querySelector('.hand')?.scrollLeft||0;
      const playing=s.phase==='game'&&s.winner===null;
      root.classList.toggle('playing-now',playing);
      root.innerHTML=`<header><div><h1>${title}</h1>${playing?'<span>Раунд '+s.round+(M?' / 12':A?' / 18':'')+'</span>':''}</div>
      <nav>${['history','sound','help'].map(k=>btn(k,icon(k))).join('')}</nav></header>
      ${s.winner!==null?result():playing?game():draft()}${popup()}`;
      const row=root.querySelector('.hand');
      if(row)row.scrollLeft=oldLeft;
      root.querySelectorAll('nav button').forEach((b,i)=>b.setAttribute('aria-label',['Летопись','Звук','Правила'][i]));
    }
    root.onclick=e=>{
      sound.start();
      const b=e.target.closest('[data-do]');
      if(!b||b.disabled||(b.classList.contains('veil')&&e.target!==b))return;
      const cmd=b.dataset.do;
      if(cmd==='exit')return ctx.exit();
      if(cmd.startsWith('!'))return send(cmd.slice(1));
      panel=cmd==='close'?'':cmd;render();
    };
    root.oninput=e=>{if(e.target.dataset.vol!==undefined)sound.volume[+e.target.dataset.vol]=+e.target.value/100;};
    if(master)sync();else request();
    return {onMsg,resync(){if(master)sync(true);},destroy(){clearTimeout(retry);sound.end();root.remove();}};
  }
  for(const [id,[title,tagline,bg,icon,color]] of Object.entries(E.games)){
    const badge=new Image();
    badge.src='art/worlds/'+({thrones:'army',masque:'mask',astral:'stars'}[id])+'.jpg';
    GAMES[id]={id,title,tagline,icon,color,rules:E.rules[id].slice(0,2),create:ctx=>create(ctx,id),
      miniature(g,r,t){
        if(!badge.naturalWidth)return;
        g.save();g.translate(0,-r*.7);g.rotate(Math.sin(t)*.06);
        const d=badge.naturalWidth/4,n={thrones:0,masque:14,astral:2}[id];
        g.beginPath();g.arc(0,0,r*.73,0,Math.PI*2);g.clip();
        g.drawImage(badge,n%4*d,Math.floor(n/4)*d,d,d,-r*.73,-r*.73,r*1.46,r*1.46);
        g.lineWidth=r*.09;g.strokeStyle='#f3ce88';g.stroke();g.restore();
      }};
  }
})();
