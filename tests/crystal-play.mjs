// Crystal v4 browser contract; run against the isolated local server.
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
mkdirSync('test-results/crystal-themes',{recursive:true});
import {chromium} from './browser-runtime.mjs';
import {webkit} from 'playwright';
const BASE=process.env.LEXIGO_URL||'http://127.0.0.1:4173/index.html';
for(const [name,engine] of [['chromium',chromium],...(process.env.LEXIGO_WEBKIT?[['webkit',webkit]]:[])]){
 const browser=await engine.launch({headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.goto(BASE+'#/lesson/2/3/play/crystals');
  await page.locator('#cqBoard').waitFor();await page.locator('.cq-tools button',{hasText:'Пауза'}).click();await page.locator('.cq-pause').getByRole('button',{name:'Карта уровней',exact:true}).click();assert.equal(await page.locator('.cq-level').count(),50);assert.equal(await page.locator('.cq-level:disabled').count(),49);assert.equal(await page.locator('.cq-world-group').count(),5);
  await page.locator('.cq-level[data-level="1"]').click();
  assert.equal(await page.locator('.cq-gem').count(),49);assert.equal(await page.locator('#cqMoves').innerText(),'10');
  assert.equal(await page.locator('.cq-gem-art image').count(),49);assert.equal(await page.locator('.cq-ice-mark').count(),0);
  assert.ok(await page.evaluate(async()=>{const imgs=await Promise.all(Array.from({length:6},(_,i)=>new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(im.naturalWidth===200&&im.naturalHeight===200);im.onerror=()=>resolve(false);im.src='assets/crystal-v3/gem-'+i+'.png';})));return imgs.every(Boolean);}));
  const initial=await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state()));
  const pickTheme=async id=>{await page.locator('.cq-hud-end .cq-theme-toggle').click();await page.locator('.cq-theme-dialog').waitFor();assert.equal(await page.locator('.cq-theme-card').count(),4);await page.locator('.cq-theme-card[data-theme="'+id+'"]').click();await page.waitForFunction(theme=>document.getElementById('play').dataset.cqTheme===theme&&!document.querySelector('.cq-theme-dialog'),id);};
  for(const id of ['christmas','gingerbread','candy','crystal']){await pickTheme(id);assert.equal(await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state())),initial);assert.ok(await page.evaluate(()=>[...document.querySelectorAll('.cq-gem-art image')].every(e=>e.getAttribute('href').includes(document.getElementById('play').dataset.cqTheme==='crystal'?'crystal-v3':document.getElementById('play').dataset.cqTheme+'/'))));}
  await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>document.getElementById('play').classList.contains('cq-expanded'));
  assert.equal(await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state())),initial);
  const expandedBoard=await page.locator('#cqBoard').boundingBox();const viewport=await page.evaluate(()=>({w:innerWidth,h:innerHeight}));assert.ok(expandedBoard.width>=Math.min(viewport.w-16,viewport.h-54)-8,`fullscreen board must fill available space: ${JSON.stringify({expandedBoard,viewport})}`);
  assert.equal(await page.locator('.cq-tools').isVisible(),false);assert.equal(await page.locator('.cq-help').isVisible(),false);
  assert.equal(await page.locator('.cq-friend').isVisible(),false);
  const hud=await page.locator('.cq-hud').boundingBox();assert.ok(hud.y>=expandedBoard.y+expandedBoard.height-4&&hud.height<=36,'compact bottom HUD');
  assert.ok(Math.abs(expandedBoard.x+expandedBoard.width/2-viewport.w/2)<12,'fullscreen field centered horizontally');
  assert.ok(await page.evaluate(()=>getComputedStyle(document.getElementById('play')).backgroundImage.includes('starfield.svg')));
  await page.screenshot({path:'test-results/crystal-themes/'+name+'-desktop-crystal.png'});
  await pickTheme('christmas');assert.equal(await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state())),initial);await page.screenshot({path:'test-results/crystal-themes/'+name+'-desktop-christmas.png'});
  await pickTheme('crystal');
  await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>!document.getElementById('play').classList.contains('cq-expanded'));
  assert.equal(await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state())),initial);
  assert.equal(await page.locator('.cq-tools').isVisible(),true);
  assert.ok(await page.evaluate(()=>{const p=document.querySelector('.cq-play'),stage=p.querySelector('.cq-stage');const original=getComputedStyle(stage).backgroundImage;p.classList.replace('cq-world-sapphire','cq-world-ruby');const other=getComputedStyle(stage).backgroundImage;p.classList.replace('cq-world-ruby','cq-world-sapphire');return original===other&&original.includes('starfield.svg');}));
  const board=await page.locator('#cqBoard').boundingBox();assert.ok(board.width>=265, 'desktop board should be large enough');const bottom=await page.locator('.cq-tools').boundingBox();assert.ok(board.width>=500, 'desktop board uses the available screen space');
  await page.evaluate(()=>LexiCrystalQuest.state().target=1e9);
  const idle=()=>page.waitForFunction(()=>!LexiCrystalQuest.debug().busy||document.querySelector('.cq-word'));
  const words=async()=>{while(await page.locator('.cq-word .question').count()){const info=await page.evaluate(()=>{const g=LexiCrystalQuest.debug(),i=g.answers.length,w=g.askedWords[i],q=document.querySelector('.cq-word .question');return {i,en:w.en,ru:w.ru,proposed:q.querySelector('h2')?.nextElementSibling?.textContent};});const answer=info.i%3===0?(info.proposed===info.ru?'✓ Верно':'✕ Неверно'):info.i%3===1?info.ru:info.en;await page.locator('.cq-word .question').getByRole('button',{name:answer,exact:true}).click();assert.equal(await page.locator('.cq-word .feedback').getAttribute('data-result'),'ok');await page.locator('.cq-continue').click();await idle();}await idle();};
  const move=async pair=>{for(const i of pair)await page.locator('.cq-gem[data-i="'+i+'"]').click();await idle();if(await page.locator('.cq-word').count())await words();};
  const bad=await page.evaluate(()=>{const s=LexiCrystalQuest.state(),E=LexiCrystalEngine;for(let a=0;a<s.n;a++)for(const b of [a+1,a+s.size])if(E.neighbors(s,a,b)&&!E.validSwap(s,a,b))return [a,b];});
  const before=await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state()));await move(bad);assert.equal(await page.evaluate(()=>JSON.stringify(LexiCrystalQuest.state())),before);assert.match(await page.locator('#cqMessage').innerText(),/Ход сохранён|ход сохранён/);
  await page.locator('.cq-tools button',{hasText:'Подсказка'}).click();assert.equal(await page.locator('.cq-gem.hint').count(),2);
  const good=await page.evaluate(()=>LexiCrystalEngine.findMove(LexiCrystalQuest.state()));
  await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>document.getElementById('play').classList.contains('cq-expanded'));await page.locator('.cq-gem[data-i="'+good[0]+'"]').scrollIntoViewIfNeeded();
  const from=await page.locator('.cq-gem[data-i="'+good[0]+'"]').boundingBox(),to=await page.locator('.cq-gem[data-i="'+good[1]+'"]').boundingBox();
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});await page.waitForFunction(()=>document.querySelector('.cq-gem.dragging'));await page.screenshot({path:'/tmp/crystal-drag.png'});assert.equal(await page.locator('.cq-gem.dragging').count(),1);await page.mouse.up();await page.locator('.cq-points-pop').waitFor();assert.match(await page.locator('.cq-points-pop strong').innerText(),/^\+\d+$/);await idle();
  await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>!document.getElementById('play').classList.contains('cq-expanded'));await page.screenshot({path:'/tmp/lexi-crystals-polished.png'});assert.equal(await page.locator('#cqMoves').innerText(),'9');assert.ok(Number(await page.locator('#cqScore').innerText())>=30);
  await page.locator('.cq-tools button',{hasText:'Пауза'}).click();await page.locator('.cq-pause button',{hasText:'Продолжить'}).click();await idle();
  // Finish, advance and retry while remaining fullscreen; no Escape required.
  await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>document.getElementById('play').classList.contains('cq-expanded'));
  await page.evaluate(()=>{const s=LexiCrystalQuest.state();s.moves=1;s.target=s.score+1;});await move(await page.evaluate(()=>LexiCrystalEngine.findMove(LexiCrystalQuest.state())));
  await page.locator('.crystal-result:not(.lost)').waitFor();assert.equal(await page.locator('#play').getAttribute('data-cq-view'),'result');assert.ok(await page.locator('#play.cq-expanded').count());assert.match(await page.locator('.crystal-result').innerText(),/За английский:/);assert.equal(await page.evaluate(()=>LexiCrystalQuest.state().wordPoints),100);assert.equal(await page.evaluate(()=>LexiCrystalQuest.state().bombUsed),true);assert.ok(await page.getByRole('button',{name:'Следующий уровень →',exact:true}).isVisible());
  const checkPrimary=async()=>{const r=await page.locator('.cq-result-primary button').evaluate(b=>{const x=b.getBoundingClientRect(),root=document.getElementById('play').getBoundingClientRect();return {top:x.top,bottom:x.bottom,left:x.left,right:x.right,h:innerHeight,w:innerWidth,rootBottom:root.bottom,clickable:b.contains(document.elementFromPoint(x.x+x.width/2,x.y+x.height/2))};});assert.ok(r.top>=0&&r.bottom<=Math.min(r.h,r.rootBottom)+1&&r.left>=0&&r.right<=r.w&&r.clickable,JSON.stringify(r));};
  await checkPrimary();
  // Native fullscreen windows cannot be resized by Chromium. Check the real native next button here; compact viewport is tested separately below.
  await page.getByRole('button',{name:'Следующий уровень →',exact:true}).click();await page.locator('#cqBoard').waitFor();assert.equal(await page.locator('#play').getAttribute('data-cq-view'),'board');assert.ok(await page.locator('#play.cq-expanded').count());assert.equal(await page.locator('.cq-tools').isVisible(),false);
  await page.evaluate(()=>{const s=LexiCrystalQuest.state();s.moves=1;s.target=1e9;});await move(await page.evaluate(()=>LexiCrystalEngine.findMove(LexiCrystalQuest.state())));
  await page.locator('.crystal-result.lost').waitFor();assert.match(await page.locator('.crystal-result').innerText(),/Ходы закончились/);
  await checkPrimary();await page.screenshot({path:'test-results/crystal-themes/'+name+'-desktop-result.png'});await page.getByRole('button',{name:'Повторить уровень',exact:true}).click();assert.equal(await page.locator('#cqMoves').innerText(),'10');assert.ok(await page.locator('#play.cq-expanded').count());await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>!document.getElementById('play').classList.contains('cq-expanded'));assert.equal(await page.locator('.cq-tools').isVisible(),true);
  await page.waitForFunction(()=>!document.fullscreenElement);
  // A dead board recovers without using a move.
  await page.evaluate(()=>{const s=LexiCrystalQuest.state();s.cells.forEach((p,i)=>p.c=(i%7+Math.floor(i/7))%5);});
  await page.locator('.cq-tools button',{hasText:'Подсказка'}).click();assert.equal(await page.locator('#cqMoves').innerText(),'10');assert.ok(await page.evaluate(()=>!!LexiCrystalEngine.findMove(LexiCrystalQuest.state())));
  await page.reload();await page.locator('#cqBoard').waitFor();await page.locator('.cq-tools button',{hasText:'Пауза'}).click();await page.locator('.cq-pause').getByRole('button',{name:'Карта уровней',exact:true}).click();assert.equal(await page.locator('.cq-level[data-level="2"]').isEnabled(),true,'unlocked level survives reload');
  // Test a stone level through the same public level selector after fixture unlock.
  await page.evaluate(()=>{const key='lexigo_crystal_v4';const data=JSON.parse(localStorage.getItem(key));data.levels[2]={won:true,stars:1,best:650};data.levels[3]={won:true,stars:1,best:650};localStorage.setItem(key,JSON.stringify(data));});await page.reload();await page.locator('#cqBoard').waitFor();assert.equal(await page.locator('.cq-frozen').count(),1);assert.equal(await page.locator('.cq-ice-mark').count(),1);assert.equal(await page.locator('.cq-rock').count(),0);await page.locator('.cq-legend-toggle').click();await page.getByRole('button',{name:'Понятно',exact:true}).click();
  const ice=await page.locator('.cq-frozen').getAttribute('aria-label');assert.match(ice,/лёд/);assert.equal(await page.locator('#cqMoves').innerText(),'10');
  for(const width of [390,360]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no horizontal scroll');const box=await page.locator('#cqBoard').boundingBox();assert.ok(box.width/7>=38);const tools=await page.locator('.cq-tools').boundingBox();assert.ok(box.width>=width-60,`board uses phone width: width=${width}, board=${box.width}`);}
  await page.locator('.cq-tools button',{hasText:'Сначала'}).click();assert.equal(await page.locator('.cq-frozen').count(),0);assert.equal(await page.evaluate(()=>LexiCrystalQuest.state().level),1);await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{Object.defineProperty(document.getElementById('play'),'requestFullscreen',{value:undefined,configurable:true});});await pickTheme('gingerbread');await page.locator('.cq-hud-end .cq-fullscreen').click();await page.waitForFunction(()=>document.getElementById('play').classList.contains('cq-expanded'));await page.screenshot({path:'test-results/crystal-themes/'+name+'-phone-gingerbread.png'});
  await pickTheme('candy');await page.screenshot({path:'test-results/crystal-themes/'+name+'-phone-candy.png'});
  await page.setViewportSize({width:1024,height:540});await page.evaluate(()=>{const s=LexiCrystalQuest.state();s.moves=1;s.target=s.score+1;});await move(await page.evaluate(()=>LexiCrystalEngine.findMove(LexiCrystalQuest.state())));await page.locator('.crystal-result:not(.lost)').waitFor();await checkPrimary();await page.screenshot({path:'test-results/crystal-themes/'+name+'-short-result.png'});await page.getByRole('button',{name:'Следующий уровень →',exact:true}).click();assert.ok(await page.locator('#play.cq-expanded').count());
  await page.reload();await page.locator('#cqBoard').waitFor();assert.equal(await page.locator('#play').getAttribute('data-cq-theme'),'candy');assert.deepEqual(errors,[]);console.log('PASS '+name+': four themes, state preservation, fullscreen transitions, short result, phone, persistence');
 }finally{await browser.close();}
}
