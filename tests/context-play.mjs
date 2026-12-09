import {useFakeCloud} from './fake-cloud.mjs';import assert from 'node:assert/strict';import {chromium} from './browser-runtime.mjs';
const browser=await chromium.launch({headless:true});try{
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{errors.push(d.message());d.dismiss();});
 for(let grade=2;grade<=11;grade++){
  await page.goto('http://127.0.0.1:4173/index.html#/lesson/'+grade+'/m0/play/context');await page.locator('.context-scene').waitFor();
  assert.equal(await page.evaluate(()=>game.mode),'context');assert.ok(await page.evaluate(()=>game.words.length<=5));assert.equal(await page.locator('.question .options button').count(),3);
  while(!await page.locator('.lesson-result').count()){
   const state=await page.evaluate(()=>({index:game.index,en:LexiContext.entry(game.words[game.index],book.grade).en}));
   await page.locator('.question .options button').filter({hasText:new RegExp('^'+state.en.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}).click();
   await page.waitForFunction(i=>game.index!==i||document.querySelector('.lesson-result'),state.index);
  }
  assert.equal(await page.evaluate(()=>game.firstCorrect),await page.evaluate(()=>game.words.length));console.log('PASS context grade '+grade+' round, scoring and result');
 }
 await page.goto('http://127.0.0.1:4173/index.html#/lesson/3/m0/play/context');await page.locator('.context-scene').waitFor();
 const wrong=await page.evaluate(()=>LexiContext.entry(game.words[game.index],book.grade).options[1]);await page.getByRole('button',{name:wrong,exact:true}).click();assert.ok(await page.locator('.feedback').isVisible());assert.match(await page.locator('.feedback').innerText(),/—/);
 await page.setViewportSize({width:360,height:800});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
 const signed=await browser.newPage({reducedMotion:'reduce'}),cloud=await useFakeCloud(signed,{role:'student'});
 await signed.goto('http://127.0.0.1:4173/index.html#/lesson/2/m0/play/context');await signed.locator('.context-scene').waitFor();await signed.evaluate(()=>LexigoCloudSession.ready);
 while(!await signed.locator('.lesson-result').count()){
  const st=await signed.evaluate(()=>({i:game.index,en:LexiContext.entry(game.words[game.index],book.grade).en}));
  await signed.getByRole('button',{name:st.en,exact:true}).click();await signed.waitForFunction(i=>game.index!==i||document.querySelector('.lesson-result'),st.i);
 }
 await signed.waitForTimeout(500);const saved=cloud.rpc.find(([name,args])=>name==='submit_session'&&args.p.mode==='context');assert.ok(saved,'Distinct context session submitted');assert.ok(saved[1].p.events.every(e=>e.k==='recognition'&&e.answer&&e.expected));
 console.log('PASS context: cloud mode, recognition scoring and captured answers');
 await page.goto('http://127.0.0.1:4173/index.html#/course/11/0');await page.locator('#wholeBookOpen').click();await page.locator('#wholeBookModes button',{hasText:'Слова в деле'}).click();await page.locator('.context-scene').waitFor();assert.equal(await page.evaluate(()=>game.mode),'context');assert.equal(await page.evaluate(()=>book.grade),11);
 await page.goto('http://127.0.0.1:4173/index.html#/lesson/2/m0');await page.locator('[data-mode=context]').waitFor();await page.evaluate(()=>{const w=scope.find(w=>w.en==='and');selected=new Set([w.id]);});await page.locator('[data-mode=context]').click();await page.locator('#contextOffer').waitFor();await page.getByRole('button',{name:'Практика 2 класса',exact:true}).click();await page.locator('.context-scene').waitFor();assert.equal(await page.evaluate(()=>game.cloud.meta.scope),'book');console.log('PASS context: explicit class fallback keeps book scope');
}finally{await browser.close();}
