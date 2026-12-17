const E=require('../js/games/worlds-engine'),assert=require('node:assert/strict');
const pick=a=>a[Math.floor(Math.random()*a.length)];
for(const id of Object.keys(E.games)){
  const wins=[0,0,0],used=new Set();
  let rounds=0,steps=0;
  for(let n=0;n<300;n++){
    const s=E.init(id,1+n%2);
    while(s.winner===null){
      assert(++steps<3000*(n+1));
      const i=s.phase==='draft'||id==='masque'?Number(s.p[0].ready):s.turn;
      const p=s.p[i],v=E.view(s,i),o=v.p[1-i];
      assert.equal(typeof o.hand,'number');assert(!o.goal&&!o.hint&&!o.plan.length);
      assert(!o.lanes.some(l=>[28,29].includes(l.site)));
      const m=E.moves(s,i);
      assert.deepEqual(m,E.moves(v,i));
      let move;
      if(s.phase==='draft')move=!p.chosen?'hero:'+i:p.swapped?'ready':'swap:0';
      else if(id==='masque')move=pick(m.filter(x=>x.startsWith('play:')))||'seal';
      else if(id==='astral'){
        const rank=x=>{
          const [,k,j]=x.split(':'),c=E.cards.astral[p.hand[k]];
          const d=s.targets[j]-E.sum(p.orbits[j])-c.value;
          return d===0?100:d<0?-10:d===1?20:10-d;
        };
        move=m.find(x=>/minus|plus/.test(x)&&s.targets[+x.split(':')[1]]-E.sum(p.orbits[+x.split(':')[1]])===(x.startsWith('plus')?1:-1))||
          m.filter(x=>x.startsWith('play:')).sort((a,b)=>rank(b)-rank(a))[0]||'pass';
      }else move=pick(m.filter(x=>x.startsWith('play:')))||pick(m);
      if(move.startsWith('play:'))used.add(p.hand[+move.split(':')[1]]);
      const seq=p.seq;
      assert(!E.act(s,i,'play:900:77',seq,s.match));
      assert(E.act(s,i,move,seq,s.match));
      assert(!E.act(s,i,move,seq,s.match));
      assert(p.mana>=0&&p.charge>=0&&p.hand.length<=9);
      if(id==='astral')assert(p.orbits.every(a=>a.length<=4));
      assert(p.lanes.every(l=>l.units.length<=2&&l.units.every(u=>u.h>0)));
    }
    rounds+=s.round;wins[s.winner]++;
    for(let i=0;i<2;i++)assert(E.act(s,i,'again',s.p[i].seq,s.match));
    assert.equal(s.phase,'draft');
  }
  console.log({id,wins,rounds:rounds/300,steps:steps/300,used:used.size});
}
