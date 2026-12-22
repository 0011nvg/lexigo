// Independent print test: guest/student/teacher, full source list, IPA and A4 PDF.
import assert from 'node:assert/strict';
import { chromium } from './browser-runtime.mjs';
import { useFakeCloud } from './fake-cloud.mjs';
import { PDFDocument } from 'pdf-lib';
import { mkdir, writeFile } from 'node:fs/promises';
const BASE='http://127.0.0.1:4173/index.html';
const browser=await chromium.launch({headless:true});
await mkdir('test-results',{recursive:true});
try {
  for (const [role,viewport,route] of [
    ['guest',{width:390,height:844},'/lesson/5/0'],
    ['student',{width:390,height:844},'/lesson/5/m1'],
    ['teacher',{width:1280,height:720},'/lesson/2/m0']
  ]) {
    const page=await browser.newPage({viewport,reducedMotion:'reduce'});
    if(role!=='guest') await useFakeCloud(page,{role});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(BASE+'#'+route);
    await page.waitForFunction(()=>document.body.dataset.page==='lesson' && typeof scope!=='undefined' && scope.length>0 && !document.getElementById('lwPrint')?.disabled && !!window.LexiVocabularyIPA);
    const expected=await page.evaluate(()=>scope.map(w=>[w.en,w.ru]));
    const count=expected.length;
    await page.locator('#none').click();
    if(await page.locator('#search').isVisible())await page.locator('#search').fill('zzzzunknown');
    await page.evaluate(()=>{window.__printCalls=0;window.print=()=>window.__printCalls++;});
    await page.locator('#lwPrint').click();
    assert.equal(await page.evaluate(()=>window.__printCalls),1);
    assert.deepEqual(await page.locator('#lexigoPrint tbody tr').evaluateAll(rows=>rows.map(r=>[r.cells[1].textContent,r.cells[3].textContent])),expected);
    assert.equal(await page.locator('#lexigoPrint thead th').count(),4);
    assert.equal(await page.locator('#lexigoPrint .lw-print-ipa').count(),count);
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
} finally { await browser.close(); }
