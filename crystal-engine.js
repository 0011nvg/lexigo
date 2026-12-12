/* LEXI Crystal v4. Straight horizontal/vertical runs only; deterministic and DOM-free. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LexiCrystalEngine=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const WORD_POINTS=20,ROUND_MOVES=25,MIN_MOVES=20;
const wordCount=id=>id<=3?6:id<=9?8:10;
const wordSteps=(count,min=MIN_MOVES)=>Array.from({length:count},(_,i)=>Math.round((i+1)*min/count));
const COLORS=['сапфир','аметист','изумруд','рубин','топаз','бирюза','красный рубин','белый бриллиант'];
const WORLDS=Object.freeze([
 {id:1,name:'Сапфировая пещера',theme:'sapphire',icon:'💎'},
 {id:2,name:'Изумрудный лес',theme:'emerald',icon:'🌿'},
 {id:3,name:'Ледяное царство',theme:'ice',icon:'❄'},
 {id:4,name:'Рубиновый вулкан',theme:'ruby',icon:'🔥'},
 {id:5,name:'Алмазный дворец',theme:'diamond',icon:'✦'}
].map(Object.freeze));
const names=['Первые кристаллы','Цепная реакция','Цветная россыпь','Новые сокровища','Тайное сокровище','Сверкающая тропа','Хрустальный лабиринт','Морозные грани','Звёздный путь','Корона Лекси'];
const LEVELS=Array.from({length:15},(_,i)=>{
 const world=Math.floor(i/3),stage=i%3+1,words=wordCount(i+1);
 const target=[1800,2100,2400,2700,1450,1550,1650,1750,1850,1200,1300,1400,1300,1400,1500][i],minMoves=i<5?20:i<9?21:i<12?22:23;
 const ice=i<9?[]:i<12?[{index:24,layers:4}]:[{index:17,layers:4},{index:31,layers:4}];
 return Object.freeze({id:i+1,world:world+1,stage,name:i===14?'Корона Лекси':names[i%9],size:7,colors:i<4?4:i<9?5:6,moves:ROUND_MOVES,minMoves,target,words,wordSteps:Object.freeze(wordSteps(words,minMoves)),ice:Object.freeze(ice.map(Object.freeze)),rocks:Object.freeze([]),stars:Object.freeze([target,target+200,target+400])});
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
const free=(st,i)=>movable(st.cells[i])&&!st.ice[i];
const iceSnap=st=>({...st.ice});
function runs(st){
 const out=[],S=st.size;
 for(const dir of ['h','v'])for(let line=0;line<S;line++){
  let start=0;while(start<S){const index=k=>dir==='h'?line*S+k:k*S+line,p=st.cells[index(start)];let end=start+1;
   if(free(st,index(start)))while(end<S&&free(st,index(end))&&st.cells[index(end)].c===p.c)end++;
   if(free(st,index(start))&&end-start>=3)out.push({dir,c:p.c,cells:Array.from({length:end-start},(_,k)=>index(start+k))});start=end;
  }
 }
 return out;
}
function validSwap(st,a,b){
 if(!neighbors(st,a,b)||!free(st,a)||!free(st,b))return false;
 if(st.cells[a].c===st.cells[b].c)return false;
 [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];
 const ok=runs(st).some(r=>r.cells.includes(a)||r.cells.includes(b));
 [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];return ok;
}
function allMoves(st){const out=[];for(let a=0;a<st.n;a++)for(const b of [a+1,a+st.size])if(validSwap(st,a,b))out.push([a,b]);return out;}
function findMove(st){for(let a=0;a<st.n;a++)for(const b of [a+1,a+st.size])if(validSwap(st,a,b))return [a,b];return null;}
function fillFresh(st){
 const rocks=new Set(level(st.level).rocks),locked=Object.fromEntries(Object.keys(st.ice).filter(i=>st.cells[i]).map(i=>[i,st.cells[i]]));
 for(let tries=0;tries<200;tries++){
  st.cells=[];
  for(let i=0;i<st.n;i++){
   if(rocks.has(i)){st.cells.push({id:++st.nextId,c:-1,rock:true});continue;}
   if(locked[i]){st.cells.push(locked[i]);continue;}
   const bad=new Set(),x=i%st.size,y=Math.floor(i/st.size);
   if(x>=2&&free(st,i-1)&&free(st,i-2)&&st.cells[i-1].c===st.cells[i-2].c)bad.add(st.cells[i-1].c);
   if(y>=2&&free(st,i-st.size)&&free(st,i-2*st.size)&&st.cells[i-st.size].c===st.cells[i-2*st.size].c)bad.add(st.cells[i-st.size].c);
   const choices=Array.from({length:st.colors},(_,c)=>c).filter(c=>!bad.has(c));st.cells.push(gem(st,choices[rint(st,choices.length)]));
  }
  if(findMove(st)&&new Set(st.cells.filter(movable).map(p=>p.c)).size===st.colors)return;
 }
 // Constructive fallback: the first two rows have no obstacles in any level.
 st.cells=Array.from({length:st.n},(_,i)=>locked[i]||(rocks.has(i)?{id:++st.nextId,c:-1,rock:true}:gem(st,(i%st.size+Math.floor(i/st.size)*2)%st.colors)));
 [st.cells[0].c,st.cells[1].c,st.cells[2].c,st.cells[st.size+2].c]=[0,0,1,0];
 if(runs(st).length||!findMove(st))throw Error('Cannot create playable board');
}
function create(id,seed){const L=level(id);if(!L)throw Error('Unknown level');const st={level:L.id,size:L.size,n:L.size*L.size,colors:L.colors,target:L.target,minMoves:L.minMoves,moves:L.moves,movesUsed:0,score:0,wordPoints:0,wordCount:L.words,wordAnswers:{},bombUsed:false,rescueUsed:false,ice:Object.fromEntries(L.ice.map(x=>[x.index,x.layers])),nextId:0,rng:hashSeed(seed),seed:String(seed),cells:[],over:false,finished:null,phase:'move',stats:{cleared:0,cascades:0,shuffles:0}};fillFresh(st);return st;}
function shuffle(st){
 const spots=st.cells.map((p,i)=>free(st,i)?i:-1).filter(i=>i>=0),pieces=spots.map(i=>st.cells[i]);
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
  while(bottom>=0){if(st.cells[bottom*S+x]?.rock||st.ice[bottom*S+x]){bottom--;continue;}let top=bottom;while(top>0&&!st.cells[(top-1)*S+x]?.rock&&!st.ice[(top-1)*S+x])top--;
   const kept=[];for(let y=bottom;y>=top;y--)if(st.cells[y*S+x])kept.push(st.cells[y*S+x]);
   for(let y=bottom,k=0;y>=top;y--,k++){let p=kept[k];if(!p){p=gem(st,rint(st,st.colors));spawned.push({id:p.id,drop:bottom-top+1-kept.length});}st.cells[y*S+x]=p;}
   bottom=top-1;
  }
 }
 return spawned;
}
function finish(st){
 if(st.finished)return st.finished;if(st.moves>0&&(st.movesUsed<(st.minMoves||MIN_MOVES)||st.score<st.target))return null;
 const L=level(st.level),won=st.score>=st.target;st.over=true;st.phase='done';
 st.finished={won,score:st.score,stars:won?1+(st.moves>=2||st.score>=st.target*1.12?1:0)+(st.moves>=4||st.score>=st.target*1.3?1:0):0,movesLeft:st.moves,movesUsed:st.movesUsed,level:st.level,v:4};return st.finished;
}
// Count each cleared gem once; longer straight lines receive an increasing bonus.
function matchPoints(matches){
 const unique=new Set(matches.flatMap(r=>r.cells));
 return unique.size*10+matches.reduce((sum,r)=>{const extra=Math.max(0,r.cells.length-3);return sum+20*extra+5*extra*(extra-1);},0);
}
// One answer per question, including final-move rescue. The learning block is
// allowed to finish before the UI decides whether to show the level result.
function awardWord(st,index,correct){
 if(!Number.isInteger(index)||index<0||index>=st.wordCount+3||(index>=st.wordCount&&!st.rescueUsed)||typeof correct!=='boolean'||Object.prototype.hasOwnProperty.call(st.wordAnswers,index))return 0;
 st.wordAnswers[index]=correct;if(!correct)return 0;
 st.wordPoints+=WORD_POINTS;st.score+=WORD_POINTS;
 if(st.finished){st.finished=null;finish(st);}
 return WORD_POINTS;
}
function area(st,i){const [x,y]=xy(st,i),out=[];for(let yy=Math.max(0,y-1);yy<=Math.min(st.size-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(st.size-1,x+1);xx++)out.push(yy*st.size+xx);return out;}
// Every matched piece disappears. Larger lines and cascades award points directly.
function resolve(st,steps,initial=[]){
 let chain=0,forced=initial;
 while((forced.length||runs(st).length)&&chain<60){
  chain++;const matches=runs(st),matchSet=new Set(matches.flatMap(r=>r.cells)),cleared=[...new Set([...forced,...matchSet])].filter(i=>free(st,i));
  const multiplier=Math.min(3,chain),points=(matchPoints(matches)+cleared.filter(i=>!matchSet.has(i)).length*10)*multiplier;
  const iceBefore=iceSnap(st),thawed=[];
  for(const [key,layers] of Object.entries(st.ice)){const i=Number(key),hits=cleared.filter(j=>neighbors(st,i,j)).length;if(hits){if(hits>=layers){delete st.ice[i];thawed.push(i);}else st.ice[i]=layers-hits;}}
  for(const i of cleared)st.cells[i]=null;
  st.score+=points;st.stats.cleared+=cleared.length;if(chain>1)st.stats.cascades++;
  steps.push({t:'clear',cleared,points,chain,multiplier,cells:snap(st),ice:iceBefore,thawed});
  const spawned=gravity(st);steps.push({t:'fall',spawned,cells:snap(st),ice:iceSnap(st)});forced=[];
 }
 if(runs(st).length||!findMove(st)){shuffle(st);steps.push({t:'shuffle',cells:snap(st),ice:iceSnap(st)});}
}
function swap(st,a,b){
 if(st.over||st.moves<=0||!neighbors(st,a,b))return {ok:false,reason:'unavailable',steps:[]};
 if(st.ice[a]||st.ice[b])return {ok:false,reason:'frozen',steps:[]};
 if(!free(st,a)||!free(st,b))return {ok:false,reason:'unavailable',steps:[]};
 if(!findMove(st)){shuffle(st);return {ok:false,reason:'reshuffled',steps:[{t:'shuffle',cells:snap(st),ice:iceSnap(st)}]};}
 if(!validSwap(st,a,b)){
  [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];const preview=snap(st);[st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];
  return {ok:false,reason:'no-match',steps:[{t:'swap',cells:preview,ice:iceSnap(st)},{t:'return',cells:snap(st),ice:iceSnap(st)}]};
 }
 [st.cells[a],st.cells[b]]=[st.cells[b],st.cells[a]];st.moves--;st.movesUsed++;
 const steps=[{t:'swap',cells:snap(st),ice:iceSnap(st)}];resolve(st,steps);finish(st);return {ok:true,steps};
}
function wordBomb(st){
 if(st.bombUsed||!(st.wordCount>0&&Array.from({length:st.wordCount},(_,i)=>i).every(i=>st.wordAnswers[i]===true)))return {ok:false,steps:[]};
 st.bombUsed=true;let center=0,best=-1;
 for(let i=0;i<st.n;i++){const value=area(st,i).filter(j=>free(st,j)).length+Object.keys(st.ice).reduce((n,k)=>n+area(st,i).filter(j=>free(st,j)&&neighbors(st,Number(k),j)).length*3,0);if(value>best){best=value;center=i;}}
 const steps=[];st.over=false;st.finished=null;st.phase='move';resolve(st,steps,area(st,center));finish(st);return {ok:true,center,steps};
}
function canRescue(st){return !!st.finished&&!st.finished.won&&!st.rescueUsed&&st.target-st.score<=3*WORD_POINTS;}
function startRescue(st){if(!canRescue(st))return false;st.rescueUsed=true;return true;}
const goals=st=>[{type:'score',need:st.target,have:Math.min(st.target,st.score),done:st.score>=st.target,label:'Набери '+st.target+' очков'}];
return Object.freeze({VERSION:6,LEVELS:Object.freeze(LEVELS),WORLDS,COLORS,WORD_POINTS,ROUND_MOVES,MIN_MOVES,wordCount,wordSteps,matchPoints,awardWord,wordBomb,canRescue,startRescue,level,create,swap,validSwap,findMove,allMoves,neighbors,runs,shuffle,finish,goals,goalsMet:st=>st.score>=st.target,clone:st=>JSON.parse(JSON.stringify(st)),xy,dailySeed:(id,day)=>'lexi-crystal-v4|'+id+'|'+day,hashSeed});
});
