const T=require('../js/games/tales'),assert=require('node:assert/strict');
module.exports=T.books.map(([title,,cast,rules],n)=>{
 const queue=[[]],seen=new Set();
 for(const f of queue){
   const r=T.replay(n,f);
   if(r.error)continue;
   if(r.won){console.log(title,f.length);return f;}
   const id=JSON.stringify([r.bags,r.where]);
   if(seen.has(id))continue;
   seen.add(id);
   for(let i=0;i<2;i++){
     rules.forEach(([place],k)=>{if(!r.used.includes(k))queue.push([...f,[place,i,k]]);});
     if(r.where[1-i]!=null)queue.push([...f,[r.where[1-i],i,-1]]);
   }
 }
 assert.fail(title);
});
