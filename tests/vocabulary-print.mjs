// Independent print test: guest/student/teacher, full source list, IPA and A4 PDF.
import assert from 'node:assert/strict';
import { chromium } from './browser-runtime.mjs';
import { useFakeCloud, IDS, WORDS } from './fake-cloud.mjs';
import { PDFDocument } from 'pdf-lib';
import { mkdir, writeFile } from 'node:fs/promises';
const BASE='http://127.0.0.1:4173/index.html';
const browser=await chromium.launch({headless:true});
const localPhonemizer=page=>page.route('**/vendor/phonemizer/phonemizer.js',route=>route.fulfill({path:'node_modules/phonemizer/dist/phonemizer.js',contentType:'application/javascript'}));
await mkdir('test-results',{recursive:true});
try {
  for (const [role,viewport,route] of [
    ['guest',{width:390,height:844},'/lesson/5/0'],
    ['student',{width:390,height:844},'/lesson/5/m1'],
    ['teacher',{width:1280,height:720},'/lesson/2/m0/teacher']
  ]) {
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    await localPhonemizer(page);
    if(role!=='guest') await useFakeCloud(page,{role});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(BASE+'#'+route);
    await page.waitForFunction(()=>['lesson','teacher'].includes(document.body.dataset.page) && typeof scope!=='undefined' && scope.length>0 && !document.getElementById(document.body.dataset.page==='teacher'?'printLessonWords':'lwPrint')?.disabled && !!window.LexiVocabularyIPA);
    const expected=await page.evaluate(()=>scope.map(w=>[w.en,w.ru]));
    const count=expected.length;
    if(role==='teacher') await page.locator('#teacherPickWords').click();
    if(await page.locator('#none').isEnabled()) await page.locator('#none').click();
    if(await page.locator('#search').isVisible())await page.locator('#search').fill('zzzzunknown');
    await page.evaluate(()=>{window.__printCalls=0;window.print=()=>window.__printCalls++;});
    if(role==='teacher') {
      await page.locator('#teacherPickWords').click();
      assert.equal(await page.locator('#printTest').isVisible(),true);
      assert.equal(await page.locator('#printLessonWords').evaluate(n=>n.parentElement.contains(document.getElementById('printTest'))),true);
    }
    await page.locator(role==='teacher'?'#printLessonWords':'#lwPrint').click();
    await page.waitForFunction(()=>window.__printCalls===1);
    assert.equal(await page.evaluate(()=>window.__printCalls),1);
    assert.deepEqual(await page.locator('#lexigoPrint tbody tr').evaluateAll(rows=>rows.map(r=>[r.cells[1].textContent,r.cells[3].textContent])),expected);
    assert.equal(await page.locator('#lexigoPrint thead th').count(),4);
    assert.equal(await page.locator('#lexigoPrint .lw-print-ipa').count(),count);
    assert.equal(await page.locator('#lexigoPrint .lw-print-ipa').filter({hasText:/^—$/}).count(),0,'All entries have IPA');
    const cases=await page.evaluate(()=>{
      const f=window.LexiVocabularyIPA.lookup;
      return [f('bird').text,f('alphabet').text,f('read','читать').text,f('read','прочитал').text,f('live','жить').text,f('read').text,f('zzzzunknown'),f('school bus')?.kind];
    });
    assert.deepEqual(cases,['/bɜːd/','/ˈælfəbet/','/riːd/','/red/','/lɪv/','/riːd/ · /red/',null,'phrase']);
    assert.ok(await page.locator('#lexigoPrint .lw-print-ipa[data-kind]').count()>0);
    await page.emulateMedia({media:'print'});
    const pdf=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});
    const pages=(await PDFDocument.load(pdf)).getPages();
    assert.ok(pages.length>=1);
    if(role==='guest')assert.ok(pages.length>1,'Long word list spans multiple pages');
    for(const p of pages){const {width,height}=p.getSize();assert.ok(Math.abs(width-595.28)<2 && Math.abs(height-841.89)<2,'A4 dimensions');}
    await writeFile('test-results/vocabulary-'+role+'.pdf',pdf);
    await page.emulateMedia({media:'screen'});
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    assert.equal(await page.locator('#lexigoPrint').count(),0);
    assert.equal(await page.evaluate(()=>selected.size),0,'Print does not change selection');
    assert.deepEqual(errors,[]);
    console.log('PASS '+role+': '+count+' words, '+pages.length+' A4 pages, IPA, cleanup');
    await page.close();
  }
  // A custom lesson must use its own words and title, not the last textbook scope.
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await localPhonemizer(page);
  WORDS.push({en:'bookbinding',ru:'переплёт книг'},{en:'snowflake',ru:'снежинка'},{en:'reindeer',ru:'северный олень'});
  await useFakeCloud(page,{role:'teacher'});
  await page.goto(BASE+'#/my/t-'+IDS.lesson);
  await page.locator('.ws-panel summary').waitFor();
  assert.equal(await page.locator('.ws-print-test').isVisible(),true);
  assert.equal(await page.locator('.ws-print-vocab').isVisible(),true);
  await page.locator('.ws-panel summary').click();
  assert.equal(await page.locator('.ws-print-vocab').evaluate(n=>n.parentElement.contains(document.querySelector('.ws-print-test'))),true);
  await page.locator('.ws-types input:checked').evaluateAll(nodes=>nodes.forEach(n=>n.click()));
  await page.evaluate(()=>{window.__printCalls=0;window.print=()=>window.__printCalls++;});
  await page.locator('.ws-print-vocab').click();
  await page.waitForFunction(()=>window.__printCalls===1);
  assert.equal(await page.evaluate(()=>window.__printCalls),1);
  assert.equal(await page.locator('#lexigoPrint .lw-print-topic').textContent(),'Food and drinks — extra words');
  assert.deepEqual(await page.locator('#lexigoPrint tbody tr').evaluateAll(rows=>rows.map(r=>[r.cells[1].textContent,r.cells[3].textContent])),WORDS.map(w=>[w.en,w.ru]));
  assert.equal(await page.locator('#lexigoPrint .lw-print-ipa').count(),WORDS.length);
  assert.equal(await page.locator('#lexigoPrint .lw-print-ipa').filter({hasText:/^—$/}).count(),0);
  assert.ok(await page.locator('#lexigoPrint .lw-print-ipa[data-kind=automatic]').count()>0);
  await page.emulateMedia({media:'print'});
  const customPdf=await page.pdf({format:'A4',printBackground:true,preferCSSPageSize:true});
  assert.equal((await PDFDocument.load(customPdf)).getPageCount(),1);
  await writeFile('test-results/vocabulary-custom.pdf',customPdf);
  await page.emulateMedia({media:'screen'});
  await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await page.locator('#lexigoPrint').count(),0);
  await page.close();
  console.log('PASS custom lesson: own title and words, same IPA and print layout, independent of worksheet options');
} finally { await browser.close(); }
