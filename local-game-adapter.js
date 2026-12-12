/* Device-only question policy. No server transport or verified-result writes. */
window.LexigoLocalGameAdapter=Object.freeze({create({getState,shuffle,normalize,audioAvailable,speak,record,renderQuestion,answerUI,textAnswerHints}){
// Local adapter: chooses public question data and evaluates device-only practice.
function question(mode,w){
 const game=getState();game.answerDetail=null;
 const pool=game.mode==='crystals'?window.LEXIGO_DATA.books.find(b=>b.sections.some(s=>s.words.some(x=>x.id===w.id)))?.sections.flatMap(s=>s.words)||game.words:game.words;
 const feedback=()=>`${w.en} — ${w.ru}`;
 const model={mode,kind:mode,instruction:'Напиши английское слово или выражение',prompt:w.ru};
 const actions={beforeEntry:root=>{if(game.mode!=='boss')textAnswerHints(root,w)},submit:(input,button)=>{if(!normalize(input.value)){input.focus();return}answerUI(w,normalize(input.value)===normalize(w.en),feedback(),'recall');input.disabled=true;button.disabled=true}};
 if(mode==='context'){
  const row=window.LexiContext.entry(w,window.LEXIGO_DATA.books.find(b=>b.sections.some(s=>s.words.some(x=>x.id===w.id)))?.grade||book.grade);
  if(!row)throw Error('Missing reviewed context');
  Object.assign(model,{kind:'context',contextScene:'🐾 Помоги Лекси выбрать слово',instruction:'Выбери слово, которое подходит по смыслу',prompt:row.sentence,choices:shuffle(row.options).map(x=>({label:x,value:x}))});
  actions.answer=value=>answerUI(w,value===row.en,row.sentence.replace('____',row.en)+' — '+row.translation,'recognition');
  actions.speak=()=>{if(game.answered)speak(row.sentence.replace('____',row.en));else speak(row.sentence.replace('____','…'));};
 }else if(mode==='cards'){
  Object.assign(model,{instruction:'Нажми на карточку, чтобы увидеть перевод. «Знаю» — твоя самооценка, а не проверка знания. Чтобы подтвердить результат, попробуй режим «Напиши слово».',prompt:null,card:{front:w.en,back:w.ru}});
  Object.assign(actions,{onFlip:value=>game.flipped=value,speak:()=>speak(w.en),onUnknown:()=>{record(w,false,'self');game.index++;game.flipped=false;renderQuestion()},onKnown:()=>{record(w,true,'self');game.index++;game.flipped=false;renderQuestion()}});
 }else if(mode==='quiz'){
  const distract=shuffle(pool.filter(x=>x.id!==w.id&&normalize(x.ru)!==normalize(w.ru)&&normalize(x.en)!==normalize(w.en))).filter((x,i,a)=>a.findIndex(y=>normalize(y.ru)===normalize(x.ru))===i).slice(0,3);
  if(!distract.length)model.kind='spell';
  else{model.instruction='Выбери правильный перевод';model.prompt=w.en;model.choices=shuffle([w,...distract]).map(x=>({label:x.ru,value:x.id}));actions.answer=id=>answerUI(w,id===w.id,feedback())}
 }else if(mode==='truefalse'){
  const other=shuffle(pool.filter(x=>x.id!==w.id&&normalize(x.ru)!==normalize(w.ru)&&normalize(x.en)!==normalize(w.en)))[0];
  if(!other)model.kind='spell';
  else{const correct=Math.random()>.5;Object.assign(model,{instruction:'Верно ли указан перевод?',prompt:w.en,proposed:correct?w.ru:other.ru,choices:[{label:'✓ Верно',value:true,className:'btn good'},{label:'✕ Неверно',value:false,className:'btn warn'}]});actions.answer=value=>answerUI(w,value===correct,feedback())}
 }else if(mode==='fix'&&game.mode==='crystals'){
  const letters=Array.from(w.en),indices=letters.map((c,i)=>/[a-z]/i.test(c)?i:-1).filter(i=>i>=0);
  if(!indices.length)return question('quiz',w);
  const idx=indices[Math.floor(Math.random()*indices.length)],original=letters[idx],alphabet='abcdefghijklmnopqrstuvwxyz';
  const replacement=alphabet[(alphabet.indexOf(original.toLowerCase())+7)%26];letters[idx]=original===original.toUpperCase()?replacement.toUpperCase():replacement;
  Object.assign(model,{kind:'letterfix',instruction:'Нажми на ошибочную букву, затем выбери замену',prompt:null,proposed:w.ru,letters,letterChoices:shuffle([original,...shuffle([...alphabet].filter(c=>c!==original.toLowerCase()&&c!==replacement)).slice(0,3).map(c=>original===original.toUpperCase()?c.toUpperCase():c)])});
  actions.chooseLetter=(position,value)=>{const ok=position===idx&&value===original;answerUI(w,ok,feedback());return ok};
 }else if(mode==='fix'){
  const letters=Array.from(w.en),possible=letters.map((c,i)=>/[a-z]/i.test(c)?i:-1).filter(i=>i>=0);
  if(possible.length){const idx=possible[Math.floor(Math.random()*possible.length)],alphabet='abcdefghijklmnopqrstuvwxyz',replacement=alphabet[(alphabet.indexOf(letters[idx].toLowerCase())+7)%26];letters[idx]=letters[idx]===letters[idx].toUpperCase()?replacement.toUpperCase():replacement;Object.assign(model,{instruction:'Исправь ошибку и напиши слово правильно',prompt:letters.join(''),proposed:w.ru})}
 }else if(mode==='audio'){
  if(!window.isSingleWordEntry?.(w)){model.kind='spell';model.instruction='Напиши английское слово или выражение'}
  /* 2026-11-05: на слух не проверяем то, что звучит иначе, чем пишется (пометки n, v, pl…), и однобуквенные слова (I = eye): пишем по переводу */
  else if(window.LexiSpeech&&(LexiSpeech.soundsDifferent(w.en)||window.wordForm(w.en).length<2)){model.kind='spell';model.instruction='Напиши английское слово по переводу'}
  else if(audioAvailable()){Object.assign(model,{instruction:'Послушай и напиши английское слово',prompt:null,autoplay:true});actions.speak=()=>speak(window.wordForm(w.en))}
  else{model.kind='spell';model.instruction='Озвучивание недоступно. Напиши слово по переводу.'}
 }
 if(mode==='builder'){/* 2026-11-02 v2: word-builder.js — плитки ровно совпадают с написанием слова (повторы букв, регистр, дефис, апостроф);
  набор проверяется перед показом; неподходящее слово (фраза, 1 буква, сбой проверки) превращается в «Напиши слово», а не ломает игру. */
  const prep=window.LexiWordBuilder.prepare(w);
  if(!prep.ok){model.kind='spell';model.instruction='Напиши английское слово или выражение';if(prep.reason==='tiles')console.warn('LEXI builder: tiles do not match',w.id)}
  else{Object.assign(model,{kind:'builder',instruction:'Собери слово из букв',prompt:w.ru,tiles:prep.tiles,joiner:''});actions.submitBuild=text=>answerUI(w,window.LexiWordBuilder.check(text,prep.answer),'Правильный порядок: «'+prep.answer+'» — '+w.ru,'recognition')}}
else if(mode==='listen'){const others=shuffle(pool.filter(x=>x.id!==w.id&&normalize(x.en)!==normalize(w.en))).filter((x,i,a)=>a.findIndex(y=>normalize(y.en)===normalize(x.en))===i).slice(0,3);if(!audioAvailable()||!others.length){if(others.length){model.kind='quiz';model.instruction='Выбери правильный перевод';model.prompt=w.en;model.choices=shuffle([w,...others]).map(x=>({label:x.ru,value:x.id}));actions.answer=id=>answerUI(w,id===w.id,feedback())}else model.kind='spell'}else{Object.assign(model,{kind:'listen',instruction:'Послушай и выбери слово, которое прозвучало',prompt:null,autoplay:true,choices:shuffle([w,...others]).map(x=>({label:x.en,value:x.id}))});actions.speak=()=>speak(w.en);actions.answer=id=>answerUI(w,id===w.id,feedback())}}
// Long expressions remain in recognition tasks, including fallback from other modes.
 if(!window.LexiWritten.eligible(w)&&['spell','audio','fix'].includes(model.kind)){
  const other=shuffle(pool.filter(x=>x.id!==w.id&&normalize(x.ru)!==normalize(w.ru)))[0];
  const truth=!other||Math.random()>.5;
  Object.assign(model,{mode:'truefalse',kind:'truefalse',instruction:'Верно ли указан перевод?',prompt:w.en,proposed:truth?w.ru:other.ru,autoplay:false,choices:[{label:'✓ Верно',value:true,className:'btn good'},{label:'✕ Неверно',value:false,className:'btn warn'}]});
  game.activeQuestionMode='truefalse';actions.answer=value=>answerUI(w,value===truth,feedback(),'recognition');
 }
 // Capture only submitted answers, never keystrokes or an unfinished input.
 const capture=(answer,expected)=>{game.answerDetail={wordId:w.id,answer:String(answer).slice(0,200),expected:String(expected).slice(0,200),answered_at:new Date().toISOString()};};
 const submit=actions.submit;actions.submit=(input,button)=>{if(normalize(input.value))capture(input.value,w.en);return submit(input,button);};
 if(actions.submitBuild){const build=actions.submitBuild;actions.submitBuild=text=>{capture(text,window.LexiWordBuilder.answer(w.en));return build(text);};}
 if(actions.answer){const answer=actions.answer;actions.answer=value=>{const label=model.choices?.find(c=>c.value===value)?.label??value;const expected=model.kind==='truefalse'?(model.proposed===w.ru?'✓ Верно':'✕ Неверно'):model.kind==='listen'||model.kind==='context'?w.en:w.ru;capture(label,expected);return answer(value);};}
 return {model,actions};
}

return Object.freeze({question,pairCorrect:(a,b)=>a.wordId===b.wordId&&a.side!==b.side});
}});
