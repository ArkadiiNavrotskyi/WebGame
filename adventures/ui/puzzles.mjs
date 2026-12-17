import {icon} from './icons.mjs';
const safe=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const list=(n,f)=>Array.from({length:n},(_,k)=>f(k)).join('');
const agents=['Пип','Бум'], food=['carrot','plum','cherry','berry'],marks=['owl','fish','moon','moth'];
const itemsRU={letter:'Письмо',photo:'Фотография',orrery:'Модель орбит',gear:'Шестерня',piano:'Рояль',lamp:'Фонарь',blueprint:'Чертёж',hands:'Стрелки',prism:'Призма',radio:'Радиостанция',tape:'Магнитофон',ice:'Образец льда',map:'Карта',telescope:'Телескоп',crystal:'Кристалл',key:'Ключ'};
const progress=(n,k)=>`<div class="pk-progress" role="img" aria-label="Готово ${k} из ${n}">${list(n,j=>`<b class="${j<k?'lit':''}"></b>`)}<span>${k}/${n}</span></div>`;
function dial(n,k,caption,first=0,mul=1){
 return `<div class="pk-meter"><svg viewBox="-52 -52 104 104" aria-hidden="true"><circle r="49" fill="var(--ink)" stroke="var(--tone)" stroke-width="1.5"/>${list(n,j=>`<g transform="rotate(${360*j/n})"><path d="M0 -46v5" stroke="var(--tone)" stroke-width="2"/><text transform="translate(0 -32) rotate(${-360*j/n})" font-size="12" y="4" fill="var(--fg)" text-anchor="middle">${first+j*mul}</text></g>`)}<path transform="rotate(${360*k/n})" d="M-3 6L0-25 3 6Z" fill="var(--tone)"/><circle r="4" fill="var(--tone)"/></svg><div>${caption} · ${k*mul+first}</div></div>`
}
export function puzzle({view:v,seat:i,assets,design,labels,base='',difficulty=1,title=''}){
 const [g,r]=v.id.split('-'),meta=design[g],b=v.board||v,j=1-i;
 const path=(k,group=g)=>{const src=assets[group]?.[k]||assets.covers[k];if(!src)throw Error('Missing '+group+'/'+k);return safe(base+src)};
 const art=(k,cls='',group=g)=>`<img class="${cls}" src="${path(k,group)}" alt="">`;
 const pic=k=>k?(k[0]==='@'?icon(k.slice(1)):art(k)):'';
 const active=a=>v.commands.includes(a);
 const action=(a,label=labels[a],k='',on=false,style='',enabled=active(a))=>`<button type="button" data-do="${a}" class="${style}${on?' picked':''}" ${enabled?'':'disabled'}>${pic(k)}<span>${safe(label)}</span>${on?icon('ok'):''}</button>`;
 const line=(...chunks)=>'<div class="pk-line">'+chunks.join('')+'</div>';
 const txt=t=>'<div class="pk-text">'+safe(t)+'</div>';
 const tile=(k,caption,on=false)=>`<div class="pk-tile${on?' lit':''}">${pic(k)}<span>${safe(caption)}</span></div>`;
 const lights=(mask,n=3)=>line(list(n,k=>tile('@spark',k+1,mask&(1<<k))));
 const pair=(arr,keys=['Защёлка 1','Защёлка 2'])=>line(list(2,k=>tile(arr[k]?'@ok':'@wait',keys[k],arr[k])));
 const cast=meta.cast;
 let scene='',clue=typeof v.clue==='string'?txt(v.clue):'',device='',buttons='',inventory=v.inventory||[];
 const prop=(name,x,y,size,cls='')=>`<img class="pk-prop ${cls}" style="left:${x}%;bottom:${y}%;width:${size}%" src="${path(name)}" alt="">`;
 const directions=['north','west','east','south'];
 const arrows=()=>'<div class="pk-cross">'+directions.map(a=>action(a,labels[a],'@'+({west:'left',east:'right'}[a]||a))).join('')+'</div>';
 if(g==='monster'){
  const hasExit=[b.x[1]===1,b.x[0]===3],at=b.x[i];
  const fig=(k,p,y,size,cls='')=>prop(k,11+p*19,y,size,cls);
  const winds=['Ветер','Лист','Тучка'],wArt=['wind','leaf','cloud'];
  for(let h=0;h<2;h++){
   const y=h?6:42;
   scene+=list(5,k=>{
    if(r==='meadow'&&k===2)return hasExit[h]?fig('bridge',k,y,23):'';
    if(r==='clouds'&&k>0&&k<4)return fig('cloud',k,y,18);
    return fig('island',k,y,19);
   });
   if(r==='meadow')scene+=fig('plate-'+(hasExit[1-h]?'down':'up'),h?1:3,y+8,14);
   if(r==='mill')scene+=fig('crate',b.box[h],y+9,14);
   if(r==='aquarium'&&!b.key[h]&&!b.got[1-h])scene+=fig('key',3,y+11,12);
   if(r==='clock')scene+=fig(h?'lever-left':'lever-right',2,y+10,12);
   scene+=fig(r==='aquarium'?'portal':'door',4,y+9,15);
   scene+=fig((h?'bum':'pip')+'-'+(v.done?'win':b.sing[h]?'sing':'idle'),b.x[h],y+8,19,h===i?'mine':'');
  }
  const move=line(action('left','Влево','@left'),action('right','Вправо','@right'));
  if(r==='meadow')device=pair(hasExit,['Мост Пипа','Мост Бума']);
  if(r==='mill'){
   device=line(list(2,k=>tile('crate',agents[k]+' · '+(b.box[k]+1)+'/4',b.box[k]===3)));
   buttons=action('push',undefined,'crate');clue=txt('Встаньте слева от ящика. На четвёртой площадке находятся весы.');
  }
  if(r==='jelly'){
   clue=txt('Партия друга · '+agents[j])+line(v.clue.map(k=>tile(k,labels[k])).join(''));
   device=progress(6,b.song);buttons=line(['bell','drum','trumpet'].map(k=>action(k,undefined,k)).join(''));
   if(b.song<6)device+=txt('Играет '+agents[b.song%2]+' на третьей площадке.');
  }
  if(r==='aquarium'){
   device=pair(b.got,['Дверь Пипа','Дверь Бума']);
   clue=txt('Заберите ключ с четвёртой площадки. У пузыря отправитель стоит на третьей, получатель на второй.');
   if(b.key[i])inventory=['key'];
   buttons=line(action('take',undefined,'key'),action('bubble',undefined,'bubble'));
  }
  if(r==='factory'){
   clue=txt('Слои друга · '+agents[j])+line(v.clue.map((k,p)=>tile(k,(1+i+p*2)+' · '+labels[k])).join(''));
   device=line(list(4,k=>tile(food[b.cake[k]]||'@cake',k+1,b.cake[k]!=null)));
   if(b.cake.length<4)device+=txt('На третьей площадке добавляет слой '+agents[1-b.cake.length%2]+'.');
   buttons='<div class="pk-grid">'+food.map(k=>action(k,undefined,k)).join('')+'</div>'+action('clear',undefined,'@clear');
  }
  if(r==='clouds'){
   clue=txt('Ваши облака по порядку. Попросите друга настроить парус.')+line(v.clue.map((k,p)=>tile(wArt[k],winds[k],at===p)).join(''));
   device=line(list(2,k=>tile(wArt[b.sail[k]],'Для '+(k?'Пипа':'Бума')+' · '+winds[b.sail[k]],true)));
   buttons=action('sail',undefined,'@sail');
  }
  if(r==='clock'){
   device=line(list(2,k=>dial(6,b.dial[k],agents[k])))+pair(b.pulled,['Рычаг Пипа','Рычаг Бума']);
   buttons=action('turn',i?'Пип +1 · Бум −1':'Пип +2 · Бум +1',i?'lever-right':'lever-left');
   clue+=txt('Оба рычага на третьей площадке.');
  }
  if(r==='festival'){
   clue=txt('Узор для друга · '+agents[j])+line(v.clue.map((on,k)=>tile(on?'sun':'moon',on?'Зажечь':'Гасить',on)).join(''));
   device=txt('Ваша мозаика на третьей площадке')+line(list(3,k=>action('pad'+k,undefined,b.lamps[i]&(1<<k)?'sun':'moon',b.lamps[i]&(1<<k))))+pair(b.sing,['Голос Пипа','Голос Бума']);
   buttons=action('sing','Спеть у двери','note');
  }
  buttons=buttons+move;
 }else if(g==='city'){
  const items={station:'letter',library:'orrery',workshop:'gear',theatre:'piano',canal:'lamp',archive:'blueprint',tower:'hands',skyline:'prism'};
  const item=i?'photo':items[r];
  scene=prop(cast[i],18,2,24)+prop(item,74,9,21,'mine');
  if(!v.clue)buttons=action('inspect',undefined,item);
  else if(!v.partnerFound)device=txt('Друг ещё осматривает свою эпоху.');
  else if(r==='station'){
   device=line(tile(v.effect==='water'?'@water':v.effect?'letter':'@wait',({water:'Письмо промокло',bench:'Под скамьёй',clock:'Под часами',box:'В ящике'})[v.effect]||'Выбор тайника'));
   buttons=i?action('open',undefined,'letter'):line(action('bench',undefined,'@bench'),action('box',undefined,'@box'),action('clock',undefined,'watch'));
  }else if(r==='library'){
   device=progress(4,v.index);
   buttons=i?action('overlay',undefined,'@overlay'):line(['sun','mars','earth'].map(k=>action(k,undefined,'@'+k)).join(''));
  }else if(['workshop','tower','canal'].includes(r)){
   device=r==='canal'?['Фонарь','Зеркало'].map((s,k)=>txt(s)+line(list(5,p=>tile(v.marks[k]===p+1?'lamp':'',p+1,v.marks[k]===p+1)))).join('')
    :line(r==='tower'?dial(12,v.marks[0]-1,'Часы',1)+dial(12,v.marks[1]/5,'Минуты',0,5):dial(4,v.marks[0],'Большое')+dial(4,v.marks[1],'Малое'));
   device+=pair(v.locks,['Лео','Ева']);buttons=line(action('rotate',r==='canal'?'Сдвинуть':'Повернуть','@turn'),action('lock',undefined,'@lock',v.locks[i]));
  }else if(r==='theatre'){
   device=progress(4,v.index);buttons=line(['do','re','mi'].map(k=>action(k,undefined,'@note',false,'piano')).join(''));
  }else if(r==='archive'){
   device=progress(3,v.index)+(v.effect?line(tile(v.effect==='key'?'key':'@'+v.effect,labels[v.effect],true)):txt('Свободное место для фрагмента'));
   buttons=i?line(['eye','moon','key'].map(k=>action(k,undefined,k==='key'?k:'@'+k)).join('')):action('press',undefined,'@press');
  }else{
   device=txt('Кому передать воспоминание?');
   buttons=line(['family','city'].map(k=>action(k,undefined,'@'+k,v.marks[i]===k)).join(''));
  }

 }else if(g==='aurora'){
  const item={station:'radio',bunks:'tape',lab:'ice',store:'map',tunnel:'lamp',dome:'telescope',cave:'crystal'}[r];
  scene=i?prop('operator',22,3,27)+(v.camera?art(v.camera,'pk-camera'):''):prop('walk0',18,2,24)+prop(item,71,9,21,'mine');
  device=pair([b.found,b.online],['Предмет','Канал']);
  if(!b.found||!b.online)buttons=i?action('link',undefined,'@link',b.online):action('search',undefined,item,b.found);
  else if(r==='station'){
   const dirs=['north','east','south','west'];
   device+='<div class="pk-grid">'+dirs.map((k,p)=>i?action(k,undefined,'@'+(['north','right','south','left'][p]),b.lights[p]):tile('@signal',labels[k],b.lights[p])).join('')+'</div>';
   if(!i)buttons=line(action('signal-west',undefined,'@left'),action('signal-east',undefined,'@right'));
  }else if(r==='bunks'){
   device+=line(art('tape'),dial(8,b.x,'Кадр'))+progress(3,b.step);
   buttons=i?line(action('back',undefined,'@left'),action('forward',undefined,'@right')):action('read',undefined,'@scan');
  }else if(r==='lab'){
   device+=line(['red','blue','green'].map((k,p)=>i?action(k,undefined,'@'+k,b.lights[p],k):tile('@'+k,labels[k],b.lights[p])).join(''))+line(tile('ice',b.value?'Лёд в сканере':'Лоток пуст',!!b.value));
   buttons=i?action('scan',undefined,'@scan'):action('insert',undefined,'ice',!!b.value);
  }else if(r==='store'){
   const names={A:'А',B:'Б',C:'С'};
   device+=progress(3,b.step)+line(tile('@overlay',b.value?'Пластина '+names[b.value]:'Нет пластины'));
   buttons=i?action('pin',undefined,'@press'):line(Object.keys(names).map(k=>action(k,names[k],'@overlay',b.value===k)).join(''));
  }else if(r==='tunnel'){
   device+=progress(4,b.step)+line(['horn','eye','wave'].map((k,p)=>i?action('sector'+(p+1),undefined,'@'+k,b.x===p+1):tile('lamp',p+1,b.x===p+1)).join(''));
   if(!i)buttons=action('walk',undefined,'walk1');
  }else if(r==='dome'){
   device+=line(dial(8,b.x,'Объектив'),dial(8,b.y,'Обод'))+pair(b.locks,['Полярник','Оператор']);
   buttons=line(action(i?'rim':'lens',undefined,'@turn'),action('lock',undefined,'@lock',b.locks[i]));
  }else{
   device+=progress(6,b.step);
   if(b.step===6){device+=pair(b.locks,['Полярник','Оператор']);buttons=action('lock','Держать канал','@link',b.locks[i]);}
   else buttons=line(action('short',undefined,'@short'),action('long',undefined,'@long'));
  }
 }else if(g==='bureau'){
  scene=prop(i?'archivist':v.face,22,2,28)+prop(v.item,73,9,21,'mine');
  clue=txt(v.hypotheses.length?'Что произошло?':v.question);
  device=progress(3,v.chain.length)+v.chain.map((p,k)=>`<details class="pk-paper"><summary>✓ ${k+1} · ${safe(p.label)}</summary>${p.source.map(txt).join('')}</details>`).join('');
  if(v.hypotheses.length)buttons=v.hypotheses.map((t,k)=>action('guess'+k,t,'@seal',v.guess===k)).join('');
  else{
   device+=txt(v.partnerReady?'Вторая улика на доске':'Сопоставьте два источника');
   buttons='<div class="pk-grid">'+v.docs.map(({id:k,text:t})=>{
    const used=v.chain.some(p=>p.ids[i]===k);
    return `<div class="pk-paper">${t?txt(t):''}${used?txt('✓ В деле'):t?action('pin'+k,'Прикрепить','pin',v.chosen===k):action('read'+k,(i?'Запись ':'Улика ')+(k+1),'@page')}</div>`;
   }).join('')+'</div>';
  }
 }else if(g==='maze'){
  scene=prop(i?'map':'front',20,2,23)+prop((i?b.beam:v.sign)||'lamp',75,9,20,'mine');
  device=line(list(v.goal,k=>tile(marks[k],labels[marks[k]],b.keys&(1<<k))));
  if(i){
   device+='<div class="pk-map">'+v.grid.map((row,y)=>[...row].map((c,x)=>{
    const gate='ABCD'.indexOf(c),open=gate>=0&&!!(b.keys&(1<<gate)),here=b.x===x&&b.y===y;
    const name=here?'Ходок':gate>=0?(open?'Проход ':'Дверь ')+labels[marks[gate]]:({'?':'Статуя','#':'Стена','E':'Выход',S:'Старт'})[c]||'Пол';
    return `<span class="${here?'here':c==='#'?'wall':gate>=0?open?'open':'gate':''}" role="img" aria-label="${name}">${here?art('front'):gate>=0?art(marks[gate])+(open?'✓':''):c==='E'?icon('flag'):c==='?'?'?':c==='S'?'•':''}</span>`;
   }).join('')).join('')+'</div>'+txt('Знак вопроса — статуя. Золотые ворота закрыты. Флаг — выход.');
   buttons='<div class="pk-grid">'+marks.slice(0,v.goal).map(k=>action(k,labels[k],k,b.beam===k)).join('')+'</div>';
  }else{
   device+=line(tile(v.sign||'plate',v.sign?labels[v.sign]:'Пол'),tile(b.beam||'lamp',b.beam?'Луч · '+labels[b.beam]:'Нет луча',!!b.beam));
   buttons=arrows()+(v.sign?action('light',undefined,'torch'):'');
   clue=txt('Север вверху. Назовите знак под ногами.');
  }
 }else if(g==='keys'){
  scene=prop(cast[i],20,2,24)+prop(i?'book':({slabs:'slab',library:'book',gears:'gear',mirrors:'mirror',temple:'lift',sky:'glow',archive:'bell',gate:'sun-key'})[r],73,8,19,'mine');
  if(['slabs','library','mirrors'].includes(r)){
   device=progress(r==='slabs'?3:4,b.pos);
   if(r==='slabs')device+=line(['raven','moon','fish'].map((k,j)=>tile('@'+k,['Ворон','Луна','Рыба'][j])).join(''));
   const name=k=>r==='library'?'АБВГ'[k]:String(k+1);
   device+=txt(b.pending?'Активно · '+name(b.pending-1):'Сначала Хранитель выбирает знак.');
   buttons=line(list(4,k=>action(String(k+1),name(k),i?'@seal':r==='library'?'book':r==='mirrors'?'mirror':'slab',!!i&&b.pending===k+1)));
  }else if(r==='temple'){
   device=progress(4,b.pos)+'<div class="pk-tide"><div style="height:'+b.water*20+'%"></div>'+[1,3,2,4].map((k,p)=>'<span style="height:'+20*k+'%">'+(b.pos===p+1?art('jump'):'')+k+'</span>').join('')+'</div>'+txt('Уровень воды · '+b.water);
   buttons=i?line(action('lower',undefined,'@south'),action('raise',undefined,'@north')):action('jump',undefined,'@jump');
  }else if(r==='archive'){
   device=progress(4,b.pos);buttons=line(action('low',undefined,'@low'),action('high',undefined,'@high'));
  }else{
   device=(r==='gate'?lights(b.lamps):line(list(2,k=>dial(6,b.rings[k],k?'Книга':'Путник'))))+pair(b.locks,['Путник','Хранитель']);
   buttons=line(action('turn',undefined,r==='gate'?(i?'moon-key':'sun-key'):'@turn'),action('lock',undefined,'@lock',b.locks[i]));
  }
 }
 const common=(a,label,on=false,enabled=true)=>action(a,label,'@'+a,on,'',enabled);
 const ready=v.done||v.paused;
 const waiting=!ready&&!v.commands.length;
 const bar=line(common('hint','Помощь '+v.hints.length+'/2',false,!v.paused&&v.hints.length<2),common(v.paused?'resume':'pause',v.paused?'Играть':'Пауза'),common('restart','Сначала',v.vote[i],!v.paused&&!v.vote[i]));
 return `<article class="pk pk-${g}" data-seat="${i}">
 <div class="pk-head"><strong>${safe(meta.roles[i])}</strong><span>${safe(title)}</span><b aria-label="Сложность ${difficulty} из 5">${difficulty}/5</b></div>
 <div class="pk-stage">${art(v.scene,'pk-bg')}${scene}</div>
 ${inventory.length?line(icon('pack'),inventory.map(k=>art(k)+'<strong style="align-self:center">'+safe(itemsRU[k])+'</strong>').join('')):''}
 ${ready?'':clue}
 ${device}
 <div role="status" aria-live="polite">${v.done?'<div class="pk-success">'+icon('crown')+txt(v.ending||'Вместе получилось!')+'</div>':v.paused?txt('Игра на паузе'):b.notice?'<div class="pk-warn">'+txt(b.notice)+'</div>':waiting?txt('Сейчас ходит '+meta.roles[j]):''}</div>
 ${ready?'':buttons}
 ${v.hints.map((t,k)=>'<div class="pk-tip">'+txt((k+1)+' · '+t)+'</div>').join('')}
 ${!v.done&&v.vote.some(Boolean)?txt(v.vote[i]?'Ждём второго голоса.':'Друг предлагает начать заново.'):''}
 ${v.done?'':'<footer>'+bar+'</footer>'}</article>`;
}
export function bindPuzzles(root,send){
 const fn=e=>{
  const target=e.target.closest('button[data-do]');
  if(!target||target.disabled||!root.contains(target))return;
  send(Number(target.closest('[data-seat]').dataset.seat),target.dataset.do);
 };
 root.addEventListener('click',fn);
 return ()=>root.removeEventListener('click',fn);
}
