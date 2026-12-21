import { chromium } from './browser-runtime.mjs';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
for(const [name,width,height] of [['desktop',1280,720],['phone',390,844],['short',1024,600]]){
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/index.html#/lesson/2/3/play/crystals');await page.locator('#cqBoard').waitFor();await page.evaluate(()=>LexiCrystalQuest.state().target=1e9);
 const steps=await page.evaluate(()=>LexiCrystalEngine.level(1).wordSteps);
 for(let i=0;i<steps.length;i++){
  const count=steps[i]-(steps[i-1]||0);
  for(let n=0;n<count;n++){await page.waitForFunction(()=>!LexiCrystalQuest.debug().busy);await page.evaluate(()=>{LexiCrystalQuest.tryMove(...LexiCrystalEngine.findMove(LexiCrystalQuest.state()));});await page.waitForFunction(()=>!LexiCrystalQuest.debug().busy||!!document.querySelector('.cq-word'));if(n<count-1)assert.equal(await page.locator('.cq-word').count(),0);}
  assert.equal(await page.evaluate(()=>LexiCrystalQuest.state().movesUsed),steps[i]);
  await page.locator('.cq-word').waitFor();assert.match(await page.locator('#cqWordTitle').innerText(),new RegExp(`Задание ${i+1} из 6`));
  const rect=await page.locator('.cq-word-card').evaluate(e=>({h:e.scrollHeight,c:e.clientHeight}));assert.ok(rect.h<=rect.c+1,`${name} scroll on question ${i+1}: ${JSON.stringify(rect)}`);
  const info=await page.evaluate(()=>{const w=LexiCrystalQuest.debug().words[LexiCrystalQuest.debug().answers.length];const q=document.querySelector('.cq-word .question');return {kind:LexiCrystalQuest.debug().questionKind,en:w.en,ru:w.ru,proposed:q.querySelector('h2')?.nextElementSibling?.textContent,buttons:[...q.querySelectorAll('button')].map(x=>x.textContent.trim())}});
  let label=info.kind==='truefalse'?(info.proposed===info.ru?'✓ Верно':'✕ Неверно'):info.kind==='quiz'?info.ru:info.en;
  if(i===0){
   const wrong=info.buttons.find(x=>x!==label);assert.ok(wrong,'wrong choice exists');
   const deadline=await page.evaluate(()=>LexiCrystalQuest.debug().clock.snapshot.deadline);
   await page.locator('.cq-word .question').getByRole('button',{name:wrong,exact:true}).click();
   assert.equal(await page.locator('.cq-word .feedback').getAttribute('data-result'),'miss');
   assert.equal(await page.locator('.cq-continue').count(),0,'wrong answer must not advance');
   assert.equal(await page.evaluate(()=>LexiCrystalQuest.debug().clock.snapshot.deadline),deadline,'retry must not reset deadline');
  }
  if(info.kind==='spell'){const input=page.locator('.cq-word .question input');await input.fill(label);await input.press('Enter');}else await page.locator('.cq-word .question').getByRole('button',{name:label,exact:true}).click();await page.locator('.cq-continue').waitFor();
  const end=await page.locator('.cq-continue').boundingBox();assert.ok(end.y+end.height<=height+1,`${name} continue offscreen`);
  await page.locator('.cq-continue').click();
 }
 await page.waitForFunction(()=>!LexiCrystalQuest.debug().busy);
 await page.evaluate(()=>{const s=LexiCrystalQuest.state();s.moves=1;s.target=1e9;});await page.evaluate(()=>{LexiCrystalQuest.tryMove(...LexiCrystalEngine.findMove(LexiCrystalQuest.state()));});await page.locator('.crystal-result').waitFor();
 assert.match(await page.locator('.crystal-result').innerText(),/Верных ответов:\s*5 из 6/);assert.equal(await page.evaluate(()=>LexiCrystalQuest.state().wordPoints),120);
 await page.getByRole('button',{name:'Повторить уровень',exact:true}).click();assert.equal(await page.locator('.cq-gem').count(),49);assert.deepEqual(errors,[]);console.log('PASS',name,'six mixed questions, error, reward, result, retry, layout');await ctx.close();
}
await browser.close();
