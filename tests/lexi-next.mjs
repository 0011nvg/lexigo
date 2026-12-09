import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from './browser-runtime.mjs';
import {useFakeCloud} from './fake-cloud.mjs';
async function arrangeBuilder(page, seq) {
 const tiles=page.locator('#play .builder-line button');
 assert.equal(await tiles.count(),seq.length,'all tiles are in the single field');
 for(let i=0;i<seq.length;i++){
  const letters=await tiles.allTextContents();
  if(letters[i]===seq[i])continue;
  const from=letters.findIndex((ch,j)=>j>i&&ch===seq[i]);
  assert.ok(from>=0,'letter exists: '+seq[i]);
  await tiles.nth(from).click();await tiles.nth(i).click();
 }
 assert.deepEqual(await tiles.allTextContents(),seq,'reordered word');
}
const browser=await chromium.launch({headless:true});
const BASE=process.env.LEXIGO_URL||'http://127.0.0.1:4173/index.html';
try{
 await fs.mkdir('test-results',{recursive:true});
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));const cloud=await useFakeCloud(page,{role:'student'});
 await page.goto(BASE+'#/lesson/5/0');await page.locator('.mode[data-mode=builder]').waitFor();
 const cards=await page.locator('#launcher .mode').evaluateAll(nodes=>nodes.map(n=>({bottom:n.getBoundingClientRect().bottom,top:n.getBoundingClientRect().top})));
 assert.ok(cards.every(r=>r.top>=0&&r.bottom<690),'all modes fit above bottom navigation at 1366×768');
 assert.equal(await page.locator('[data-mode=fix]').count(),0);
 await page.screenshot({path:'test-results/lexi-next-modes.png'});
 await page.evaluate(()=>{const apple=selectedWords().find(w=>w.en==='apple');start('builder',[apple]);});
 const tiles=page.locator('.builder-line button');
 const value=()=>tiles.allTextContents().then(x=>x.join(''));
 assert.equal(await page.locator('.builder-bank').count(),0,'only one letter field');
 assert.equal(await tiles.count(),5);assert.deepEqual((await tiles.allTextContents()).sort(),[...'apple'].sort());
 const original=await value();
 await arrangeBuilder(page,[...'eappl']);
 const drag=async(from,to)=>{
  const src=await tiles.nth(from).boundingBox(),dst=await tiles.nth(to).boundingBox();
  await page.mouse.move(src.x+src.width/2,src.y+src.height/2);await page.mouse.down();
  assert.equal(await tiles.nth(from).getAttribute('aria-pressed'),'true');
  await page.mouse.move(dst.x+dst.width/2,dst.y+dst.height/2,{steps:10});
 };
 await drag(0,4);assert.equal(await value(),'apple','letters shift while dragging, before release');
 assert.equal(await tiles.count(),5,'no letters leave field');await page.mouse.up();assert.equal(await value(),'apple');
 await drag(4,1);assert.equal(await value(),'aeppl','insert inside word');await page.mouse.up();
 await tiles.nth(1).press('ArrowRight');assert.equal(await value(),'apepl','keyboard reorders');
 await page.getByRole('button',{name:'↺ Сначала',exact:true}).click();assert.equal(await value(),original,'reset restores initial shuffle');
 await page.setViewportSize({width:390,height:844});await arrangeBuilder(page,[...'eappl']);
 await tiles.first().scrollIntoViewIfNeeded();
 const a=await tiles.first().boundingBox(),z=await tiles.last().boundingBox(),cdp=await page.context().newCDPSession(page);
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 const x=a.x+a.width/2,y=a.y+a.height/2,tx=z.x+z.width/2,ty=z.y+z.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(tx-x)*i/8,y:y+(ty-y)*i/8}]});await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));}
 await page.waitForFunction(()=>[...document.querySelectorAll('.builder-line button')].map(b=>b.textContent).join('')==='apple',null,{timeout:3000});
 assert.equal(await value(),'apple','touch live insertion');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:false});await cdp.detach();
 assert.equal(await value(),'apple');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile does not overflow');
 await page.screenshot({path:'test-results/lexi-builder-mobile.png'});
 await page.setViewportSize({width:1366,height:768});
 await page.locator('.builder-tools button',{hasText:'Проверить'}).click();await page.locator('.lesson-result').waitFor();
 console.log('PASS next: compact modes, one field, live mouse and touch insertion, keyboard, reset and correct submission');
 // Actual client answer recording and queue submission, with all RPCs intercepted.
 await page.evaluate(()=>{const words=selectedWords().filter(isBuilderWord).slice(0,3);start('spell',words);});
 const incorrect=await page.evaluate(()=>game.words[game.index].en);
 await page.locator('.answerbox input').fill('aplpe-test');await page.locator('.answerbox button').click();await page.getByRole('button',{name:/Следующее/}).click();
 for(let guard=0;guard<8&&!(await page.locator('.lesson-result').count());guard++){
  const current=await page.evaluate(()=>({index:game.index,en:game.words[game.index].en}));await page.locator('.answerbox input').fill(current.en);await page.locator('.answerbox button').click();await page.waitForFunction(i=>game.index!==i||document.querySelector('.lesson-result'),current.index);
 }
 await page.locator('.lesson-result').waitFor();
 for(let i=0;i<100&&!cloud.rpc.some(([name,args])=>name==='submit_session'&&args.p.mode==='spell');i++)await page.waitForTimeout(100);
 const sent=cloud.rpc.find(([name,args])=>name==='submit_session'&&args.p.mode==='spell')?.[1].p;
 assert.ok(sent,'spell session submitted to intercepted RPC');assert.equal(sent.events.length,4);assert.equal(sent.events[0].answer,'aplpe-test');assert.equal(sent.events[0].expected,incorrect);
 assert.equal(sent.events.at(-1).r,true);assert.equal(sent.events.at(-1).answer,incorrect);assert.ok(sent.events.every((e,i)=>Number.isFinite(Date.parse(e.answered_at))&&e.attempt_index===i+1));
 console.log('PASS next: raw first/retry answers, timestamps and order reach submit_session');
 await page.locator('#back').click();await page.locator('.mode[data-mode=boss]').click();
 assert.deepEqual(await page.locator('.boss-type').evaluateAll(nodes=>nodes.map(n=>n.dataset.type)),['truefalse','quiz','builder','audio']);
 for(const type of await page.locator('.boss-type[aria-pressed=true]').evaluateAll(nodes=>nodes.map(n=>n.dataset.type)))await page.locator('.boss-type[data-type='+type+']').click();
 assert.equal(await page.getByRole('button',{name:'Начать тест →'}).isDisabled(),true);await page.locator('.boss-type[data-type=audio]').click();await page.screenshot({path:'test-results/lexi-next-audio.png'});await page.getByRole('button',{name:'Начать тест →'}).click();
 assert.deepEqual(await page.evaluate(()=>game.types),['audio']);await page.locator('.answerbox input').waitFor();assert.equal(await page.getByRole('button',{name:/Подсказка/}).count(),0);assert.ok(await page.getByRole('button',{name:/Прослушать/}).isVisible());
 console.log('PASS next: four final-test formats, audio-only launch, no hint');
 const submittedBefore=cloud.rpc.filter(([name])=>name==='submit_session').length;
 await page.evaluate(()=>localStorage.setItem('lexigo_cabinet_demo_v1',JSON.stringify([{id:'task-device-only',className:'2А',grade:2,sectionIndex:0,mode:'spell'}])));
 await page.goto(BASE+'?assignment=task-device-only&pupil=masha-2a');await page.waitForFunction(()=>typeof game!=='undefined'&&game?.deviceOnly);
 const localWord=await page.evaluate(()=>{game.words=game.words.slice(0,1);return game.words[0].en;});
 await page.locator('.answerbox input').fill(localWord);await page.locator('.answerbox button').click();await page.locator('.lesson-result').waitFor();await page.waitForTimeout(400);
 assert.equal(cloud.rpc.filter(([name])=>name==='submit_session').length,submittedBefore,'local demo must not send pupil results to the account');
 assert.deepEqual(errors,[]);console.log('PASS next: signed-in local demo remains device-only; no page errors');
}finally{await browser.close();}
