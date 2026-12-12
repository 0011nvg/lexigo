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
const WORLD_ART=(()=>{
 const P=(d,fill='url(#g)',stroke='#fff',sw=1.5)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round" stroke-linecap="round"/>';
 const C=(x,y,r,fill,stroke='none',sw=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 const O=(x,y,rx,ry,fill,rot=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" transform="rotate('+rot+' '+x+' '+y+')"/>';
 const R=(x,y,w,h,r,fill,stroke='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" stroke="'+stroke+'"/>';
 const shine=(x=31,y=28)=>O(x,y,11,4,'#ffffffaa',-32);
 const face=(y=53)=>C(36,y,4.7,'#38243d')+C(64,y,4.7,'#38243d')+C(34.5,y-1.6,1.5,'white')+C(62.5,y-1.6,1.5,'white')+O(27,y+9,5,3,'#ffb1b8')+O(73,y+9,5,3,'#ffb1b8')+P('M45 '+(y+8)+' Q50 '+(y+16)+' 55 '+(y+8),'none','#63364a',2.4);
 const paw=(x=50,y=48,s=1,fill='#ff83b7')=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+O(-20,-13,9,12,fill,-25)+O(-7,-23,9,12,fill,-10)+O(9,-23,9,12,fill,10)+O(22,-12,9,12,fill,25)+P('M-25 16 Q-26 5 -12 0 Q0 -11 12 0 Q27 5 25 16 Q24 29 10 24 Q0 20 -10 24 Q-24 29 -25 16Z',fill,'#ffffff55',1.5)+'</g>';
 const wrap=(a,b,c,body)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="'+a+'"/><stop offset=".48" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient><linearGradient id="cream" x2="0" y2="1"><stop stop-color="#fffdf8"/><stop offset="1" stop-color="#ffd7b6"/></linearGradient></defs>'+body+'</svg>');
 const cats=[
 wrap('#ffe3a3','#ffa941','#c95d27',P('M13 44 14 12 Q15 7 22 10 L38 24 Q50 20 62 24 L78 10 Q85 7 86 13 L87 44 Q97 58 86 74 Q77 89 50 89 Q23 89 14 74 Q3 58 13 44Z','url(#g)','#a94e25',2)+P('M18 18 20 39 34 29Z','#ffb3c5','#f18b9e')+P('M82 18 80 39 66 29Z','#ffb3c5','#f18b9e')+O(50,67,31,18,'#fff1d8')+P('M36 25 43 39 45 24 M55 24 57 39 64 25','none','#c87229',4)+face(51)+P('M46 59 Q50 56 54 59 L50 63Z','#ec7290','#cf5176')+P('M19 58 29 60 M18 65 29 65 M81 58 71 60 M82 65 71 65','none','#9b572f',2)+shine(26,42)),
 wrap('#ffedf4','#f9b9d1','#ce75a4',P('M50 10 Q61 4 69 14 Q83 10 90 23 Q98 36 85 48 Q97 63 84 80 Q70 94 50 87 Q30 94 16 80 Q3 63 15 48 Q2 36 10 23 Q17 10 31 14 Q39 4 50 10Z','url(#g)','#ef99bf',2)+paw(50,47,1.12,'#dc3981')+shine(25,27)),
 wrap('#f0bfff','#b05af2','#6430b8',C(48,49,39,'url(#g)','#7334b8',2)+P('M15 38 Q45 14 81 53 M10 53 Q43 30 77 70 M18 71 Q49 53 73 79 M28 16 Q35 42 79 65 M48 11 Q47 34 86 46','none','#efd2ff',4)+P('M76 74 Q89 82 92 70 Q97 60 93 86 Q88 97 71 90','none','#b66bee',6)+shine(30,26)),
 wrap('#a9f6ff','#2cb7f0','#1767be',P('M70 39 89 21 Q94 19 94 25 L87 48 94 71 Q94 78 87 73 L70 60 Q51 86 24 75 Q10 67 6 50 Q10 32 26 25 Q52 16 70 39Z','url(#g)','#146fb7',2)+P('M30 28 Q35 9 50 15 L61 29 M37 73 Q47 93 61 74','#5ddaff','#227ebc',2)+C(26,46,9,'#fff')+C(27,46,5,'#244261')+C(25,44,2,'white')+P('M13 60 Q21 66 29 59 M47 36 Q41 43 47 50 M58 40 Q52 47 58 54 M45 56 Q39 63 45 69','none','#1e83be',2)+shine(31,30)),
 wrap('#fff3a3','#ffd04e','#c47c10',P('M28 22 Q30 9 50 9 Q70 9 72 22 L78 57 88 71 Q87 78 50 80 Q13 78 12 71 L22 57Z','url(#g)','#b57816',2)+O(50,72,35,7,'#b67a15')+C(50,80,10,'#ffc64c','#ad7014',2)+P('M38 17 Q50 8 62 17','none','#fff6b8',4)+P('M50 29 50 60','none','#fff1a1',5)+shine(34,31)),
 wrap('#bdf5bb','#59c984','#248a66',P('M10 40 Q8 28 20 26 L80 26 Q92 28 90 40 L80 80 Q50 91 20 80Z','url(#g)','#288c70',2)+O(50,32,40,13,'#246f58')+O(50,32,34,8,'#e4f8e9')+paw(50,62,.44,'#e7fff0')+shine(24,44)),
 wrap('#e4e6f4','#9baac9','#526382',P('M14 62 Q14 39 39 32 Q63 24 78 48 Q91 69 75 82 Q47 93 25 81Z','url(#g)','#5b6d91',2)+C(39,31,17,'#aab7d6','#647595',2)+C(39,31,11,'#ffb4ca')+C(64,28,12,'#aab7d6','#647595',2)+C(64,28,7,'#ffb4ca')+C(28,57,4.5,'#26344e')+C(27,55,1.4,'white')+C(13,66,5,'#ff83ae')+P('M77 77 Q97 68 91 51','none','#f199ba',6)+P('M48 42 Q61 50 66 66','none','#e3eaff',2)+shine(49,39)),
 wrap('#ffdba3','#e9a155','#ac622a',P('M50 8 Q63 5 69 18 Q83 12 91 26 Q99 40 86 52 Q95 70 80 83 Q67 94 50 88 Q33 94 20 83 Q5 70 14 52 Q1 40 9 26 Q17 12 31 18 Q37 5 50 8Z','url(#g)','#ad682f',2)+paw(50,49,1.05,'#b46c31')+shine(25,25))
 ];
 const space=[
 wrap('#ffe8a6','#ffa94b','#a84f9c',C(50,49,32,'url(#g)','#e18c50',2)+P('M22 37 Q49 25 78 42 M20 51 Q48 39 79 54 M26 63 Q50 54 73 65','none','#fff0a8',4)+P('M18 36 C-6 55 4 76 51 67 C89 60 105 33 91 31 L82 36 C90 39 70 55 48 59 C20 66 6 59 20 48Z','#ffc96c','#fff0bb',2)+shine(36,29)),
 wrap('#befaff','#34aaf0','#225bbf',C(50,50,40,'url(#g)','#2870c8',2)+P('M17 35 26 24 37 25 45 15 61 22 59 34 47 39 44 48 34 50 31 41Z','#8bea78','#44bd62',1)+P('M44 51 57 48 72 57 68 70 58 76 53 88 46 79 49 67 41 61Z','#8bea78','#44bd62',1)+P('M76 29 86 40 82 48 72 44 69 36Z','#8bea78','#44bd62',1)+P('M20 53 Q27 47 34 53 T46 53 M61 23 Q69 19 77 26','none','#e9fbff',3)+shine(29,27)),
 wrap('#f7f3ff','#c6c6e8','#777da9',C(50,50,40,'url(#g)','#9996c6',2)+O(30,36,11,9,'#8e92b9',-25)+O(30,34,8,6,'#a9afd2',-25)+O(66,63,13,10,'#898cb3',28)+O(66,60,10,7,'#afb3d6',28)+C(61,28,7,'#a6a8ce')+C(26,63,6,'#aaa9c9')+C(46,76,5,'#9598bf')+shine(32,23)),
 wrap('#fffcc2','#ffdc3d','#ea8c17',P('M50 6 Q54 6 57 15 L65 34 86 36 Q97 37 90 47 L75 62 80 83 Q82 93 72 88 L50 76 28 88 Q18 93 20 83 L25 62 10 47 Q3 37 14 36 L35 34 43 15 Q46 6 50 6Z','url(#g)','#de9426',2)+face(48)+shine(37,34)),
 wrap('#ffe0bd','#fb747d','#b62354',P('M38 65 23 85 20 65 35 51 M62 65 77 85 80 65 65 51','#f45168','#b93555',2)+P('M42 77 Q34 90 50 96 Q66 90 58 77','#ffbd44','#f48c2a',2)+P('M50 5 Q76 25 69 60 L61 76 39 76 31 60 Q24 25 50 5Z','url(#cream)','#bd7e9a',2)+P('M50 5 Q64 17 68 31 L32 31 Q36 17 50 5Z','url(#g)','#bc3757',1.5)+C(50,45,11,'#6be3ff','#2b74c4',3)+shine(47,41)+R(40,70,20,7,3,'#ac637b')),
 wrap('#f0bfff','#aa67f3','#5635ac',O(50,66,43,20,'#5b36a4')+P('M10 60 Q15 37 50 37 Q85 37 90 60 Q84 78 50 78 Q16 78 10 60Z','url(#g)','#8353d7',2)+P('M30 43 Q30 18 50 17 Q70 18 70 43Z','#6de9ff','#37a8dd',2)+O(44,26,8,4,'#e6ffff',-28)+P('M18 60 Q50 70 82 60','none','#e8c1ff',3)+[25,42,59,76].map(x=>C(x,63,4,'#fff6a4')).join('')+P('M38 78 28 94 72 94 62 78Z','#7ee8ff66','none')),
 wrap('#f7baff','#cb59df','#6d33ae',C(50,50,39,'url(#g)','#9237c9',2)+P('M14 35 Q35 20 51 36 T85 34 M12 52 Q36 36 51 52 T88 50 M20 70 Q39 56 55 68 T80 65','none','#f3acff',6)+O(63,24,8,4,'#8b36b8',15)+O(35,73,9,5,'#8730a8',-24)+shine(29,25)),
 wrap('#fff1a3','#ffb143','#e87816',P('M50 2 58 17 73 9 76 26 93 27 86 43 98 50 86 58 93 73 76 74 73 91 58 83 50 98 42 83 27 91 24 74 7 73 14 58 2 50 14 43 7 27 24 26 27 9 42 17Z','url(#g)','#e79b28',1.7)+C(50,50,31,'#ffdc62','#ffedaa',2)+face(48)+shine(34,32))
 ];
 const sweets=[
 wrap('#ffb9e8','#fa57a8','#d52c77',C(50,52,40,'#cc762e','#a95924',2)+C(50,47,39,'#ffbe74','#d78136',2)+P('M50 9 A38 38 0 1 1 49.9 85 A38 38 0 1 1 50 9 M50 32 A15 15 0 1 0 50 62 A15 15 0 1 0 50 32','url(#g)','#f45e9c',1.5).replace('<path ','<path fill-rule="evenodd" ')+C(50,47,13,'#573341')+[[24,30,35,27,'#fff0a4'],[58,17,65,21,'#92e8ff'],[75,39,80,46,'#fff'],[24,63,34,67,'#b7fff0'],[63,69,71,64,'#ffd85d']].map(([x,y,a,b,c])=>P('M'+x+' '+y+' '+a+' '+b,'none',c,4)).join('')+shine(28,24)),
 wrap('#c6fff0','#5bdbc5','#219d9d',P('M13 64 Q13 53 25 50 L75 50 Q87 53 87 64 Q84 84 50 86 Q16 84 13 64Z','url(#g)','#249f9c',2)+R(15,48,70,16,8,'#fff3d4','#e7c6a9')+P('M13 44 Q13 16 50 15 Q87 16 87 44 Q87 55 77 55 L23 55 Q13 55 13 44Z','url(#g)','#2fb4aa',2)+P('M18 51 Q24 46 30 51 T42 51 T54 51 T66 51 T82 51','none','#aaf8e6',3)+shine(32,29)),
 wrap('#fff3b7','#ffc85a','#d98927',P('M22 52 78 52 69 87 Q50 94 31 87Z','url(#g)','#c98537',2)+P('M34 60 40 85 M50 60 50 88 M66 60 60 85','none','#e29a42',3)+P('M15 50 Q12 38 29 34 Q25 23 43 20 Q41 10 55 10 Q73 12 67 25 Q83 26 79 36 Q95 41 84 52 Q75 61 50 59 Q25 61 15 50Z','url(#cream)','#e4b59f',2)+C(56,15,9,'#ee5267','#be354d',1.5)+P('M57 9 Q58 1 64 3','none','#478f53',2)+P('M26 42 34 39 M67 39 73 43 M45 31 50 34','none','#f47fa7',3)+shine(34,33)),
 wrap('#d9c5ff','#aa65f7','#6c36bd',R(45,53,10,40,5,'#ffe5b5','#c99667')+C(50,39,33,'url(#g)','#8239c5',2)+P('M50 13 C16 13 15 57 50 61 C79 65 85 25 56 22 C34 20 25 47 50 48 C62 49 68 34 54 33 C45 31 40 40 49 41','none','#fff0fb',6)+shine(32,19)),
 wrap('#fff1a0','#ffcb44','#dc8418',C(29,20,14,'url(#g)','#db9527',2)+C(71,20,14,'url(#g)','#db9527',2)+C(29,20,7,'#ffeb8c')+C(71,20,7,'#ffeb8c')+P('M25 34 Q14 43 25 57 Q11 62 21 75 Q25 89 40 87 L50 81 60 87 Q75 89 79 75 Q89 62 75 57 Q86 43 75 34 Q74 12 50 13 Q26 12 25 34Z','url(#g)','#dc8f20',2)+O(50,65,19,15,'#ffe38b')+face(40)+shine(37,26)),
 wrap('#b7eaff','#78adff','#5278d5',P('M28 52 72 52 54 91 Q50 98 46 91Z','#e6a755','#b87533',2)+P('M33 59 58 81 M40 56 64 72 M66 59 43 81 M57 56 36 72','none','#b87835',2)+P('M16 45 Q12 34 24 28 Q23 10 50 9 Q77 10 76 28 Q88 34 84 45 Q81 57 68 54 Q62 67 53 56 Q42 66 34 54 Q19 57 16 45Z','url(#g)','#6f99df',2)+shine(34,24)+P('M58 25 64 29 M30 41 37 39 M54 43 59 45','none','#fff1b1',4)),
 wrap('#f8c5ff','#d56be5','#a13eb7',P('M26 36 7 23 Q3 24 7 42 L3 56 25 66 35 53 M74 36 93 23 Q97 24 93 42 L97 56 75 66 65 53','url(#g)','#ae52bd',2)+O(50,47,30,28,'url(#g)')+P('M35 23 Q46 48 35 72 M52 19 Q64 48 52 75 M69 25 Q78 48 68 69','none','#f6c6ff',6)+shine(38,28)),
 wrap('#ffa8b2','#f45f78','#bb3050',P('M50 28 Q27 12 15 31 Q2 50 24 73 Q37 90 50 94 Q63 90 76 73 Q98 50 85 31 Q73 12 50 28Z','url(#g)','#c63953',2)+P('M50 29 Q29 31 22 15 Q40 12 47 23 Q49 5 55 8 Q62 12 55 23 Q74 11 80 17 Q72 32 50 29Z','#66c96a','#2e9b55',2)+[[27,45],[44,40],[63,44],[36,61],[56,61],[48,78],[73,58]].map(([x,y])=>O(x,y,2,4,'#ffe9a3',-18)).join('')+shine(28,37))
 ];
 return Object.freeze({cats:Object.freeze(cats),space:Object.freeze(space),sweets:Object.freeze(sweets)});
})();
const THEMES=Object.freeze({
 crystal:{name:'Crystal Magic',description:'Сияющие самоцветы',names:['синий ромб','фиолетовый шестигранник','зелёная капля','розовое сердце','золотая звезда','бирюзовый квадрат','красный рубин','белый бриллиант'],dir:'assets/crystal-v3',ext:'png',colors:['#bdeaff','#b5a2ff','#aff5ce','#ffbdcd','#ffe6a1','#b6ffff','#f29aa4','#e2f1ff']},
 christmas:{name:'Christmas Magic',description:'Уютное Рождество',names:['пряничный человечек','рождественский леденец','снежинка','ёлочка','подарок','рождественский носок','снеговик','золотой колокольчик'],dir:'assets/crystal-themes/christmas',ext:'webp',colors:['#e8b778','#fc8b86','#d7efff','#a5d7a4','#d6b3ff','#e5a292','#eff8ff','#ffe09a']},
 cats:{name:'Кошачий мир',description:'Играй с Лекси',names:['котёнок','лапка','клубочек','рыбка','колокольчик','мисочка','мышка','печенье'],colors:['#ffbb6a','#ff83b7','#c68aff','#57d5ff','#ffdb71','#81e0aa','#b5c5e1','#e9ad67']},
 space:{name:'Космос',description:'Путешествие к звёздам',names:['Сатурн','Земля','Луна','звезда','ракета','летающая тарелка','фиолетовая планета','Солнце'],colors:['#ffd17f','#7ee9ff','#d6d5f7','#ffe85a','#ff7796','#a18bff','#e18aff','#ffc753']},
 sweets:{name:'Сладкая страна',description:'Конфетные приключения',names:['пончик','макарон','кекс','леденец','мармеладный мишка','мороженое','конфета','клубника'],colors:['#ff75b5','#75ead6','#ffd481','#bd93ff','#ffdb65','#89bfff','#e997f8','#ff7b8e']}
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
 for(const [id,theme] of Object.entries(THEMES)){const b=btn('','cq-theme-card cq-theme-card-'+id,async()=>{if(id===currentTheme()){close();return;}grid.querySelectorAll('button').forEach(x=>x.disabled=true);status.textContent='Загружаем оформление…';const ok=await preloadTheme(id);if(closed||G!==g)return;if(!ok){status.textContent='Не удалось загрузить изображения. Попробуй ещё раз.';grid.querySelectorAll('button').forEach(x=>x.disabled=false);return;}data.theme=id;persist();applyTheme();if(g.st&&$('cqBoard'))draw(g.st.cells);const reward=root.querySelector('.cq-unlocked-gem');if(reward&&g.st){const next=E.level(g.st.level+1);if(next){const n=next.colors-1,im=reward.querySelector('img');im.src=themeAsset(id,n);im.alt=theme.names[n];reward.querySelector('strong').textContent=theme.names[n]+' · уровень '+next.id;}}close();if(root.dataset.cqView==='map')showMap();});
 b.dataset.theme=id;b.setAttribute('aria-pressed',String(id===currentTheme()));const preview=el('div','cq-theme-preview');for(let i=0;i<6;i++){const img=el('img');img.src=themeAsset(id,i);img.alt='';preview.append(img);}b.append(preview,el('strong',null,theme.name),el('small',null,theme.description));if(id===currentTheme())b.append(el('span','cq-theme-check','✓ Выбрано'));grid.append(b);}
 panel.append(grid,status,btn('Закрыть','btn secondary cq-theme-close',close));overlay.append(panel);root.append(overlay);
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}});grid.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
}
const key=()=> 'lexigo_crystal_v4'+(window.LexigoAccountHint?.uid()?':'+window.LexigoAccountHint.uid():'');
function load(){try{data=JSON.parse(localStorage.getItem(key())||'null');}catch{}if(!data||typeof data!=='object')data={};if(!data.levels||typeof data.levels!=='object')data.levels={};data.calm=data.calm===true;const oldTheme=data.theme;data.theme=currentTheme();if(oldTheme!==data.theme)persist();}
function persist(){try{localStorage.setItem(key(),JSON.stringify(data));}catch{}}
const reduced=()=>data.calm||matchMedia('(prefers-reduced-motion: reduce)').matches;
const alive=g=>G===g&&game===g.game&&!g.dead;
const open=id=>id===1||data.levels[id-1]?.won===true;
function begin(game){end();load();sprite();G={game,st:null,busy:false,sel:null,focus:0,revision:0};startLevel(E.LEVELS.find(L=>open(L.id)&&!data.levels[L.id]?.won)?.id||E.LEVELS.length);}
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
function end(){if(G){G.dead=true;G=null;}if(fullscreenWanted||expanded()||document.fullscreenElement===$('play'))exitExpanded();const root=$('play');if(root){delete root.dataset.cqView;delete root.dataset.cqTheme;}}
function heading(text){$('gameTitle').textContent=text;$('timer').textContent='';}
function showMap(){
 if(!G)return;if(G.st&&G.answers?.length&&!G.attemptSaved){saveLearningAttempt(G.game,false);G.attemptSaved=true;}G.revision++;G.st=null;G.busy=false;heading('💎 Кристалл');$('counter').textContent='Пять миров · '+E.LEVELS.length+' уровней';$('bar').style.width='0%';
 const map=el('section','cq-map');map.innerHTML='<div class="cq-map-head"><img class="cq-map-lexi" src="assets/lexi-head.webp" alt=""><div><h2>Собери три в ряд</h2><p>Меняй соседние кристаллы местами. Ряд из трёх и более одинаковых по горизонтали или вертикали взрывается: за 3 кристалла — 30 очков, за 4 — 60, за 5 — 100, за 6 — 150, за 7 — 210. Каждый правильный ответ по английскому добавляет 20 очков. Набери цель за 25 ходов. Раунд продолжается минимум 20 удачных ходов. Лекси предложит 6, 8 или 10 заданий по английскому. Вспоминай перевод и пиши слова самостоятельно каждые 2–4 успешных хода. На уровнях 5 и 10 открываются новые фигурки.</p></div></div>';
 const rules=el('p','cq-rules','Без ряда кристаллы возвращаются обратно, ход сохраняется. Новые кристаллы падают сверху; новые ряды взрываются автоматически. Диагонали не считаются. Чем длиннее ряд, тем больше очков. Все правильные ответы на уровне дают автоматическую бонусную бомбу. Цепные реакции умножают очки до ×3.');map.append(rules);
 const list=el('div','cq-levels');let group;
 for(const L of E.LEVELS){if(L.stage===1){const W=E.WORLDS[L.world-1];group=el('section','cq-world-group cq-world-'+W.theme);const summary=el('h3','cq-world-heading',W.icon+' '+W.name+' · '+E.LEVELS.filter(x=>x.world===W.id&&data.levels[x.id]?.won).length+'/'+E.LEVELS.filter(x=>x.world===W.id).length);group.append(summary);list.append(group);}const unlocked=open(L.id),r=data.levels[L.id];const b=btn('', 'cq-level'+(unlocked?'':' locked'),()=>{if(unlocked)startLevel(L.id);});b.dataset.level=L.id;b.disabled=!unlocked;b.setAttribute('aria-label','Уровень '+L.id+'. '+L.name+(unlocked?'':'. Сначала пройди предыдущий уровень'));
  const text=el('span','cq-level-txt');text.append(el('strong',null,L.name),el('small',null,L.target+' очков · '+L.moves+' '+moveWord(L.moves)+' · '+L.words+' заданий · '+L.colors+' видов'));
  if(L.id===5||L.id===10)text.append(el('small','cq-unlock-note','Новая фигурка: '+THEMES[currentTheme()].names[L.colors-1]));b.append(el('span','cq-num',unlocked?L.id:'🔒'),text,el('span','cq-stars',r?.won?'★'.repeat(r.stars||1):'☆'));group.append(b);
 }
 map.append(btn('↻ Начать с первого уровня','btn good',()=>startLevel(1)),themeButton(),fullscreenButton(),list,el('p','muted tiny','Пройденные уровни и рекорды сохраняются на этом устройстве. При каждом новом прохождении поле меняется.'));
 mountCrystal('map',map);map.querySelector('h2').tabIndex=-1;map.querySelector('h2').focus({preventScroll:true});
}
function startLevel(id){
 if(!G||!open(id))return;const L=E.level(id);if(!L)return;
 if(G.st&&G.answers?.length&&!G.attemptSaved)saveLearningAttempt(G.game,false);G.attemptSaved=false;G.revision++;G.st=E.create(id,E.dailySeed(id,new Date().toLocaleDateString('sv-SE'))+'|'+Date.now()+'|'+Math.random());const now=Date.now(),rank=w=>{const p=progress[w.id]||{};return (p.wrong||0)>(p.right||0)?0:!p.last?1:p.due<=now?2:3;};const available=shuffle(G.game.words.filter((w,i,a)=>a.findIndex(x=>x.id===w.id)===i)).sort((a,b)=>rank(a)-rank(b));G.words=available.length?Array.from({length:L.words},(_,i)=>available[i%available.length]):[];G.answers=[];G.earned=0;G.wordsDone=!G.words.length;G.st.wordCount=G.words.length;G.rescueWords=available.length?Array.from({length:3},(_,i)=>available[(i+G.words.length)%available.length]):[];G.askedWords=G.words.slice();G.game.score=0;G.game.firstCorrect=0;G.game.misses=0;G.game.savedAttempt=false;if(G.game.events)G.game.events=[];window.LexigoCloudSession?.restartRound?.(G.game);G.busy=false;G.sel=null;G.focus=0;heading(E.WORLDS[L.world-1].icon+' '+L.id+'. '+L.name);
 const play=el('section','cq-play cq-simple cq-world-'+E.WORLDS[L.world-1].theme+(reduced()?' calm':''));
 play.innerHTML='<div class="cq-hud"><div class="cq-moves"><b id="cqMoves"></b><small id="cqMovesLabel">ходов</small></div><div class="cq-scorebox"><b id="cqScore">0</b><small id="cqTarget"></small><small id="cqFocusTarget" class="cq-focus-target" aria-hidden="true"></small><small class="cq-world-label" id="cqWorld"></small><div class="cq-starbar"><i id="cqStarFill"></i></div></div><div class="cq-hud-end"><img class="cq-friend" src="assets/lexi-head.webp" alt="Лекси"></div></div><div class="cq-stage"><div class="cq-board" id="cqBoard" role="group" tabindex="0"></div></div><p id="cqMessage" class="cq-message" role="status" aria-live="polite"></p><p class="cq-help">Перетащи фигурку к соседней или нажми два соседних. Клавиатура: стрелки — выбор, Enter — взять, стрелка — сдвиг. '+'Собери три или больше одинаковых в ряд.'+'</p><div class="cq-tools"></div>';
 const info=btn('ⓘ','btn secondary cq-legend-toggle',()=>showLegend());info.title='Правила начисления очков';info.setAttribute('aria-label',info.title);
 const p=btn('Ⅱ','btn secondary cq-compact-pause',pause);p.setAttribute('aria-label','Пауза');p.title='Пауза';play.querySelector('.cq-hud-end').append(info,themeButton(),p,fullscreenButton());
 play.querySelector('.cq-tools').append(btn('💡 Подсказка','btn secondary',hint),btn('⏸ Пауза','btn secondary',pause),btn(data.calm?'Анимация: спокойная':'Анимация: обычная','btn secondary',()=>{data.calm=!data.calm;persist();startLevelAfterPreference();}));
 const soundButton=btn(data.muted?'Звук: выключен':'Звук: включён','btn secondary',()=>{data.muted=!data.muted;persist();soundButton.textContent=data.muted?'Звук: выключен':'Звук: включён';if(!data.muted)sound('swap');});soundButton.dataset.pref='muted';play.querySelector('.cq-tools').append(soundButton,btn('↻ Сначала','btn secondary',()=>{if(!G?.busy)startLevel(1);}),btn('Карта уровней','btn secondary',()=>{if(!G?.busy)showMap();}));
 mountCrystal('board',play);const board=$('cqBoard');board.style.setProperty('--n',G.st.size);bind(board);draw(G.st.cells);hud();message('Ready? Let’s play! '+G.words.length+' word challenges.');board.focus({preventScroll:true});
}
function startLevelAfterPreference(){const p=document.querySelector('.cq-play');p?.classList.toggle('calm',reduced());const b=p?.querySelector('.cq-tools button:nth-child(3)');if(b)b.textContent=data.calm?'Анимация: спокойная':'Анимация: обычная';}
function draw(cells){
 const board=$('cqBoard');if(!board||!G?.st)return;board.replaceChildren();
 cells.forEach((p,i)=>{if(!p)return;const b=el('button','cq-gem c'+p.c);b.type='button';b.tabIndex=-1;b.dataset.i=i;b.dataset.id=p.id;b.style.setProperty('--x',i%G.st.size);b.style.setProperty('--y',Math.floor(i/G.st.size));
  b.setAttribute('aria-label',THEMES[currentTheme()].names[p.c]+', строка '+(Math.floor(i/G.st.size)+1)+', столбец '+(i%G.st.size+1));b.setAttribute('aria-pressed',String(i===G.sel));
  b.insertAdjacentHTML('beforeend',gemSVG(p.c));board.append(b);
 });selection();
}
function selection(){if(!G)return;document.querySelectorAll('#cqBoard .cq-gem').forEach(b=>{const i=Number(b.dataset.i);b.classList.toggle('sel',i===G.sel);b.classList.toggle('kbd',!!G.keyboard&&i===G.focus);b.setAttribute('aria-pressed',String(i===G.sel));});}
function message(text){if($('cqMessage'))$('cqMessage').textContent=text;}
function say(text,show=true){message(text);if(!data.muted)window.LexiSpeech?.speak?.(text,{silent:true});if(!show)return;const stage=$('cqBoard')?.parentElement;if(!stage)return;stage.querySelector('.cq-lexi-toast')?.remove();const bubble=el('div','cq-lexi-toast'),img=el('img');img.src='assets/lexi-head.webp';img.alt='';bubble.setAttribute('aria-hidden','true');bubble.append(img,el('span',null,text));stage.append(bubble);setTimeout(()=>bubble.remove(),3200);}
function hud(score=G?.st?.score){const st=G?.st;if(!st||!$('cqMoves'))return;$('cqMoves').textContent=st.moves;$('cqMovesLabel').textContent=moveWord(st.moves);$('cqScore').textContent=score;$('cqTarget').textContent='Цель: '+st.target+' очков'+(score>=st.target&&st.movesUsed<E.MIN_MOVES?' · ещё '+(E.MIN_MOVES-st.movesUsed)+' '+moveWord(E.MIN_MOVES-st.movesUsed):'');$('cqFocusTarget').textContent='/ '+st.target;const L=E.level(st.level);$('cqWorld').textContent=E.WORLDS[L.world-1].name+' · '+L.stage+'/'+E.LEVELS.filter(x=>x.world===L.world).length+' · Слова '+Math.min(G.answers.length,G.words.length)+'/'+G.words.length;$('cqStarFill').style.width=Math.min(100,score/st.target*100)+'%';$('bar').style.width=Math.min(100,score/st.target*100)+'%';$('counter').textContent='Уровень '+st.level+' из '+E.LEVELS.length+' · '+E.WORLDS[E.level(st.level).world-1].name+' · верный ответ = 20';$('cqBoard').setAttribute('aria-label','Поле 7 на 7. '+st.moves+' ходов, '+score+' из '+st.target+' очков.');}
function tap(i){if(!G?.st||G.busy||G.st.over)return;G.focus=i;
 if(G.sel===i)G.sel=null;else if(G.sel==null)G.sel=i;else if(E.neighbors(G.st,G.sel,i)){const a=G.sel;G.sel=null;attempt(a,i);return;}else G.sel=i;selection();}
function bind(board){
 let drag=null,suppress=false;
 const release=()=>{if(drag?.node){drag.node.classList.remove('dragging');drag.node.style.removeProperty('--drag-x');drag.node.style.removeProperty('--drag-y');}};
 board.addEventListener('pointermove',e=>{if(!drag||G.busy)return;const limit=board.clientWidth/G.st.size;drag.node.classList.add('dragging');drag.node.style.setProperty('--drag-x',Math.max(-limit,Math.min(limit,e.clientX-drag.x))+'px');drag.node.style.setProperty('--drag-y',Math.max(-limit,Math.min(limit,e.clientY-drag.y))+'px');});
 board.addEventListener('pointerdown',e=>{const b=e.target.closest('.cq-gem');if(!b||G.busy)return;drag={node:b,i:Number(b.dataset.i),x:e.clientX,y:e.clientY};suppress=false;try{board.setPointerCapture(e.pointerId);}catch{}});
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
  else{draw(step.cells);if(step.t==='shuffle')shuffled=true;await wait(reduced()?25:step.t==='fall'?180:120);}
 }
 if(!alive(g)||g.revision!==rev)return null;
 draw(g.st.cells);hud();board?.setAttribute('aria-busy','false');return {earned,shuffled};
}
async function attempt(a,b){
 const g=G;if(!g?.st||g.busy||g.st.over||!alive(g))return;g.busy=true;g.sel=null;
 const rev=g.revision,oldScore=g.st.score,res=E.swap(g.st,a,b);
 if(res.ok)sound('match');else sound('bad');
 const anim=await animateSteps(g,res,oldScore);if(!anim||!alive(g)||g.revision!==rev)return;
 if(!g.wordsDone&&(g.st.finished||g.st.movesUsed>=E.level(g.st.level).wordSteps[g.answers.length])){await wordBlock(g);if(!alive(g)||g.revision!==rev)return;E.finish(g.st);hud();}
 if(g.st.finished){
  if(E.canRescue(g.st)&&g.rescueWords.length){offerRescue(g);return;}
  result();return;
 }
 g.busy=false;
 if(anim.shuffled){say('No matches left. Let’s shuffle and keep going!');}else if(res.ok){message(g.st.score>=g.st.target&&g.st.movesUsed<E.MIN_MOVES?'Goal reached! '+(E.MIN_MOVES-g.st.movesUsed)+' more moves to go.':'Great! +'+anim.earned+' points.');}else{message('Try again! No move lost.');}
}
function offerRescue(g){
 g.busy=true;const box=el('div','cq-word cq-rescue');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
 const card=el('div','cq-word-card');card.append(el('h2',null,'One more chance!'),el('p',null,'До победы не хватает '+(g.st.target-g.st.score)+' очков. Ответь на три дополнительных вопроса: каждый верный ответ даёт +20.'));
 card.append(btn('Спасти уровень','btn good cq-continue',async()=>{if(!E.startRescue(g.st))return;box.remove();g.askedWords.push(...g.rescueWords);for(let i=0;i<g.rescueWords.length;i++){await askWord(g,g.rescueWords[i],g.words.length+i);if(!alive(g))return;}E.finish(g.st);hud();result();}),btn('Завершить уровень','btn secondary cq-continue',()=>{box.remove();result();}));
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
  if(bomb.ok){if(bomb.steps[0])bomb.steps[0].wordBomb=true;say('Fantastic! All answers correct. Bonus blast!');sound('special');await wait(reduced()?300:650);if(!alive(g))return;await animateSteps(g,bomb,oldScore);}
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
 const kind=['quiz','reverse','spell','truefalse'][index%4];const recall=kind==='spell'||!alternatives.length;g.questionKind=recall?'spell':kind;let model,correct,choices;
 if(recall){model={mode:'spell',kind:'spell',instruction:'Вспомни и напиши английское слово',prompt:w.ru,placeholder:'English word',submitLabel:'Проверить'};}
 else if(kind==='truefalse'){
  const truth=Math.random()<.5,proposed=truth?w.ru:alternatives[0].ru;correct=truth;
  model={mode:'truefalse',kind:'truefalse',instruction:'Верно ли указан перевод?',prompt:w.en,proposed,choices:[{label:'✓ Верно',value:true},{label:'✕ Неверно',value:false}]};
 }else{
  const reverse=kind==='reverse',field=reverse?'en':'ru',distinct=[];
  for(const x of alternatives)if(normalize(x[field])!==normalize(w[field])&&!distinct.some(y=>normalize(y[field])===normalize(x[field])))distinct.push(x);
  choices=shuffle([w,...distinct.slice(0,3)]).map(x=>({label:x[field],value:x.id}));correct=w.id;
  model={mode:'quiz',kind:'quiz',instruction:reverse?'Найди английское слово':'Выбери правильный перевод',prompt:reverse?w.ru:w.en,choices};
 }
 g.game.activeQuestionMode=recall?'spell':kind==='reverse'?'quiz':kind;g.game.answered=false;g.game.hinted=false;g.game.retryActive=false;
 function answer(value,label){
  if(g.game.answered)return;g.game.answered=true;
  const ok=recall?normalize(value)===normalize(w.en):value===correct;
  const expected=recall?w.en:kind==='truefalse'?(correct?'✓ Верно':'✕ Неверно'):kind==='reverse'?w.en:w.ru;
  g.game.answerDetail={wordId:w.id,answer:String(label).slice(0,200),expected:String(expected).slice(0,200),answered_at:new Date().toISOString()};
  const before=window.LexigoProgress.summarize(DB.books,progress).crystals;
  recordLearningEvent(w,ok,false,false,g.game.activeQuestionMode);record(w,ok,recall?'recall':'recognition');
  const after=window.LexigoProgress.summarize(DB.books,progress).crystals;g.earned+=Math.max(0,after-before);
  if(ok)g.game.firstCorrect++;g.answers.push(ok);const bonus=E.awardWord(g.st,index,ok);hud();
  q.querySelectorAll('button,input').forEach(b=>b.disabled=true);
  const feedback=el('div','feedback',ok?'✓ Well done! +'+bonus+' points':'Keep trying! '+w.en+' — '+w.ru+' · +0 points');feedback.dataset.result=ok?'ok':'miss';feedback.setAttribute('role','status');q.append(feedback);if(ok)q.append(el('div','cq-word-points','+'+bonus+' · Total: '+g.st.score+(!rescue&&index===g.words.length-1&&g.answers.slice(0,g.words.length).every(Boolean)?' · Fantastic! Bonus blast!':'')));
  document.dispatchEvent(new CustomEvent('lexigo:answer',{detail:{word:w,correct:ok,hinted:false,skill:recall?'recall':'recognition',mode:g.game.activeQuestionMode,gameMode:'crystals',retry:false,feedback}}));sound(ok?'word':'soft');if(!data.muted)window.LexiSpeech?.speak?.(ok?'Well done!':'Keep trying!',{silent:true});
  const next=btn((!rescue||position===total)?'Продолжить игру':'Дальше','btn good cq-continue',()=>{box.remove();resolve();});q.append(next);next.focus({preventScroll:true});
 }
 const actions={answer:value=>answer(value,model.choices?.find(x=>x.value===value)?.label??value),submit:(input)=>{if(input.value.trim())answer(input.value,input.value)}};
 LexigoGameEngine.question(q,model,actions);q.querySelector('button,input')?.focus({preventScroll:true});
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
function hint(){if(!G?.st||G.busy)return;let mv=E.findMove(G.st);if(!mv){E.shuffle(G.st);draw(G.st.cells);mv=E.findMove(G.st);say('No matches left. Let’s shuffle and keep going!');}else message('Try swapping these two pieces!');document.querySelectorAll('.cq-gem.hint').forEach(b=>b.classList.remove('hint'));mv?.forEach(i=>$('cqBoard').querySelector('[data-i="'+i+'"]').classList.add('hint'));}
function showLegend(){
 if(!G?.st||G.busy||$('play').querySelector('.cq-legend'))return;
 const g=G;g.busy=true;const overlay=el('div','cq-word cq-legend');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Правила начисления очков');
 const card=el('div','cq-word-card');card.append(el('h2',null,'Как заработать очки?'),el('p',null,'3 в ряд — 30, 4 — 60, 5 — 100, 6 — 150, 7 — 210 очков. Все совпавшие фигурки исчезают сразу.'),el('p',null,'Цепные реакции: второй взрыв ×2, третий и последующие ×3.'),el('p',null,'Правильный ответ по английскому: +20. Все ответы верны — автоматическая бонусная бомба.'));
 const close=()=>{overlay.remove();if(G===g){g.busy=false;$('cqBoard')?.focus({preventScroll:true});}};
 const ok=btn('Понятно','btn good',close);card.append(ok);overlay.append(card);$('play').append(overlay);overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}});ok.focus({preventScroll:true});
}
function pause(){if(!G?.st||G.busy)return;G.busy=true;const overlay=el('div','cq-pause');const card=el('div','cq-pause-card');card.append(el('h2',null,'Пауза'),btn('Продолжить','btn',()=>{overlay.remove();G.busy=false;$('cqBoard')?.focus({preventScroll:true});}),btn('Карта уровней','btn secondary',showMap),btn('↻ Начать сначала','btn secondary',()=>startLevel(1)));overlay.append(card);$('play').append(overlay);card.querySelector('button').focus();}
function result(){const st=G.st,f=st.finished;if(!f)return;const originalWords=G.game.words;G.game.words=G.askedWords.slice();saveLearningAttempt(G.game,true);G.attemptSaved=true;G.game.words=originalWords;sound(f.won?'win':'soft');G.busy=false;const prev=data.levels[st.level]||{};data.levels[st.level]={won:prev.won||f.won,best:Math.max(prev.best||0,f.score),stars:Math.max(prev.stars||0,f.stars)};persist();
 const champion=f.won&&st.level===E.LEVELS.length;const card=el('section','lesson-result crystal-result'+(f.won?'':' lost')+(champion?' cq-champion':''));const details=el('div','cq-result-details');details.innerHTML='<img class="cq-result-lexi" src="assets/lexi-head.webp" alt="Лекси"><h2 tabindex="-1">'+(champion?'You did it!':f.won?'Level complete!':'No moves left!')+'</h2><p>'+(champion?'You completed all 15 levels. You are a Crystal Champion!':f.won?'Great job! You collected the crystal treasures.':'You’re '+Math.max(0,st.target-st.score)+' points away. Let’s try again!')+'</p><p class="cq-res-stars">'+(f.won?'★'.repeat(f.stars):'☆')+'</p><p>'+st.score+' из '+st.target+' очков · использовано ходов: '+st.movesUsed+'</p><p>За кристаллы: <strong>'+(st.score-st.wordPoints)+'</strong> · За английский: <strong>'+st.wordPoints+'</strong></p><p>Верных ответов: <strong>'+G.answers.filter(x=>x).length+' из '+G.askedWords.length+'</strong> · 💎 Получено кристаллов: <strong>'+G.earned+'</strong></p><p>Рекорд на этом устройстве: '+data.levels[st.level].best+'</p>';
 const actions=el('div','cq-result-actions');if(f.won&&E.level(st.level+1)){const next=E.level(st.level+1),newWorld=next.world!==E.level(st.level).world; if(newWorld)details.append(el('p','cq-world-unlocked','New world unlocked!'));if(next.colors>st.colors){const unlock=el('div','cq-unlocked-gem'),img=el('img');img.src=themeAsset(currentTheme(),next.colors-1);img.alt=THEMES[currentTheme()].names[next.colors-1];unlock.append(img,el('div',null,'New piece unlocked!'),el('strong',null,THEMES[currentTheme()].names[next.colors-1]+' · уровень '+next.id));details.append(unlock);sound('special');}actions.append(btn('Следующий уровень →','btn good',()=>startLevel(st.level+1)));}if(f.won&&st.level===E.LEVELS.length){const trophy=el('div','cq-champion-award');trophy.append(el('div','cq-champion-crown','♛'),el('strong',null,'Crystal Champion'),el('p',null,'15 / 15 · Congratulations!'));details.append(trophy);actions.append(btn('↻ Новая экспедиция','btn good',()=>startLevel(1)));}
 const retry=btn('Повторить уровень',f.won?'btn secondary':'btn good',()=>startLevel(st.level));
 if(!f.won)actions.append(retry);
 const primary=el('div','cq-result-primary');primary.append(actions.querySelector('.good'));
 const secondary=el('details','cq-result-more');const summary=el('summary',null,'Другие действия');secondary.append(summary);summary.addEventListener('click',()=>secondary.dataset.touched='1');
 if(f.won)actions.append(retry);
 actions.append(btn('↻ С первого уровня','btn secondary',()=>startLevel(1)),btn('Карта уровней','btn secondary',showMap),btn('К выбору игр','btn secondary',()=>stop()));secondary.append(actions);
 const footer=el('div','cq-result-footer');footer.append(primary,fullscreenButton(),secondary);actions.append(themeButton());card.append(details,footer);mountCrystal('result',card);primary.querySelector('button')?.focus({preventScroll:true});if(!data.muted)window.LexiSpeech?.speak?.(champion?'Congratulations! You completed all fifteen levels. You are a Crystal Champion!':f.won?'Level complete! Great job!':'No moves left. Let’s try again!',{silent:true});
}
  let audio = null;
  function sound(kind, level = 1) {
    if (data.muted) return;
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      if (!audio || audio.state === 'closed') audio = new A(); if (audio.state === 'suspended') audio.resume();
      const notes = { swap: [330], bad: [240, 200], match: [523, 659, 784], special: [784, 988, 1175], word: [660, 880, 1046], win: [523, 659, 784, 1047], soft: [392, 349] }[kind] || [440];
      const now = audio.currentTime, up = Math.min(level - 1, 6) * 45;
      notes.forEach((hz, i) => {
        const o = audio.createOscillator(), g = audio.createGain(), t = now + i * (kind === 'win' ? 0.11 : 0.07);
        o.type = kind === 'swap' ? 'sine' : 'triangle'; o.frequency.setValueAtTime(hz + up, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kind === 'swap' ? 0.04 : 0.08, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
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
