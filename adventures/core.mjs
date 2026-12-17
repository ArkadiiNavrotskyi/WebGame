// Pass the authenticated seat separately. Never accept seat or state from a packet.
export function start(level,run){
 if(typeof run!=='string'||!run)throw Error('Provide a unique run id');
 return {run,id:level.id,seq:[0,0],rev:0,paused:false,vote:[false,false],hints:0,done:false,data:level.init()};
}
export function project(level,s,i){
 const view=level.view(s.data,i);
 return structuredClone({id:s.id,run:s.run,seq:s.seq[i],rev:s.rev,done:s.done,paused:s.paused,vote:s.vote,
  ...view,commands:s.done||s.paused?[]:view.commands,hints:level.hints.slice(0,s.hints)});
}
export function apply(level,s,i,msg){
 if(![0,1].includes(i)||!msg||msg.run!==s.run||level.id!==s.id||msg.seq!==s.seq[i]||s.done)return s;
 const a=msg.action;
 const t=structuredClone(s);
 if(a==='pause'&&!s.paused)t.paused=true;
 else if(a==='resume'&&s.paused)t.paused=false;
 else if(s.paused)return s;
 else if(a==='hint'&&s.hints<level.hints.length)t.hints++;
 else if(a==='restart'&&!s.vote[i]){
   t.vote[i]=true;
   if(t.vote.every(Boolean)){t.data=level.init();t.vote=[false,false];t.seq[1-i]++;}
 }else{
   if(!level.view(s.data,i).commands.includes(a))return s;
   t.vote=[false,false];level.move(t.data,i,a);t.done=level.win(t.data);
 }
 t.rev++;t.seq[i]++;return t;
}
export const both=f=>[f(0),f(1)];
export const range=n=>Array.from({length:n},(_,i)=>i);

