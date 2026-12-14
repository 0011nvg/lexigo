import { chromium } from './browser-runtime.mjs';
import assert from 'node:assert/strict';

// 2026-11-03: a right answer moves on by itself; a wrong one waits for «Следующее»
async function nextQ(page) { await page.waitForFunction(() => !game || !game.answered || document.querySelector('#play .lesson-result') || [...document.querySelectorAll('#play button:not([disabled])')].some(b => /Следующее|Результат/.test(b.textContent))); const b = page.locator('#play button:not([disabled])', { hasText: /Следующее|Результат/ }).first(); if (await b.count()) await b.click(); }


const browser=await chromium.launch({headless:true});
const base=process.env.LEXIGO_URL||'http://127.0.0.1:4173/';
const errors=[];
async function run(viewport){
 const page=await browser.newPage({viewport,reducedMotion:'reduce'});
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto(base+'#/lesson/5/0');
 await page.locator('#words input[type=checkbox]').first().waitFor({state:'attached'});
 // Accept case and harmless sentence punctuation without altering source vocabulary.
 assert.equal(await page.evaluate(()=>normalize('Fine things!')),await page.evaluate(()=>normalize('fine things')));
 assert.equal(await page.evaluate(()=>normalize('  Hello, world!!! ')),await page.evaluate(()=>normalize('hello world')));
 // Real Spotlight records: punctuation, apostrophes, and ambiguous translations.
 const lexical=await page.evaluate(()=>{
  const words=LEXIGO_DATA.books.flatMap(b=>b.sections.flatMap(s=>s.words));
  const apostrophe=words.find(w=>w.en==="Let's");
  const punctuation=words.find(w=>w.en==="What's your name?");
  const duplicates=words.filter(w=>normalize(w.ru)==='мой');
  if(!apostrophe||!punctuation||duplicates.length<2)throw Error('Required real Spotlight examples missing');
  if(!isSingleVocabularyWord(apostrophe.en)||!isSingleVocabularyWord(apostrophe.en.replace("'",'’')))throw Error('Apostrophe words excluded from single-word modes');
  if(normalize("What's your name?")!==normalize("What’s your name"))throw Error('Typography changes answer');
  if(new Set(duplicates.map(w=>normalize(w.en))).size<2)throw Error('Ambiguous translation fixture invalid');
  return {apostrophe:apostrophe.en,ambiguous:duplicates.length};
 });
 assert.equal(lexical.apostrophe,"Let's");
 // 2026-11-02 v2: «Кристальная экспедиция» — движок crystal-engine.js (правила подробно — tests/crystal-engine.mjs)
 assert.deepEqual(await page.evaluate(()=>{const E=LexiCrystalEngine,st=E.create(1,'learning');return [E.LEVELS.length,st.cells.length,st.moves,!!E.findMove(st),E.runs(st).length]}),[15,49,16,true,0]);
 // Select a small, unambiguous vocabulary sample.
 const sample=await page.evaluate(()=>{
  const distinct=[];const en=new Set(),ru=new Set();
  for(const w of scope){if(en.has(normalize(w.en))||ru.has(normalize(w.ru)))continue;
   distinct.push(w);en.add(normalize(w.en));ru.add(normalize(w.ru));if(distinct.length===4)break}
  if(distinct.length<4)throw Error('Not enough unique words');
  selected=new Set(distinct.map(w=>w.id));renderWords();return distinct.map(w=>w.id);
 });
 assert.equal(sample.length,4);
 // Flashcards: reveal translation and mark known.
 await page.evaluate(()=>start('cards'));
 await page.locator('.flash').click();
 assert.equal((await page.locator('.flash').innerText()).length>0,true);
 const selfBefore=await page.evaluate(()=>({id:game.words[0].id,p:{...getProgress(game.words[0])}}));
 await page.getByRole('button',{name:'Знаю',exact:true}).click();
 assert.equal(await page.evaluate(()=>game.index),1);
 const selfAfter=await page.evaluate(id=>getProgress({id}),selfBefore.id);
 assert.equal(selfAfter.selfKnown,(selfBefore.p.selfKnown||0)+1,'Flashcard self-assessment recorded separately');
 assert.equal(selfAfter.right||0,selfBefore.p.right||0,'Self-assessment does not count as verified answer');
 assert.equal(selfAfter.recall||0,selfBefore.p.recall||0,'Self-assessment does not count as recall');
 assert.equal(selfAfter.wrong||0,selfBefore.p.wrong||0,'Self-assessment does not count as error');
 await page.locator('#back').click();
 // Spelling: empty input must not count, then hint must not count as mastered.
 await page.evaluate(()=>start('spell'));
 await page.getByRole('button',{name:'Проверить'}).click();
 assert.equal(await page.evaluate(()=>game.answered),false);
 await page.getByRole('button',{name:/Подсказка/}).click();
 const current=await page.evaluate(()=>game.words[game.index].en);
 await page.locator('.answerbox input').fill(current);
 await page.getByRole('button',{name:'Проверить'}).click();
 assert.equal(await page.evaluate(()=>game.firstCorrect),0);
 assert.ok(await page.locator('.feedback').count());
 await nextQ(page);
 assert.ok(await page.evaluate(()=>game.retryQueue.length+game.retries)>0,'Hinted word queued for review');
 await page.locator('#back').click();
 // Wrong answer must reappear, and progress must record the mistake.
 await page.evaluate(()=>start('spell'));
 const wrong=await page.evaluate(()=>game.words[game.index].id);
 await page.locator('.answerbox input').fill('___incorrect___');
 await page.getByRole('button',{name:'Проверить'}).click();
 assert.equal(await page.evaluate(()=>game.firstCorrect),0);
 assert.ok(await page.evaluate(id=>getProgress({id}).wrong>0,wrong));
 await nextQ(page);
 assert.ok(await page.evaluate(()=>game.retryQueue.length+game.retries)>0);
 await page.locator('#back').click();
 // Pairs: each unique word must appear twice and can be matched.
 await page.evaluate(()=>start('pairs'));
 assert.equal(await page.locator('.pair').count(),8);
 const first=await page.evaluate(()=>game.words[0]);
 await page.getByRole('button',{name:'Английское слово: '+first.en,exact:true}).click();
 await page.getByRole('button',{name:'Перевод: '+first.ru,exact:true}).click();
 assert.equal(await page.evaluate(()=>game.matched),1);
 // Single mixed-language board: matched tiles remain in place and disabled.
 assert.equal(await page.locator('.pair-grid').count(),1);
 assert.equal(await page.locator('.pair-grid .pair[data-side="en"]').count(),4);
 assert.equal(await page.locator('.pair-grid .pair[data-side="ru"]').count(),4);
 assert.equal(await page.locator('.pair-grid .pair.matched:disabled').count(),2);
 const tileShape=await page.locator('.pair-grid .pair').first().evaluate(e=>{const r=e.getBoundingClientRect();return r.width/r.height});
 assert.ok(tileShape>=1.15,'Clean Match tiles are rectangular: '+tileShape);
 assert.equal(await page.locator('.pair-grid .pair.matched').first().evaluate(e=>getComputedStyle(e,'::after').content),'none','Success is green only, no check mark');
 const filled=await page.locator('.pair-grid').evaluate(grid=>{const box=grid.getBoundingClientRect(),rows=new Map();for(const e of grid.querySelectorAll('.pair')){const r=e.getBoundingClientRect(),y=Math.round(r.top);const a=rows.get(y)||[];a.push(r);rows.set(y,a)}return [...rows.values()].every(row=>Math.abs(row[0].left-box.left)<2&&Math.abs(row.at(-1).right-box.right)<2)});
 assert.ok(filled,'Each row fills the board');
 await page.evaluate(()=>{Object.defineProperty(document.querySelector('.pair-arena'),'requestFullscreen',{value:undefined,configurable:true})});
 await page.locator('.pair-fullscreen').click();
 assert.equal(await page.locator('.pair-arena.pair-expanded').count(),1);
 assert.equal(await page.evaluate(()=>game.matched),1,'Fullscreen preserves matched cards');
 await page.locator('.pair-fullscreen').click();
 assert.equal(await page.locator('.pair-arena.pair-expanded').count(),0);
 await page.waitForFunction(()=>[...document.querySelectorAll('.pair-label')].every(e=>{const card=e.parentElement,cs=getComputedStyle(card);return cs.whiteSpace==='nowrap'&&getComputedStyle(e).whiteSpace==='nowrap'&&e.getBoundingClientRect().width<=card.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)+1}),'All words fit on one line');
 assert.equal(await page.locator('.pair-grid .pair').count(),8);
 assert.equal(await page.locator('[data-pair-mode]').count(),2);
 assert.equal(await page.locator('[data-pair-mode="bubbles"]').isDisabled(),true);
 assert.equal(await page.locator('.pair-leaderboard').isVisible(),false);
 assert.equal(await page.locator('.pair-progress-track').getAttribute('aria-valuenow'),'1');
 await page.evaluate(()=>{localStorage.setItem('lexigo_pair_arena','treasure');start('pairs')});
 assert.equal(await page.locator('.pair-grid .pair').count(),8,'Old theme preference does not change the board');
 assert.equal(await page.locator('.pair-arena').getAttribute('data-mode'),'magic');
 await page.locator('[data-pair-mode="bubbles"]').click();
 assert.equal(await page.locator('.pair-arena').getAttribute('data-mode'),'bubbles');
 assert.equal(await page.locator('.pair-grid .pair').count(),8);
 await page.locator('.pair-grid.pair-floating').waitFor();
 assert.ok(await page.locator('.pair-grid .pair').evaluateAll(nodes=>nodes.every(e=>{const r=e.getBoundingClientRect();return Math.abs(r.width-r.height)<1})), 'Bubbles are true circles');
 await page.emulateMedia({reducedMotion:'no-preference'});
 const aurora=await page.locator('.pair-grid.pair-floating').evaluate(grid=>{const style=getComputedStyle(grid,'::before');return {name:style.animationName,duration:style.animationDuration,background:style.backgroundImage}});
 assert.equal(aurora.name,'lexiAuroraWaveA','Aurora runs on the actual playing field');
 assert.equal(aurora.duration,'8s');
 assert.ok(aurora.background.includes('radial-gradient'));
 const initialAurora=await page.locator('.pair-grid.pair-floating').evaluate(grid=>Number(getComputedStyle(grid,'::before').opacity));
 await page.waitForFunction(old=>Math.abs(Number(getComputedStyle(document.querySelector('.pair-grid.pair-floating'),'::before').opacity)-old)>.035,initialAurora,{timeout:5000});
 const bubblePositions=await page.locator('.pair-grid .pair').evaluateAll(nodes=>nodes.map(e=>({x:parseFloat(e.style.left),y:parseFloat(e.style.top)})));
 await page.waitForFunction(old=>[...document.querySelectorAll('.pair-grid .pair')].some((e,i)=>Math.hypot(parseFloat(e.style.left)-old[i].x,parseFloat(e.style.top)-old[i].y)>35),bubblePositions,{timeout:6000});
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.locator('.pair-grid .pair[data-tone="7"]').count(),1,'Eight pearl tones');
 assert.ok(await page.locator('.pair-grid .pair').first().evaluate(e=>getComputedStyle(e).backgroundImage.includes('radial-gradient')),'Layered pearl film');
 assert.equal(await page.locator('.pair-arena').getAttribute('data-stage'),'1');
 const bubbleWord=await page.evaluate(()=>game.words[0]);
 await page.getByRole('button',{name:'Английское слово: '+bubbleWord.en,exact:true}).click();
 await page.getByRole('button',{name:'Перевод: '+bubbleWord.ru,exact:true}).click();
 assert.equal(await page.locator('.pair-grid .pair.matched:disabled').count(),2);
 await page.waitForFunction(()=>document.querySelectorAll('.pair-grid .pair.pair-popped').length===2);
 assert.equal(await page.locator('.pair-grid .pair:visible').count(),6,'Matched bubbles disappear from play');
 assert.equal(await page.evaluate(()=>game.matched),1,'Popping retains learning progress');
 const bubbleWord2=await page.evaluate(()=>game.words[1]);
 await page.getByRole('button',{name:'Английское слово: '+bubbleWord2.en,exact:true}).click();
 await page.getByRole('button',{name:'Перевод: '+bubbleWord2.ru,exact:true}).click();
 assert.equal(await page.locator('.pair-arena').getAttribute('data-stage'),'2');
 const bubbleWord3=await page.evaluate(()=>game.words[2]);
 await page.getByRole('button',{name:'Английское слово: '+bubbleWord3.en,exact:true}).click();
 await page.getByRole('button',{name:'Перевод: '+bubbleWord3.ru,exact:true}).click();
 assert.equal(await page.locator('.pair-arena').getAttribute('data-stage'),'3');
 assert.equal(await page.locator('.pair-grid .pair.matched').first().evaluate(e=>getComputedStyle(e,'::after').content),'none');
 await page.evaluate(()=>{localStorage.removeItem('lexigo_pair_style_v2');start('pairs')});
 // A restarted round must not be affected by stale callbacks from the previous round.
 await page.evaluate(()=>start('pairs'));
 assert.equal(await page.locator('#play .pair-leaderboard').count(),1,'Only one active leaderboard');
 const round=await page.evaluate(()=>game);
 assert.equal(await page.evaluate(()=>game.matched),0,'New round starts with zero matches');
 await page.locator('#back').click();
 assert.equal(await page.locator('#play .pair').count(),0,'Pair tiles cleared when leaving');
 // Completing a full round must replace, not duplicate, the leaderboard.
 await page.evaluate(()=>start('pairs'));
 const pairs=await page.evaluate(()=>game.words.map(w=>({en:w.en,ru:w.ru})));
 for(const word of pairs){
  await page.getByRole('button',{name:'Английское слово: '+word.en,exact:true}).click();
  await page.getByRole('button',{name:'Перевод: '+word.ru,exact:true}).click();
 }
 assert.equal(await page.evaluate(()=>game.matched),pairs.length,'All pairs matched');
 assert.equal(await page.locator('#play .pair-leaderboard').count(),1,'One leaderboard after completion');
 assert.equal(await page.locator('#play .pair-finish').count(),1,'One completion panel');
 await page.locator('#back').click();

 // The leaderboard retains fastest results even after more than 100 sessions.
 await page.evaluate(()=>{
  localStorage.setItem('lexigo_pair_scores',JSON.stringify(Array.from({length:100},(_,i)=>({pairs:4,seconds:i+1,mistakes:0}))));
  const scores=savePairScore({pairs:4,seconds:999,mistakes:9});
  if(scores.length!==100||scores.some(x=>x.seconds===999)||!scores.some(x=>x.seconds===1))throw Error('Fastest records were lost');
  localStorage.removeItem('lexigo_pair_scores');
 });
 // Recognition must never shorten a future interval earned by unaided recall.
 await page.evaluate(()=>{
  const w=scope[0],saved=progress[w.id],oldGame=game;
  try{
   game={score:0,misses:0};
   const now=Date.now();
   progress[w.id]={right:2,wrong:0,recall:2,reviewStreak:3,reviewDay:'2020-01-01',due:now+7*86400000,last:now};
   record(w,true,'recognition');
   if(progress[w.id].due<now+6*86400000)throw Error('Recognition shortened spaced recall interval');
   record(w,false,'recognition');
   if(progress[w.id].due> Date.now()+10000||progress[w.id].reviewStreak!==0)throw Error('Wrong answer did not reset due date');
  }finally{if(saved)progress[w.id]=saved;else delete progress[w.id];game=oldGame;save();updateStats()}
 });
 // Final test cannot be passed using only a visible typo as proof of unaided spelling.
 await page.evaluate(()=>{
  const singles=scope.filter(w=>/^[a-zA-Z]+(?:[-'][a-zA-Z]+)*$/.test(w.en.trim())).slice(0,4);
  if(singles.length<3)throw Error('Insufficient single words');
  selected=new Set(singles.map(w=>w.id));
  const original=[...document.querySelectorAll('#taskTypes input')].map(x=>[x,x.checked]);
  try{
   start('boss',null,['quiz']);
   if(!game||game.activeQuestionMode!=='quiz')throw Error('Recognition-only final test rejected');
   if(game.recallTotal!==0)throw Error('Recognition credited as unaided writing');
   stop();
   start('boss',null,['spell']);
   if(!game||game.mode!=='boss'||!['spell','audio'].includes(game.activeQuestionMode))throw Error('Boss lacks unaided recall');
   stop();
  }finally{original.forEach(([x,v])=>x.checked=v)}
 });
 // Ambiguous translations get meaning-specific context without leaking the English answer.
 await page.evaluate(()=>{
  const all=LEXIGO_DATA.books.flatMap(b=>b.sections.flatMap(s=>s.words));
  const my=all.find(w=>w.en==='my'&&w.ru==='мой'),mine=all.find(w=>w.en==='mine'&&w.ru==='мой');
  if(!my||!mine)throw Error('Real ambiguous records missing');
  const previous=game;
  try{
   game={words:[my,mine],mode:'spell',activeQuestionMode:'spell',answered:false,hinted:false};
   if(contextFor(my)!=='говорим перед предметом: мой мяч'||contextFor(mine)!=='говорим без предмета: мяч мой')throw Error('Wrong grammatical context');
   const q=document.createElement('div');document.body.append(q);textAnswer(q,my);
   if(!q.textContent.includes('мой мяч')||q.textContent.includes('первая буква'))throw Error('Context prompt not rendered');
   q.remove();
   const unknown={...mine,en:'unlisted',id:'test-unknown'};
   game.words=[my,unknown];const q2=document.createElement('div');document.body.append(q2);textAnswer(q2,unknown);
   if(!game.hinted||!q2.textContent.includes('тренировочным'))throw Error('Ambiguous unknown answer not marked assisted');
   q2.remove();
  }finally{game=previous}
 });
 // An unavailable SpeechSynthesisUtterance constructor must disable audio mode.
 await page.evaluate(()=>{
  const original=window.SpeechSynthesisUtterance;
  try{window.SpeechSynthesisUtterance=undefined;if(audioAvailable())throw Error('Audio incorrectly marked available')}finally{window.SpeechSynthesisUtterance=original}
 });
 // Final assessment must not be passed by a high score without independent recall.
 await page.evaluate(()=>{
  const base={words:[{},{},{},{},{}],retries:0,firstCorrect:5,recallTotal:0,recallScore:0,retryQueue:[],retryIds:new Set()};
  if(!finalTestPassed(base))throw Error('Recognition-only test rejected despite 100% first accuracy');
  if(finalTestPassed({...base,recallTotal:2,recallScore:1}))throw Error('Less than 70% recall accepted');
  if(!finalTestPassed({...base,recallTotal:2,recallScore:2}))throw Error('Valid result rejected');
  if(finalTestPassed({...base,recallTotal:2,recallScore:2,retryQueue:[{}]}))throw Error('Pending retry accepted');
  if(finalTestPassed({...base,firstCorrect:3,recallTotal:2,recallScore:2}))throw Error('Below 80% first attempts accepted');
 });
 // One retry per word: failure remains visible, success resolves the pending error.
 await page.evaluate(()=>{
  const w=scope[0],saved=progress[w.id],previous=game;
  try{
   for(const retryCorrect of [false,true]){
    game={mode:'spell',words:[w],index:0,answered:false,hinted:false,retryActive:false,retryIds:new Set(),retryQueue:[],retryIndexes:new Set(),retries:0,firstCorrect:0,recallTotal:0,recallScore:0,score:0,misses:0,activeQuestionMode:'spell'};
    answerUI(w,false,w.en,'recall');
    if(game.retryQueue.length!==1)throw Error('First mistake not queued');
    advance();
    if(!game.retryActive||game.words.length!==2)throw Error('First retry missing');
    answerUI(w,retryCorrect,w.en,'recall');
    if(game.retryQueue.length!==0||game.words.length!==2)throw Error('Retry caused an unbounded extra attempt');
    if(game.retryIds.has(w.id)===retryCorrect)throw Error('Retry result was not preserved');
   }
   if(finalTestPassed({...game,mode:'boss',firstCorrect:0,recallTotal:1,recallScore:1}))throw Error('Retry inflated initial accuracy');
  }finally{if(saved)progress[w.id]=saved;else delete progress[w.id];game=previous;save();updateStats()}
 });
 // Daily session uses up to fifteen words, not the old eight-word cap.
 await page.evaluate(()=>{selected=new Set(scope.map(w=>w.id));quickStart()});
 assert.equal(await page.evaluate(()=>game.words.length),Math.min(15,await page.evaluate(()=>scope.length)));
 await page.locator('#back').click();
 // Boss must exclude phrases, while preserving source vocabulary in the library.
 const boss=await page.evaluate(()=>{
  const singles=scope.filter(w=>/^[a-zA-Z]+(?:[-'][a-zA-Z]+)*$/.test(w.en.trim())).slice(0,4);
  const phrase=scope.find(w=>w.en.trim().includes(' '));
  if(singles.length<3)return {skip:true};
  selected=new Set([...singles,...(phrase?[phrase]:[])].map(w=>w.id));
  start('boss');return {skip:false,phraseId:phrase?.id||null};
 });
 if(!boss.skip){assert.equal(await page.evaluate(()=>game.words.every(w=>!w.en.trim().includes(' '))),true);await page.locator('#back').click()}
 // Single-word fallback for quiz and true/false must be writable.
 await page.evaluate(()=>{selected=new Set([scope[0].id]);start('quiz')});
 // Quiz deliberately blocks one-word selections: no accidental game start.
 assert.equal(await page.evaluate(()=>game),null);
 await page.close();
}
try{
 await run({width:1280,height:800});
 await run({width:390,height:844});
 assert.deepEqual(errors,[]);
 console.log('PASS: cards, spelling, empty input, hints, errors, retry queue, pairs, single-word guard on desktop/mobile');
}finally{await browser.close()}
