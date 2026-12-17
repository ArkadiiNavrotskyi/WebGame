import {range} from '../core.mjs';
// Five landings on each of two paths. x=0 start, x=4 door. Edges depend on the other player.
const rooms=[
 ['meadow','Сонная поляна','Пип и Бум проснулись по разные стороны ручья. У дерева пропал голос.','Переведите друг друга через ручей.','Удерживай плиту, пока друг не пересечёт мост.','Сначала Бум идёт на вторую площадку. Пип включает его мост с четвёртой.'],
 ['mill','Тыквенная мельница','Крылья крутятся назад. В каждом жёлобе застрял мешок муки.','Поставьте оба ящика на весы.','Первый толчок можно сделать без помощи. Второй требует опоры.','Бум оставляет ящик на третьей площадке. Пип может толкать с опорой на этот груз.'],
 ['jelly','Хор под землёй','Пещера отвечает мелодией только на два голоса.','Сыграйте фразу по очереди.','На вашей стене написаны ноты друга. Ошибка гасит последнюю пару.','Пип начинает. Читайте ноты друг друга слева направо.'],
 ['aquarium','Воздушная почта','В банке с пузырями застряли два ключа. Течение несёт их только поперёк.','Перешлите ключи к противоположным дверям.','Каждый может передать ключ с третьего уступа.','Получатель должен стоять на втором уступе. Ключ лежит на четвёртом.'],
 ['factory','Не тот пирог','Повар перепутал две страницы рецепта. Печь открывается, только когда начинки совпали.','Наполните общую форму четырьмя слоями.','Пип видит нечётные слои Бума, Бум видит чётные слои Пипа.','Сначала кладёт Бум. Сбросьте форму, если ошиблись.'],
 ['clouds','На выдохе','Облака любят лёгких и боятся громких. Два друга управляют ветром на чужой дорожке.','Проведите друг друга мимо трёх порывов.','Положение паруса меняет высоту чужих облаков.','Назовите цвет следующего облака. Друг должен выставить такое же перо.'],
 ['clock','Минута до полуночи','Большая стрелка цепляет маленькую, а маленькая ходит назад.','Настройте часы на время парада.','Ваш циферблат показывает цель другого. Делений всего шесть.','Пип добавляет 2 и 1, Бум добавляет 1 и вычитает 1. Нужны оба рычага.'],
 ['festival','Фестиваль потерянных звуков','На празднике пропал последний аккорд. Каждый помнит половину узора.','Соберите мозаику и спойте вместе.','Ваша половина узора показывает, какие пластины зажечь другу.','Огоньки идут слева направо. После настройки оба подтвердите аккорд у ворот.']
];
const melody=[0,2,1,0,2,1],fruit=[3,0,2,1],wind=[[1,2,0],[2,1,2]],mask=[5,6];
const tones=['bell','drum','trumpet'],food=['carrot','plum','cherry','berry'];
function ready(n,d,i){
 return [true,d.box.every(x=>x===3),d.song===6,d.got[i],d.cake.join()==fruit.join(),true,d.dial.join()==='5,1'&&d.pulled.every(Boolean),d.lamps.join()===mask.join()][n];
}
function gate(n,d,i,x){
 const j=1-i;
 if(n===0&&x===2)return d.x[j]===(i===0?1:3);
 if(n===1&&x===d.box[i]&&x<3)return false;
 if(n===5&&x>=1&&x<=3)return wind[i][x-1]===d.sail[j];
 if(x>=3&&n!==3&&n!==5)return ready(n,d,i);
 return x!==4||ready(n,d,i);
}
export default rooms.map(([room,title,story,goal,h1,h2],n)=>({
 id:'monster-'+room,title,story,goal,difficulty:[1,2,2,3,3,4,4,5][n],hints:[h1,h2],
 init:()=>({x:[0,0],box:[1,1],song:0,key:[false,false],got:[false,false],cake:[],sail:[0,0],dial:[0,0],pulled:[false,false],lamps:[0,0],sing:[false,false],notice:''}),
 view(d,i){
   const j=1-i,x=d.x[i],commands=[];
   if(x)commands.push('left');
   if(x<4&&gate(n,d,i,x+1))commands.push('right');
   let clue='';
   if(n===0)clue='Плита для друга на площадке '+(i?2:4);
   if(n===1&&x+1===d.box[i]&&x<2&&(!x||d.box[j]>=2))commands.push('push');
   if(n===2){
     clue=melody.filter((_,k)=>k%2===j).map(k=>tones[k]);
     if(x===2&&d.song<6&&d.song%2===i)commands.push(...tones);
   }
   if(n===3){
     if(x===3&&!d.key[i]&&!d.got[j])commands.push('take');
     if(x===2&&d.key[i]&&d.x[j]===1)commands.push('bubble');
   }
   if(n===4){
     clue=fruit.filter((_,k)=>k%2===i).map(k=>food[k]);
     if(x===2&&d.cake.length<4&&d.cake.length%2===j)commands.push(...food);
     if(d.cake.length&&!ready(n,d,i))commands.push('clear');
   }
   if(n===5){clue=wind[i];commands.push('sail');}
   if(n===6){clue='Цель напарника '+[5,1][j];if(x===2)commands.push('turn');}
   if(n===7){
     clue=range(3).map(k=>!!(mask[j]&(1<<k)));
     if(x===2)commands.push('pad0','pad1','pad2');
     if(x===4&&ready(n,d,i)&&!d.sing[i])commands.push('sing');
   }
   return {scene:room,clue,board:d,commands};
 },
 move(d,i,a){
   d.notice='';
   if(a==='left'||a==='right'){d.x[i]+=a==='left'?-1:1;d.sing[i]=false;}
   if(a==='push'){d.box[i]++;d.x[i]++;}
   if(tones.includes(a)){
     if(tones[melody[d.song]]===a)d.song++;
     else{d.song-=d.song%2;d.notice='Эхо сбилось. Повторите пару.';}
   }
   if(a==='take')d.key[i]=true;
   if(a==='bubble'){d.key[i]=false;d.got[1-i]=true;}
   if(food.includes(a)){d.cake.push(food.indexOf(a));if(d.cake.length===4&&!ready(n,d,i))d.notice='Слои перепутаны. Очистите форму.';}
   if(a==='clear')d.cake=[];
   if(a==='sail')d.sail[i]=(d.sail[i]+1)%3;
   if(a==='turn'){d.pulled[i]=true;d.dial=[(d.dial[0]+(i?1:2))%6,(d.dial[1]+(i?5:1))%6];}
   if(a.startsWith('pad')){d.lamps[i]^=1<<Number(a.at(-1));d.sing=[false,false];}
   if(a==='sing')d.sing[i]=true;
 },
 win:d=>d.x.every(x=>x===4)&&ready(n,d,0)&&ready(n,d,1)&&(n!==7||d.sing.every(Boolean))
}));
