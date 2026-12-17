'use strict';
// Only the host owns the decks. Both the UI and the referee use the same list of legal moves.
const CardWorlds = (() => {
  const games = {
    thrones: ['Троны вечности','Битва за три рубежа','world','♜','#ffc477'],
    masque: ['Багровый маскарад','Интриги двух домов','hall','♛','#fa869b'],
    astral: ['Астральное господство','Семь планет','space','✦','#76e4ff']
  };
  const rules = {
    thrones: [
      'Снесите крепость соперника. Золотое число на бойце означает атаку, красное — здоровье. У каждого 25 здоровья. Нажмите на карту, затем выберите рубеж. Слева стоит авангард, справа поддержка. Внизу ряда есть место для строения или тайной ловушки.',
      'Чередуйте действия. После паса вы ждёте конца раунда. Когда оба спасуют, армии одновременно бьют авангард. Если врагов нет, весь удар идёт в крепость. Лишний урон не переходит дальше.',
      'Север даёт +1 здоровья новым бойцам. Центр даёт +1 к удару пары. Лес удешевляет магию на 1. За общую расу или стихию пара получает ещё +1 к удару.',
      'Один раз за раунд можно передвинуть бойца на соседний рубеж за 1 ману. Способность героя стоит 2. Запас до 2 маны переносится. Каждый раунд приходят две карты, максимум 9 в руке. Пустая колода наносит растущий урон.',
      'Погода меняется по кругу. Ясно → дождь (+1 здоровья стихии воды) → ветер (+1 к удару воздуха). Первый игрок меняется каждый раунд.'
    ],
    masque: [
      'За 12 раундов соберите больше влияния. Ваши числа голубые, чужие — розовые. Тайно запланируйте до трёх карт стоимостью до 5 печатей в сумме. Выберите карту и адресата, затем запечатайте план. До этого решения можно отменить.',
      'Оба плана открываются вместе. Сначала защита, затем блокировки и влияние. Любимая карта персонажа и событие раунда дают по +1 к влиянию за каждую прошедшую карту.',
      'В конце игры каждый сторонник даёт лидеру у него 4 очка. За каждые 4 влияния суммарно получите ещё 1 очко. Тайная цель даёт по 2 за лидерство у двух указанных персон. При равенстве у персоны никто не получает её бонус.',
      'Каждый раунд рука пополняется до 7 карт. Если колода закончится, придёт новая. Ваши планы и цели скрыты до раскрытия.'
    ],
    astral: [
      'Зажгите четыре планеты или лидируйте после 18 раундов. У каждого свой ряд на каждой планете. Ваш прогресс показан голубым, чужой розовым. Точная сумма закрепляет планету навсегда.',
      'За ход доступны 2 действия. Выберите карту и планету. На каждой до 4 карт одного игрока. Пара одинаковых стихий создаёт созвездие и даёт карту. Совпадение с планетой даёт заряд.',
      'Нажмите на планету, чтобы за действие перенести последнюю карту на соседнюю или изменить её на 1 за заряд. Центр связан со всеми, кольцо — с двумя соседями. Перебор можно исправить.',
      'Эффекты планет срабатывают при захвате. В начале хода приходят 2 карты до лимита 9. При равном числе планет после 18 раундов побеждает тот, у кого меньше суммарное отклонение от оставшихся целей.'
    ]
  };
  const lanes=['Перевал','Равнина','Лес'], weather=['Ясно','Дождь','Ветер'];
  const nobles=['Герцог','Банкир','Судья','Учёный','Архивист'];
  const festivals=['Коронация','Приём в банке','Слушание','Затмение','День летописей'];
  const planets=['Вулкан','Марис','Аурея','Нокс','Флора','Иней','Рубин'];
  const gifts=['+2 заряда','+2 карты','+1 действие','Сброс последней карты соперника','+1 карта и заряд','+2 заряда','+2 карты'];
  const heroes=[
    ['Алдрен','Солнечный легион','Приказ короля','Передний боец получает +2 здоровья.'],
    ['Эйлара','Лунная стража','Зов прилива','Наносит 1 урон переднему врагу и даёт карту.']
  ];
  const army=[
    ['Наследник',4,3,5,'Человек Свет','Даёт карту при выходе.'],
    ['Рыцарь зари',2,2,3,'Человек Огонь','Получает +1 к атаке на равнине.'],
    ['Жрица солнца',3,1,4,'Человек Свет','При выходе лечит крепость на 3.'],
    ['Львиный щит',3,2,5,'Человек Земля','Получает +2 здоровья в авангарде при выходе.'],
    ['Лунная дева',4,3,4,'Эльф Вода','При выходе даёт союзнику на рубеже +2 здоровья.'],
    ['Ловчая',2,2,2,'Эльф Воздух','В поддержке наносит +1 урона.'],
    ['Наяда',3,2,3,'Эльф Вода','При выходе наносит 2 урона переднему врагу.'],
    ['Филин',1,1,2,'Древний Воздух','После перехода на другой рубеж получает +1 к атаке.'],
    ['Кузнец',3,2,4,'Гном Огонь','При выходе рядом со строением получает +2 к атаке.'],
    ['Гранит',5,3,8,'Гном Земля','В горах появляется с дополнительными 2 здоровья.'],
    ['Вожак',4,3,4,'Орк Огонь','При выходе усиливает атаку союзника здесь на 2.'],
    ['Рубака',2,3,1,'Орк Земля','В авангарде на входе получает +1 здоровья.'],
    ['Теневед',4,2,4,'Нежить Тьма','Призывает призрака 1/2 в свободную позицию.'],
    ['Дозорный',2,2,2,'Нежить Вода','При гибели возвращает 2 здоровья крепости.'],
    ['Старый вяз',4,2,6,'Древний Земля','В лесу получает +2 к атаке.'],
    ['Змей небес',6,5,6,'Древний Воздух','При выходе наносит 1 урон каждому врагу на рубеже.']
  ].map(([name,cost,a,h,kind,desc],id)=>({name,cost,a,h,kind,desc,id,art:id}));
  [
    ['Огненный шар',3,'Наносит 4 урона переднему врагу.'],
    ['Гроза',3,'Каждый враг на рубеже получает 2 урона.'],
    ['Метель',2,'Снижает удар вражеской армии здесь на 4 в этом раунде.'],
    ['Живые листья',2,'Даёт каждому союзнику здесь +2 здоровья.'],
    ['Щит рассвета',2,'Артефакт. Авангард получает +4 здоровья.'],
    ['Пламенный меч',2,'Артефакт. Даёт авангарду +2 к атаке.'],
    ['Бездна',3,'Уничтожает чужое строение или ловушку.'],
    ['Крылья',1,'Меняет местами ваших бойцов на линии и даёт карту.'],
    ['Башня',3,'Добавляет 1 к удару, даже без бойцов.'],
    ['Источник',3,'После битвы восстанавливает 1 здоровье крепости.'],
    ['Горн',3,'Добавляет 2 к удару пары.'],
    ['Склеп',3,'После боя вызывает призрака 1/2 на пустой рубеж.'],
    ['Капкан',2,'Перед боем наносит 4 урона переднему врагу и исчезает.'],
    ['Шипы',2,'Перед боем наносит 3 урона обоим врагам, если их двое. Затем исчезает.'],
    ['Феникс',4,'Наносит 3 урона авангарду врага и лечит крепость на 3.'],
    ['Пески времени',1,'Возьмите две карты.'],
    ['Клятва',2,'Каждый ваш боец света здесь получает +2 к атаке.'],
    ['Прилив',2,'Даёт каждому бойцу воды здесь +3 здоровья.'],
    ['Засада',2,'Стрелок в поддержке получает +3 к атаке.'],
    ['Пепельный след',2,'Передний враг теряет 2 атаки, минимум до 1.']
  ].forEach(([name,cost,desc],i)=>army.push({name,cost,desc,id:16+i,art:16+i,kind:i>=12&&i<14?'Ловушка':i>=8&&i<12?'Строение':'Магия'}));
  const intrigue=[
    ['Аудиенция',2,3,'Даёт 3 влияния.'],
    ['Дар',3,5,'Даёт 5 влияния.'],
    ['Улики',1,1,'Даёт 1 влияние, ещё 2 при встрече с интригой.'],
    ['Слежка',1,1,'Даёт 1 влияние и открывает одну карту новой руки соперника.'],
    ['Летопись',2,2,'Даёт 2 влияния, ещё 2 при отставании у цели.'],
    ['Заговор',2,1,'Даёт 1 влияние. Блокирует карту с наибольшим базовым влиянием, кроме заговора и защиты.'],
    ['Маска',1,0,'Даёт 4 влияния, если соперник обошёл эту персону.'],
    ['Оберег',1,1,'Защищает от всех заговоров здесь и даёт 1 влияние.'],
    ['Роза',1,1,'Даёт 1 влияние. Ещё 2, если это ваша единственная карта здесь.'],
    ['Весы',2,2,'Даёт 2 влияния и ещё 3 при равенстве влияния до хода.'],
    ['Связи',2,2,'Даёт 2 влияния, ещё 3 за план с тремя разными адресатами.'],
    ['Договор',2,2,'Даёт 2 влияния, ещё 3 за вашу защиту здесь.'],
    ['Вестник',1,1,'Даёт 1 влияние и ещё 2 за каждую вторую и третью карту соперника здесь.'],
    ['Свечи',2,2,'Даёт 2 влияния и ещё 3 у героя события.'],
    ['Срыв маски',2,2,'Даёт 2 влияния, ещё 4 против маски здесь.'],
    ['Зеркало',2,1,'Даёт 1 влияние и копирует базовое влияние самой сильной чужой карты здесь.'],
    ['Серенада',3,3,'Даёт 3 влияния, ещё 4, если у вас осталась хотя бы одна печать.'],
    ['Секрет',1,1,'Даёт 1 влияние и ещё 2 за вашу вторую карту здесь.'],
    ['Тень',2,2,'Даёт 2 влияния и ещё 3, если соперник потратил все печати.'],
    ['Триумф',3,4,'Даёт 4 влияния, ещё 3 при отставании на 3 и более у этой персоны.']
  ].map(([name,cost,value,desc],id)=>({name,cost,value,desc,id,art:id<8?8+id:12+id,kind:id<5?nobles[id]:'Интрига'}));
  const beasts=['Феникс','Волк','Лев','Змей','Олень','Кит','Дракон','Сова'];
  const elements=['Огонь','Вода','Свет','Эфир','Жизнь','Лёд','Кровь','Луна'];
  const sky=Array.from({length:32},(_,id)=>{
    const e=id%8, value=2+(e*3+Math.floor(id/8)*2)%8;
    return {id,art:8+e,name:beasts[e],kind:elements[e],value,desc:'Добавит '+value+' энергии. '+(e===7?'Луна даёт заряд в центре.':'На планете «'+planets[e]+'» даёт заряд.')};
  });
  const cards={thrones:army,masque:intrigue,astral:sky};
  function shuffle(a){
    for(let i=a.length-1;i>0;i--){
      const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const pair=fn=>[fn(0),fn(1)], range=n=>Array.from({length:n},(_,i)=>i);
  function deck(id,hero){
    if(id==='thrones'){
      const core=hero?[4,5,6,7,12,13,14,17,18,19,23,25,27,29,33]:[0,1,2,3,8,9,10,11,16,20,21,24,26,28,32];
      return shuffle([...core,...core.slice(0,8),15,22,30,31,34,35,hero?1:5]);
    }
    return shuffle(id==='masque'?[...range(20),...range(20),5,7,3,6]:range(32));
  }
  function draw(s,p,n){
    while(n--){
      if(!p.deck.length){
        if(s.id==='thrones'){p.hp-=++p.fatigue;continue;}
        p.deck=deck(s.id);
      }
      if(p.hand.length<(s.id==='masque'?7:9)) p.hand.push(p.deck.pop());
    }
  }
  function init(id,match=1){
    const s={id,match,round:1,turn:(match-1)%2,phase:'draft',log:[],winner:null,focus:shuffle(range(5)),targets:[18,21,23,26,19,22,20]};
    s.p=pair(i=>({seq:0,ready:false,again:false,hero:i,hand:[],deck:[],mana:3,hp:25,fatigue:0,
      lanes:range(3).map(()=>({units:[],site:null,frost:0})),plan:[],goal:shuffle(range(5)).slice(0,2),
      influence:Array(5).fill(0),charge:2,orbits:range(7).map(()=>[]),owned:[],actions:2}));
    if(id!=='thrones')s.p.forEach(p=>prepare(s,p,0));
    return s;
  }
  function prepare(s,p,h){
    p.hero=h;p.chosen=true;p.deck=deck(s.id,h);draw(s,p,s.id==='masque'?7:5);
  }
  function view(s,i){
    const v=JSON.parse(JSON.stringify(s)),other=v.p[1-i];
    v.p.forEach(p=>p.deck=p.deck.length);
    other.hand=other.hand.length+other.plan.length;
    if(s.id==='masque')delete other.mana;
    other.plan=[];delete other.hint;
    if(s.winner===null)delete other.goal;
    other.lanes.forEach(l=>{if([28,29].includes(l.site))l.site=-1;});
    return v;
  }
  function log(s,i,msg){s.log.unshift({r:s.round,i,msg});s.log.length=Math.min(50,s.log.length);}
  function finish(s,a,b){s.winner=a===b?2:a>b?0:1;}
  const cost=(c,j)=>Math.max(0,c.cost-(c.kind==='Магия'&&j===2?1:0));
  const linked=(j,k)=>j!==k&&(j===3||k===3||[[0,1],[1,4],[4,6],[6,5],[5,2],[2,0]].some(x=>x.includes(j)&&x.includes(k)));
  const sum=a=>a.reduce((n,c)=>n+c.value,0);
  function moves(s,i){
    const p=s.p[i],q=s.p[1-i],m=[];
    if(s.winner!==null)return p.again?[]:['again'];
    if(s.phase==='draft'){
      if(p.ready)return [];
      if(!p.chosen)return ['hero:0','hero:1'];
      return ['ready',...(!p.swapped?p.hand.map((_,k)=>'swap:'+k):[])];
    }
    if(s.id==='masque'){
      if(p.ready)return [];
      if(p.plan.length)m.push('seal','undo');
      if(p.plan.length<3)p.hand.forEach((id,k)=>{
        if(intrigue[id].cost<=p.mana)for(let j=0;j<5;j++)m.push('play:'+k+':'+j);
      });
      return m;
    }
    if(s.turn!==i)return [];
    m.push('pass');
    if(s.id==='astral'){
      p.orbits.forEach((o,j)=>{
        if(p.owned.includes(j)||q.owned.includes(j))return;
        if(o.length&&p.charge){
          if(o.at(-1).value>1)m.push('minus:'+j);
          if(o.at(-1).value<12)m.push('plus:'+j);
        }
        if(o.length<4){
          p.hand.forEach((_,k)=>m.push('play:'+k+':'+j));
          p.orbits.forEach((a,k)=>{if(a.length&&linked(j,k)&&!p.owned.includes(k)&&!q.owned.includes(k))m.push('fly:'+k+':'+j);});
        }
      });
      return m;
    }
    p.lanes.forEach((l,j)=>{
      const n=l.units.length,e=q.lanes[j],enemy=e.units.length;
      if(!p.power&&p.mana>=2&&(p.hero?enemy:n))m.push('power:'+j);
      if(!p.moved&&p.mana&&n)l.units.forEach((u,b)=>p.lanes.forEach((r,k)=>{
        if(Math.abs(j-k)===1&&r.units.length<2)m.push('move:'+j+':'+b+':'+k);
      }));
      p.hand.forEach((id,k)=>{
        if(cost(army[id],j)>p.mana)return;
        const ok=id<16?n<2:id>=24&&id<=29?l.site===null:
          ({16:enemy,17:enemy,18:enemy,19:n,20:n,21:n,22:e.site!==null,23:n===2,30:enemy,31:p.hand.length<9,
            32:l.units.some(u=>army[u.id].kind.includes('Свет')),33:l.units.some(u=>army[u.id].kind.includes('Вода')),34:n===2,35:enemy})[id];
        if(ok)m.push('play:'+k+':'+j);
      });
    });
    return m;
  }

  const heal=(p,n)=>p.hp=Math.min(25,p.hp+n);
  function clean(p,l){
    l.units=l.units.filter(u=>{
      if(u.h<=0&&u.id===13)heal(p,2);
      return u.h>0;
    });
  }
  const ghost=()=>({id:13,a:1,h:2});
  function deploy(s,p,q,id,j){
    const l=p.lanes[j],e=q.lanes[j],u=l.units[0],v=e.units[0],c=army[id];
    p.mana-=cost(c,j);
    if(id<16){
      const b={id,a:c.a,h:c.h+(j===0)+(s.round%3===2&&c.kind.includes('Вода')?1:0)};
      l.units.push(b);
      if(id===0)draw(s,p,1);
      if(id===1&&j===1)b.a++;
      if(id===2)heal(p,3);
      if(id===3&&!u)b.h+=2;
      if(id===4&&u)u.h+=2;
      if(id===6&&v)v.h-=2;
      if(id===8&&l.site>=24&&l.site<=27)b.a+=2;
      if(id===9&&j===0)b.h+=2;
      if(id===10&&u)u.a+=2;
      if(id===11&&!u)b.h++;
      if(id===12&&!u)l.units.push(ghost());
      if(id===14&&j===2)b.a+=2;
      if(id===15)e.units.forEach(x=>x.h--);
    }else if(id>=24&&id<=29)l.site=id;
    else switch(id){
      case 16:v.h-=4;break;
      case 17:e.units.forEach(x=>x.h-=2);break;
      case 18:e.frost+=4;break;
      case 19:l.units.forEach(x=>x.h+=2);break;
      case 20:u.h+=4;break;
      case 21:u.a+=2;break;
      case 22:e.site=null;break;
      case 23:l.units.reverse();draw(s,p,1);break;
      case 30:v.h-=3;heal(p,3);break;
      case 31:draw(s,p,2);break;
      case 32:case 33:l.units.forEach(x=>{
        if(army[x.id].kind.includes(id===32?'Свет':'Вода'))id===32?x.a+=2:x.h+=3;
      });break;
      case 34:l.units[1].a+=3;break;
      case 35:v.a=Math.max(1,v.a-2);break;
    }
    clean(q,e);
  }
  function attack(l,j,r){
    const [a,b]=l.units;
    const synergy=b&&army[a.id].kind.split(' ').some(k=>army[b.id].kind.includes(k));
    return Math.max(0,l.units.reduce((n,u)=>n+u.a+(r%3===0&&army[u.id].kind.includes('Воздух')?1:0),0)
      +(l.site===24?1:0)+(b?(j===1?1:0)+(synergy?1:0)+(b.id===5?1:0)+(l.site===26?2:0):0)-l.frost);
  }
  function battle(s){
    for(let j=0;j<3;j++){
      const line=s.p.map(p=>p.lanes[j]);
      line.forEach((l,i)=>{
        const targets=line[1-i].units;
        if(l.site===28&&targets.length)targets[0].h-=4;
        else if(l.site===29&&targets.length===2)targets.forEach(u=>u.h-=3);
        else return;
        log(s,i,army[l.site].name+' · '+lanes[j]);l.site=null;
      });
      line.forEach((l,i)=>clean(s.p[i],l));
      const hits=line.map(l=>attack(l,j,s.round));
      line.forEach((l,i)=>{
        const p=s.p[i],hit=hits[1-i];
        if(l.units.length)l.units[0].h-=hit;
        else if(hit){p.hp-=hit;log(s,1-i,lanes[j]+' · удар по крепости −'+hit);}
        clean(p,l);l.frost=0;
        if(l.site===25)heal(p,1);
        if(l.site===27&&!l.units.length)l.units.push(ghost());
      });
    }
    if(s.p.every(p=>p.hp>0)){
      s.round++;s.turn=(s.match+s.round)%2;
      s.p.forEach(p=>{
        p.mana=Math.min(9,s.round+2)+Math.min(2,p.mana);
        p.power=p.moved=p.passed=false;draw(s,p,2);
      });
    }
    if(s.p.some(p=>p.hp<=0))finish(s,...s.p.map(p=>Math.max(0,p.hp)));
  }
  function score(p,q,goal=false){
    return Math.floor(p.influence.reduce((a,b)=>a+b)/4)+p.influence.reduce((a,b,j)=>a+(b>q.influence[j]?4+(goal&&p.goal.includes(j)?2:0):0),0);
  }
  function bonus(k,s,i,j,ids,opp){
    const p=s.p[i],q=s.p[1-i],gap=q.influence[j]-p.influence[j];
    switch(k){
      case 8:return ids.length===1?2:0;
      case 9:return gap===0?3:0;
      case 10:return new Set(p.plan.map(c=>c.j)).size===3?3:0;
      case 11:return ids.includes(7)?3:0;
      case 12:return Math.max(0,opp.length-1)*2;
      case 13:return s.focus[0]===j?3:0;
      case 14:return opp.includes(6)?4:0;
      case 15:return Math.max(0,...opp.map(x=>intrigue[x].value));
      case 16:return p.mana?4:0;
      case 17:return ids.length>=2?2:0;
      case 18:return q.mana===0?3:0;
      case 19:return gap>=3?3:0;
      default:return 0;
    }
  }
  function reveal(s){
    const spy=[false,false];
    nobles.forEach((name,j)=>{
      const orders=s.p.map(p=>p.plan.filter(c=>c.j===j).map(c=>c.id));
      const points=orders.map((ids,i)=>{
        const opp=orders[1-i],actions=ids.slice();
        if(!ids.includes(7))for(const id of opp)if(id===5){
          const best=actions.filter(k=>k!==5&&k!==7).sort((a,b)=>intrigue[b].value-intrigue[a].value)[0];
          if(best!==undefined)actions.splice(actions.indexOf(best),1);
        }
        return actions.reduce((n,k)=>{
          if(k===3)spy[i]=true;
          return n+intrigue[k].value+(j===k?1:0)+(s.focus[0]===j?1:0)+
            (k===6&&!opp.length?4:0)+(k===2&&opp.some(x=>x>=5)?2:0)+
            (k===4&&s.p[i].influence[j]<s.p[1-i].influence[j]?2:0)+
            bonus(k,s,i,j,ids,opp);
        },0);
      });
      orders.forEach((ids,i)=>{
        s.p[i].influence[j]+=points[i];
        if(ids.length)log(s,i,name+' +'+points[i]+' · '+ids.map(k=>intrigue[k].name).join(', '));
      });
    });
    if(s.round===12)return finish(s,...pair(i=>score(s.p[i],s.p[1-i],true)));
    s.round++;s.focus.push(s.focus.shift());
    s.p.forEach(p=>{p.ready=false;p.plan=[];p.mana=5;draw(s,p,7-p.hand.length);});
    s.p.forEach((p,i)=>p.hint=spy[i]?s.p[1-i].hand[0]:null);
  }
  function orbit(s,i,t,k,j){
    const p=s.p[i],q=s.p[1-i];
    p.actions--;
    if(t==='pass'){p.actions=0;log(s,i,'Конец хода');}
    else{
      if(t==='plus'||t==='minus'){
        j=k;p.charge--;p.orbits[j].at(-1).value+=t==='plus'?1:-1;
      }else{
        const c=t==='fly'?p.orbits[k].pop():{...sky[p.hand.splice(k,1)[0]]};
        if(t==='play'){
          if(c.id%8===j||(c.id%8===7&&j===3))p.charge++;
          if(p.orbits[j].some(v=>v.kind===c.kind))draw(s,p,1);
        }
        p.orbits[j].push(c);
      }
      const total=sum(p.orbits[j]);
      log(s,i,planets[j]+' · '+total+' / '+s.targets[j]);
      if(total===s.targets[j]){
        p.owned.push(j);log(s,i,'Резонанс · '+planets[j]);
        if(j===0||j===5)p.charge+=2;
        if(j===1||j===6)draw(s,p,2);
        if(j===2)p.actions++;
        if(j===3)q.hand.pop();
        if(j===4){draw(s,p,1);p.charge++;}
        if(p.owned.length===4){s.winner=i;return;}
      }
    }
    if(!p.actions){
      if(i!==((s.match-1)%2))s.round++;
      if(s.round>18){
        s.round=18;
        return finish(s,...s.p.map(x=>x.owned.length*1000-x.orbits.reduce((d,a,j)=>d+(s.p.some(y=>y.owned.includes(j))?0:Math.abs(s.targets[j]-sum(a))),0)));
      }
      s.turn=1-i;q.actions=2;draw(s,q,2);
    }
  }
  function act(s,i,move,seq,match){
    const p=s.p[i],q=s.p[1-i];
    if(s.match!==match||seq!==p.seq||!moves(s,i).includes(move))return false;
    p.seq++;
    const [t,...args]=move.split(':'),[k,j,b]=args.map(Number);
    if(t==='again'){
      p.again=true;
      if(q.again)Object.assign(s,init(s.id,s.match+1));
    }else if(t==='hero')prepare(s,p,k);
    else if(t==='swap'){
      const old=p.hand.splice(k,1)[0];draw(s,p,1);p.deck.unshift(old);p.swapped=true;
    }else if(t==='ready'){
      p.ready=true;
      if(q.ready){
        s.phase='game';s.p.forEach(x=>{x.ready=false;if(s.id==='masque')x.mana=5;});
      }
    }else if(s.id==='masque'){
      if(t==='undo'){
        const a=p.plan.pop();p.hand.splice(a.k,0,a.id);p.mana+=intrigue[a.id].cost;
      }else if(t==='seal'){p.ready=true;if(q.ready)reveal(s);}
      else{
        const id=p.hand.splice(k,1)[0];p.mana-=intrigue[id].cost;p.plan.push({id,k,j});
      }
    }else if(s.id==='astral')orbit(s,i,t,k,j);
    else{
      if(t==='pass'){p.passed=true;log(s,i,'Пас');}
      if(t==='play'){
        const id=p.hand.splice(k,1)[0];
        deploy(s,p,q,id,j);log(s,i,([28,29].includes(id)?'Ловушка':army[id].name)+' · '+lanes[j]);
      }
      if(t==='power'){
        p.power=true;p.mana-=2;
        if(p.hero){q.lanes[k].units[0].h--;clean(q,q.lanes[k]);draw(s,p,1);}
        else p.lanes[k].units[0].h+=2;
        log(s,i,heroes[p.hero][2]+' · '+lanes[k]);
      }
      if(t==='move'){
        p.moved=true;p.mana--;
        const u=p.lanes[k].units.splice(j,1)[0];
        if(u.id===7)u.a++;
        p.lanes[b].units.push(u);log(s,i,'Переход · '+lanes[b]);
      }
      if(p.hp<=0)finish(s,...s.p.map(x=>Math.max(0,x.hp)));
      else if(p.passed&&q.passed)battle(s);
      else if(!q.passed)s.turn=1-i;
    }
    return true;
  }
  return {games,rules,cards,heroes,lanes,weather,nobles,festivals,planets,gifts,init,view,moves,act,attack,score,sum,cost};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CardWorlds;
