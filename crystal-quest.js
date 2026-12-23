/* LEXI Crystal: one match-three game, progressively harder levels. */
(()=>{'use strict';
const E=window.LexiCrystalEngine;if(!E)return;
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(text,cls,fn)=>{const b=el('button',cls||'btn',text);b.type='button';b.onclick=fn;return b;};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const moveWord=n=>n%100>=11&&n%100<=14?'ходов':n%10===1?'ход':n%10>=2&&n%10<=4?'хода':'ходов';
let G=null,data;

/* Original scalable game pieces, inspired by Lexi's three concept boards.
   Each tile has a unique silhouette and a consistent highlight / edge treatment. */
/* Exact approved original artwork: native-pixel crops, transparent lossless WebP. */
const WORLD_ART=Object.freeze({"cats":["assets/crystal-themes/glossy/cats/gem-0.webp","assets/crystal-themes/glossy/cats/gem-1.webp","assets/crystal-themes/glossy/cats/gem-2.webp","assets/crystal-themes/glossy/cats/gem-3.webp","assets/crystal-themes/glossy/cats/gem-4.webp","assets/crystal-themes/glossy/cats/gem-5.webp","assets/crystal-themes/glossy/cats/gem-6.webp","assets/crystal-themes/glossy/cats/gem-7.webp"],"space":["assets/crystal-themes/glossy/space/gem-0.webp","assets/crystal-themes/glossy/space/gem-1.webp","assets/crystal-themes/glossy/space/gem-2.webp","assets/crystal-themes/glossy/space/gem-3.webp","assets/crystal-themes/glossy/space/gem-4.webp","assets/crystal-themes/glossy/space/gem-5.webp","assets/crystal-themes/glossy/space/gem-6.webp","assets/crystal-themes/glossy/space/gem-7.webp"],"sweets":["assets/crystal-themes/glossy/sweets/gem-0.webp","assets/crystal-themes/glossy/sweets/gem-1.webp","assets/crystal-themes/glossy/sweets/gem-2.webp","assets/crystal-themes/glossy/sweets/gem-3.webp","assets/crystal-themes/glossy/sweets/gem-4.webp","assets/crystal-themes/glossy/sweets/gem-5.webp","assets/crystal-themes/glossy/sweets/gem-6.webp","assets/crystal-themes/glossy/sweets/gem-7.webp"],"ocean":["assets/crystal-themes/approved/ocean/gem-0.webp","assets/crystal-themes/approved/ocean/gem-1.webp","assets/crystal-themes/approved/ocean/gem-2-v2.webp","assets/crystal-themes/approved/ocean/gem-3.webp","assets/crystal-themes/approved/ocean/gem-4-v2.webp","assets/crystal-themes/approved/ocean/gem-5-v2.webp","assets/crystal-themes/approved/ocean/gem-6-v2.webp","assets/crystal-themes/approved/ocean/gem-7-v2.webp"],"christmas":["assets/crystal-themes/glossy/christmas/gem-0.webp","assets/crystal-themes/glossy/christmas/gem-1.webp","assets/crystal-themes/glossy/christmas/gem-2.webp","assets/crystal-themes/glossy/christmas/gem-3.webp","assets/crystal-themes/glossy/christmas/gem-4.webp","assets/crystal-themes/glossy/christmas/gem-5.webp","assets/crystal-themes/glossy/christmas/gem-6.webp","assets/crystal-themes/glossy/christmas/gem-7.webp"]});
const THEMES=Object.freeze({
 crystal:{name:'Crystal Magic',description:'Сияющие самоцветы',names:['синий ромб','лавандовый шестигранник','зелёная капля','розовое сердце','золотая звезда','бирюзовый квадрат','красный рубин','белый бриллиант'],dir:'assets/crystal-v3',ext:'png',colors:['#bdeaff','#b8baff','#aff5ce','#ffb8d0','#ffe6a1','#b6ffff','#f29aa4','#e2f1ff']},
 christmas:{name:'Christmas Magic',description:'Уютное Рождество',names:['пряничный человечек','рождественский леденец','снежинка','ёлочка','подарок','рождественский носок','снеговик','золотой колокольчик'],dir:'assets/crystal-themes/christmas',ext:'webp',colors:['#e8b778','#fc8b86','#d7efff','#a5d7a4','#d6b3ff','#e5a292','#eff8ff','#ffe09a']},
 cats:{name:'Cat World',description:'Играй с Лекси',names:['серый котёнок','лапка','клубочек','рыбка','колокольчик','мисочка','мышка','рыжий котёнок'],colors:['#b8c2db','#ff83b7','#b2a1d6','#57d5ff','#ffdb71','#ad8aff','#b5c5e1','#ffbc66']},
 space:{name:'Space Adventure',description:'Путешествие к звёздам',names:['Сатурн','Земля','Луна','звезда','ракета','летающая тарелка','галактика','шлем космонавта'],colors:['#ffd17f','#7ee9ff','#d6d5f7','#ffe85a','#ff7796','#a18bff','#e18aff','#ffc753']},
 sweets:{name:'Sweet World',description:'Конфетные приключения',names:['пончик','макарон','кекс','леденец','мармеладный мишка','мороженое','конфета','клубника'],colors:['#ff75b5','#75ead6','#ffd481','#bd93ff','#ffdb65','#89bfff','#e997f8','#ff7b8e']},
 ocean:{name:'Ocean Kingdom',description:'Сокровища океана',names:['морская звезда','жемчужина в ракушке','трезубец','скат','коралл','рыба-ёж','якорь','краб'],colors:['#ffad9e','#f3d9ee','#f5cd79','#9a9ee9','#f58e9b','#ffe3aa','#e6b35e','#ef7971']}
});
const currentTheme=()=>{const t=data?.theme;return t==='gingerbread'||t==='candy'?'christmas':Object.prototype.hasOwnProperty.call(THEMES,t)?t:'crystal';};
const themeAsset=(theme,c)=>WORLD_ART[theme]?.[c]||(theme==='christmas'&&c===5?'assets/crystal-themes/christmas/stocking-v2.png':THEMES[theme].dir+'/gem-'+c+'.'+(c>=6?'png':THEMES[theme].ext));
function applyTheme(){const root=$('play');if(root)root.dataset.cqTheme=currentTheme();}
function themeButton(){const b=btn('Тема игры','btn secondary cq-theme-toggle',()=>showThemes());b.title='Тема игры';b.setAttribute('aria-label','Тема игры');return b;}
function preloadTheme(theme){return Promise.all(Array.from({length:Math.max(6,G?.st?.colors||0)},(_,i)=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(true);img.onerror=()=>resolve(false);img.src=themeAsset(theme,i);}))).then(a=>a.every(Boolean));}
function showThemes(){
 const g=G,root=$('play');if(!g||g.busy||root.querySelector('.cq-theme-dialog'))return;
 g.busy=true;const overlay=el('div','cq-theme-dialog');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','cqThemeTitle');
 const panel=el('div','cq-theme-panel'),title=el('h2',null,'Тема игры');title.id='cqThemeTitle';panel.append(title,el('p',null,'Выбери оформление. Уровень, ходы и очки сохранятся.'));
 const grid=el('div','cq-theme-grid'),status=el('p','cq-theme-status');status.setAttribute('role','status');
 let closed=false;
 const close=()=>{closed=true;overlay.remove();if(G===g){g.busy=false;($('cqBoard')||root.querySelector('.cq-theme-toggle'))?.focus({preventScroll:true});}};
 for(const id of ['crystal','cats','space','sweets','ocean','christmas']){const theme=THEMES[id];const b=btn('','cq-theme-card cq-theme-card-'+id,async()=>{if(id===currentTheme()){close();return;}grid.querySelectorAll('button').forEach(x=>x.disabled=true);status.textContent='Загружаем оформление…';const ok=await preloadTheme(id);if(closed||G!==g)return;if(!ok){status.textContent='Не удалось загрузить изображения. Попробуй ещё раз.';grid.querySelectorAll('button').forEach(x=>x.disabled=false);return;}data.theme=id;persist();applyTheme();if(g.st&&$('cqBoard'))draw(g.st.cells);const reward=root.querySelector('.cq-unlocked-gem');if(reward&&g.st){const next=E.level(g.st.level+1);if(next){const n=next.colors-1,im=reward.querySelector('img');im.src=themeAsset(id,n);im.alt=theme.names[n];reward.querySelector('strong').textContent=theme.names[n]+' · уровень '+next.id;}}close();if(root.dataset.cqView==='map')showMap();});
 b.dataset.theme=id;b.setAttribute('aria-pressed',String(id===currentTheme()));const preview=el('div','cq-theme-preview');for(let i=0;i<6;i++){const img=el('img');img.src=themeAsset(id,i);img.alt='';preview.append(img);}b.append(preview,el('strong',null,theme.name),el('small',null,theme.description));if(id===currentTheme())b.append(el('span','cq-theme-check','✓ Выбрано'));grid.append(b);}
 panel.append(grid,status,btn('Закрыть','btn secondary cq-theme-close',close));overlay.append(panel);root.append(overlay);
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});grid.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}
const key=()=> 'lexigo_crystal_v4'+(window.LexigoAccountHint?.uid()?':'+window.LexigoAccountHint.uid():'');
function load(){try{data=JSON.parse(localStorage.getItem(key())||'null');}catch{}if(!data||typeof data!=='object')data={};if(!data.levels||typeof data.levels!=='object')data.levels={};data.calm=data.calm===true;const oldTheme=data.theme;data.theme=currentTheme();if(oldTheme!==data.theme)persist();}
function persist(){try{localStorage.setItem(key(),JSON.stringify(data));}catch{}}
const reduced=()=>data.calm||matchMedia('(prefers-reduced-motion: reduce)').matches;
const alive=g=>G===g&&game===g.game&&!g.dead&&!g.timedOut;
const open=id=>id===1||data.levels[id-1]?.won===true;
// A checkpoint belongs to the account AND the selected lesson/word pool, not the theme or viewport.
function sessionKey(game){return key()+':round:'+E.hashSeed(game.crystalScope||JSON.stringify(game.words.map(w=>w.id).sort())).toString(36);}
function saveRound(g=G){
 if(!g?.st||g.timedOut)return;
 try{localStorage.setItem(g.storageKey,JSON.stringify({version:1,scope:g.game.crystalScope,st:g.st,words:g.words,rescueWords:g.rescueWords,askedWords:g.askedWords,answers:g.answers,correctTasks:g.correctTasks,earned:g.earned,wordsDone:g.wordsDone,gameWords:g.game.words,firstCorrect:g.game.firstCorrect,misses:g.game.misses,pending:g.pending||'',attemptSaved:g.attemptSaved===true}));}catch{}
}
function readRound(g){
 try{const p=JSON.parse(localStorage.getItem(g.storageKey)||'null'),L=E.level(p?.st?.level);
 if(p?.version!==1||p.scope!==g.game.crystalScope||!L||p.st.size!==L.size||p.st.cells?.length!==L.size*L.size||!Array.isArray(p.words)||!Array.isArray(p.gameWords)||!Array.isArray(p.answers)||!Array.isArray(p.askedWords)||!Array.isArray(p.rescueWords))return null;
 return p;}catch{return null;}
}
function begin(game){
 end();load();sprite();const g=G={game,st:null,busy:false,sel:null,focus:0,revision:0,storageKey:sessionKey(game)};
 const saved=readRound(g),p=readClock();
 if(saved){for(const k of ['st','words','rescueWords','askedWords','answers','correctTasks','earned','wordsDone','pending','attemptSaved'])g[k]=saved[k];game.words=saved.gameWords;game.firstCorrect=saved.firstCorrect||0;game.misses=saved.misses||0;}
 if(p&&(p.expired||Date.now()>=p.deadline||!saved||p.level!==g.st.level||!['move','rescue'].includes(g.pending))){g.timedOut=true;g.busy=true;timeoutResult(g,p,!p.expired&&Date.now()<p.deadline);return;}
 if(saved){g.resumeClock=p;resumeRound();return;}
 // Earlier releases retained only achievements. Resume the highest unlocked level on first entry.
 startLevel(E.LEVELS.filter(L=>open(L.id)).at(-1)?.id||1);
}
function resumeRound(){
 const g=G;if(!g?.st||g.timedOut)return;
 g.busy=!!g.pending&&g.pending!=='result';g.sel=null;g.focus=0;
 renderBoard(E.level(g.st.level),true);
 if(g.pending==='result'){result(true);return;}
 if(g.pending){Promise.resolve().then(async()=>{if(!alive(g))return;if(g.pending==='rescue')await rescueRound(g);else await settleRound(g);});}
}
// Keep the entire game (including word dialogs) inside the fullscreen root.
let nativeExpanded=false,fullscreenWanted=false,fullscreenEpoch=0;
function expanded(){return !!$('play')?.classList.contains('cq-expanded');}
function syncExpanded(on){const root=$('play');if(!root)return;root.classList.toggle('cq-expanded',on);document.documentElement.classList.toggle('cq-viewport-lock',on);const more=root.querySelector('.cq-result-more');if(more&&root.dataset.cqView==='result'){if(!on)more.open=true;else if(!more.dataset.touched)more.open=false;}root.querySelectorAll('.cq-fullscreen').forEach(b=>{b.textContent=on?(b.closest('.cq-hud-end')?'⤡':'⤡ Свернуть'):'⛶ На весь экран';b.setAttribute('aria-pressed',String(on));b.title=on?'Выйти из полноэкранного режима':'Развернуть игру на весь экран';b.setAttribute('aria-label',b.title);});}
async function exitExpanded(){fullscreenWanted=false;fullscreenEpoch++;nativeExpanded=false;syncExpanded(false);if(document.fullscreenElement===$('play'))try{await document.exitFullscreen();}catch{}}
function mountCrystal(view,node){const root=$('play');root.dataset.cqView=view;applyTheme();root.replaceChildren(node);root.scrollTop=0;root.scrollLeft=0;syncExpanded(fullscreenWanted);if(!expanded())window.scrollTo({top:0,behavior:'instant'});}

async function toggleExpanded(){const root=$('play');if(!G||!root)return;if(fullscreenWanted||expanded()){await exitExpanded();return;}fullscreenWanted=true;const epoch=++fullscreenEpoch;syncExpanded(true);root.scrollTop=0;if(root.requestFullscreen){try{await root.requestFullscreen();if(epoch!==fullscreenEpoch||!fullscreenWanted||!G){if(document.fullscreenElement===root&&!fullscreenWanted)await document.exitFullscreen();return;}nativeExpanded=document.fullscreenElement===root;}catch{if(epoch===fullscreenEpoch)nativeExpanded=false;}}}
function fullscreenButton(){const b=btn(expanded()?'⤡ Свернуть':'⛶ На весь экран','btn secondary cq-fullscreen',toggleExpanded);b.setAttribute('aria-pressed',String(expanded()));b.title=expanded()?'Выйти из полноэкранного режима':'Развернуть игру на весь экран';b.setAttribute('aria-label',b.title);return b;}
document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement===$('play')){if(G&&fullscreenWanted){nativeExpanded=true;syncExpanded(true);}else exitExpanded();}else if(nativeExpanded){nativeExpanded=false;fullscreenWanted=false;fullscreenEpoch++;syncExpanded(false);}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&expanded()&&!document.fullscreenElement&&!$('play')?.querySelector('.cq-word,.cq-pause,.cq-theme-dialog')){e.preventDefault();e.stopPropagation();exitExpanded();}},true);
function end(){if(G){if(!G.busy&&$('play')?.dataset.cqView==='board')saveRound(G);G.dead=true;stopClock(G,false);clearTimeout(G.blastTimer);G=null;}if(fullscreenWanted||expanded()||document.fullscreenElement===$('play'))exitExpanded();const root=$('play');if(root){delete root.dataset.cqView;delete root.dataset.cqTheme;}}
function heading(text){$('gameTitle').textContent=text;$('timer').textContent='';}
function showMap(){
 if(!G||G.clock||G.timedOut)return;G.revision++;G.busy=false;heading('💎 Кристалл');$('counter').textContent='Пять миров · '+E.LEVELS.length+' уровней';$('bar').style.width='0%';
 const map=el('section','cq-map');map.innerHTML='<div class="cq-map-head"><img class="cq-map-lexi" src="assets/lexi-head.webp" alt=""><div><h2>Собери три в ряд</h2><p>Меняй соседние кристаллы местами. Ряд из трёх и более одинаковых по горизонтали или вертикали взрывается: за 3 кристалла — 30 очков, за 4 — 60, за 5 — 100, за 6 — 150, за 7 — 210. Каждый правильный ответ по английскому добавляет 20 очков. Набери цель за 16 ходов. В зависимости от уровня нужно сделать минимум 10–13 удачных ходов. Лекси предложит 6–8 заданий по английскому. Вспоминай перевод и пиши слова самостоятельно. На уровнях 5 и 10 открываются новые фигурки.</p></div></div>';
 const rules=el('p','cq-rules','Без ряда кристаллы возвращаются обратно, ход сохраняется. Новые кристаллы падают сверху; новые ряды взрываются автоматически. Диагонали не считаются. Чем длиннее ряд, тем больше очков. Все правильные ответы на уровне дают автоматическую бонусную бомбу. Цепные реакции умножают очки до ×3.');map.append(rules);
 const list=el('div','cq-levels');let group;
 for(const L of E.LEVELS){if(L.stage===1){const W=E.WORLDS[L.world-1];group=el('section','cq-world-group cq-world-'+W.theme);const summary=el('h3','cq-world-heading',W.icon+' '+W.name+' · '+E.LEVELS.filter(x=>x.world===W.id&&data.levels[x.id]?.won).length+'/'+E.LEVELS.filter(x=>x.world===W.id).length);group.append(summary);list.append(group);}const unlocked=open(L.id),r=data.levels[L.id];const b=btn('', 'cq-level'+(unlocked?'':' locked'),()=>{if(unlocked)startLevel(L.id);});b.dataset.level=L.id;b.disabled=!unlocked;b.setAttribute('aria-label','Уровень '+L.id+'. '+L.name+(unlocked?'':'. Сначала пройди предыдущий уровень'));
  const text=el('span','cq-level-txt');text.append(el('strong',null,L.id+' из '+E.LEVELS.length+' · '+L.name),el('small',null,L.target+' очков · '+L.moves+' '+moveWord(L.moves)+' · '+L.words+' заданий · '+L.colors+' видов'+(L.ice.length?' · ❄ '+L.ice.length:'' )));
  if(L.id===5||L.id===10)text.append(el('small','cq-unlock-note','Новая фигурка: '+THEMES[currentTheme()].names[L.colors-1]));b.append(el('span','cq-num',unlocked?L.id:'🔒'),text,el('span','cq-stars',r?.won?'★'.repeat(r.stars||1):'☆'));group.append(b);
 }
 if(G.st)map.append(btn('Продолжить · уровень '+G.st.level,'btn good',resumeRound));map.append(btn('↻ Начать сначала','btn secondary',()=>startLevel(1)),themeButton(),fullscreenButton(),list,el('p','muted tiny','Текущая партия и рекорды сохраняются на этом устройстве. Начать новую игру можно с первого уровня; уже открытые уровни и рекорды сохранятся.'));
 mountCrystal('map',map);map.querySelector('h2').tabIndex=-1;map.querySelector('h2').focus({preventScroll:true});
}
function startLevel(id){
 if(!G||G.clock||G.timedOut||!open(id))return;const L=E.level(id);if(!L)return;
 document.querySelectorAll('.cq-win-confetti').forEach(n=>n.remove());
 if(G.st&&G.answers?.length&&!G.attemptSaved)saveLearningAttempt(G.game,false);G.attemptSaved=false;G.revision++;G.st=E.create(id,E.dailySeed(id,new Date().toLocaleDateString('sv-SE'))+'|'+Date.now()+'|'+Math.random());const now=Date.now(),rank=w=>{const p=progress[w.id]||{};return (p.wrong||0)>(p.right||0)?0:!p.last?1:p.due<=now?2:3;};const available=shuffle(G.game.words.filter((w,i,a)=>a.findIndex(x=>x.id===w.id)===i)).sort((a,b)=>rank(a)-rank(b));G.words=available.length?Array.from({length:L.words},(_,i)=>available[i%available.length]):[];G.answers=[];G.correctTasks=0;G.earned=0;G.wordsDone=!G.words.length;G.st.wordCount=G.words.length;G.rescueWords=available.length?Array.from({length:3},(_,i)=>available[(i+G.words.length)%available.length]):[];G.askedWords=G.words.slice();G.game.score=0;G.game.firstCorrect=0;G.game.misses=0;G.game.savedAttempt=false;if(G.game.events)G.game.events=[];window.LexigoCloudSession?.restartRound?.(G.game);G.busy=false;G.sel=null;G.focus=0;G.pending='';G.resumeClock=null;writeClock(null);saveRound(G);renderBoard(L);
}
function renderBoard(L,restored=false){
 heading(E.WORLDS[L.world-1].icon+' Уровень '+L.id+' из '+E.LEVELS.length+' · '+L.name);
 const play=el('section','cq-play cq-simple cq-world-'+E.WORLDS[L.world-1].theme+(reduced()?' calm':''));
 play.innerHTML='<div class="cq-hud"><strong class="cq-level-count" id="cqLevelCount"></strong><div class="cq-moves"><b id="cqMoves"></b><small id="cqMovesLabel">ходов</small></div><div class="cq-scorebox"><b id="cqScore">0</b><small id="cqTarget"></small><small id="cqFocusTarget" class="cq-focus-target" aria-hidden="true"></small><small class="cq-world-label" id="cqWorld"></small><div class="cq-starbar"><i id="cqStarFill"></i></div></div><div class="cq-hud-end"><img class="cq-friend" src="assets/lexi-head.webp" alt="Лекси"></div></div><div class="cq-stage"><div class="cq-board" id="cqBoard" role="group" tabindex="0"></div></div><p id="cqMessage" class="cq-message" role="status" aria-live="polite"></p><p class="cq-help">Перетащи фигурку к соседней или нажми два соседних. Клавиатура: стрелки — выбор, Enter — взять, стрелка — сдвиг. '+'Собери три или больше одинаковых в ряд.'+'</p><div class="cq-tools"></div>';
 const info=btn('ⓘ','btn secondary cq-legend-toggle',()=>showLegend());info.title='Правила начисления очков';info.setAttribute('aria-label',info.title);
 const p=btn('Ⅱ','btn secondary cq-compact-pause',pause);p.setAttribute('aria-label','Пауза');p.title='Пауза';play.querySelector('.cq-hud-end').append(info,themeButton(),p,fullscreenButton());
 play.querySelector('.cq-tools').append(btn('💡 Подсказка','btn secondary',hint),btn('⏸ Пауза','btn secondary',pause),btn(data.calm?'Анимация: спокойная':'Анимация: обычная','btn secondary',()=>{data.calm=!data.calm;persist();startLevelAfterPreference();}));
 const soundButton=btn(data.muted?'Звук: выключен':'Звук: включён','btn secondary',()=>{data.muted=!data.muted;persist();soundButton.textContent=data.muted?'Звук: выключен':'Звук: включён';if(!data.muted)sound('swap');});soundButton.dataset.pref='muted';play.querySelector('.cq-tools').append(soundButton,btn('↻ Начать сначала','btn secondary',()=>{if(!G?.busy)startLevel(1);}),btn('Карта уровней','btn secondary',()=>{if(!G?.busy)showMap();}));
 mountCrystal('board',play);const board=$('cqBoard');board.style.setProperty('--n',G.st.size);bind(board);draw(G.st.cells);hud();message(restored?'Продолжаем игру!':L.ice.length?'❄ Лёд: освободи фигурку, убрав 4 соседние. '+G.words.length+' word challenges.':'Ready? Let’s play! '+G.words.length+' word challenges.');board.focus({preventScroll:true});
}
function startLevelAfterPreference(){const p=document.querySelector('.cq-play');p?.classList.toggle('calm',reduced());const b=p?.querySelector('.cq-tools button:nth-child(3)');if(b)b.textContent=data.calm?'Анимация: спокойная':'Анимация: обычная';}
function draw(cells,ice=G.st.ice){
 const board=$('cqBoard');if(!board||!G?.st)return;board.replaceChildren();
 cells.forEach((p,i)=>{if(!p)return;const b=el('button','cq-gem c'+p.c);b.type='button';b.tabIndex=-1;b.dataset.i=i;b.dataset.id=p.id;b.style.setProperty('--x',i%G.st.size);b.style.setProperty('--y',Math.floor(i/G.st.size));
  b.setAttribute('aria-label',THEMES[currentTheme()].names[p.c]+', строка '+(Math.floor(i/G.st.size)+1)+', столбец '+(i%G.st.size+1));b.setAttribute('aria-pressed',String(i===G.sel));
  b.insertAdjacentHTML('beforeend',gemSVG(p.c));if(ice[i]){b.classList.add('cq-frozen');b.append(el('span','cq-ice-mark',String(ice[i])));b.setAttribute('aria-label',b.getAttribute('aria-label')+', заморожено, осталось '+ice[i]+' попадания');}board.append(b);
 });selection();
}
function selection(){if(!G)return;document.querySelectorAll('#cqBoard .cq-gem').forEach(b=>{const i=Number(b.dataset.i);b.classList.toggle('sel',i===G.sel);b.classList.toggle('kbd',!!G.keyboard&&i===G.focus);b.setAttribute('aria-pressed',String(i===G.sel));});}
function message(text){if($('cqMessage'))$('cqMessage').textContent=text;}
function say(text,show=true){message(text);if(!data.muted)window.LexiSpeech?.speak?.(text,{silent:true});if(!show)return;const stage=$('cqBoard')?.parentElement;if(!stage)return;stage.querySelector('.cq-lexi-toast')?.remove();const bubble=el('div','cq-lexi-toast'),img=el('img');img.src='assets/lexi-head.webp';img.alt='';bubble.setAttribute('aria-hidden','true');bubble.append(img,el('span',null,text));stage.append(bubble);setTimeout(()=>bubble.remove(),3200);}
function hud(score=G?.st?.score){const st=G?.st;if(!st||!$('cqMoves'))return;$('cqLevelCount').textContent='Уровень '+st.level+' из '+E.LEVELS.length;$('cqMoves').textContent=st.moves;$('cqMovesLabel').textContent=moveWord(st.moves);$('cqScore').textContent=score;$('cqTarget').textContent='Цель: '+st.target+' очков'+(score>=st.target&&st.movesUsed<(st.minMoves||E.MIN_MOVES)?' · ещё '+((st.minMoves||E.MIN_MOVES)-st.movesUsed)+' '+moveWord((st.minMoves||E.MIN_MOVES)-st.movesUsed):'');$('cqFocusTarget').textContent='/ '+st.target;const L=E.level(st.level);$('cqWorld').textContent=E.WORLDS[L.world-1].name+' · '+L.stage+'/'+E.LEVELS.filter(x=>x.world===L.world).length+' · Слова '+Math.min(G.answers.length,G.words.length)+'/'+G.words.length;$('cqStarFill').style.width=Math.min(100,score/st.target*100)+'%';$('bar').style.width=Math.min(100,score/st.target*100)+'%';$('counter').textContent='Уровень '+st.level+' из '+E.LEVELS.length+' · '+E.WORLDS[E.level(st.level).world-1].name+' · верный ответ = 20';$('cqBoard').setAttribute('aria-label','Поле 7 на 7. '+st.moves+' ходов, '+score+' из '+st.target+' очков.');}
function tap(i){if(!G?.st||G.busy||G.st.over)return;G.focus=i;if(G.st.ice[i]){G.sel=null;selection();message('Лёд: убери '+G.st.ice[i]+' соседних фигурок, чтобы освободить эту.');return;}
 if(G.sel===i)G.sel=null;else if(G.sel==null)G.sel=i;else if(E.neighbors(G.st,G.sel,i)){const a=G.sel;G.sel=null;attempt(a,i);return;}else G.sel=i;selection();}
function bind(board){
 let drag=null,suppress=false;
 const release=()=>{if(drag?.node){drag.node.classList.remove('dragging');drag.node.style.removeProperty('--drag-x');drag.node.style.removeProperty('--drag-y');}};
 board.addEventListener('pointermove',e=>{if(!drag||G.busy)return;const limit=board.clientWidth/G.st.size;drag.node.classList.add('dragging');drag.node.style.setProperty('--drag-x',Math.max(-limit,Math.min(limit,e.clientX-drag.x))+'px');drag.node.style.setProperty('--drag-y',Math.max(-limit,Math.min(limit,e.clientY-drag.y))+'px');});
 board.addEventListener('pointerdown',e=>{const b=e.target.closest('.cq-gem');if(!b||G.busy)return;if(G.st.ice[Number(b.dataset.i)]){tap(Number(b.dataset.i));return;}drag={node:b,i:Number(b.dataset.i),x:e.clientX,y:e.clientY};suppress=false;try{board.setPointerCapture(e.pointerId);}catch{}});
 board.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;release();drag=null;const dx=e.clientX-d.x,dy=e.clientY-d.y;G.keyboard=false;
  if(Math.max(Math.abs(dx),Math.abs(dy))>=board.clientWidth/G.st.size*.3){suppress=true;const x=d.i%G.st.size,y=Math.floor(d.i/G.st.size),nx=x+(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0),ny=y+(Math.abs(dx)>Math.abs(dy)?0:Math.sign(dy));if(nx>=0&&ny>=0&&nx<G.st.size&&ny<G.st.size)attempt(d.i,ny*G.st.size+nx);}else{tap(d.i);suppress=true;}
 });
 board.addEventListener('pointercancel',()=>{release();drag=null;suppress=false;});
 board.addEventListener('click',e=>{const b=e.target.closest('.cq-gem');if(!b)return;if(suppress){suppress=false;return;}tap(Number(b.dataset.i));});
 board.addEventListener('keydown',e=>{if(!G?.st||G.busy)return;G.keyboard=true;const dirs={ArrowLeft:-1,ArrowRight:1,ArrowUp:-G.st.size,ArrowDown:G.st.size};
  if(e.key in dirs){e.preventDefault();const to=G.focus+dirs[e.key];if(!E.neighbors(G.st,G.focus,to))return;const from=G.sel;G.focus=to;if(from!=null){G.sel=null;attempt(from,to);}else selection();}
  else if(e.key==='Enter'||e.key===' '){e.preventDefault();tap(G.focus);}else if(e.key==='Escape'){G.sel=null;selection();}
 });
}
async function animateSteps(g,res,oldScore){
 const board=$('cqBoard'),rev=g.revision;let earned=0,shuffled=false;
 board?.setAttribute('aria-busy','true');
 for(const step of res.steps){
  if(!alive(g)||g.revision!==rev)return null;
  if(step.t==='clear'){earned+=step.points;hud(oldScore+earned);burst(board,step.cleared);showPoints(board,step);step.cleared.forEach(i=>board?.querySelector('[data-i="'+i+'"]')?.classList.add('pop'));await wait(reduced()?450:420);}
  else{draw(step.cells,step.ice||g.st.ice);if(step.t==='shuffle')shuffled=true;await wait(reduced()?25:step.t==='fall'?180:120);}
 }
 if(!alive(g)||g.revision!==rev)return null;
 draw(g.st.cells);hud();board?.setAttribute('aria-busy','false');return {earned,shuffled};
}
async function attempt(a,b){
 const g=G;if(!g?.st||g.busy||g.st.over||!alive(g))return;g.busy=true;g.sel=null;
 const rev=g.revision,oldScore=g.st.score,res=E.swap(g.st,a,b);g.pending='move';saveRound(g);
 if(res.ok)sound('match');else sound('bad');
 const anim=await animateSteps(g,res,oldScore);if(!anim||!alive(g)||g.revision!==rev)return;
 await settleRound(g);if(!alive(g)||g.busy||g.st.finished)return;
 if(res.reason==='frozen'){message('Заморожено! Собери комбинации рядом с льдом. Ход не потрачен.');}else if(res.steps.some(step=>step.thawed?.length)){say('Ice melted! Well done!');}else if(anim.shuffled){say('No matches left. Let’s shuffle and keep going!');}else if(res.ok){message(g.st.score>=g.st.target&&g.st.movesUsed<(g.st.minMoves||E.MIN_MOVES)?'Goal reached! '+((g.st.minMoves||E.MIN_MOVES)-g.st.movesUsed)+' more moves to go.':'Great! +'+anim.earned+' points.');}else{message('Try again! No move lost.');}
}
async function settleRound(g){
 if(!alive(g))return;const rev=g.revision;g.busy=true;
 if(!g.wordsDone&&(g.st.finished||g.st.movesUsed>=E.level(g.st.level).wordSteps[g.answers.length])){await wordBlock(g);if(!alive(g)||g.revision!==rev)return;E.finish(g.st);hud();}
 if(g.st.finished){if(E.canRescue(g.st)&&g.rescueWords.length){offerRescue(g);return;}result();return;}
 g.pending='';g.busy=false;saveRound(g);
}
async function rescueRound(g){
 for(let i=Math.max(0,g.answers.length-g.words.length);i<g.rescueWords.length;i++){await askWord(g,g.rescueWords[i],g.words.length+i);if(!alive(g))return;}
 E.finish(g.st);hud();result();
}
function offerRescue(g){
 g.busy=true;g.pending='move';saveRound(g);const box=el('div','cq-word cq-rescue');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
 const card=el('div','cq-word-card');card.append(el('h2',null,'One more chance!'),el('p',null,'До победы не хватает '+(g.st.target-g.st.score)+' очков. Ответь на три дополнительных вопроса: каждый верный ответ даёт +20.'));
 card.append(btn('Спасти уровень','btn good cq-continue',async()=>{if(!E.startRescue(g.st))return;box.remove();g.askedWords.push(...g.rescueWords);g.pending='rescue';saveRound(g);await rescueRound(g);}),btn('Завершить уровень','btn secondary cq-continue',()=>{box.remove();result();}));
 box.append(card);$('play').append(box);card.querySelector('button').focus({preventScroll:true});
}

/* Restore the word block removed in v4, while keeping the existing board and
   the regular learning/progress pipeline. Rewards are derived, not minted. */
async function wordBlock(g){
 g.busy=true;
 const limit=g.st.finished?g.words.length:Math.min(g.words.length,E.level(g.st.level).wordSteps.filter(n=>n<=g.st.movesUsed).length);
 for(let i=g.answers.length;i<limit;i++){
  await askWord(g,g.words[i],i);
  if(!alive(g))return;
 }
 g.wordsDone=g.answers.length>=g.words.length;
 if(g.wordsDone&&g.words.length>0&&g.answers.slice(0,g.words.length).every(Boolean)){
  const oldScore=g.st.score;const bomb=E.wordBomb(g.st);
  if(bomb.ok){saveRound(g);if(bomb.steps[0])bomb.steps[0].wordBomb=true;say('Fantastic! All answers correct. Bonus blast!');sound('special');await wait(reduced()?300:650);if(!alive(g))return;await animateSteps(g,bomb,oldScore);}
 }
}
function askWord(g,w,index){return new Promise(resolve=>{
 const box=el('div','cq-word');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','cqWordTitle');
 const card=el('div','cq-word-card'),head=el('div','cq-word-head'),img=el('img');img.src='assets/lexi-head.webp';img.alt='';
 const rescue=index>=g.words.length,total=rescue?g.rescueWords.length:g.words.length,position=rescue?index-g.words.length+1:index+1;
 const title=el('b',null,(rescue?'Спасение · ':'Задание ')+position+' из '+total);title.id='cqWordTitle';head.append(img,title,el('span','cq-word-reward','+'+E.WORD_POINTS+' за верный ответ'));
 const q=el('div','question');card.append(head,q);box.append(card);$('play').append(box);
 const ownBook=DB.books.find(b=>b.sections.some(s=>s.words.some(x=>x.id===w.id)));
 const pool=ownBook?ownBook.sections.flatMap(s=>s.words):g.game.words;
 const alternatives=shuffle(pool.filter(x=>x.id!==w.id&&normalize(x.en)!==normalize(w.en)&&normalize(x.ru)!==normalize(w.ru))).filter((x,i,a)=>a.findIndex(y=>normalize(y.en)===normalize(x.en)&&normalize(y.ru)===normalize(x.ru))===i);
 let kind=['quiz','reverse','spell','truefalse'][index%4];const canWrite=LexiWritten.eligible(w);if(!canWrite&&(kind==='spell'||!alternatives.length))kind=alternatives.length?'quiz':'truefalse';const recall=canWrite&&(kind==='spell'||!alternatives.length);g.questionKind=recall?'spell':kind;let model,correct,choices;
 if(recall){model={mode:'spell',kind:'spell',instruction:'Вспомни и напиши слово или короткое выражение',prompt:w.ru,placeholder:'English word',submitLabel:'Проверить'};}
 else if(kind==='truefalse'){
  const truth=!alternatives.length||Math.random()<.5,proposed=truth?w.ru:alternatives[0].ru;correct=truth;
  model={mode:'truefalse',kind:'truefalse',instruction:'Верно ли указан перевод?',prompt:w.en,proposed,choices:[{label:'✓ Верно',value:true},{label:'✕ Неверно',value:false}]};
 }else{
  const reverse=kind==='reverse',field=reverse?'en':'ru',distinct=[];
  for(const x of alternatives)if(normalize(x[field])!==normalize(w[field])&&!distinct.some(y=>normalize(y[field])===normalize(x[field])))distinct.push(x);
  choices=shuffle([w,...distinct.slice(0,3)]).map(x=>({label:x[field],value:x.id}));correct=w.id;
  model={mode:'quiz',kind:'quiz',instruction:reverse?'Найди английское слово':'Выбери правильный перевод',prompt:reverse?w.ru:w.en,choices};
 }
 const resumed=g.resumeClock?.index===index?g.resumeClock:null;
 if(resumed?.model){model=resumed.model;correct=resumed.answerKey;kind=resumed.kind;g.questionKind=recall?'spell':kind;}
 g.game.activeQuestionMode=recall?'spell':kind==='reverse'?'quiz':kind;g.game.answered=false;g.game.hinted=false;g.game.retryActive=false;
 let missed=resumed?.missed===true;
 function answer(value,label){
  if(!alive(g)||g.game.answered||!g.clock||checkClock(g))return;
  const ok=recall?normalize(value)===normalize(w.en):value===correct;
  const expected=recall?w.en:kind==='truefalse'?(correct?'✓ Верно':'✕ Неверно'):kind==='reverse'?w.en:w.ru;
  g.game.answerDetail={wordId:w.id,answer:String(label).slice(0,200),expected:String(expected).slice(0,200),answered_at:new Date().toISOString()};
  if(!ok){
 if(!missed){recordLearningEvent(w,false,false,false,g.game.activeQuestionMode);record(w,false,recall?'recall':'recognition');missed=true;g.clock.snapshot.missed=true;writeClock(g.clock.snapshot);}
 q.querySelector('.feedback')?.remove();const retry=el('div','feedback','Try again! Попробуй ещё раз — время идёт.');retry.dataset.result='miss';retry.setAttribute('role','status');q.append(retry);sound('soft');return;
 }
 g.game.answered=true;stopClock(g,true);q.querySelector('.feedback')?.remove();
 const before=window.LexigoProgress.summarize(DB.books,progress).crystals;
  recordLearningEvent(w,ok,false,missed,g.game.activeQuestionMode);record(w,ok,recall?'recall':'recognition');
  const after=window.LexigoProgress.summarize(DB.books,progress).crystals;g.earned+=Math.max(0,after-before);
  if(!missed)g.game.firstCorrect++;g.correctTasks++;g.answers.push(!missed);const bonus=E.awardWord(g.st,index,ok);saveRound(g);hud();
  q.querySelectorAll('button,input').forEach(b=>b.disabled=true);
  const feedback=el('div','feedback',ok?'✓ Well done! +'+bonus+' points':'Keep trying! '+w.en+' — '+w.ru+' · +0 points');feedback.dataset.result=ok?'ok':'miss';feedback.setAttribute('role','status');q.append(feedback);if(ok)q.append(el('div','cq-word-points','+'+bonus+' · Total: '+g.st.score+(!rescue&&index===g.words.length-1&&g.answers.slice(0,g.words.length).every(Boolean)?' · Fantastic! Bonus blast!':'')));
  document.dispatchEvent(new CustomEvent('lexigo:answer',{detail:{word:w,correct:ok,hinted:false,skill:recall?'recall':'recognition',mode:g.game.activeQuestionMode,gameMode:'crystals',retry:false,feedback}}));sound(ok?'word':'soft');if(!data.muted)window.LexiSpeech?.speak?.(ok?'Well done!':'Keep trying!',{silent:true});
  const next=btn((!rescue||position===total)?'Продолжить игру':'Дальше','btn good cq-continue',()=>{box.remove();resolve();});q.append(next);next.focus({preventScroll:true});
 }
 const actions={answer:value=>answer(value,model.choices?.find(x=>x.value===value)?.label??value),submit:(input)=>{if(input.value.trim())answer(input.value,input.value)}};
 LexigoGameEngine.question(q,model,actions);startClock(g,head,box,resolve,{index,model,correct,kind,missed},resumed);q.querySelector('button,input')?.focus({preventScroll:true});
});}

function showPoints(board,step){
 if(!board||!step.cleared.length)return;
 const stage=board.parentElement;if(!stage)return;
 const n=G.st.size,center=step.cleared.reduce((p,i)=>[p[0]+i%n+.5,p[1]+Math.floor(i/n)+.5],[0,0]).map(v=>v/step.cleared.length/n*100);
 const pop=el('div','cq-points-pop'+(step.cleared.length>3?' combo':'')+(reduced()?' still':''));pop.setAttribute('aria-hidden','true');
 pop.style.left=Math.min(84,Math.max(16,center[0]))+'%';pop.style.top=Math.min(88,Math.max(14,center[1]))+'%';
 pop.append(el('strong',null,'+'+step.points),el('small',null,step.wordBomb?'Fantastic! 💥':step.chain>1?(step.chain===2?'Amazing!':'Fantastic!')+' ×'+step.multiplier:step.cleared.length>3?'Great!':'Good!'));
 stage.querySelectorAll('.cq-points-pop').forEach(p=>p.remove());stage.append(pop);setTimeout(()=>pop.remove(),reduced()?650:900);
 message('+'+step.points+' points'+(step.chain>1?' · ×'+step.multiplier:''));
}
function burst(board,indices){
 if(!board||reduced())return;
 const layer=el('div','cq-burst');layer.setAttribute('aria-hidden','true');
 indices.slice(0,35).forEach(i=>{const x=(i%G.st.size+.5)/G.st.size*100,y=(Math.floor(i/G.st.size)+.5)/G.st.size*100;const ring=el('i','cq-shockwave');ring.style.cssText='left:'+x+'%;top:'+y+'%';layer.append(ring);for(let n=0;n<6;n++){const p=el('i','cq-shard'),angle=n*Math.PI/3,reach=25+Math.random()*30;p.style.cssText='left:'+x+'%;top:'+y+'%;--sx:'+Math.cos(angle)*reach+'px;--sy:'+Math.sin(angle)*reach+'px;--spin:'+(n*90)+'deg;background:'+THEMES[currentTheme()].colors[n];layer.append(p);}});
 board.append(layer);setTimeout(()=>layer.remove(),700);
}
function hint(){if(!G?.st||G.busy)return;let mv=E.findMove(G.st);if(!mv){E.shuffle(G.st);saveRound(G);draw(G.st.cells);mv=E.findMove(G.st);say('No matches left. Let’s shuffle and keep going!');}else message('Try swapping these two pieces!');document.querySelectorAll('.cq-gem.hint').forEach(b=>b.classList.remove('hint'));mv?.forEach(i=>$('cqBoard').querySelector('[data-i="'+i+'"]').classList.add('hint'));}
function showLegend(){
 if(!G?.st||G.busy||$('play').querySelector('.cq-legend'))return;
 const g=G;g.busy=true;const overlay=el('div','cq-word cq-legend');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Правила начисления очков');
 const card=el('div','cq-word-card');card.append(el('h2',null,'Как заработать очки?'),el('p',null,'3 в ряд — 30, 4 — 60, 5 — 100, 6 — 150, 7 — 210 очков. Все совпавшие фигурки исчезают сразу.'),el('p',null,'Цепные реакции: второй взрыв ×2, третий и последующие ×3.'),el('p',null,'Правильный ответ по английскому: +20. Все ответы верны — автоматическая бонусная бомба.'),el('p',null,'С 10-го уровня: замороженная фигурка не двигается и не участвует в комбинациях. Убери 4 соседние фигурки сверху, снизу или сбоку (можно за несколько ходов). Число на льду показывает остаток. Разморозка не обязательна для победы.'));
 const close=()=>{overlay.remove();if(G===g){g.busy=false;$('cqBoard')?.focus({preventScroll:true});}};
 const ok=btn('Понятно','btn good',close);card.append(ok);overlay.append(card);$('play').append(overlay);overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});ok.focus({preventScroll:true});
}
function pause(){if(!G?.st||G.busy)return;G.busy=true;const overlay=el('div','cq-pause');const card=el('div','cq-pause-card');card.append(el('h2',null,'Пауза'),btn('Продолжить','btn',()=>{overlay.remove();G.busy=false;$('cqBoard')?.focus({preventScroll:true});}),btn('Карта уровней','btn secondary',showMap),btn('↻ Начать сначала','btn secondary',()=>startLevel(1)));overlay.append(card);$('play').append(overlay);card.querySelector('button').focus();}
// Absolute deadline per question, including when a tab is hidden.
 const CLOCK_MS=121000;
 const clockKey=()=>G?.storageKey?G.storageKey+':active-question':key()+':active-question';
 function readClock(){try{const p=JSON.parse(localStorage.getItem(clockKey())||'null');return p&&Number.isFinite(p.deadline)&&Number.isInteger(p.level)?p:null;}catch{return null;}}
 function writeClock(p){try{if(p)localStorage.setItem(clockKey(),JSON.stringify(p));else localStorage.removeItem(clockKey());}catch{}}
 function stopClock(g,clear){const c=g.clock;if(c){clearInterval(c.interval);clearTimeout(c.timeout);g.clock=null;if(!clear)c.resolve();}if(clear)writeClock(null);}
 function startClock(g,head,box,resolve,question,resumed){
 const timer=el('span','cq-question-timer','02:00');timer.id='cqQuestionTimer';timer.setAttribute('role','timer');timer.setAttribute('aria-label','Осталось времени');head.append(timer);
 const deadline=resumed?.deadline||Date.now()+CLOCK_MS,started=deadline-CLOCK_MS,snapshot={...question,deadline,level:g.st.level,score:g.st.score,correctTasks:g.correctTasks||0};
 // Keep answer key separately from the visible number of correct answers.
 snapshot.answerKey=question.correct;snapshot.correct=g.correctTasks||0;
 g.resumeClock=null;
 const c=g.clock={snapshot,started,mono:performance.now()-Math.max(0,Date.now()-started),timer,box,resolve,last:120};writeClock(snapshot);
 c.interval=setInterval(()=>checkClock(g),100);c.timeout=setTimeout(()=>checkClock(g),Math.max(0,deadline-Date.now()));checkClock(g);
 }
 function checkClock(g){
 const c=g?.clock;if(!c||!alive(g))return true;
 const elapsed=Math.max(Date.now()-c.started,performance.now()-c.mono);
 if(elapsed>=CLOCK_MS){timeoutGame(g,c);return true;}
 const sec=Math.max(0,120-Math.floor(elapsed/1000));
 if(sec!==c.last){c.last=sec;c.timer.textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');c.timer.classList.toggle('cq-clock-warning',sec<=30);c.timer.classList.toggle('cq-clock-danger',sec<=10);if(sec>0&&sec<=5&&!document.hidden)sound('tick');}
 return false;
 }
 document.addEventListener('visibilitychange',()=>{if(G?.clock)checkClock(G);else if(G&&!G.busy&&$('play')?.dataset.cqView==='board')saveRound(G);});
 window.addEventListener('pageshow',()=>{if(G?.clock)checkClock(G);});
 window.addEventListener('focus',()=>{if(G?.clock)checkClock(G);});
 function timeoutGame(g,c){
 if(g.timedOut||G!==g)return;g.timedOut=true;g.busy=true;g.revision++;g.st.over=true;
 const p={...c.snapshot,expired:true,score:g.st.score,correct:g.correctTasks||0};writeClock(p);stopClock(g,false);c.box.remove();
 if(!g.attemptSaved&&(g.answers.length||g.game.events?.length)){const original=g.game.words;try{g.game.words=g.askedWords.slice();saveLearningAttempt(g.game,false);g.attemptSaved=true;}catch{}finally{g.game.words=original;}}
 const board=$('cqBoard');if(board){board.setAttribute('aria-busy','true');board.querySelectorAll('button').forEach(b=>b.disabled=true);board.classList.add('cq-timeout-board');
 if(!reduced()){const theme=currentTheme(),colors=THEMES[theme].colors,shapes={crystal:'polygon(50% 0,100% 45%,60% 100%,0 60%)',cats:'circle(45%)',space:'polygon(50% 0,65% 35%,100% 38%,72% 62%,80% 100%,50% 78%,20% 100%,28% 62%,0 38%,35% 35%)',sweets:'inset(5% round 35%)',ocean:'ellipse(46% 35%)',christmas:'polygon(50% 0,100% 100%,0 100%)'};
 const layer=el('div','cq-timeout-particles');layer.setAttribute('aria-hidden','true');const n=g.st.size;
 for(let i=0;i<g.st.n;i++){const x=(i%n+.5)/n*100,y=(Math.floor(i/n)+.5)/n*100;
 for(let k=0;k<4;k++){const s=el('i','cq-timeout-shard'),a=k*Math.PI/2+Math.random(),reach=35+Math.random()*115;s.style.cssText='left:'+x+'%;top:'+y+'%;--dx:'+Math.cos(a)*reach+'px;--dy:'+Math.sin(a)*reach+'px;--rot:'+(Math.random()*720-360)+'deg;--piece:'+colors[(i+k)%colors.length]+';clip-path:'+shapes[theme];if(k===0){s.style.backgroundImage='url("'+themeAsset(theme,g.st.cells[i].c)+'")';s.classList.add('cq-timeout-art');}layer.append(s);}}
 layer.append(el('i','cq-timeout-wave'));board.append(layer);}}
 message('Time’s up!');sound('timeout');g.blastTimer=setTimeout(()=>{if(G===g&&!g.dead)timeoutResult(g,p,false);},reduced()?250:2400);
 }
 function timeoutResult(g,p,interrupted){
 const card=el('section','lesson-result crystal-result lost cq-timeout-result'),details=el('div','cq-result-details'),img=el('img','cq-result-lexi');img.src='assets/lexi-head.webp';img.alt='Лекси';
 details.append(img,el('h2',null,'GAME OVER'),el('p','cq-timeout-subtitle',interrupted?'Game interrupted!':'Time’s up!'),el('p',null,interrupted?'Задание было прервано. Начни новую игру!':'Время вышло! Попробуй ещё раз!'),el('p','cq-level-result','Уровень '+p.level+' из '+E.LEVELS.length),el('p',null,'Очки: '+p.score+' · Верных ответов: '+p.correct));
 const actions=el('div','cq-result-actions');actions.append(btn('Играть заново','btn good',()=>{writeClock(null);g.timedOut=false;g.busy=false;g.attemptSaved=true;startLevel(1);}),btn('Выход','btn secondary',()=>{writeClock(null);stop();}),fullscreenButton());card.append(details,actions);mountCrystal('result',card);actions.querySelector('button')?.focus({preventScroll:true});if(!data.muted)window.LexiSpeech?.speak?.(interrupted?'Try again!':'Game over! Time’s up!',{silent:true});
 }
 const LEVEL_CHEERS=['Amazing!','Fantastic!','Brilliant!','Awesome!','Wonderful!','Superb!','Excellent!','Incredible!','Great work!','You rock!','Outstanding!','Well done!','Keep shining!','Almost a champion!'];
function result(restored=false){const st=G.st,f=st.finished;if(!f)return;if(!restored){const originalWords=G.game.words;G.game.words=G.askedWords.slice();saveLearningAttempt(G.game,true);G.game.words=originalWords;sound(f.won?'win':'soft');}G.attemptSaved=true;G.busy=false;G.pending='result';const prev=data.levels[st.level]||{};data.levels[st.level]={won:prev.won||f.won,best:Math.max(prev.best||0,f.score),stars:Math.max(prev.stars||0,f.stars)};persist();saveRound(G);
 const champion=f.won&&st.level===E.LEVELS.length;const card=el('section','lesson-result crystal-result'+(f.won?'':' lost')+(champion?' cq-champion':''));const details=el('div','cq-result-details');if(f.won){card.classList.add('cq-victory');if(reduced())card.classList.add('cq-victory-calm');}details.innerHTML='<img class="cq-result-lexi" src="'+(f.won?'assets/lexi-hero.webp':'assets/lexi-head.webp')+'" alt="Лекси"><h2 tabindex="-1">'+(champion?'You did it!':f.won?LEVEL_CHEERS[st.level-1]:'No moves left!')+'</h2><p>'+(champion?'You completed all 15 levels. You are a Crystal Champion!':f.won?'Level complete! Ура! Уровень пройден!' :'You’re '+Math.max(0,st.target-st.score)+' points away. Let’s try again!')+'</p><p class="cq-level-result">Уровень '+st.level+' из '+E.LEVELS.length+'</p><p class="cq-res-stars">'+(f.won?'★'.repeat(f.stars):'☆')+'</p><p>'+st.score+' из '+st.target+' очков · использовано ходов: '+st.movesUsed+'</p><p>За кристаллы: <strong>'+(st.score-st.wordPoints)+'</strong> · За английский: <strong>'+st.wordPoints+'</strong></p><p>Верных ответов: <strong>'+G.answers.filter(x=>x).length+' из '+G.askedWords.length+'</strong> · 💎 Получено кристаллов: <strong>'+G.earned+'</strong></p><p>Рекорд на этом устройстве: '+data.levels[st.level].best+'</p>';
 const actions=el('div','cq-result-actions');if(f.won&&E.level(st.level+1)){const next=E.level(st.level+1),newWorld=next.world!==E.level(st.level).world; if(newWorld)details.append(el('p','cq-world-unlocked','New world unlocked!'));if(next.colors>st.colors){const unlock=el('div','cq-unlocked-gem'),img=el('img');img.src=themeAsset(currentTheme(),next.colors-1);img.alt=THEMES[currentTheme()].names[next.colors-1];unlock.append(img,el('div',null,'New piece unlocked!'),el('strong',null,THEMES[currentTheme()].names[next.colors-1]+' · уровень '+next.id));details.append(unlock);sound('special');}actions.append(btn('Следующий уровень →','btn good',()=>startLevel(st.level+1)));}if(f.won&&st.level===E.LEVELS.length){const trophy=el('div','cq-champion-award');trophy.setAttribute('aria-label','Certificate of achievement: Crystal Champion, 15 of 15 levels');trophy.innerHTML='<img class="cq-champion-poster" src="assets/crystal-themes/hd/champion.webp" width="1122" height="1402" alt="My Lexi — Crystal Champion! All 15 levels completed! Congratulations! Лекси вручает золотой кубок." decoding="async">';details.append(trophy);actions.append(btn('↻ Новая экспедиция','btn good',()=>startLevel(1)));}
 const retry=btn('Повторить уровень',f.won?'btn secondary':'btn good',()=>startLevel(st.level));
 if(!f.won)actions.append(retry);
 const primary=el('div','cq-result-primary');primary.append(actions.querySelector('.good'));
 const secondary=el('details','cq-result-more');const summary=el('summary',null,'Другие действия');secondary.append(summary);summary.addEventListener('click',()=>secondary.dataset.touched='1');
 if(f.won)actions.append(retry);
 actions.append(btn('↻ С первого уровня','btn secondary',()=>startLevel(1)),btn('Карта уровней','btn secondary',showMap),btn('К выбору игр','btn secondary',()=>stop()));secondary.append(actions);
 const footer=el('div','cq-result-footer');footer.append(primary,fullscreenButton(),secondary);actions.append(themeButton());card.append(details,footer);mountCrystal('result',card);if(!restored&&f.won&&!reduced()){const host=document.fullscreenElement||document.webkitFullscreenElement||document.body;window.LexiCelebrate?.confetti?.(host,champion?200:150,true);const layer=host.lastElementChild;if(layer?.classList.contains('lxc-fullscreen'))layer.classList.add('cq-win-confetti');}primary.querySelector('button')?.focus({preventScroll:true});if(!restored&&!data.muted)window.LexiSpeech?.speak?.(champion?'Congratulations! You completed all fifteen levels. You are a Crystal Champion!':f.won?LEVEL_CHEERS[st.level-1]+' Level complete!':'No moves left. Let’s try again!',{silent:true});
}
  let audio = null;
  function sound(kind, level = 1) {
    if (data.muted) return;
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      if (!audio || audio.state === 'closed') audio = new A(); if (audio.state === 'suspended') audio.resume();
      const notes = { tick:[740], timeout:[130,92,55], swap: [330], bad: [240, 200], match: [523, 659, 784], special: [784, 988, 1175], word: [660, 880, 1046], win: [523, 659, 784, 988, 784, 1047], soft: [392, 349] }[kind] || [440];
      const now = audio.currentTime, up = Math.min(level - 1, 6) * 45;
      notes.forEach((hz, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = now + i * (kind === 'win' ? 0.11 : 0.07);
        o.type = kind === 'timeout' ? 'sawtooth' : kind === 'swap'||kind==='tick' ? 'sine' : 'triangle'; o.frequency.setValueAtTime(hz + up, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'tick' ? 0.025 : kind === 'swap' ? 0.04 : 0.08, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.27);
      });
    } catch { /* звук необязателен */ }
  }

  // Distinct silhouettes, a consistent upper-left light and individually cut facets.
  const GEMS = [
    ['#b5e3ff','#3e8af1','#17428e',[[50,5],[88,26],[88,72],[50,95],[12,72],[12,26]]],
    ['#e7cbff','#a061e4','#4e258b',[[50,4],[88,50],[50,96],[12,50]]],
    ['#c5f8d7','#2bb77b','#0b624c',[[31,8],[69,8],[91,30],[91,70],[69,92],[31,92],[9,70],[9,30]]],
    ['#ffbfc3','#f05269','#941d3a',[[50,21],[32,8],[17,12],[7,29],[12,49],[50,94],[88,49],[93,29],[83,12],[68,8]]],
    ['#fff0ae','#edb638','#a4660e',[[50,6],[76,15],[92,38],[92,63],[76,85],[50,94],[24,85],[8,63],[8,38],[24,15]]],
    ['#b9fff4','#27bec1','#12616e',[[50,5],[94,87],[87,94],[13,94],[6,87]]]
  ];
  const points=arr=>arr.map(p=>p.join(',')).join(' ');
  function sprite() {
    if ($('cqSprite')) return;
    const defs = GEMS.map(([lite,mid,dark,outer],c)=>{
      const inner=outer.map(([x,y])=>[+(50+(x-50)*.53).toFixed(2),+(49+(y-49)*.53).toFixed(2)]);
      const faces=outer.map((p,i)=>{
        const j=(i+1)%outer.length,q=outer[j],x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;
        const light=Math.max(0,Math.min(1,(100-x-y)/80+.45));
        const tint=light>.5?'#ffffff':dark,opacity=light>.5?(.12+(light-.5)*.8):(.10+(.5-light)*.65);
        return '<polygon points="'+points([p,q,inner[j],inner[i]])+'" fill="'+tint+'" fill-opacity="'+opacity.toFixed(2)+'" stroke="'+dark+'" stroke-opacity=".22" stroke-width=".65"/>';
      }).join('');
      return '<linearGradient id="cqg'+c+'" x1="9%" y1="0%" x2="83%" y2="100%"><stop offset="0" stop-color="'+lite+'"/><stop offset=".46" stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient>'+
      '<linearGradient id="cqt'+c+'" x1="10%" y1="0%" x2="85%" y2="100%"><stop offset="0" stop-color="'+lite+'" stop-opacity=".85"/><stop offset=".55" stop-color="'+mid+'" stop-opacity=".60"/><stop offset="1" stop-color="'+dark+'" stop-opacity=".32"/></linearGradient>'+
      '<symbol id="cq-gem'+c+'" viewBox="0 0 100 100"><polygon points="'+points(outer)+'" fill="url(#cqg'+c+')" stroke="'+dark+'" stroke-width="1.6" stroke-linejoin="round"/>'+faces+
      '<polygon points="'+points(inner)+'" fill="url(#cqt'+c+')" stroke="#ffffff" stroke-opacity=".32" stroke-width=".9" stroke-linejoin="round"/>'+
      '<path d="M'+outer[0].join(' ')+' L'+outer[outer.length-1].join(' ')+'" stroke="#ffffff" stroke-opacity=".68" stroke-width="1.8" stroke-linecap="round" fill="none"/>'+
      '<path d="M'+inner[0].join(' ')+' L'+inner[inner.length-1].join(' ')+'" stroke="#ffffff" stroke-opacity=".58" stroke-width="1.15" stroke-linecap="round" fill="none"/>'+
      '</symbol>';
    }).join('');
    const holder = document.createElement('div'); holder.id = 'cqSprite'; holder.setAttribute('aria-hidden', 'true'); holder.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    holder.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><defs>'+defs+'</defs></svg>';
    document.body.append(holder);
  }
  // Original Option 3 artwork, transparent 200px PNGs. Crop only transparent margins.
  const gemViews=['5 5 190 190','15 15 170 170','8 8 184 184','21 21 158 158','8 8 184 184','25 25 150 150','38 38 124 124','22 22 156 156'];
  const gemSVG = c => c>=0&&c<8 ? `<svg class="cq-gem-art" viewBox="${currentTheme()==='crystal'?gemViews[c]:'0 0 200 200'}" aria-hidden="true" focusable="false"><image href="${themeAsset(currentTheme(),c)}" width="200" height="200" preserveAspectRatio="xMidYMid meet"/></svg>` : `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="#cq-prism"/></svg>`;

window.LexiCrystalQuest=Object.freeze({begin,end,startLevel,showMap,tryMove:attempt,state:()=>G?.st,debug:()=>G});
})();
