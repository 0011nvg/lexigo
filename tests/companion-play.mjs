import assert from 'node:assert/strict';
import {chromium} from './browser-runtime.mjs';
const browser=await chromium.launch({headless:true});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1366,height:900}});page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:4173/index.html');await page.locator('#lexiHome .lexi-live-body').waitFor();await page.waitForTimeout(1200);
 const bounds=await page.evaluate(()=>{const b=document.querySelector('#lexiHome .lexi-live-bubble').getBoundingClientRect(),c=document.querySelector('#lexiHome .lexi-live-body').getBoundingClientRect();return {bottom:b.bottom,top:c.top,height:document.querySelector('.lexi-hero').getBoundingClientRect().height};});
 assert.ok(bounds.bottom<=bounds.top,'Bubble sits above the illustration');assert.ok(bounds.height<410,'Compact desktop panel');
 await page.screenshot({path:'/tmp/lexi-home-desktop.png',fullPage:false});
 for(const width of [320,360,390,768,1280]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No horizontal scroll at '+width);}
 await page.setViewportSize({width:1366,height:900});
 await page.evaluate(()=>{const p={};for(let i=0;i<10;i++)p['test'+i]={right:1};localStorage.setItem('lexigo_progress_v1',JSON.stringify(p));window.dispatchEvent(new CustomEvent('lexigo:progress'));});
 await page.locator('.companion-gems').first().filter({hasText:'10'}).waitFor();
 await page.locator('.companion-link').click();await page.locator('.companion-collection').waitFor();
 await page.getByRole('button',{name:/Клубок для Лекси/}).click();assert.equal(await page.getByRole('button',{name:/Клубок для Лекси/}).getAttribute('aria-pressed'),'true');
 // Result observer uses the same shared game state and card as every real round.
 await page.evaluate(()=>{game={mode:'tf',words:Array.from({length:5},(_,i)=>({id:'c'+i,en:'cat',ru:'кот'})),firstCorrect:5,retries:0};for(let n=document.getElementById('play');n;n=n.parentElement){n.hidden=false;}document.body.dataset.page='play';document.getElementById('play').innerHTML='<section class="lesson-result"><h2>Готово</h2></section>';});
 await page.locator('.lxc-fullscreen').waitFor();assert.equal(await page.locator('.lxc-fullscreen i').count(),180);
 await page.waitForTimeout(2700);assert.equal(await page.locator('.lxc-fullscreen').count(),1,'Celebration remains visible for about three seconds');
 await page.locator('.lxc-sound').click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('lexigo_celebration_sound_v1'))),true);
 await page.evaluate(()=>window.dispatchEvent(new HashChangeEvent('hashchange')));assert.equal(await page.locator('.lxc-fullscreen').count(),0);
 await page.evaluate(()=>{game={mode:'builder',words:Array(5).fill({}),firstCorrect:1,retries:0};for(let n=document.getElementById('play');n;n=n.parentElement){n.hidden=false;}document.body.dataset.page='play';document.getElementById('play').innerHTML='<section class="lesson-result"><h2>Ещё потренируемся</h2></section>';});
 await page.locator('.lxc-sad').waitFor();assert.equal(await page.locator('.lxc-fullscreen').count(),0);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>{game={mode:'tf',words:Array(5).fill({}),firstCorrect:5,retries:0};for(let n=document.getElementById('play');n;n=n.parentElement){n.hidden=false;}document.body.dataset.page='play';document.getElementById('play').innerHTML='<section class="lesson-result"><h2>Готово</h2></section>';});
 await page.locator('.lxc-perfect').waitFor();assert.equal(await page.locator('.lxc-fullscreen').count(),0);
 assert.deepEqual(errors,[]);console.log('Companion browser: responsive home, collection, fullscreen victory, mute, cleanup, supportive cat and reduced motion ✓');
}finally{await browser.close();}
