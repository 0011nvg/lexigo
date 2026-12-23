const DB=window.LEXIGO_DATA;const $=id=>document.getElementById(id);const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const shuffle=a=>{let r=[...a];for(let i=r.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};let book,mod,unit,scope=[],selected=new Set(),game=null,tick=null,seconds=0,progress={};progress=LexigoLocalStorage.read('lexigo_progress_v1');function save(){LexigoLocalStorage.write('lexigo_progress_v1',progress)}function getProgress(w){return progress[w.id]||{right:0,wrong:0}}function isDue(w){let p=getProgress(w);return p.last&&(!p.due||p.due<=Date.now())}function skillLevel(w){let p=getProgress(w);return (p.recall||0)>=2&&p.streak>=2?'Воспроизвожу':(p.right||0)>0?'Тренирую':'Новое'}function updateStats(){let ws=selectedWords();$('selectedStat').textContent=ws.length;$('knownStat').textContent=ws.filter(w=>(getProgress(w).recall||0)>=2).length;$('errorStat').textContent=ws.reduce((s,w)=>s+getProgress(w).wrong,0);$('selectedCount').textContent=`Выбрано: ${ws.length}`;$('totalCount').textContent=`В разделе: ${scope.length}`}
/* 2026-11-02: «Критерии оценивания для учителя» — a separate sheet; nothing of it is printed on the student page. */
const GRADE_SCALE_KEY='lexigo_grade_scale_v1';
function gradeScale(){let saved={};try{saved=JSON.parse(localStorage.getItem(GRADE_SCALE_KEY)||'{}')||{}}catch{saved={}}const num=(id,d)=>{const el=document.getElementById(id),v=Number(el?el.value:NaN);return Number.isFinite(v)&&v>=1&&v<=100?Math.round(v):d};const s={p5:num('gs5',saved.p5||90),p4:num('gs4',saved.p4||75),p3:num('gs3',saved.p3||50),partial:document.getElementById('gsPartial')?!!document.getElementById('gsPartial').checked:!!saved.partial};if(!(s.p5>s.p4&&s.p4>s.p3)){s.p5=90;s.p4=75;s.p3=50}try{localStorage.setItem(GRADE_SCALE_KEY,JSON.stringify(s))}catch{}return s}
function restoreGradeScale(){let s={};try{s=JSON.parse(localStorage.getItem(GRADE_SCALE_KEY)||'{}')||{}}catch{s={}}for(const [id,k] of [['gs5','p5'],['gs4','p4'],['gs3','p3']]){const el=document.getElementById(id);if(el&&s[k])el.value=s[k]}const pc=document.getElementById('gsPartial');if(pc)pc.checked=!!s.partial}
function gradeRanges(max,scale){const step=scale.partial?.5:1,fmt=x=>String(x).replace('.',','),need=p=>Math.min(max,Math.ceil(max*p/100/step)*step);const m5=need(scale.p5),m4=need(scale.p4),m3=need(scale.p3);const range=(lo,hi)=>hi<lo?'—':lo===hi?fmt(lo):fmt(lo)+'–'+fmt(hi);return [['5',range(m5,max),scale.p5+'% и выше'],['4',range(m4,m5-step),scale.p4+'–'+(scale.p5-1)+'%'],['3',range(m3,m4-step),scale.p3+'–'+(scale.p4-1)+'%'],['2',range(0,m3-step),'меньше '+scale.p3+'%']]}
function teacherCriteriaSheet(answers,total,safe,subtitle){
 const scale=gradeScale(),names={context:'Слова в деле',quiz:'Выбери перевод',spell:'Напиши слово',fix:'Исправь ошибку',truefalse:'Верно или неверно'};
 const counts={};answers.forEach(a=>counts[a.kind]=(counts[a.kind]||0)+1);
 const rules={quiz:'1 балл — выбран один верный вариант. 0 баллов — неверный вариант, несколько вариантов или нет ответа.',truefalse:'1 балл — отмечен верный вариант. 0 баллов — неверно, отмечены оба варианта или нет ответа.',spell:'1 балл — слово написано без ошибок.'+(scale.partial?' 0,5 балла — одна ошибка в букве (пропуск, лишняя или неверная буква).':'')+' 0 баллов — две и больше ошибок, другое слово или нет ответа.',fix:'1 балл — слово написано правильно целиком.'+(scale.partial?' 0,5 балла — исправлена нужная буква, но допущена одна другая ошибка.':'')+' 0 баллов — ошибка не исправлена или нет ответа.'};
 const kinds=Object.keys(counts);
 const brand='<div class="print-brand">'+(document.querySelector('.site-header .lexi-mark')?.outerHTML||'')+'LEXI</div>';
 const ranges=gradeRanges(total,scale);
 return '<div class="print-sheet print-key print-teacher"><div class="print-head">'+brand+'<div class="print-caption">ДЛЯ УЧИТЕЛЯ · НЕ ВЫДАВАТЬ УЧЕНИКАМ</div></div><h1>Критерии оценивания для учителя</h1><p class="print-subtitle">'+(subtitle?subtitle:safe(book.grade)+' класс'+' · '+safe(mod)+' · '+safe(unit==='__all'?'Все уроки':(book.sections[Number(unit)]?.title||'Выбранный урок')))+'</p>'
  +'<div class="crit-summary"><div><b>'+total+'</b><span>заданий</span></div><div><b>'+total+'</b><span>максимальный первичный балл</span></div><div><b>'+(scale.partial?'0 / 0,5 / 1':'0 / 1')+'</b><span>балл за задание</span></div></div>'
  +'<h2>Начисление баллов</h2><table class="crit-rules"><thead><tr><th>Тип задания</th><th>Заданий</th><th>Правило</th></tr></thead><tbody>'+kinds.map(k=>'<tr><td>'+names[k]+'</td><td>'+counts[k]+'</td><td>'+rules[k]+'</td></tr>').join('')+'</tbody></table>'
  +'<h2>Перевод в отметку</h2><table class="crit-scale"><thead><tr><th>Отметка</th><th>Первичный балл</th><th>Доля от максимума</th></tr></thead><tbody>'+ranges.map(r=>'<tr><td>«'+r[0]+'»</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('')+'</tbody></table>'
  +'<p class="crit-note">Шкала по умолчанию: «5» — от 90%, «4» — от 75%, «3» — от 50%. Её можно изменить в настройках проверочной работы под нормы вашей школы.</p>'
  +'<h2>Ключи</h2><ol class="crit-keys'+(answers.length>20?' many':'')+'">'+answers.map(a=>'<li><span class="ck-type">'+names[a.kind]+'</span> '+safe(a.answer)+'</li>').join('')+'</ol></div>';
}
/* 2026-11-04: тот же рабочий лист и для своего урока учителя (my-lessons.js): printTeacherTest({words,types,amount,subtitle}) */
function printTeacherTest(opts){
 const custom=!!(opts&&Array.isArray(opts.words));
 if(!custom&&!document.body.classList.contains('teacher-mode'))return;
 const words=uniquePairs((custom?opts.words:selectedWords()).filter(isLexicalEntry)),types=(custom?(opts.types||[]):[...document.querySelectorAll('#taskTypes input:checked')].map(x=>x.value)).filter(x=>['quiz','spell','fix','truefalse'].includes(x));
 if(!words.length){alert('Сначала отметь слова для теста в библиотеке.');return}
 if(!types.length){alert('Выбери хотя бы один тип письменного задания.');return}
 const amount=custom?String(opts.amount||'all'):$('testCount').value,requested=amount==='all'?words.length:Number(amount);
 const items=shuffle(words).slice(0,requested);
 const questions=[],answers=[];const safe=x=>escapeHTML(String(x));const scramble=w=>{const letters=[...w.en],alphabet='abcdefghijklmnopqrstuvwxyz';const index=letters.findIndex(c=>/[a-z]/i.test(c));if(index<0)return null;const old=letters[index],replacement=alphabet[(alphabet.indexOf(old.toLowerCase())+7)%26];letters[index]=old===old.toUpperCase()?replacement.toUpperCase():replacement;return letters.join('')};
 items.forEach((w,i)=>{let kind=types[i%types.length],body='',answer=w.en+' — '+w.ru;
  if(kind==='quiz'){const wrong=shuffle(words.filter(x=>x.id!==w.id&&normalize(x.ru)!==normalize(w.ru))).filter((x,i,a)=>a.findIndex(y=>normalize(y.ru)===normalize(x.ru))===i).slice(0,3);if(wrong.length<2)kind='spell';else{const options=shuffle([w,...wrong]);body='<div class="print-options">'+options.map((x,j)=>'<div>'+String.fromCharCode(65+j)+') '+safe(x.ru)+'</div>').join('')+'</div>';answer=w.en+' → '+String.fromCharCode(65+options.findIndex(x=>x.id===w.id))+') '+w.ru}}
  if(kind==='spell')body='<div class="print-prompt">'+safe(w.ru)+'</div><div class="print-line"></div>';
  if(kind==='fix'){const typo=scramble(w);if(typo){body='<div class="print-prompt">Исправь ошибку: <b>'+safe(typo)+'</b></div><div class="print-line"></div>'}else{kind='spell';body='<div class="print-prompt">'+safe(w.ru)+'</div><div class="print-line"></div>'}}
  if(kind==='truefalse'){const wrong=shuffle(words).find(x=>x.id!==w.id&&normalize(x.ru)!==normalize(w.ru));const truth=!wrong||i%2===0;if(!wrong)kind='spell';if(kind==='spell'){body='<div class="print-prompt">'+safe(w.ru)+'</div><div class="print-line"></div>'}else body='<div class="print-prompt">'+safe(w.en)+' — '+safe(truth?w.ru:wrong.ru)+'</div><div class="print-options"><span>□ Верно</span><span>□ Неверно</span></div>';answer=kind==='spell'?w.en+' — '+w.ru:w.en+' → '+(truth?'Верно':'Неверно (правильно: '+w.ru+')')}
  const label={context:'Слова в деле',quiz:'Выбери перевод',spell:'Напиши слово',fix:'Исправь ошибку',truefalse:'Верно или неверно'}[kind];questions.push('<article class="print-question print-kind-'+kind+'"><div class="print-qhead"><b><span class="print-num">'+String(i+1)+'</span>'+label+'</b><span class="print-score">___ / 1</span></div>'+ (kind==='quiz'?'<div class="print-prompt">'+safe(w.en)+'</div>':'')+body+'</article>');answers.push({kind,answer})
 });
 const host=document.createElement('div');host.id='lexigoPrint';
 const sheets=[];
 for(let offset=0;offset<questions.length;offset+=20){
  const pageQuestions=questions.slice(offset,offset+20),half=Math.min(10,pageQuestions.length);
  const subtitle=custom?safe(opts.subtitle||'Урок учителя'):safe(book.grade)+' класс'+' · '+safe(mod)+' · '+safe(unit==='__all'?'Все уроки':(book.sections[Number(unit)]?.title||'Выбранный урок'));
  const textLen=list=>list.reduce((n,q)=>n+q.replace(/<[^>]+>/g,'').length,0),density=Math.max(textLen(pageQuestions.slice(0,half)),textLen(pageQuestions.slice(half)));
  const dense=density>1850?' print-xdense print-xxdense':density>1350?' print-xdense':density>950?' print-dense':'';
  sheets.push('<div class="print-sheet print-student-sheet'+dense+'" data-density="'+density+'"><div class="print-head"><div class="print-brand"><svg class="lexi-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="15" fill="#2c56f5"/><g class="lexi-mark-face"><path d="M12.4 25.2C12.9 20.7 13.4 11.2 16.5 11.2C18.8 11.2 23.8 15.3 26.4 17.5C30.1 16.9 33.9 16.9 37.6 17.5C40.2 15.3 45.2 11.2 47.5 11.2C50.6 11.2 51.1 20.7 51.6 25.2C53 29 53.6 32.3 53.2 35.8C52.4 45.7 45.4 51.8 32 51.8C18.6 51.8 11.6 45.7 10.8 35.8C10.4 32.3 11 29 12.4 25.2Z" fill="#fff"/><path d="M28.6 35.4H35.4C36.1 35.4 36.5 36.2 36 36.8L33 40.3C32.5 40.9 31.5 40.9 31 40.3L28 36.8C27.5 36.2 27.9 35.4 28.6 35.4Z" fill="#2c56f5"/></g></svg>LEXI</div><div class="print-caption">АНГЛИЙСКИЙ ЯЗЫК · ПРОВЕРОЧНАЯ РАБОТА</div></div><h1>Vocabulary Check</h1><p class="print-subtitle">'+subtitle+'</p><div class="print-student"><span class="ps-name">Имя и фамилия</span><span class="ps-class">Класс</span><span class="ps-date">Дата</span></div><div class="print-meta">Задания '+(offset+1)+'–'+(offset+pageQuestions.length)+' из '+questions.length+' · '+(gradeScale().partial?'до 1 балла':'1 балл')+' за задание · максимум '+questions.length+'</div><div class="print-questions"><div>'+pageQuestions.slice(0,half).join('')+'</div><div>'+pageQuestions.slice(half).join('')+'</div></div><div class="print-result">Результат: ______ / '+questions.length+' &nbsp;&nbsp; Оценка: ______</div><div class="print-page-footer">LEXI · '+subtitle+' · Страница '+(sheets.length+1)+'</div></div>');
 }
 host.innerHTML=sheets.join('')+teacherCriteriaSheet(answers,questions.length,safe,custom?safe(opts.subtitle||'Урок учителя'):null);
 document.getElementById('lexigoPrint')?.remove();document.body.append(host);
 const cleanup=()=>{host.remove();window.removeEventListener('afterprint',cleanup)};window.addEventListener('afterprint',cleanup);window.print();
}
function selectedWords(){return scope.filter(w=>selected.has(w.id))}function option(el,v,t){el.add(new Option(t,v))}function init(){$('roleSwitch').setAttribute('title','Ученику доступны игры и тренировки. Учителю — конструктор заданий и локальный отчёт по результатам.');$('homeLogo').onclick=goHome;$('homeNav').onclick=goHome;$('gameHome').onclick=goHome;$('heroStart').onclick=goToLibrary;$('roleSwitch').onclick=()=>{let active=document.body.classList.toggle('teacher-mode');$('roleSwitch').setAttribute('aria-pressed',String(active));$('roleSwitch').textContent=active?'🎒 Режим ученика':'👩‍🏫 Режим учителя'};$('catalogToggle').onclick=()=>{let open=$('catalogAside').classList.toggle('catalog-open');$('catalogToggle').setAttribute('aria-expanded',String(open))};DB.books.forEach(b=>option($('book'),b.grade,b.grade+' класс'));$('book').onchange=changeBook;$('module').onchange=changeModule;$('unit').onchange=changeUnit;$('search').oninput=renderWords;$('all').onclick=()=>{scope.forEach(w=>selected.add(w.id));renderWords()};$('none').onclick=()=>{selected.clear();renderWords()};$('errors').onclick=()=>{selected=new Set(scope.filter(w=>getProgress(w).wrong>0).map(w=>w.id));renderWords()};$('due').onclick=()=>{selected=new Set(scope.filter(w=>{let p=getProgress(w);return p.last&&p.due<=Date.now()}).map(w=>w.id));renderWords()};document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>start(b.dataset.mode));$('quickStart').onclick=quickStart;$('showReport').onclick=showReport;$('exportReport').onclick=exportReport;$('printTest').onclick=printTeacherTest;$('back').onclick=stop;changeBook()}
function changeBook(){book=DB.books.find(b=>b.grade==$('book').value)||DB.books[0];let modules=window.LexigoModules(book);$('module').innerHTML='';modules.forEach(m=>option($('module'),m,m));changeModule()}function changeModule(){mod=$('module').value;$('unit').innerHTML='';option($('unit'),'__all','Все уроки и разделы');window.LexigoSectionEntries(book).forEach(({s,i})=>{if(s.module===mod&&s.words.length)option($('unit'),String(i),`${s.title} (${s.words.length})`)});changeUnit()}function changeUnit(){unit=$('unit').value;$('currentLesson').textContent=book.grade+' класс'+' · '+mod;$('currentLessonDetail').textContent=unit==='__all'?'Все уроки раздела':(book.sections[Number(unit)]?.title||'Выбранный урок');$('reportContent').classList.add('hidden');scope=(unit==='__all'?window.LexigoSectionEntries(book).map(x=>x.s).filter(s=>s.module===mod):[book.sections[Number(unit)]]).flatMap(s=>s.words);selected=new Set(scope.map(w=>w.id));$('sectionHint').textContent=unit==='__all'?`${scope.length} записей в разделе «${mod}».`:`${scope.length} записей в выбранном уроке.`;renderWords();stop()}/* 2026-11-04: строка словаря — отметка для тренировки, слово, перевод, статус и кнопка «Послушать».
   Строка целиком — область касания для отметки; «Послушать» и ☆ (personal.js) её не переключают. */
const SAY_ICON='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z"/><path class="say-wave" d="M15.6 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.7 7.7 0 0 1 0 10.8"/></svg>';
function renderWords(){let q=$('search').value.toLowerCase();const list=$('words'),canSay=audioAvailable();list.innerHTML='';scope.forEach(w=>{if(!`${w.en} ${w.ru}`.toLowerCase().includes(q))return;let label=document.createElement('label');label.className='wordrow';const level=skillLevel(w),due=isDue(w);label.dataset.level=due?'due':level==='Воспроизвожу'?'known':level==='Тренирую'?'learning':'new';let input=document.createElement('input');input.type='checkbox';input.className='word-check';input.checked=selected.has(w.id);label.classList.toggle('is-selected',input.checked);input.onchange=()=>{input.checked?selected.add(w.id):selected.delete(w.id);label.classList.toggle('is-selected',input.checked);updateStats()};let t=document.createElement('span');t.className='word-text';t.innerHTML=`<b class="word-en" lang="en">${escapeHTML(w.en)}</b><small class="word-ru">${escapeHTML(w.ru)}<span class="word-meta"> · ${escapeHTML(level)}${due?' · пора повторить':''}</span></small>`;label.append(input,t);if(canSay){const say=document.createElement('button');say.type='button';say.className='say-btn';say.title='Послушать';say.setAttribute('aria-label','Послушать: '+w.en);say.innerHTML=SAY_ICON;say.onclick=e=>{e.preventDefault();e.stopPropagation();speak(w.en);say.classList.add('is-playing');setTimeout(()=>say.classList.remove('is-playing'),1100)};label.append(say)}list.append(label)});updateStats()}
function reportRows(){return selectedWords().map(w=>{let p=getProgress(w);return [w.en,w.ru,p.right||0,p.wrong||0,p.recognition||0,p.recall||0,p.due?new Date(p.due).toLocaleDateString('ru-RU'):'Не изучено']})}
function showReport(){let rows=reportRows(),box=$('reportContent');box.classList.remove('hidden');box.innerHTML='<p class="muted tiny">Записей: '+rows.length+'. «Воспроизведение» означает правильный ответ без вариантов выбора, а не доказанное долговременное знание.</p><div class="report-scroll"><table class="report-table"><thead><tr><th>Слово</th><th>Перевод</th><th>Верно</th><th>Ошибки</th><th>Узнавание</th><th>Написание</th><th>Повторить</th></tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+escapeHTML(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function exportReport(){let rows=[['English','Russian','Correct','Errors','Recognition','Recall','Next review'],...reportRows()],csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n'),blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='lexi_class_'+book.grade+'_report.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function quickStart(){let ws=selectedWords();if(!ws.length){alert('Выбери слова для тренировки.');return}let now=Date.now();let prioritized=shuffle(ws).sort((a,b)=>{const x=getProgress(a),y=getProgress(b);const rank=p=>p.last?(p.due<=now?0:2):1;return rank(x)-rank(y)||(y.wrong||0)-(x.wrong||0)});let chosen=prioritized.slice(0,Math.min(15,prioritized.length));start('mixed',chosen,['quiz','spell','truefalse','spell','audio','spell','builder','spell'])}
function goHome(){stop();window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});$('homeLogo').focus({preventScroll:true})}function goToLibrary(){const area=$('learningArea');area.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});if(window.matchMedia('(max-width:760px)').matches){$('catalogAside').classList.add('catalog-open');$('catalogToggle').setAttribute('aria-expanded','true')}setTimeout(()=>$('book').focus({preventScroll:true}),250)}const CABINET_TASK_KEY='lexigo_cabinet_demo_v1',CABINET_HISTORY_KEY='lexigo_cabinet_attempts_v1';
let activeAssignment=null;
function assignmentFromLink(){
 const params=new URLSearchParams(location.search),id=params.get('assignment'),pupilId=params.get('pupil');if(!id||id.length>120||!pupilId||!['masha-2a','sasha-2a','dima-3b','anya-4v'].includes(pupilId))return null;const pupilClass={'masha-2a':'2А','sasha-2a':'2А','dima-3b':'3Б','anya-4v':'4В'}[pupilId];
 try{const all=LexigoLocalStorage.read(CABINET_TASK_KEY);if(!Array.isArray(all))return null;
 const a=all.find(x=>x&&x.id===id&&x.className===pupilClass&&(!x.pupilId||x.pupilId===pupilId)&&Number(x.grade)==={'2А':2,'3Б':3,'4В':4}[pupilClass]&&Number.isInteger(x.sectionIndex)&&x.sectionIndex>=0&&x.sectionIndex<(DB.books.find(b=>Number(b.grade)===Number(x.grade))?.sections.length||0));
 if(!a||!['daily','cards','quiz','spell','pairs','truefalse','fix','audio','crystals','boss'].includes(a.mode))return null;
 return {id:a.id,pupilId,grade:Number(a.grade),sectionIndex:a.sectionIndex,mode:a.mode};
 }catch{return null}
}
function launchAssignment(){
 const a=assignmentFromLink();if(!a)return;
 const b=DB.books.find(x=>Number(x.grade)===a.grade),section=b?.sections[a.sectionIndex];if(!section)return;
 $('book').value=String(a.grade);changeBook();$('module').value=section.module;changeModule();$('unit').value=String(a.sectionIndex);changeUnit();
 let mode=a.mode==='daily'?'mixed':a.mode,words=section.words;
 if(mode==='boss')words=words.filter(w=>isSingleVocabularyWord(w.en));if(mode==='crystals')words=words.filter(w=>isSingleVocabularyWord(w.en));
 if(['quiz','truefalse','pairs'].includes(mode)&&words.length<2||mode==='boss'&&words.length<3||mode==='crystals'&&!words.length)return;
 if(mode==='audio'&&!audioAvailable())return;
 activeAssignment=a;
 if(mode==='mixed')start('mixed',words.slice(0,15),['quiz','spell','truefalse','spell','builder']);
 else if(mode==='boss')start('boss',words,['spell','quiz','spell','truefalse']);
 else start(mode,words);
 if(game){game.deviceOnly=true;game.assignmentId=a.id;game.pupilId=a.pupilId;game.grade=a.grade;game.sectionIndex=a.sectionIndex;game.events=[];game.savedAttempt=false;
 const note=document.createElement('p');note.id='assignmentBanner';note.className='muted';note.textContent='Задание из кабинета · '+a.grade+' класс'+' · '+section.title+' · результаты сохраняются только в этом браузере';
 $('game').prepend(note);
 }else activeAssignment=null;
}
function saveLearningAttempt(g,finished){
 if(!g||g.savedAttempt||!g.assignmentId)return;
 g.savedAttempt=true;
 const initial=Math.max(1,g.words.length-g.retries),events=g.events||[];const assessed=events.filter(e=>e.mode!=='cards'&&!e.retry);const firstAccuracy=assessed.length?Math.round(100*assessed.filter(e=>e.correct&&!e.hinted).length/assessed.length):null;
 const result={id:'attempt-'+Date.now()+'-'+Math.random().toString(36).slice(2,9),assignmentId:g.assignmentId,pupilId:g.pupilId,grade:g.grade,sectionIndex:g.sectionIndex,mode:g.mode,finished:!!finished,at:new Date().toISOString(),firstCorrect:g.firstCorrect,initial,answered:events.length,firstAccuracy,assessedFirst:assessed.length,selfRatings:events.filter(x=>x.mode==='cards').length,hints:events.filter(x=>x.hinted).length,retries:events.filter(x=>x.retry).length,events:events.slice(0,500),verified:false,passed:g.mode==='boss'?finalTestPassed(g):null};
 try{const prev=LexigoLocalStorage.read(CABINET_HISTORY_KEY);const all=Array.isArray(prev)?prev:[];all.push(result);LexigoLocalStorage.write(CABINET_HISTORY_KEY,all.slice(-100))}catch{}
}
function recordLearningEvent(w,correct,hinted,retry,mode,selfRating=null){if(game?.assignmentId){game.events.push({...(game.answerDetail?.wordId===w.id?game.answerDetail:{}),wordId:w.id,mode,correct:!!correct,hinted:!!hinted,retry:!!retry,...(selfRating===null?{}:{selfRating})})}}
function stop(){closePairFullscreen();window.LexiCrystalQuest?.end();if(game?.assignmentId&&!game.savedAttempt)saveLearningAttempt(game,false);document.getElementById('assignmentBanner')?.remove();clearInterval(tick);tick=null;game=null;$('play').classList.remove('crystal-overlay-active');$('play').innerHTML='';$('game').classList.add('hidden');$('launcher').classList.remove('hidden');$('timer').textContent=''}function start(mode,overrideWords=null,overrideTypes=null,crystalContext=null){closePairFullscreen();if(game?.assignmentId&&!game.savedAttempt)saveLearningAttempt(game,false);document.getElementById('assignmentBanner')?.remove();let words=(overrideWords||selectedWords()).filter(isLexicalEntry);if(mode==='spell'){const fit=words.filter(LexiWritten.eligible);if(!fit.length){alert('Для письменного задания выбери слова или короткие выражения из одного-двух слов.');return}words=fit;if(overrideWords)overrideWords=fit;}if(mode==='context'){const fit=LexiContext.eligible(words,book.grade);if(!fit.length){LexiContext.offer(book.grade);return;}words=fit;if(overrideWords)overrideWords=fit;}if(mode==='builder'||mode==='audio'){const fit=words.filter(mode==='builder'?isBuilderWord:isSingleWordEntry);if(!fit.length){alert((mode==='builder'?'В «Конструкторе слов»':'В «Аудиодиктанте»')+' бывают только отдельные слова, а среди выбранных только фразы. Выбери другую игру или другие слова.');return}if(fit.length<words.length&&window.LexiQuest)setTimeout(()=>window.LexiQuest.toast('Фразы в этой игре пропускаем — тренируем '+fit.length+' '+ruWords(fit.length)+'.','think'),300);words=fit;if(overrideWords)overrideWords=fit}if(mode==='review'){const pool=words.filter(isReviewWord);if(!pool.length){window.LexiQuest?.toast('Ошибок и слов для повторения пока нет. Отличная работа! Выбери любую игру.','happy');if(!window.LexiQuest)alert('Ошибок и слов для повторения пока нет.');return}words=overrideWords?pool:lexiRound(pool,12);overrideWords=words;overrideTypes=overrideTypes||['spell','builder','quiz','spell','audio']}if(mode==='boss'){const singles=words.filter(w=>isSingleVocabularyWord(w.en));if(singles.length<3){alert('Для босса выбери минимум три отдельных слова без фраз.');return}words=singles}if(!words.length){alert('Сначала выбери хотя бы одно слово.');return}if(['quiz','pairs','truefalse'].includes(mode)&&words.length<2){alert('Для этого режима выбери минимум два слова.');return}let count=$('testCount').value;/* 2026-11-03: слова идут по порядку блоками (word-rounds.js): раунд 1 — первые 15, раунд 2 — следующие 15… */
let picked,roundSrc=null;
if(overrideWords){picked=[...words];roundSrc=window.LexiRounds?LexiRounds.take(mode):null}
else if(mode==='crystals'||!window.LexiRounds||(mode==='mixed'&&count==='all'))picked=mode==='crystals'?lexiRound(words,12):shuffle(words);
else{const size=mode==='mixed'?(Number(count)||15):LexiRounds.sizeFor(mode);const pl=LexiRounds.plan({key:lessonRoundKey(mode),pool:words,mode,size,pick:mode==='pairs'?uniquePairs:null});picked=pl.words;if(pl.info.total>size)roundSrc={...pl.info,again:()=>start(mode)}}
let types=(overrideTypes||[...document.querySelectorAll('#taskTypes input:checked')].map(x=>x.value)).filter(t=>t!=='fix');if(!audioAvailable())types=types.filter(t=>t!=='audio');if(['mixed','boss','review'].includes(mode)&&!types.length){alert('Выбери хотя бы один тип задания.');return}game={mode,words:picked,index:0,score:0,firstCorrect:0,crystals:0,crystalPoints:0,crystalRound:0,crystalPhase:false,crystalHits:0,crystalTarget:0,crystalDone:false,recallScore:0,recallTotal:0,answered:false,flipped:false,matched:0,pairChoice:null,types,deadline:0,misses:0,retryQueue:[],retryIds:new Set(),retryIndexes:new Set(),retryActive:false,retries:0,hinted:false};$('launcher').classList.add('hidden');$('game').classList.remove('hidden');$('gameTitle').textContent=({cards:'Карточки',context:'Слова в деле',quiz:'Выбери перевод',pairs:'Найди пару',spell:'Напиши слово',fix:'Исправь ошибку',truefalse:'Верно или неверно',audio:'Аудиодиктант',mixed:'Смешанный тест',boss:'🏆 Финальный тест',crystals:'💎 Кристалл',builder:'Конструктор слов',listen:'Слушай и выбирай',review:'Работа над ошибками'})[mode];seconds=0;clearInterval(tick);tick=setInterval(()=>{seconds++;if(game&&game.deadline&&seconds>=game.deadline){finish();return}$('timer').textContent=`⏱ ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`},1000);game.round=roundSrc;if(roundSrc&&roundSrc.restarted)setTimeout(()=>window.LexiQuest?.toast('Все слова пройдены — начинаем новый круг с первых слов.','happy'),300);
if(['mixed','boss'].includes(mode))game.deadline=0;if(mode==='crystals'){clearInterval(tick);tick=null;$('timer').textContent='';const wb=window.LexigoWholeBook?.current;const scope=crystalContext?.key||[wb?'book':'lesson',book?.grade,wb?'all':unit,wb?'':mod,activeAssignment?.id||''].join('|');game.crystalScope=JSON.stringify([scope,(crystalContext?.words||words).map(w=>JSON.stringify([w.id,w.en,w.ru])).sort()]);window.LexiCrystalQuest.begin(game);return}if(mode==='pairs'){game.words=uniquePairs(game.words).slice(0,9);if(game.words.length<2){alert('Для игры нужны два слова с разными переводами.');stop();return}renderPairs()}else renderQuestion()}
/* 2026-11-03: после раунда большого набора — «Следующий раунд →» (те же игра и набор слов); после последнего — «Пройти заново» и «Работа над ошибками» */
let WORD_INDEX=null;function wordById(id){if(!WORD_INDEX){WORD_INDEX=new Map();DB.books.forEach(b=>b.sections.forEach(s=>s.words.forEach(w=>WORD_INDEX.set(w.id,w))))}return WORD_INDEX.get(id)}
function againActions(g,label,cls='btn'){const r=g&&g.round;if(!r||!window.LexiRounds)return[action(label,()=>start(g.mode),cls)];const i=LexiRounds.info(r.key,r.poolIds.map(id=>({id})),r.size);const out=[];
 if(i.complete){out.push(action('Пройти все слова заново',()=>r.again(),cls));const hard=r.poolIds.map(wordById).filter(w=>w&&isReviewWord(w));if(hard.length)out.push(' ',action('Работа над ошибками',()=>start('review',lexiRound(hard,12)),'btn secondary'))}
 else{const b=action('Следующий раунд →',()=>r.again(),cls);b.dataset.nextRound='1';out.push(b)}return out}
function markRound(w){if(game&&game.round&&w&&window.LexiRounds&&game.round.poolIds.includes(w.id)){LexiRounds.mark(game.round.key,w.id);const c=$('counter');if(c&&game.mode!=='crystals')c.dataset.round=LexiRounds.label(game.round)}}
function lessonRoundKey(mode){const mi=window.LexigoModules(book).indexOf(mod);return 'L'+book.grade+'.'+mi+'.'+(unit==='__all'?'all':unit)+'|'+mode}
function record(w,ok,skill='recognition'){markRound(w);let p=progress[w.id]||{right:0,wrong:0};if(skill==='self'){recordLearningEvent(w,false,false,false,'cards',ok?'known':'learning');p[ok?'selfKnown':'selfLearning']=(p[ok?'selfKnown':'selfLearning']||0)+1;p.last=Date.now();progress[w.id]=p;save();updateStats();return}p[ok?'right':'wrong']++;if(ok)p[skill]=(p[skill]||0)+1;p.last=Date.now();p.streak=ok?(p.streak||0)+1:0;const dayKey=new Date(p.last).toISOString().slice(0,10);if(!ok){p.reviewStreak=0;p.reviewDay=dayKey}else if(skill==='recall'&&p.reviewDay!==dayKey){p.reviewStreak=Math.min((p.reviewStreak||0)+1,5);p.reviewDay=dayKey}const days=ok?(skill==='recall'?[0,1,3,7,14,30][Math.max(1,Math.min(p.reviewStreak||1,5))]:1):0;const candidate=p.last+days*86400000;p.due=ok&&skill!=='recall'&&p.due>p.last?Math.max(p.due,candidate):candidate;progress[w.id]=p;save();updateStats();if(ok)game.score++;else game.misses++;if(game?.mode==='pairs')recordLearningEvent(w,ok,false,false,'pairs')}function advance(){if(!game)return;game.index++;if(game.retryQueue.length&&(game.index>=(game.retryQueue[0].retryAfter??0)||game.index>=game.words.length)){let pending=game.retryQueue.splice(0,1);game.words.splice(game.index,0,...pending);game.retries+=pending.length;game.retryIndexes=new Set([...game.retryIndexes].map(i=>i>=game.index?i+1:i));game.retryIndexes.add(game.index)}renderQuestion()}function bar(){let total=game.words.length;$('counter').textContent=`Задание ${Math.min(game.index+1,total)} из ${total} • Верных ответов: ${game.score}${game.retries?' · Повторение ошибок':''}`;$('bar').style.width=(game.index/total*100)+'%'}function action(text,fn,cls='btn'){let b=document.createElement('button');b.className=cls;b.textContent=text;b.onclick=fn;return b}function finalTestPassed(g){const initial=g.words.length-g.retries;return initial>0&&g.firstCorrect/initial>=.8&&(!g.recallTotal||g.recallScore/g.recallTotal>=.7)&&g.retryQueue.length===0&&g.retryIds.size===0}function finish(){if(!game)return;saveLearningAttempt(game,true);$('play').classList.remove('crystal-overlay-active');clearInterval(tick);$('bar').style.width='100%';$('counter').textContent='Испытание завершено';$('play').innerHTML=`<div class="question"><div class="result">${game.mode==='boss'?(finalTestPassed(game)?'🏆 Финальный тест пройден!':'📚 Финальный тест: повтори трудные слова'):'🎉 Готово!'}</div><p>Правильных ответов: <strong>${game.score} / ${game.words.length}</strong> (включая повторные попытки)</p><p>Точность: ${Math.round(game.firstCorrect/Math.max(1,game.words.length-game.retries)*100)}% до повторения · Время: ${seconds} сек.</p>${game.mode==='crystals'?`<p>💎 Кристаллов собрано: <strong>${game.crystals}</strong> · Очков за кристаллы: <strong>${game.crystalPoints}</strong></p>`:''}${game.mode==='boss'&&game.recallTotal?`<p>Самостоятельное написание: ${game.recallScore} / ${game.recallTotal} (для победы нужно не менее 70%).</p>`:''}<p class="muted">Ошибочные слова доступны через кнопку «С ошибками».</p></div>`;$('play').append(...againActions(game,'Повторить'));$('play').append(' ',action('К выбору режима',stop,'btn secondary'))}function answerUI(w,correct,msg,skill='recognition'){if(game.answered)return;game.answered=true;let hinted=game.hinted;let counted=correct&&!hinted;recordLearningEvent(w,counted,hinted,game.retryActive,game.activeQuestionMode);if(hinted&&correct){markRound(w);let pr=getProgress(w);pr.hints=(pr.hints||0)+1;pr.last=Date.now();pr.due=pr.last;progress[w.id]=pr;save();updateStats()}else record(w,counted,skill);if(counted&&!game.retryActive)game.firstCorrect++;if(game.retryActive&&counted)game.retryIds.delete(w.id);if(!counted&&game.mode!=='cards'&&game.mode!=='pairs'&&!game.retryActive&&!game.retryIds.has(w.id)){game.retryIds.add(w.id);if(!game.retryQueue.some(x=>x.id===w.id))game.retryQueue.push({...w,retryAfter:game.index+4})}if(game.mode==='boss'&&skill==='recall'&&!game.retryActive){game.recallTotal++;if(counted)game.recallScore++}document.querySelectorAll('#play .option').forEach(b=>b.disabled=true);
/* 2026-11-03: верный ответ — короткая плашка «✓ Верно!» и сразу следующее задание (без пояснений и кнопки «Следующее»);
   неверный — правильный ответ, «Почему неверно?» и кнопка «Следующее». */
const right=!!correct;let d=document.createElement('div');d.className='feedback'+(right?' fb-quick auto-next-feedback':'');d.dataset.result=counted?'ok':hinted?'hint':'miss';d.setAttribute('role','status');
if(right)d.innerHTML='<strong>'+(hinted?'✓ Верно — с подсказкой':'✓ Верно!')+'</strong>';
else d.innerHTML=`<strong>Попробуем запомнить</strong><div>${escapeHTML(msg)}</div><div class="learning-tip">Слово вернётся в этой тренировке.</div>`;
const feedbackHost=game.mode==='crystals'?($('play').querySelector('.crystal-question-overlay .question')||$('play')):$('play');feedbackHost.append(d);
try{document.dispatchEvent(new CustomEvent('lexigo:answer',{detail:{word:w,correct:counted,hinted,skill,mode:game.activeQuestionMode,gameMode:game.mode,retry:game.retryActive,feedback:d}}))}catch{}
if(right){const current=game,at=game.index;document.querySelectorAll('#play .question button, #play .question input').forEach(b=>b.disabled=true);setTimeout(()=>{if(game===current&&game.answered&&game.index===at)advance()},AUTO_NEXT_MS)}
else{const row=document.createElement('div');row.className='feedback-row';d.before(row);row.append(d,action(game.index===game.words.length-1&&!game.retryQueue.length?'Результат →':'Следующее →',advance));}}
const AUTO_NEXT_MS=360;
/* 2026-11-02 v2: «Кристалл» — отдельная игра: crystal-engine.js (правила) + crystal-quest.js (экран, слова, рекорды). */
function renderQuestion(){if(!game)return;if(game.index>=game.words.length){finish();return}game.answered=false;game.hinted=false;game.retryActive=game.retryIndexes.has(game.index);bar();let w=game.words[game.index],mode=game.mode;if(mode==='mixed'||mode==='boss'||mode==='crystals'||mode==='review'){let types=game.types.filter(t=>game.mode==='crystals'||!['quiz','truefalse'].includes(t)||game.words.length>1);mode=types[game.index%types.length]||'spell'}game.activeQuestionMode=mode;let p=$('play');p.innerHTML='';let q=document.createElement('div');q.className='question';{p.append(q)}const {model,actions}=localGameAdapter.question(mode,w);const entry=LexigoGameEngine.question(q,model,actions);entry?.input?.focus({preventScroll:true});}

function isSingleVocabularyWord(s){return /^[a-zA-Z]+(?:[-'’‘][a-zA-Z]+)*$/.test(String(s).trim())}
/* 2026-11-02: one lexical word, judged by structure, not by symbols: «don't», «ice-cream», «T-shirt», «Mr.», «Hello!» are single words;
   «get up», «a/an», «(to) swim», «How are you?» are phrases. Trailing punctuation is not part of the word. */
function wordForm(s){return String(s).trim().replace(/^[¡¿"“«(\[]+|[!?.,;:…"”»)\]]+$/g,'').trim()}
function isSingleWordEntry(w){return isSingleVocabularyWord(wordForm(w&&w.en))}
function isBuilderWord(w){return window.LexiWordBuilder.isBuilderWord(w)}/* 2026-11-02 v2: правила конструктора — word-builder.js */
function ruWords(n){n=Math.abs(n)%100;const d=n%10;return n>10&&n<20?'слов':d===1?'слово':d>1&&d<5?'слова':'слов'}window.wordForm=wordForm;window.isSingleWordEntry=isSingleWordEntry;window.isBuilderWord=isBuilderWord;function normalize(s){return String(s).toLowerCase().replace(/[’‘]/g,"'").replace(/[!?.,;:…¡¿“”„\"«»()[\]{}]/g,' ').replace(/\s+/g,' ').trim()}const WORD_CONTEXT={my:'говорим перед предметом: мой мяч',mine:'говорим без предмета: мяч мой',hand:'часть руки с пальцами',arm:'рука от плеча до кисти',wear:'быть одетым во что-то',carry:'нести что-то в руках',like:'когда что-то нравится',love:'когда очень сильно любишь',daddy:'ласково говорим про папу',father:'слово «отец»',biscuit:'так чаще говорят в Британии',cookie:'так чаще говорят в США',city:'обычно большой город',town:'обычно небольшой город',grandma:'ласково про бабушку',grandmother:'слово «бабушка»',grandpa:'ласково про дедушку',grandfather:'слово «дедушка»',mummy:'ласково про маму',mother:'слово «мать»',yummy:'разговорное «очень вкусно»',tasty:'«вкусный»'};
function contextFor(w){const matches=game.words.filter(x=>x.id!==w.id&&normalize(x.ru)===normalize(w.ru)&&normalize(x.en)!==normalize(w.en));if(!matches.length)return null;const known=WORD_CONTEXT[normalize(w.en)];return known||null}
function audioAvailable(){return typeof window.speechSynthesis!=='undefined'&&typeof window.SpeechSynthesisUtterance==='function'}
function textAnswer(q,w){const {actions}=localGameAdapter.question('spell',w);const entry=LexigoGameEngine.question(q,{mode:'spell'},actions);entry.input.focus()}
function textAnswerHints(q,w){let help=action('💡 Подсказка',()=>{if(game.answered)return;game.hinted=true;let chars=Array.from(w.en);let clue=chars.map((c,i)=>/[a-z]/i.test(c)&&i>0?'•':c).join('');hint.textContent='Начало слова: '+clue+' · букв: '+chars.length;help.disabled=true},'btn secondary');let hint=document.createElement('p');hint.className='muted tiny';hint.setAttribute('role','status');q.append(help,hint);const context=contextFor(w);if(context&&game.activeQuestionMode!=='audio'){const detail=document.createElement('p');detail.className='muted tiny';detail.textContent='Уточнение значения: '+context;q.insertBefore(detail,help)}else if(game.activeQuestionMode!=='audio'&&game.words.some(x=>x.id!==w.id&&normalize(x.ru)===normalize(w.ru)&&normalize(x.en)!==normalize(w.en))){game.hinted=true;const detail=document.createElement('p');detail.className='muted tiny';detail.textContent='Уточнение для похожих переводов: первая буква «'+w.en.trim()[0]+'», букв: '+[...w.en].filter(c=>/[a-z]/i.test(c)).length+'. Этот ответ будет тренировочным, без зачёта самостоятельного воспроизведения.';q.insertBefore(detail,help)}}
function speak(s){if(window.LexiSpeech)return LexiSpeech.speak(s);if(!audioAvailable()){alert('Озвучивание недоступно в этом браузере.');return}speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(s);u.lang='en-GB';u.rate=.85;const voice=englishVoice();if(voice)u.voice=voice;speechSynthesis.speak(u)}/* 2026-11-05: озвучка — speech.js (голоса, «I», сокращения, наложение) */function uniquePairs(ws){let a=new Set(),b=new Set();return ws.filter(w=>{let en=normalize(w.en),ru=normalize(w.ru);if(a.has(en)||b.has(ru))return false;a.add(en);b.add(ru);return true})}
function pairScores(){try{return LexigoLocalStorage.read('lexigo_pair_scores')}catch{return []}}
function savePairScore(entry){const scores=[...pairScores(),entry].sort((a,b)=>a.seconds-b.seconds||a.mistakes-b.mistakes).slice(0,100);try{LexigoLocalStorage.write('lexigo_pair_scores',scores)}catch{}return scores}
function renderPairLeaderboard(root,scores){const table=document.createElement('section');table.className='pair-leaderboard';const heading=document.createElement('h3');heading.textContent='🏅 Мои рекорды на этом устройстве (столько же пар)';table.append(heading);const list=document.createElement('ol');scores.slice(0,5).forEach(x=>{const li=document.createElement('li');li.textContent=x.pairs+' пар · '+x.seconds+' сек. · '+x.mistakes+' ошибок';list.append(li)});if(!scores.length){const p=document.createElement('p');p.textContent='Пока нет результатов. Твой первый рекорд ждёт!';table.append(p)}else table.append(list);root.append(table)}
/* Lexi Match: Signature cards and floating bubbles share one learning engine. */
function pairElement(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
let pairAudio=null;
function pairChime(combo){
 try{if(JSON.parse(localStorage.getItem('lexigo_celebration_sound_v1')||'false')===true||document.hidden)return;const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;pairAudio=pairAudio||new Audio();if(pairAudio.state==='suspended')pairAudio.resume().catch(()=>{});const now=pairAudio.currentTime;[660,880+Math.min(combo-1,5)*24].forEach((hz,i)=>{const o=pairAudio.createOscillator(),gain=pairAudio.createGain(),t=now+i*.055;o.type='sine';o.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.045,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.14);o.connect(gain);gain.connect(pairAudio.destination);o.start(t);o.stop(t+.15)})}catch{}
}
/* Fullscreen is scoped to the pair arena, never the Crystal overlay. */
function closePairFullscreen(){
 const arena=document.querySelector('#play .pair-arena.pair-expanded');if(!arena)return;
 arena.classList.remove('pair-expanded');const b=arena.querySelector('.pair-fullscreen');if(b){b.textContent='⛶ На весь экран';b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Развернуть игру на весь экран')}
 if(document.fullscreenElement===arena)document.exitFullscreen?.().catch(()=>{});
}
function pairFullscreenButton(arena){
 const b=pairElement('button','pair-fullscreen','⛶ На весь экран');b.type='button';b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Развернуть игру на весь экран');
 b.onclick=async()=>{if(arena.classList.contains('pair-expanded')){closePairFullscreen();return}arena.classList.add('pair-expanded');b.textContent='⤡ Свернуть';b.setAttribute('aria-pressed','true');b.setAttribute('aria-label','Выйти из полноэкранного режима');arena.scrollTop=0;if(arena.requestFullscreen){try{await arena.requestFullscreen();if(!arena.isConnected||!arena.classList.contains('pair-expanded')){if(document.fullscreenElement===arena)await document.exitFullscreen?.();}}catch{}}};
 return b;
}
document.addEventListener('fullscreenchange',()=>{const arena=document.querySelector('#play .pair-arena.pair-expanded');if(!arena)return;if(document.fullscreenElement===arena){arena.dataset.nativeFullscreen='1'}else if(arena.dataset.nativeFullscreen){delete arena.dataset.nativeFullscreen;closePairFullscreen()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('#play .pair-arena.pair-expanded')&&!document.fullscreenElement){e.preventDefault();closePairFullscreen()}});
/* Measure actual rendered word widths. Longer labels get wider cards; only a phrase
 * wider than the whole board needs a smaller font. Every row still expands to fill. */
function fitPairBoard(grid){
 if(!grid.isConnected||!grid.clientWidth)return;
 const cards=[...grid.querySelectorAll('.pair')],gridStyle=getComputedStyle(grid),width=grid.clientWidth-(parseFloat(gridStyle.paddingLeft)||0)-(parseFloat(gridStyle.paddingRight)||0),gap=parseFloat(gridStyle.columnGap)||10;
 const bubbles=grid.closest('.pair-arena')?.dataset.mode==='bubbles';
 const columns=Math.min(cards.length,bubbles?(width>=720?6:width>=500?4:3):(width>=720?4:width>=500?3:2));
 const base=bubbles?Math.max(68,Math.min(112,Math.floor((width-gap*(columns-1))/columns))):Math.floor((width-gap*(columns-1))/columns);
 grid.style.setProperty('--bubble-size',base+'px');
 for(const card of cards){const label=card.querySelector('.pair-label');if(label)label.style.fontSize='';}
 const measured=cards.map(card=>{const label=card.querySelector('.pair-label'),cs=getComputedStyle(card);const inset=(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0)+(parseFloat(cs.borderLeftWidth)||0)+(parseFloat(cs.borderRightWidth)||0);return {card,label,inset,need:label?Math.ceil(label.getBoundingClientRect().width)+inset+3:base}});
 for(const item of measured)item.card.style.setProperty('--pair-width',Math.min(width,Math.max(base,item.need))+'px');
 for(const {card,label} of measured){if(!label)continue;const cs=getComputedStyle(card),available=card.clientWidth-(parseFloat(cs.paddingLeft)||0)-(parseFloat(cs.paddingRight)||0)-2;const actual=label.getBoundingClientRect().width;if(actual>available&&available>0){const size=parseFloat(getComputedStyle(label).fontSize);label.style.fontSize=Math.max(1,Math.floor(size*available/actual*10)/10)+'px';}}
}
/* Circular moving bubbles: independent trajectories, wall bounce and soft collisions. */
function floatPairBubbles(grid){
 const cards=[...grid.querySelectorAll('.pair:not(.matched)')],W=grid.clientWidth;
 if(!cards.length||W<80)return null;
 const narrow=W<500,gap=narrow?10:14,edge=6;
 const cols=Math.max(2,Math.min(6,Math.floor(W/(narrow?94:126))));
 const base=Math.max(58,Math.min(narrow?98:132,Math.floor((W-2*edge-(cols-1)*gap)/cols)));
 const maxDiameter=Math.min(W-2*edge,narrow?Math.max(base,Math.min(145,W*.48)):Math.max(base,Math.min(190,W*.27)));
 const bodies=[];
 let x=edge,y=edge,rowHeight=0;
 grid.classList.add('pair-floating');
 for(const [i,card] of cards.entries()){
  const label=card.querySelector('.pair-label');label.style.fontSize='';
  const fullWidth=label.getBoundingClientRect().width;
  const diameter=Math.round(Math.min(maxDiameter,Math.max(base,fullWidth+26)));
  card.style.setProperty('--bubble-diameter',diameter+'px');
  if(x+diameter>W-edge+.1&&x>edge){x=edge;y+=rowHeight+gap;rowHeight=0}
  const angle=(i*2.399963+Math.random()*.7),speed=(narrow?53:64)+(i%5)*6;
  bodies.push({card,r:diameter/2,x:x+diameter/2,y:y+diameter/2,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,speed,held:false,goal:null,goalUntil:0});
  x+=diameter+gap;rowHeight=Math.max(rowHeight,diameter);
  const available=diameter-22,actual=label.getBoundingClientRect().width;
  if(actual>available){const size=parseFloat(getComputedStyle(label).fontSize);label.style.fontSize=Math.max(1,Math.floor(size*available/actual*10)/10)+'px'}
 }
 const packed=y+rowHeight+edge;
 const arena=grid.closest('.pair-arena');
 const remaining=arena?.classList.contains('pair-expanded')?arena.clientHeight-(grid.getBoundingClientRect().top-arena.getBoundingClientRect().top)-12:0;
 const bubbleArea=bodies.reduce((sum,b)=>sum+Math.PI*b.r*b.r,0);
 const H=Math.ceil(Math.max(packed+Math.max(38,base*.65),remaining,bubbleArea/(W*.49),Math.min(narrow?430:510,base*3.4)));
 grid.style.height=H+'px';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const frozen=b=>b.held||b.card.disabled||b.card.classList.contains('selected')||b.card.matches(':focus-visible');
 const clamp=b=>{const left=b.r+edge,right=W-b.r-edge,top=b.r+edge,bottom=H-b.r-edge;
  if(b.x<left){b.x=left;b.vx=Math.abs(b.vx)}else if(b.x>right){b.x=right;b.vx=-Math.abs(b.vx)}
  if(b.y<top){b.y=top;b.vy=Math.abs(b.vy)}else if(b.y>bottom){b.y=bottom;b.vy=-Math.abs(b.vy)}
 };
 // Choose distant destinations in the opposite half of the field, not a local orbit.
 const chooseGoal=(b,now)=>{
  const left=b.r+edge,right=W-b.r-edge,top=b.r+edge,bottom=H-b.r-edge;
  let best=null,dist=-1;
  for(let i=0;i<8;i++){const gx=left+Math.random()*(right-left),gy=top+Math.random()*(bottom-top),d=Math.hypot(gx-b.x,gy-b.y);if(d>dist){best={x:gx,y:gy};dist=d}}
  b.goal=best;b.goalUntil=now+Math.max(3500,dist/b.speed*1800);
 };
 const draw=()=>{for(const b of bodies){b.card.style.left=(b.x-b.r).toFixed(2)+'px';b.card.style.top=(b.y-b.r).toFixed(2)+'px'}};
 const hit=e=>bodies.find(b=>b.card===e.target.closest?.('.pair'));
 const down=e=>{const b=hit(e);if(b)b.held=true};
 const up=()=>{for(const b of bodies)b.held=false};
 grid.addEventListener('pointerdown',down);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
 let frame=0,last=0,dead=false;
 const step=now=>{
  if(dead||!grid.isConnected||arena.hidden||arena.dataset.mode!=='bubbles'||motion.matches){last=0;frame=0;return}
  const dt=last?Math.min(.04,(now-last)/1000):0;last=now;
  const fixed=bodies.map(frozen);
  const multiplier=[.86,1.12,1.42][Math.max(0,Math.min(2,Number(arena.dataset.stage||1)-1))];
  for(let i=0;i<bodies.length;i++){
   const b=bodies[i];if(fixed[i])continue;
   if(!b.goal||Math.hypot(b.goal.x-b.x,b.goal.y-b.y)<Math.max(24,b.r*.6)||now>b.goalUntil)chooseGoal(b,now);
   const dx=b.goal.x-b.x,dy=b.goal.y-b.y,d=Math.hypot(dx,dy)||1;
   // Gradual steering preserves momentum after collisions and sends the bubble across the board.
   const turn=Math.min(.09,dt*.65);
   b.vx+=(dx/d*b.speed*multiplier-b.vx)*turn;b.vy+=(dy/d*b.speed*multiplier-b.vy)*turn;
   b.x+=b.vx*dt;b.y+=b.vy*dt;clamp(b);
  }
  for(let pass=0;pass<3;pass++)for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
   const a=bodies[i],b=bodies[j];if(a.card.classList.contains('matched')||b.card.classList.contains('matched')||(fixed[i]&&fixed[j]))continue;
   let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);const min=a.r+b.r+3;if(d>=min)continue;
   if(d<.001){dx=1;dy=0;d=1}
   const nx=dx/d,ny=dy/d,overlap=min-d,wa=fixed[i]?0:fixed[j]?1:.5,wb=fixed[j]?0:fixed[i]?1:.5;
   a.x-=nx*overlap*wa;a.y-=ny*overlap*wa;b.x+=nx*overlap*wb;b.y+=ny*overlap*wb;
   const approach=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
   if(approach>0){const impulse=approach*2;a.vx-=impulse*wa*nx;a.vy-=impulse*wa*ny;b.vx+=impulse*wb*nx;b.vy+=impulse*wb*ny}
   if(!fixed[i])clamp(a);if(!fixed[j])clamp(b);
  }
  for(let i=0;i<bodies.length;i++){const b=bodies[i];if(fixed[i])continue;const v=Math.hypot(b.vx,b.vy);if(v<1){b.vx=b.speed*multiplier;b.vy=0}else{const k=Math.max(.85,Math.min(1.15,b.speed*multiplier/v));b.vx*=k;b.vy*=k}}
  draw();frame=requestAnimationFrame(step);
 };
 const sync=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;if(!dead&&!motion.matches)frame=requestAnimationFrame(step)};
 motion.addEventListener?.('change',sync);draw();sync();
 return ()=>{dead=true;cancelAnimationFrame(frame);motion.removeEventListener?.('change',sync);grid.removeEventListener('pointerdown',down);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);grid.classList.remove('pair-floating');grid.style.height='';for(const b of bodies){b.card.style.left='';b.card.style.top='';b.card.style.removeProperty('--bubble-diameter');b.card.querySelector('.pair-label').style.fontSize=''}};
}
function watchPairBoard(grid,arena){
 let frame=0,lastWidth=-1,lastFont='',lastMode='',lastViewport=-1,stopFloating=null;
 const refresh=()=>{if(!grid.isConnected)return;const width=grid.clientWidth,font=grid.querySelector('.pair')?getComputedStyle(grid.querySelector('.pair')).fontSize:'';const mode=arena.dataset.mode,viewport=arena.classList.contains('pair-expanded')?arena.clientHeight:0;if(width===lastWidth&&font===lastFont&&mode===lastMode&&viewport===lastViewport)return;lastWidth=width;lastFont=font;lastMode=mode;lastViewport=viewport;stopFloating?.();stopFloating=null;if(mode==='bubbles')stopFloating=floatPairBubbles(grid);else fitPairBoard(grid)};
 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh)};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;observer?.observe(grid);
 window.addEventListener('resize',schedule);document.fonts?.ready.then(()=>{lastWidth=-1;schedule()});
 const mutation=new MutationObserver(()=>{if(!grid.isConnected||arena.hidden){stopFloating?.();stopFloating=null;observer?.disconnect();mutation.disconnect();window.removeEventListener('resize',schedule);cancelAnimationFrame(frame)}else schedule()});
 mutation.observe($('play'),{childList:true,subtree:true});mutation.observe(arena,{attributes:true,attributeFilter:['class','hidden','data-mode']});
 refresh();
}
function renderPairs(){
 const current=game,w=current.words,p=$('play');
 clearInterval(current.pairClock);current.pairEngine?.dispose();clearInterval(tick);tick=null;
 const items=shuffle(w.flatMap(x=>[{id:x.id,side:'en',text:x.en},{id:x.id,side:'ru',text:x.ru}]));
 current.pairArena='magic';try{if(localStorage.getItem('lexigo_pair_style_v2')==='bubbles')current.pairArena='bubbles'}catch{}current.pairStart=performance.now();current.pairMistakes=0;current.matched=0;current.pairCombo=0;current.pairBestCombo=0;
 $('counter').textContent='0 / '+w.length+' пар';$('bar').style.width='0%';$('timer').textContent='';
 p.replaceChildren();const arena=pairElement('section','pair-arena');arena.dataset.mode=current.pairArena;arena.dataset.stage='1';p.append(arena);
 const scoreFilter=x=>x.pairs===w.length&&(x.arena||'magic')===current.pairArena;
 const bestText=()=>{const best=pairScores().filter(scoreFilter)[0];return best?'Рекорд: '+best.seconds+' с':'Твой первый рекорд!'};
 const styles=pairElement('div','pair-style-picker');styles.setAttribute('role','group');styles.setAttribute('aria-label','Стиль игры');
 const choices=[['magic','Карточки','▦'],['bubbles','Пузырьки','◉']];
 for(const [id,title,icon] of choices){const b=pairElement('button','pair-style-option');b.type='button';b.dataset.pairMode=id;b.setAttribute('aria-pressed',String(id===current.pairArena));const symbol=pairElement('span','pair-style-symbol',icon);symbol.setAttribute('aria-hidden','true');b.append(symbol,pairElement('span','',title));styles.append(b);
  b.onclick=()=>{if(game!==current||current.pairStyleLocked||id===current.pairArena)return;current.pairArena=id;arena.dataset.mode=id;try{localStorage.setItem('lexigo_pair_style_v2',id)}catch{}for(const option of styles.children)option.setAttribute('aria-pressed',String(option.dataset.pairMode===id));current.pairStart=performance.now();clockLabel.textContent='0.0 с';recordLabel.textContent=bestText();status.textContent=id==='bubbles'?'Лови пары!':'Найди пару!';const records=p.querySelector('.pair-leaderboard');records?.remove();renderPairLeaderboard(p,pairScores().filter(scoreFilter));p.querySelector('.pair-leaderboard').hidden=true};
 }arena.append(styles);
 const hud=pairElement('div','pair-hud');
 const timing=pairElement('div','pair-time-block');const clockLabel=pairElement('strong','pair-clock','0.0 с');clockLabel.id='pairTime';timing.append(pairElement('span','pair-hud-label','ВРЕМЯ'),clockLabel);
 const feedback=pairElement('div','pair-feedback');const mascot=pairElement('img','pair-lexi');mascot.src='assets/lexi-head.webp';mascot.alt='';const status=pairElement('span','pair-cheer',current.pairArena==='bubbles'?'Лови пары!':'Найди пару!');status.setAttribute('role','status');feedback.append(mascot,status);
 const progressBlock=pairElement('div','pair-progress-block');const progressLabel=pairElement('strong','', '0 / '+w.length);progressLabel.id='pairProgress';progressBlock.append(pairElement('span','pair-hud-label','ПАРЫ'),progressLabel);
 hud.append(timing,feedback,progressBlock);arena.append(hud);
 const stageIndicator=pairElement('div','pair-stage');stageIndicator.dataset.stage='1';stageIndicator.setAttribute('role','status');for(let i=0;i<3;i++){const dot=pairElement('i');dot.setAttribute('aria-hidden','true');stageIndicator.append(dot)}const stageText=pairElement('span','','Разминка');stageIndicator.append(stageText);arena.append(stageIndicator);
 const updateStage=()=>{const progress=current.matched/Math.max(1,w.length),stage=progress>=2/3?3:progress>=1/3?2:1;arena.dataset.stage=String(stage);stageIndicator.dataset.stage=String(stage);stageText.textContent=['Разминка','Ускорение','Финальная погоня'][stage-1]};
 const progressRow=pairElement('div','pair-progress-row'),track=pairElement('div','pair-progress-track'),fill=pairElement('i');track.setAttribute('role','progressbar');track.setAttribute('aria-label','Найдено пар');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax',String(w.length));track.setAttribute('aria-valuenow','0');track.append(fill);const recordLabel=pairElement('span','pair-personal-best',bestText());progressRow.append(track,recordLabel,pairFullscreenButton(arena));arena.append(progressRow);
 const grid=pairElement('div','pairs pair-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Перемешанные английские слова и переводы');grid.style.setProperty('--pair-columns',items.length>=16?'6':items.length>=10?'5':items.length>=8?'4':items.length>=6?'3':'2');arena.append(grid);
 const clock=setInterval(()=>{if(game!==current||!clockLabel.isConnected){clearInterval(clock);return}clockLabel.textContent=((performance.now()-current.pairStart)/1000).toFixed(1)+' с'},100);current.pairClock=clock;
 current.pairEngine=LexigoGameEngine.pairs(grid,{tiles:items.map(x=>({...x,wordId:x.id,id:x.id+':'+x.side,label:(x.side==='en'?'Английское слово: ':'Перевод: ')+x.text})),onSelect:()=>{if(!current.pairStyleLocked){current.pairStyleLocked=true;for(const b of styles.children)b.disabled=true;styles.title='Другой стиль можно выбрать в начале следующего раунда'}},onPair:(first,x)=>{
  if(game!==current)return {correct:false,complete:true};
  const correct=localGameAdapter.pairCorrect(first,x);
  if(correct){
   current.matched++;current.pairCombo++;current.pairBestCombo=Math.max(current.pairBestCombo,current.pairCombo);
   const word=w.find(v=>v.id===x.wordId);record(word,true);
   const combo=current.pairCombo;status.textContent=combo>=2?'Комбо ×'+combo+'!':['Well done!','Great!','Nice!','Excellent!'][current.matched%4];status.classList.remove('pair-cheer-miss');status.classList.add('pair-cheer-win');
   mascot.classList.remove('pair-lexi-happy');void mascot.offsetWidth;mascot.classList.add('pair-lexi-happy');
   pairChime(combo);
   const popping=current.pairArena==='bubbles';
   if(popping)updateStage();
   if(popping){const caught=[current.pairEngine.buttons.get(first.id),current.pairEngine.buttons.get(x.id)];setTimeout(()=>{for(const button of caught)if(button?.classList.contains('matched'))button.classList.add('pair-popped')},360)}
   $('counter').textContent=current.matched+' / '+w.length+' пар';progressLabel.textContent=current.matched+' / '+w.length;fill.style.width=(current.matched/w.length*100)+'%';track.setAttribute('aria-valuenow',String(current.matched));$('bar').style.width=fill.style.width;
   if(current.matched===w.length){
    saveLearningAttempt(current,true);clearInterval(clock);const elapsed=Math.round((performance.now()-current.pairStart)/100)/10;const scores=savePairScore({arena:current.pairArena,pairs:w.length,seconds:elapsed,mistakes:current.pairMistakes});p.querySelector('.pair-leaderboard')?.remove();$('timer').textContent='⏱ '+elapsed+' с';
    const showResult=()=>{if(game!==current||!arena.isConnected||arena.hidden)return;
    const done=pairElement('div','pair-finish');done.append(pairElement('h3','','🎉 Все пары найдены!'),pairElement('p','','Время: '+elapsed+' с · Ошибок: '+current.pairMistakes+' · Лучшее комбо: ×'+current.pairBestCombo));p.append(done);
    renderPairLeaderboard(p,scores.filter(scoreFilter));p.append(...againActions(current,'Сыграть ещё','btn good'));closePairFullscreen();window.LexigoResults?.decorate(current,elapsed,true);arena.hidden=true;
    };if(popping&&!matchMedia('(prefers-reduced-motion: reduce)').matches)setTimeout(showResult,380);else showResult();
   }
  }else{
   current.pairMistakes++;current.pairCombo=0;status.textContent='Try again!';status.classList.remove('pair-cheer-win');status.classList.add('pair-cheer-miss');mascot.classList.remove('pair-lexi-happy');
   if(current.assignmentId)current.events.push({wordId:null,mode:'pairs',correct:false,hinted:false,retry:false,pairError:true});
  }
  return {correct,complete:current.matched===w.length};
 }});
 items.forEach((tile,i)=>{const button=current.pairEngine.buttons.get(tile.id+':'+tile.side);button.dataset.side=tile.side;button.dataset.tone=String(i%8);button.style.setProperty('--bubble-phase',(-i*0.73)+'s');button.style.setProperty('--bubble-period',(5.8+(i%5)*0.63)+'s');button.replaceChildren(pairElement('span','pair-label',tile.text))});
 watchPairBoard(grid,arena);
 renderPairLeaderboard(p,pairScores().filter(scoreFilter));p.querySelector('.pair-leaderboard').hidden=true;
}
const localGameAdapter=LexigoLocalGameAdapter.create({getState:()=>game,shuffle,normalize,audioAvailable,speak,record,renderQuestion,answerUI,textAnswerHints});
init();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',launchAssignment,{once:true});else launchAssignment();

/* LEXI world update (2026-10-30): data-safe helpers. Source vocabulary is never modified. */
const NON_LEXICAL_ENTRY=/^Module\s+\d+[a-z]?$/i;
function isLexicalEntry(w){return !!w&&!(NON_LEXICAL_ENTRY.test(String(w.en).trim())&&!/[а-яё]/i.test(String(w.ru)))}
function isReviewWord(w){const p=getProgress(w);return (p.wrong>0&&(p.streak||0)<2)||isDue(w)}
function lexiRound(words,size){const list=shuffle(words);if(list.length<=size)return list;const now=Date.now();const rank=w=>{const p=getProgress(w);if(p.wrong>0&&(p.streak||0)<2)return 0;if(p.last&&p.due<=now)return 1;if(!p.last)return 2;return 3};return list.sort((a,b)=>rank(a)-rank(b)||(rank(a)===3?(getProgress(a).due||0)-(getProgress(b).due||0):0)).slice(0,size)}
function englishVoice(){if(window.LexiSpeech)return LexiSpeech.englishVoice();try{const v=speechSynthesis.getVoices();return v.find(x=>/^en[-_]GB/i.test(x.lang))||v.find(x=>/^en[-_]US/i.test(x.lang))||v.find(x=>/^en/i.test(x.lang))||null}catch{return null}}
try{speechSynthesis.getVoices();speechSynthesis.addEventListener?.('voiceschanged',()=>{})}catch{}
