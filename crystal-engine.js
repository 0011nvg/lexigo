/* LEXI Crystal v4. Straight horizontal/vertical runs only; deterministic and DOM-free. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LexiCrystalEngine=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const WORD_POINTS=20,ROUND_MOVES=25,MIN_MOVES=20,WORD_STEPS=Object.freeze([4,8,12,16,20]);
const COLORS=['сапфир','аметист','изумруд','рубин','топаз','бирюза'];
const WORLDS=Object.freeze([
 {id:1,name:'Сапфировая пещера',theme:'sapphire',icon:'💎'},
 {id:2,name:'Изумрудный лес',theme:'emerald',icon:'🌿'},
 {id:3,name:'Ледяное царство',theme:'ice',icon:'❄'},
 {id:4,name:'Рубиновый вулкан',theme:'ruby',icon:'🔥'},
 {id:5,name:'Алмазный дворец',theme:'diamond',icon:'✦'}
].map(Object.freeze));
const iceOrder=[24,16,32,18,30,10,38,12,36,22,26,8,40,17,31,11,37,23,25,15,33,19,29,9];
const names=['Первые кристаллы','Цепная реакция','Радужная россыпь','Первый лёд','Тайное сокровище','Сверкающая тропа','Хрустальный лабиринт','Морозные грани','Звёздный путь','Корона Лекси'];
const LEVELS=Array.from({length:50},(_,i)=>{
 const world=Math.floor(i/10),stage=i%10+1,count=i<3?0:Math.min(24,i-2),offset=world*3;
 const ice=iceOrder.slice(0,count).map((_,j)=>{const index=iceOrder[(j+offset)%iceOrder.length];return Object.freeze({index,layers:world>=2&&j%Math.max(2,5-world)===0?2:1});});
 const target=i===0?1000:i===1?1100:1200+10*(i-2);
 return Object.freeze({id:i+1,world:world+1,stage,name:names[stage-1],size:7,colors:i===0?4:i===1?5:6,moves:ROUND_MOVES,target,ice:Object.freeze(ice),rocks:Object.freeze([]),stars:Object.freeze([target,target+200,target+400])});
});
function level(id){return LEVELS.find(l=>l.id===Number(id))||null;}
function hashSeed(s){let h=2166136261>>>0;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)>>>0;}return h;}
function rnd(st){st.rng=(st.rng+0x6D2B79F5)>>>0;let t=st.rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}
const rint=(st,n)=>Math.floor(rnd(st)*n);
const xy=(st,i)=>[i%st.size,Math.floor(i/st.size)];
const snap=st=>st.cells.map(p=>p?{...p}:null);
const gem=(st,c)=>({id:++st.nextId,c});
function neighbors(st,a,b){return Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<st.n&&b<st.n&&Math.abs(a%st.size-b%st.size)+Math.abs(Math.floor(a/st.size)-Math.floor(b/st.size))===1;}
const movable=p=>!!p&&!p.rock;
function runs(st){
 const out=[],S=st.size;
 for(const dir of ['h','v'])for(let line=0;line<S;line++){
  let start=0;while(start<S){const index=k=>dir==='h'?line*S+k:k*S+line,p=st.cells[index(start)];let end=start+1;
   if(movable(p))while(end<S&&movable(st.cells[index(end)])&&st.cells[index(end)].c===p.c)end++;
   if(movable(p)&&end-start>=3)out.push({dir,c:p.c,cells:Array.from({length:end-start},(_,k)=>index(start+k))});start=end;
  }
 }
 return out;
}
function validSwap(st,a,b){
 if(!neighbors(st,a,b)||!movable(st.cells[a])||!movable(st.cells[b]))return false;
 if(st.cells[a].special==='prism'||st.cells[b].special==='prism')return true;
 if(st.cells[a].c===st.cells[b].c)return false;
 [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];
 const ok=runs(st).some(r=>r.cells.includes(a)||r.cells.includes(b));
 [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];return ok;
}
function allMoves(st){const out=[];for(let a=0;a<st.n;a++)for(const b of [a+1,a+st.size])if(validSwap(st,a,b))out.push([a,b]);return out;}
function findMove(st){for(let a=0;a<st.n;a++)for(const b of [a+1,a+st.size])if(validSwap(st,a,b))return [a,b];return null;}
function fillFresh(st){
 const rocks=new Set(level(st.level).rocks);
 for(let tries=0;tries<200;tries++){
  st.cells=[];
  for(let i=0;i<st.n;i++){
   if(rocks.has(i)){st.cells.push({id:++st.nextId,c:-1,rock:true});continue;}
   const bad=new Set(),x=i%st.size,y=Math.floor(i/st.size);
   if(x>=2&&movable(st.cells[i-1])&&movable(st.cells[i-2])&&st.cells[i-1].c===st.cells[i-2].c)bad.add(st.cells[i-1].c);
   if(y>=2&&movable(st.cells[i-st.size])&&movable(st.cells[i-2*st.size])&&st.cells[i-st.size].c===st.cells[i-2*st.size].c)bad.add(st.cells[i-st.size].c);
   const choices=Array.from({length:st.colors},(_,c)=>c).filter(c=>!bad.has(c));st.cells.push(gem(st,choices[rint(st,choices.length)]));
  }
  if(findMove(st))return;
 }
 // Constructive fallback: the first two rows have no obstacles in any level.
 st.cells=Array.from({length:st.n},(_,i)=>rocks.has(i)?{id:++st.nextId,c:-1,rock:true}:gem(st,(i%st.size+Math.floor(i/st.size)*2)%st.colors));
 [st.cells[0].c,st.cells[1].c,st.cells[2].c,st.cells[st.size+2].c]=[0,0,1,0];
 if(runs(st).length||!findMove(st))throw Error('Cannot create playable board');
}
function create(id,seed){const L=level(id);if(!L)throw Error('Unknown level');const st={level:L.id,size:L.size,n:L.size*L.size,colors:L.colors,target:L.target,moves:L.moves,movesUsed:0,score:0,wordPoints:0,wordAnswers:{},bombUsed:false,rescueUsed:false,ice:Object.fromEntries(L.ice.map(x=>[x.index,x.layers])),nextId:0,rng:hashSeed(seed),seed:String(seed),cells:[],over:false,finished:null,phase:'move',stats:{cleared:0,cascades:0,shuffles:0}};fillFresh(st);return st;}
function shuffle(st){
 const spots=st.cells.map((p,i)=>movable(p)?i:-1).filter(i=>i>=0),pieces=spots.map(i=>st.cells[i]);
 for(let attempt=0;attempt<200;attempt++){
  for(let i=pieces.length-1;i>0;i--){const j=rint(st,i+1);[pieces[i],pieces[j]]=[pieces[j],pieces[i]];}
  spots.forEach((i,k)=>st.cells[i]=pieces[k]);if(!runs(st).length&&findMove(st)){st.stats.shuffles++;return;}
 }
 fillFresh(st);st.stats.shuffles++;
}
function gravity(st){
 const spawned=[],S=st.size;
 for(let x=0;x<S;x++){
  let bottom=S-1;
  while(bottom>=0){if(st.cells[bottom*S+x]?.rock){bottom--;continue;}let top=bottom;while(top>0&&!st.cells[(top-1)*S+x]?.rock)top--;
   const kept=[];for(let y=bottom;y>=top;y--)if(st.cells[y*S+x])kept.push(st.cells[y*S+x]);
   for(let y=bottom,k=0;y>=top;y--,k++){let p=kept[k];if(!p){p=gem(st,rint(st,st.colors));spawned.push({id:p.id,drop:bottom-top+1-kept.length});}st.cells[y*S+x]=p;}
   bottom=top-1;
  }
 }
 return spawned;
}
function finish(st){
 if(st.finished)return st.finished;if(st.moves>0&&(st.movesUsed<MIN_MOVES||st.score<st.target))return null;
 const L=level(st.level),won=st.score>=st.target;st.over=true;st.phase='done';
 st.finished={won,score:st.score,stars:won?1+(st.moves>=3?1:0)+(st.moves>=5?1:0):0,movesLeft:st.moves,movesUsed:st.movesUsed,level:st.level,v:4};return st.finished;
}
// Count each cleared gem once; longer straight lines receive an increasing bonus.
function matchPoints(matches){
 const unique=new Set(matches.flatMap(r=>r.cells));
 return unique.size*10+matches.reduce((sum,r)=>{const extra=Math.max(0,r.cells.length-3);return sum+20*extra+5*extra*(extra-1);},0);
}
// One answer per question, including final-move rescue. The learning block is
// allowed to finish before the UI decides whether to show the level result.
function awardWord(st,index,correct){
 if(!Number.isInteger(index)||index<0||index>=8||(index>=5&&!st.rescueUsed)||typeof correct!=='boolean'||Object.prototype.hasOwnProperty.call(st.wordAnswers,index))return 0;
 st.wordAnswers[index]=correct;if(!correct)return 0;
 st.wordPoints+=WORD_POINTS;st.score+=WORD_POINTS;
 if(st.finished){st.finished=null;finish(st);}
 return WORD_POINTS;
}
function area(st,i){const [x,y]=xy(st,i),out=[];for(let yy=Math.max(0,y-1);yy<=Math.min(st.size-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(st.size-1,x+1);xx++)out.push(yy*st.size+xx);return out;}
function specialCells(st,i,color){
 const p=st.cells[i];if(!p?.special)return [];
 const [x,y]=xy(st,i);
 if(p.special==='row')return Array.from({length:st.size},(_,k)=>y*st.size+k);
 if(p.special==='col')return Array.from({length:st.size},(_,k)=>k*st.size+x);
 if(p.special==='prism')return st.cells.map((q,k)=>q?.c===(color??p.c)?k:-1).filter(k=>k>=0);
 return [];
}
function resolve(st,steps,initial=[],prismColors={},preferred=[]){
 let chain=0,forced=initial;
 while((forced.length||runs(st).length)&&chain<60){
  chain++;const matches=runs(st),hit=new Set([...forced,...matches.flatMap(r=>r.cells)]),activated=new Set(),created=new Map();
  // Only existing specials explode. A new one replaces one gem in a long match.
  for(const i of hit){if(st.cells[i]?.special&&!activated.has(i)){activated.add(i);for(const j of specialCells(st,i,prismColors[i]))if(st.cells[j])hit.add(j);}}
  for(const run of [...matches].sort((a,b)=>b.cells.length-a.cells.length)){
   if(run.cells.length<4||run.cells.some(i=>activated.has(i)||created.has(i)))continue;
   const i=[...preferred,...run.cells].find(k=>run.cells.includes(k)&&!st.cells[k]?.special&&!created.has(k));
   if(i!==undefined)created.set(i,run.cells.length>=5?'prism':run.dir==='h'?'row':'col');
  }
  const touched=[...hit].filter(i=>st.cells[i]),cleared=touched.filter(i=>!created.has(i));
  const matchSet=new Set(matches.flatMap(r=>r.cells));
  let iceBroken=0;for(const i of touched)if(st.ice[i]){st.ice[i]--;iceBroken++;if(!st.ice[i])delete st.ice[i];}
  const multiplier=Math.min(3,chain),base=matchPoints(matches)+touched.filter(i=>!matchSet.has(i)).length*10+iceBroken*10,points=base*multiplier;
  for(const i of cleared)st.cells[i]=null;
  for(const [i,special] of created)st.cells[i]={...st.cells[i],special};
  st.score+=points;st.stats.cleared+=cleared.length;if(chain>1)st.stats.cascades++;
  steps.push({t:'clear',cleared:touched,points,chain,multiplier,iceBroken,created:[...created].map(([i,special])=>({i,special})),activated:[...activated],ice:{...st.ice},cells:snap(st)});
  const spawned=gravity(st);steps.push({t:'fall',spawned,ice:{...st.ice},cells:snap(st)});forced=[];prismColors={};preferred=[];
 }
 if(runs(st).length||!findMove(st)){shuffle(st);steps.push({t:'shuffle',cells:snap(st),ice:{...st.ice}});}
}
function swap(st,a,b){
 if(st.over||st.moves<=0||!neighbors(st,a,b))return {ok:false,reason:'unavailable',steps:[]};
 if(!movable(st.cells[a])||!movable(st.cells[b]))return {ok:false,reason:'unavailable',steps:[]};
 if(!findMove(st)){shuffle(st);return {ok:false,reason:'reshuffled',steps:[{t:'shuffle',cells:snap(st)}]};}
 if(!validSwap(st,a,b)){
  [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];const preview=snap(st);[st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];
  return {ok:false,reason:'no-match',steps:[{t:'swap',cells:preview},{t:'return',cells:snap(st)}]};
 }
 [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];st.moves--;st.movesUsed++;
 const steps=[{t:'swap',cells:snap(st),ice:{...st.ice}}],forced=[],colors={};
 if(st.cells[a].special==='prism'){forced.push(a);colors[a]=st.cells[b].c;}
 if(st.cells[b].special==='prism'){forced.push(b);colors[b]=st.cells[a].c;}
 resolve(st,steps,forced,colors,[b,a]);finish(st);return {ok:true,steps};
}
function wordBomb(st){
 if(st.bombUsed||![0,1,2,3,4].every(i=>st.wordAnswers[i]===true))return {ok:false,steps:[]};
 st.bombUsed=true;let center=0,best=-1;
 for(let i=0;i<st.n;i++){const value=area(st,i).reduce((n,j)=>n+1+(st.ice[j]||0)*3+(st.cells[j]?.special?2:0),0);if(value>best){best=value;center=i;}}
 const steps=[];st.over=false;st.finished=null;st.phase='move';resolve(st,steps,area(st,center));finish(st);return {ok:true,center,steps};
}
function canRescue(st){return !!st.finished&&!st.finished.won&&!st.rescueUsed&&st.target-st.score<=3*WORD_POINTS;}
function startRescue(st){if(!canRescue(st))return false;st.rescueUsed=true;return true;}
const goals=st=>[{type:'score',need:st.target,have:Math.min(st.target,st.score),done:st.score>=st.target,label:'Набери '+st.target+' очков'}];
return Object.freeze({VERSION:5,LEVELS:Object.freeze(LEVELS),WORLDS,COLORS,WORD_POINTS,ROUND_MOVES,MIN_MOVES,WORD_STEPS,matchPoints,awardWord,wordBomb,canRescue,startRescue,level,create,swap,validSwap,findMove,allMoves,neighbors,runs,shuffle,finish,goals,goalsMet:st=>st.score>=st.target,clone:st=>JSON.parse(JSON.stringify(st)),xy,dailySeed:(id,day)=>'lexi-crystal-v4|'+id+'|'+day,hashSeed});
});
