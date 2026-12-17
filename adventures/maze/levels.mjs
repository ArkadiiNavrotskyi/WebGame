// Navigator rotates a beam, explorer moves in darkness. Floor switches can close as well as open gates.
const floor=[
 ['stone','Первый огонь',['S..#..E','##.#.##','...A...','.#####.','...a...'],'В камне вырезана сова. Она просыпается от света.'],
 ['library','Переплёт',['S.#..BE','..#b#.#','#.A...#','a.###..','..#....'],'На полке две книги. Читай их по возрастанию.'],
 ['garden','Корни',['S..A..#','.#.##b#','a#..#B#','###.#..','...##.E'],'Под корнями спрятаны две статуи. За водой ждёт вторая дверь.'],
 ['temple','Путь луны',['S.#..b.','..A.##.','a##.#B.','.#c.#C#','.#..#.E'],'Сначала сова, потом луна. Рыба ждёт в дальнем зале.'],
 ['secret','Тайная комната',['S..B..E','##a###C','..A..#.','.#.#...','b#.##c#'],'Тайник открывается с другой стороны стены.'],
 ['gate','Зубчатые двери',['S#...#E','.#A#.#B','..a#bC.','##.###.','c......'],'Все трое должны увидеть свет хотя бы раз.'],
 ['fountain','Ложное отражение',['S..A..#','.#a##b#','c#..#B#','###C#.E','...dD..'],'За отражением скрыт четвёртый хранитель.'],
 ['exit','Рассвет',['S#..d.E','.#A##D#','a..#..C','##.B.#.','c..#b..'],'Вынесите четыре искры к утреннему свету.']
];
const dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]},names=['owl','fish','moon','moth'];
export default floor.map(([scene,title,grid,story],n)=>{
 const keys=names.filter((_,k)=>grid.join('').includes('abcd'[k]));
 function at(d,x,y){
   const c=grid[y]?.[x]||'#';
   return 'ABCD'.includes(c)&&!(d.keys&(1<<'ABCD'.indexOf(c)))?'#':c;
 }
 const neighbor=(d,k)=>at(d,d.x+dirs[k][0],d.y+dirs[k][1]);
 return {id:'maze-'+scene,title,story,difficulty:1+Math.floor(n/2),hints:['Знаки вопроса на карте обозначают статуи. У каждой двери свой хранитель.','Назовите знак у ног ходока. Штурман выбирает луч, ходок зажигает статую. Соберите даже необязательные искры.'],
 init:()=>({x:0,y:0,keys:0,beam:null,notice:'',done:false}),
 view(d,i){
   const k='abcd'.indexOf(at(d,d.x,d.y));
   const moves=Object.keys(dirs).filter(a=>neighbor(d,a)!=='#');
   if(k>=0&&!(d.keys&(1<<k)))moves.push('light');
   return {scene,board:d,goal:keys.length,grid:i?grid.map(row=>row.replace(/[a-d]/g,'?')):null,sign:i?null:names[k],commands:i?keys:moves};
 },
 move(d,i,a){
   d.notice='';
   if(i)d.beam=a;
   else if(a==='light'){
     const k='abcd'.indexOf(at(d,d.x,d.y));
     if(names[k]===d.beam){d.keys|=1<<k;d.beam=null;}
     else d.notice='Нужен другой луч. Назовите фигуру штурману.';
   }else{
     d.x+=dirs[a][0];d.y+=dirs[a][1];
     if(at(d,d.x,d.y)==='E'){
       d.done=d.keys===(1<<keys.length)-1;
       if(!d.done)d.notice='У выхода не хватает искр.';
     }
   }
 },win:d=>d.done};
});
