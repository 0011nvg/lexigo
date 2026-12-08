import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const context={window:{}};
vm.createContext(context);
for(const path of ['data.js','vocabulary/spotlight-2-4-additions.js',...Array.from({length:7},(_,i)=>`vocabulary/spotlight-${i+5}.js`),'vocabulary/lesson-titles.js']){
  vm.runInContext(fs.readFileSync(path,'utf8'),context,{filename:path});
}
const books=context.window.LEXIGO_DATA.books;
const words=new Map(books.flatMap(b=>b.sections.flatMap(s=>s.words.map(w=>[w.id,w]))));
const review=JSON.parse(fs.readFileSync('docs/vocabulary-review-20261208.json','utf8'));
for(const change of review.changes){
  const word=words.get(change.id);
  assert.ok(word,`Reviewed ID lost: ${change.id}`);
  assert.equal(word.en,change.after.en);
  assert.equal(word.ru,change.after.ru);
}
for(const move of review.moves){
  const section=books.find(b=>b.grade===move.grade).sections[move.toSection];
  assert.ok(section.words.some(w=>w.id===move.id),`Moved word missing: ${move.id}`);
  assert.equal(section.module,move.toModule.replace('Module ','Модуль '));
}
for(const {id} of review.removed)assert.ok(!words.has(id),`Invalid entry still playable: ${id}`);
for(const {word} of review.added)assert.equal(words.get(word.id)?.en,word.en);
for(const book of books){
  for(const section of book.sections){
    assert.ok(!/spotlight/i.test(section.title),`Textbook name in visible lesson title: ${section.title}`);
    for(const word of section.words){
      assert.ok(!/^Module \d/i.test(word.en),'Category heading imported as a word');
      assert.ok(/[а-яё]/i.test(word.ru),'Russian translation missing');
      assert.ok(!/[а-яё]/i.test(word.en),'Cyrillic characters in English');
    }
  }
}
// Numbered grade 4 lessons and culture sections must follow the corrected modules.
const four=books.find(b=>b.grade===4);
for(let unit=1;unit<=16;unit++){
  const section=four.sections.find(s=>s.title.startsWith(`Урок ${unit} ·`));
  assert.ok(section,`Grade 4 unit ${unit} missing`);
  assert.equal(section.module,`Модуль ${Math.ceil(unit/2)}`);
}
assert.deepEqual(Array.from(four.sections[31].words,w=>w.en),['drum','loud','shy','trumpet']);
assert.deepEqual(Array.from(four.sections[49].words,w=>w.en),['adopt','bison','donate','national park','raise','reserve','save']);
// Similar-looking words retain the meaning required by their own lesson.
assert.equal(words.get('w563').ru,'стрелка часов');
assert.equal(words.get('w165').ru,'кисть руки');
assert.equal(words.get('s6_951').ru,'клетчатка, пищевые волокна');
assert.equal(words.get('s8_1275').ru,'волокно, нить');
assert.ok(words.get('w398').ru.includes('сухофруктами'));
assert.equal(words.get('s7_58').ru,'от заката до рассвета');
assert.equal(words.get('s7_921').ru,'тупик (морская птица)');
assert.equal(words.size,13369);
console.log('PASS: reviewed meanings, original word IDs, corrected lesson boundaries and hidden source names');
