import assert from 'node:assert/strict';
import E from '../crystal-engine.js';
const invariant=s=>{assert.equal(s.cells.length,s.n);assert.ok(s.cells.every(Boolean));assert.equal(new Set(s.cells.map(p=>p.id)).size,s.n);assert.equal(E.runs(s).length,0);assert.ok(E.findMove(s));assert.ok(s.cells.every(p=>!p.rock));assert.ok(Object.entries(s.ice).every(([i,l])=>E.level(s.level).ice.some(x=>x.index===Number(i)&&x.layers>=l)&&l>0));};
assert.equal(E.LEVELS.length,15);assert.equal(E.WORLDS.length,5);assert.deepEqual(E.WORLDS.map(w=>E.LEVELS.filter(l=>l.world===w.id).length),[3,3,3,3,3]);
assert.deepEqual(E.LEVELS.map(l=>l.ice.length),[0,0,0,0,1,1,1,1,1,1,1,1,2,2,2]);assert.deepEqual([1,3,4,9,10,15].map(id=>E.level(id).words),[6,6,8,8,8,8]);
assert.deepEqual(E.LEVELS.map(l=>l.colors),[4,4,4,4,5,5,5,5,5,6,6,6,6,6,6]);
assert.ok(E.LEVELS.every((l,i,a)=>l.moves===16&&l.target>=450&&l.minMoves>=10&&l.minMoves<=13&&(!i||l.minMoves>=a[i-1].minMoves)));
let wins=0,total=0;
for(const L of E.LEVELS)for(let seed=0;seed<20;seed++){
 const s=E.create(L.id,'audit-'+seed),same=E.create(L.id,'audit-'+seed);assert.deepEqual(s,same);invariant(s);assert.equal(new Set(s.cells.map(p=>p.c)).size,L.colors);
 const initialIce=Object.values(s.ice).reduce((a,b)=>a+b,0);
 while(!s.over){
  const options=E.allMoves(s);assert.ok(options.length);const before=s.moves;
  // A simple greedy player tests reachability with deterministic refills.
  const candidates=options.map(m=>{const t=E.clone(s);E.swap(t,...m);return {m,score:t.score};}).sort((a,b)=>b.score-a.score);
  const res=E.swap(s,...candidates[0].m);assert.ok(res.ok);assert.equal(s.moves,before-1);invariant(s);assert.ok(Object.values(s.ice).reduce((a,b)=>a+b,0)<=initialIce);
 }
 assert.ok(s.finished);assert.ok(s.finished.won,'every greedy run must be winnable');assert.ok(s.movesUsed>=L.minMoves&&s.movesUsed<=E.ROUND_MOVES);assert.equal(s.finished.won,s.score>=L.target);assert.ok(s.finished.won||s.moves===0);assert.equal(s.movesUsed+s.moves,L.moves);assert.equal(E.swap(s,0,1).ok,false);if(s.finished.won)wins++;total++;
}
{
 const s=E.create(1,'bad'),before=E.clone(s);let invalid;
 for(let a=0;a<s.n;a++)for(const b of [a+1,a+s.size])if(E.neighbors(s,a,b)&&!E.validSwap(s,a,b))invalid=[a,b];
 const r=E.swap(s,...invalid);assert.equal(r.reason,'no-match');assert.equal(r.steps.length,2);assert.deepEqual(s,before,'invalid swaps restore the full state and keep the move');
 assert.equal(E.swap(s,0,8).ok,false,'diagonal swap is invalid');
}
{
 const s=E.create(4,'plain');assert.equal(Object.keys(s.ice).length,0);const before={...s.ice};E.shuffle(s);invariant(s);assert.deepEqual(s.ice,before);
}
{
 const s=E.create(4,'shapes');s.cells.forEach((p,i)=>p.c=(i%7+Math.floor(i/7)*2)%4);for(const i of [0,8,16])s.cells[i].c=3;assert.equal(E.runs(s).length,0,'diagonals do not match');
 // A plus comprises two straight runs; it has no separate cross match or special bonus.
 s.cells.forEach((p,i)=>p.c=(i%7+Math.floor(i/7)*2)%4);for(const i of [17,23,24,25,31])s.cells[i].c=3;assert.deepEqual(E.runs(s).map(r=>r.dir).sort(),['h','v']);
}
{
 const s=E.create(2,'dead');s.cells.forEach((p,i)=>p.c=(i%7+Math.floor(i/7))%s.colors);assert.equal(E.findMove(s),null);assert.equal(E.runs(s).length,0);const m=s.moves,r=E.swap(s,0,1);assert.equal(r.reason,'reshuffled');assert.equal(s.moves,m);invariant(s);
}
for(const won of [true,false]){
 const s=E.create(1,'last');s.moves=1;s.target=won?1:1e9;const r=E.swap(s,...E.findMove(s));assert.ok(r.ok);assert.equal(s.moves,0);assert.equal(s.finished.won,won);assert.strictEqual(E.finish(s),s.finished,'finish is idempotent');
}
console.log('PASS crystal v4: '+total+' complete levels, '+wins+' greedy wins; matching, invalid swap, ice, no-move recovery, deterministic refills, win/loss and terminal input guards');


assert.deepEqual([3,4,5,6,7].map(n=>E.matchPoints([{cells:Array.from({length:n},(_,i)=>i)}])),[30,60,100,150,210]);
assert.equal(E.matchPoints([{cells:[0,1,2]},{cells:[2,9,16]}]),50,'intersection counts each gem once');
{
 const s=E.create(11,'word-points');
 assert.equal(E.awardWord(s,0,true),20);assert.equal(E.awardWord(s,0,true),0);
 assert.equal(E.awardWord(s,1,false),0);assert.equal(E.awardWord(s,1,true),0);
 assert.equal(E.awardWord(s,s.wordCount,true),0);assert.equal(s.wordPoints,20);assert.equal(s.score,20);
 for(let i=2;i<5;i++)assert.equal(E.awardWord(s,i,true),20);
 assert.equal(s.score,80);assert.equal(s.wordPoints,80);
}
{
 const s=E.create(1,'last-word');s.moves=0;s.score=s.target-20;
 assert.equal(E.finish(s).won,false);assert.equal(E.awardWord(s,0,true),20);assert.equal(s.finished.won,true);assert.equal(s.finished.score,s.target);
}
{
 const s=E.create(2,'match-score');const before=s.score,r=E.swap(s,...E.findMove(s));
 assert.equal(s.score-before,r.steps.filter(x=>x.t==='clear').reduce((n,x)=>n+x.points,0));
}
console.log('PASS crystal score: longer runs, intersections, answer bonuses, duplicate protection and final-move rescue');

{
 const s=E.create(4,'bomb');const before=s.moves;
 for(let i=0;i<s.wordCount;i++)assert.equal(E.awardWord(s,i,true),20);
 const r=E.wordBomb(s);assert.ok(r.ok);assert.ok(r.steps.some(x=>x.cleared?.length>=9));assert.equal(s.moves,before);assert.equal(E.wordBomb(s).ok,false);invariant(s);
}
{
 const s=E.create(1,'rescue');s.moves=0;s.score=s.target-60;E.finish(s);
 assert.equal(E.canRescue(s),true);assert.equal(E.awardWord(s,s.wordCount,true),0);assert.equal(E.startRescue(s),true);assert.equal(E.startRescue(s),false);
 for(let i=s.wordCount;i<s.wordCount+3;i++)assert.equal(E.awardWord(s,i,true),20);
 assert.equal(s.finished.won,true);assert.equal(s.wordPoints,60);
}
{
 for(const L of E.LEVELS){const steps=L.wordSteps;assert.equal(steps.length,L.words);assert.equal(steps.at(-1),L.minMoves);assert.ok(steps.every((v,i)=>!i||v>steps[i-1]));}
 for(let seed=0;seed<30;seed++){const s=E.create(3,'plain-'+seed);for(let n=0;n<10;n++){const r=E.swap(s,...E.findMove(s));assert.ok(r.ok);assert.ok(s.cells.every(p=>!p.special));assert.ok(r.steps.filter(x=>x.t==='clear').every(x=>x.cleared.length>=3));}}
}
console.log('PASS plain pieces, progressive questions, automatic bomb and rescue');
{
 const s=E.create(1,'long-round');s.score=s.target+5000;
 assert.equal(E.finish(s),null);
 for(let n=1;n<=E.level(1).minMoves;n++){assert.ok(E.swap(s,...E.findMove(s)).ok);assert.equal(s.over,n===E.level(1).minMoves);}
 assert.equal(s.moves,E.ROUND_MOVES-E.level(1).minMoves);assert.equal(s.finished.stars,3);
}
console.log('PASS round pacing: 10–16 successful moves, no premature victory, progressive vocabulary checkpoints');

for(const id of [5,10,13,15])for(let seed=0;seed<12;seed++){const s=E.create(id,'ice-'+seed);for(const [k,v] of Object.entries(s.ice)){const n=Number(k),neighbor=n+1,before=E.clone(s);assert.equal(v,4);assert.equal(E.swap(s,n,neighbor).reason,'frozen');assert.deepEqual(s,before);assert.equal(E.validSwap(s,n,neighbor),false);}const fixed=Object.fromEntries(Object.keys(s.ice).map(k=>[k,s.cells[k].id]));E.shuffle(s);for(const k of Object.keys(s.ice))assert.equal(s.cells[k].id,fixed[k]);while(!s.over){const before={...s.ice},ids=Object.fromEntries(Object.keys(before).map(k=>[k,s.cells[k].id]));const res=E.swap(s,...E.findMove(s));assert.ok(res.ok);for(const [k,v] of Object.entries(s.ice)){assert.equal(s.cells[k].id,ids[k]);assert.ok(v<=before[k]);}invariant(s);}} 
console.log('PASS frozen pieces: no swapping, no gravity or shuffle movement, progressive thaw');
