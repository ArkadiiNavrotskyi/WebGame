'use strict';
const Tales=(()=>{
 const people=['Рен','Король','Мира','Капитан Иса','Летописец','Тео','Селия','Кузнец','Лея'];
 const places=['Замок','Роща','Архив','Мельница','Мастерская','Маяк','Город за облаками','Площадь','Ледяная пещера'];
 // location, actor (-1 allows either), action, requirements, result, dialogue
 const books=[
 ['Честное имя','Верните корону и убедите короля в честности Рена.',[0,4],[
 [2,1,'Изучить летопись',[],'тайник','Под старым дубом спит корона.'],
 [3,-1,'Обыскать колесо',[],'ключ','В спицах блеснул маленький ключ.'],
 [1,0,'Отпереть сундук',['ключ','тайник'],'корона','Внутри венец и записка с королевской печатью.'],
 [7,-1,'Найти свидетеля',['корона'],'доверие','Цветочница узнала венец. Она пойдёт с нами.'],
 [0,0,'Вернуть венец',['корона','доверие'],'мир','Король снимает обвинение. Рен становится хранителем рощи.']]],
 ['Портрет под снегом','Помогите Мире увидеть второй слой портрета.',[2,6],[
 [8,1,'Собрать иней',[],'иней','В этих кристаллах сохранился зимний свет.'],
 [7,-1,'Найти полотно',[],'портрет','Никакой подписи. Только белая полоса на раме.'],
 [4,0,'Смешать краску',['иней'],'лазурь','Краска меняет цвет при свете луны.'],
 [5,-1,'Проявить рисунок',['портрет','лазурь'],'силуэт','За плечом королевы проступила вторая фигура.'],
 [2,0,'Сверить подпись',['силуэт'],'имя','Селия! Теперь я знаю, кто учил меня рисовать во сне.']]],
 ['Час без стрелок','Запустите часы на площади до возвращения каравана.',[5,7],[
 [3,-1,'Разобрать привод',[],'шестерня','Вода остановилась, но колесо ещё цело.'],
 [2,0,'Снять мерки',[],'чертёж','Стрелок не было. Время показывали колокола.'],
 [4,1,'Выковать язык',['шестерня','чертёж'],'колокол','Я добавил немного серебра. Теперь звук долетит до перевала.'],
 [0,-1,'Настроить бой',['колокол'],'строй','Из замка ответили три колокола.'],
 [7,0,'Запустить часы',['строй','чертёж'],'полдень','На последнем ударе из тумана вышел караван.']]],
 ['Песня двух берегов','Примирите музыкантку и капитана. Подайте сигнал пропавшему кораблю.',[8,3],[
 [1,0,'Слушать дрозда',[],'мелодия','Ровно эту песню пел мой брат.'],
 [8,1,'Проверить эхо',[],'ритм','Три коротких ответа. На другом берегу кто-то есть!'],
 [3,-1,'Сыграть вместе',['ритм','мелодия'],'дуэт','Мы спорили о темпе, а нужно было слушать воду.'],
 [4,1,'Собрать рупор',['ритм'],'рупор','С ним нас услышат даже в тумане.'],
 [5,0,'Позвать корабль',['дуэт','рупор'],'парус','На рассвете у пирса появился белый парус. Брат вернулся.']]],
 ['Край карты','Найдите путь в город, который исчез с каждой карты.',[3,4],[
 [2,1,'Изучить пробел',[],'координаты','Город стёрт, но расстояния остались.'],
 [7,-1,'Выменять компас',[],'компас','Стрелка смотрит вверх.'],
 [5,0,'Взять пеленг',['координаты','компас'],'маршрут','Прямо сквозь облака, мимо ледяного уступа.'],
 [8,-1,'Открыть перевал',['маршрут'],'тропа','Следы в снегу уходят в небо.'],
 [6,1,'Нанести город',['тропа','координаты'],'атлас','Чернила высохли. На всех картах мира проступили улицы.']]]
 ];
 function replay(n,frames){
   const [,,cast,rules]=books[n],bags=[[],[]],where=[null,null],used=[],lines=[];
   for(const [place,who,action] of frames){
     const bag=bags[who],rule=rules[action];
     let error='';
     if(action===-1){
       if(where[1-who]!==place)error='Второй герой сейчас в другом месте.';
       else if(!bags[1-who].some(x=>!bag.includes(x)))error='У другого героя пока нет ничего нового.';
       else{bag.push(...bags[1-who].filter(x=>!bag.includes(x)));lines.push('Встреча. Герои поделились находками и знаниями.');}
     }else if(!rule||rule[0]!==place)error='В этом месте не получится выполнить действие.';
     else if(used.includes(action))error='Это событие уже произошло.';
     else if(rule[1]>=0&&rule[1]!==who)error='Попробуйте другого героя.';
     else if(rule[3].some(x=>!bag.includes(x)))error='Не хватает: '+rule[3].filter(x=>!bag.includes(x)).join(', ');
     else{bag.push(rule[4]);used.push(action);lines.push(rule[5]);}
     if(error)return {error};
     where[who]=place;
   }
   return {bags,where,lines,used,won:used.includes(4)};
 }
 const art=(type,n)=>`<i class="${type}" style="background-position:${n%3*50}% ${Math.floor(n/3)*50}%"></i>`;
 const END=['crown','portrait','bell','song','sky'],pic=(n,c='')=>'<img class="tale-pic '+c+'" src="adventures/tales/assets/'+n+'.jpg" alt="" loading="lazy">';
 const button=(cmd,txt,on=false)=>`<button data-tale="${cmd}" class="${on?'chosen':''}">${txt}</button>`;
 function create(ctx){
   const host=ctx.isHost,role=ctx.role==='world'?0:1,key='tales1';
   const root=h('<div class="tales"></div>');ctx.ui.appendChild(root);
   const initial=n=>({n,f:[],place:null,who:null,action:null,ready:[false,false],seq:[0,0],note:''});
   let s=host?Store.get(key,null)||initial(0):null;
   function render(){
     const [title,goal,cast,rules]=books[s.n],r=replay(s.n,s.f),last=s.f.at(-1);
     const pl=s.place??last?.[0]??rules[4][0],who=s.who??last?.[1]??0;
     const opts=role===0?[...new Set(rules.map(x=>x[0]))].sort().map(j=>button('p'+j,art('location',j)+places[j],s.place===j)).join(''):
       cast.map((a,j)=>button('w'+j,art('person',a)+people[a],s.who===j)).join('')+
       '<div class="verbs">'+rules.map((v,j)=>r.used.includes(j)?'':button('a'+j,v[2],s.action===j)).join('')+button('a-1','Встреча',s.action===-1)+'</div>';
     root.innerHTML=`<div class="folio"><header>ПЕРЕПЛЁТ СУДЕБ　·　${s.n+1} / 5</header>
       ${s.f.length?'':pic(s.n%2?'tree':'book','intro')}<h2>${title}</h2><div>${goal}</div>
       <div class="spread"><div><div class="scene">${art('location',pl)}${art('person',cast[who])}<strong>${places[pl]}</strong></div>
       <p>${r.lines.at(-1)||'Пока книга пуста. Обсудите, где начать поиски.'}</p>
       ${cast.map((x,j)=>`<div class="bag"><b>${people[x]}</b> · ${places[r.where[j]]||'в пути'}<br>${r.bags[j].join(' · ')||'Нет находок'}</div>`).join('')}</div>
       <div>${r.won?`${pic(END[s.n],'end')}<h2>Глава завершена</h2>${button('next',s.n===4?'Начать новую книгу':'Следующая глава')}`:`<h3>${role?'Выберите героя и действие':'Выберите место действия'}</h3>
       <div class="choices">${opts}</div>
       <p>${places[s.place]||'…'} · ${people[cast[s.who]]||'…'} · ${s.action===-1?'Встреча':rules[s.action]?.[2]||'…'}</p>
       <div class="note">${s.note|| (s.ready[1-role]?'Напарник готов':'Встреча позволяет выбранному герою перенять находки другого. Выберите место, где находится другой герой.')}</div>
       ${button('ok',s.ready[role]?'Жду · отменить':'Записать сцену',true)} ${button('hint','Подсказка')}`}</div></div>
       <details><summary>Страницы · ${s.f.length}　 /　Выбор главы</summary>
       ${s.f.map(([j,w,a],k)=>`<p>${k+1}. ${places[j]} · ${people[cast[w]]} · ${rules[a]?.[2]||'Встреча'} ${k?button('up'+k,'↑'):''}</p>`).join('')}
       ${s.f.length?button('undo','Убрать последнюю сцену'):''}
       <p>Новая глава заменит текущую запись.</p>${books.map((v,j)=>button('book'+j,v[0])).join('')}</details></div>`;
   }
   function sync(){
     Store.set(key,s);render();ctx.send({book:ctx.seed,state:s});
   }
   function act(i,d){
     if(d.rev!==s.seq[i]||d.chapter!==s.n||d.step!==s.f.length||typeof d.cmd!=='string')return sync();
     const cmd=d.cmd,r=replay(s.n,s.f),rules=books[s.n][3];
     const change=()=>{s.ready=[false,false];s.note='';};
     const reset=()=>{change();s.place=s.who=s.action=null;};
     if(!i&&/^p[0-8]$/.test(cmd)&&rules.some(x=>x[0]===+cmd[1])){change();s.place=+cmd[1];}
     else if(i&&/^w[01]$/.test(cmd)){change();s.who=+cmd[1];}
     else if(i&&/^a(-1|[0-4])$/.test(cmd)){change();s.action=+cmd.slice(1);}
     else if(cmd==='ok'&&!r.won){
       if([s.place,s.who,s.action].includes(null))s.note='Нужны место, герой и действие.';
       else{
         s.ready[i]=!s.ready[i];s.note='';
         if(s.ready.every(Boolean)){
           const next=[...s.f,[s.place,s.who,s.action]],result=replay(s.n,next);
           if(result.error){change();s.note=result.error;}
           else{s.f=next;reset();}
         }
       }
     }else if(cmd==='hint'){
       const a=rules.find((v,j)=>!r.used.includes(j));
       if(a)s.note=places[a[0]]+' · '+a[2]+(a[1]<0?'':' · '+people[books[s.n][2][a[1]]])+(a[3].length?' · нужны '+a[3].join(', '):'');
     }else if(cmd==='undo'){s.f.pop();reset();}
     else if(/^up\d+$/.test(cmd)){
       const j=+cmd.slice(2);if(!j||j>=s.f.length)return;
       const f=s.f.slice();[f[j-1],f[j]]=[f[j],f[j-1]];reset();
       if(replay(s.n,f).error)s.note='Перестановка нарушит историю.';else s.f=f;
     }else if(/^book[0-4]$/.test(cmd)||(cmd==='next'&&r.won)){
       s={...initial(cmd==='next'?(s.n+1)%5:+cmd[4]),seq:s.seq};
     }else return;
     s.seq[i]++;sync();
   }
   root.onclick=e=>{
     const cmd=e.target.closest('button')?.dataset.tale;if(!cmd||!s)return;
     const d={book:ctx.seed,cmd,rev:s.seq[role],chapter:s.n,step:s.f.length};
     SFX.play('pop');host?act(role,d):ctx.send(d);
   };
   if(host)sync();else ctx.send({book:ctx.seed,fetch:true});
   return {onMsg(d){
     if(d?.book!==ctx.seed)return;
     if(host)return d.fetch?sync():act(1-role,d);
     if(d.state&&(!s||d.state.seq.every((v,i)=>v>=s.seq[i]))){s=d.state;Store.set(key,s);render();}
   },resync(){if(host)sync();},destroy(){root.remove();}};
 }
 return {books,replay,create};
})();
if(typeof module!=='undefined')module.exports=Tales;
else GAMES.tales={id:'tales',title:'Переплёт судеб',icon:'✦',color:'#ffcf78',tagline:'Пять сказок на двоих',roles:[
 {name:'Архитектор',id:'world',icon:'♜',desc:'Выбирает место сцены',ctrl:{pc:'Нажать',touch:'Коснуться'}},
 {name:'Хранитель',id:'cast',icon:'✧',desc:'Выбирает героя и действие',ctrl:{pc:'Нажать',touch:'Коснуться'}}],
 rules:['Выберите части сцены и оба нажмите «Записать сцену».','Чтобы поделиться находками, отправьте получателя на встречу в место, где находится другой герой.'],create:Tales.create};

if(typeof window!=='undefined')(()=>{
 const chars=['☀','☽','✦','♢','♧','△','○','□','✚'];
 const coords=['А1','Б1','В1','А2','Б2','В2','А3','Б3','В3'];
 const swap=(a,k,v)=>a.map((x,j)=>j===k?v:x);
 function create(ctx,atlas){
   const host=ctx.isHost,side=ctx.role==='map'?0:1,key=atlas?'sky-grid':'protocol-grid';
   const root=h('<div class="navigator"></div>');ctx.ui.appendChild(root);
   const pick=()=>Array.from(crypto.getRandomValues(new Uint32Array(9)),(x,j)=>[x,j]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
   const fresh=(level,limit)=>({level,limit,time:limit,grid:pick(),order:pick().slice(0,3+level%4),hits:[],error:'',votes:[false,false],paused:false});
   let s=host?Store.get(key,null)||{level:-1}:null,revision=0;
   const CARDS=['fox','whale','crane','ship','crown','bear','dragon','swans'],MOD=['glyph','mirror','rings','sum'];
   const img=(n,c)=>'<img class="nav-pic '+c+'" src="adventures/'+(atlas?'atlas':'protocol')+'/assets/'+n+'.jpg" alt="">';
   const mirror=j=>j+2-2*(j%3);
   const tile=(v,cmd,active=false)=>`<button data-nav="${cmd}" class="${active?'lit':''}">${v}</button>`;
   const names=atlas?['Небесный атлас','Звёздная мозаика']:['Спектр','Зеркало','Сдвиг частоты','Сумма десять'];
   const kind=()=>s.level%names.length;
   function target(j){
     const n=s.order[j],k=kind();
     if(atlas)return k===0?s.grid.indexOf(n):n;
     if(k===1)return mirror(n);
     return s.grid.indexOf(k===2?(n+2)%9:k===3?8-n:n);
   }
   function send(){
     revision++;
     Store.set(key,s);render();
     const other=1-side,v={...s,count:s.order?.length};
     if(s.level>=0&&s.level<8){
       if(atlas&&kind()===1)v.order=s.order.map((x,i)=>i%2===other?null:x);
       else if(other===0)delete v.order;
       else delete v.grid;
     }
     ctx.send({nav:ctx.seed,v,revision});
   }
   function act(i,cmd){
     if(s.level===-1&&['relax','timer','mosaic'].includes(cmd))s=fresh(cmd==='mosaic'?1:0,cmd==='timer'?120:0);
     else if(cmd==='menu')s={level:-1};
     else if(s.level<0||s.level>=8)return;
     else if(cmd==='pause')s.paused=!s.paused;
     else if(s.paused)return;
     else if(cmd==='retry'&&s.limit&&!s.time)s=fresh(s.level,s.limit);
     else if(s.limit&&!s.time)return;
     else if(cmd==='lock'&&s.hits.length===s.order.length){
       s.votes[i]=true;
       if(s.votes.every(Boolean))s=fresh(s.level+1,s.limit);
     }else if(/^pad[0-8]$/.test(cmd)&&s.hits.length<s.order.length){
       const j=s.hits.length;
       if(i!==(atlas&&kind()===1?j%2:0))return;
       if(+cmd[3]===target(j)){s.hits.push(+cmd[3]);s.error='';}
       else{s.error='Узел '+(j+1)+' не совпал. '+(atlas?'Проверьте строку и столбец.':['Сверьте форму символа.','Отразите столбец, сохранив строку.','После девятки снова идёт единица.','В сумме должно получиться 10.'][kind()]);s.time=Math.max(0,s.time-5);}
     }else return;
     send();
   }
   function screen(){
     if(s.level===-1)return `<p>${atlas?'Один видит карту, другой знает путь. В мозаике по очереди передавайте друг другу координаты.':'Оператор видит панель, аналитик — инструкцию. Обсуждайте каждый сигнал вслух.'}</p>
     ${tile(atlas?'Небесный атлас':'Без таймера','relax')}${atlas?tile('Звёздная мозаика','mosaic'):tile('120 секунд на модуль','timer')}`;
     if(s.level===8)return (atlas?'<div class="nav-cards">'+CARDS.map(n=>img(n,'card')).join('')+'</div>':img('core','wide'))+'<h2>'+(atlas?'Карта неба восстановлена':'Станция на связи')+'</h2>'+tile('Ещё раз','menu');
     if(s.paused)return tile('Продолжить','pause');
     if(s.limit&&!s.time)return tile('Повторить модуль','retry');
     const k=kind(),j=s.hits.length,mosaic=atlas&&k===1,turn=mosaic?j%2:0;
     const guide=atlas?(mosaic?'Назовите напарнику видимые координаты. Нажимает тот, у кого пропуск.':'Читайте символы слева направо. Напарник соединит их на карте.'):
     ['Передайте символы оператору по порядку.','Передайте координаты в отражении. А меняется с В, Б остаётся.','К каждому числу прибавьте 2. После 9 идёт 1.','Назовите дополнение каждого числа до 10.'][k];
     const buttons=(!mosaic&&side===1)?'':coords.map((c,n)=>tile(mosaic||(!atlas&&k===1)?c:(!atlas&&k>1?s.grid[n]+1:chars[s.grid[n]]),'pad'+n,s.hits.includes(n))).join('');
     const list=()=>s.order.map((x,z)=>`<b class="${z===j?'hot':''}">${(x===null||(mosaic&&z%2===side))?'?':mosaic||(!atlas&&k===1)?coords[x]:!atlas&&k>1?x+1:chars[x]}</b>`).join('');
     const solved=j===(s.order?.length??s.count);
     return `${atlas?(solved?img(CARDS[s.level%8],'wide'):''):img(MOD[k],'wide')}<h2>${names[k]} · ${s.level+1}/8</h2>${atlas&&solved?'<p>Созвездие восстановлено.</p>':''}<div>${s.limit?'<span class="seconds">'+s.time+'</span> с · ':''}Сигналы ${j} / ${s.hits.length===j&&s.order?s.order.length:s.count}</div>
     ${mosaic||side===1?'<p>'+guide+'</p><div class="codes">'+list()+'</div>':''}
     ${mosaic||side===0?'<div class="pads">'+buttons+'</div>':''}
     <p>${s.error}</p>${j===(s.order?.length??s.count)?tile(s.votes[side]?'Ждём напарника':'Подтвердить вместе','lock'):turn===side?'Ваш ход':'Ход напарника'}
     <div>${tile('Пауза','pause')}${tile('Режимы','menu')}</div>`;
   }
   function render(){
     root.innerHTML=`<div class="navbox"><small>${atlas?'ЗВЁЗДНЫЕ МАРШРУТЫ':'АВАРИЙНЫЙ ПРОТОКОЛ'}</small>${screen()}</div>`;
   }
   function action(cmd){SFX.play('pop');host?act(side,cmd):ctx.send({nav:ctx.seed,cmd,revision});}
   root.onclick=e=>{const b=e.target.closest('button');if(b)action(b.dataset.nav);};
   const clock=setInterval(()=>{
     if(host&&s.level>=0&&s.level<8&&s.time&&!s.paused&&s.hits.length<s.order.length){
       s.time--;if(!s.time)return send();
       const el=root.querySelector('.seconds');if(el)el.textContent=s.time;ctx.send({nav:ctx.seed,time:s.time,revision});
     }
   },1000);
   if(host)send();else ctx.send({nav:ctx.seed,fetch:true});
   return {onMsg(d){
     if(d?.nav!==ctx.seed)return;
     if(host){if(d.fetch||d.revision!==revision)send();else act(1-side,d.cmd);}
     else if(d.v&&d.revision>=revision){s=d.v;revision=d.revision;render();}
     else if(d.time&&revision===d.revision){const el=root.querySelector('.seconds');if(el)el.textContent=d.time;}
   },resync(){if(host)send();},destroy(){clearInterval(clock);root.remove();}};
 }
 for(const atlas of [false,true]){
   const id=atlas?'atlas':'bomb';
   GAMES[id]={id,title:atlas?'Небесный атлас':'Аварийный протокол',tagline:atlas?'Карта и мозаика':'Станция на орбите',icon:'✧',color:'#75e6fb',
    roles:['map','guide'].map((v,i)=>({id:v,name:i?'Аналитик':'Оператор',icon:i?'✧':'◇',desc:i?'Расшифруйте подсказки':'Активируйте узлы',ctrl:{pc:'Мышь',touch:'Касание'}})),
    rules:['Говорите друг другу, что видите. После каждого модуля оба подтверждают переход.','Восемь этапов. Прогресс хранится на устройстве ведущего.'],
    create:ctx=>create(ctx,atlas)};
 }
})();
