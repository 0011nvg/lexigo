/* Companion rewards are views of saved learning results, never a second score ledger. */
(() => {
  'use strict';
  const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??f;}catch{return f;}};
  const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
  const num=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
  const day=(date=new Date())=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  const ITEMS=[
    {id:'ball',icon:'🧶',title:'Клубок для Лекси',kind:'crystals',goal:10},
    {id:'cushion',icon:'🌿',title:'Зелёный уголок',kind:'crystals',goal:30},
    {id:'crown',icon:'👑',title:'Корона знатока',kind:'crystals',goal:75},
    {id:'rocket',icon:'🚀',title:'Космическое приключение',kind:'crystals',goal:150},
    {id:'medal',icon:'🏅',title:'Медаль точности',kind:'stars',goal:3},
    {id:'rainbow',icon:'🌈',title:'Радуга побед',kind:'stars',goal:10}
  ];
  function wallet(raw){return Object.values(raw||{}).reduce((sum,p)=>{const right=num(p?.right??p?.right_count),recall=num(p?.recall??p?.recall_count);return sum+(right>0?1:0)+(right>=2&&recall>=2?2:0);},0);}
  function model({crystals=0,stars=0,lastDay='',todayAnswers=0}={},now=new Date()){
    const today=day(now),parts=/^\d{4}-\d{2}-\d{2}$/.test(lastDay)?lastDay.split('-').map(Number):null;
    const gap=parts?Math.max(0,Math.floor((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(parts[0],parts[1]-1,parts[2]))/86400000)):null;
    const count=Math.min(5,num(todayAnswers));
    const mood=count>=5?'happy':count>0?'playful':(now.getHours()>=22||now.getHours()<7)?'sleepy':gap!==null&&gap>=3?'missing':'ready';
    const lines={happy:['We did it!','Пять верных ответов! Спасибо за игру!'],playful:['Let’s play!','Мне нравится учиться с тобой. Ещё пару слов?'],sleepy:['Sleepy time…','Я отдыхаю. Можно продолжить завтра!'],missing:['I missed our games!','Скучаю по нашим играм. Начнём с пяти слов?'],ready:['Ready to play?','Давай соберём пять слов для нашего приключения!']};
    return {crystals:num(crystals),stars:num(stars),today,count,mood,line:lines[mood],items:ITEMS.map(i=>({...i,unlocked:num(i.kind==='stars'?stars:crystals)>=i.goal}))};
  }
  function state(){
    const q=window.LexiQuest?.state?.()||read('lexigo_quest_v1',{}),cache=read('lexigo_companion_v1',{}),today=day();
    const raw=read('lexigo_progress_v1',{}),words=q.days?.[today]?.words||{};
    const local=Object.values(words).reduce((n,v)=>n+Math.min(2,num(v)),0);
    return model({crystals:wallet(raw),stars:window.LexigoAccountHint?.uid()?cache.stars:q.perfectGames,lastDay:[q.streak?.last||'',cache.lastDay||''].sort().at(-1),todayAnswers:Math.max(local,cache.day===today?num(cache.todayAnswers):0)});
  }
  function sync(value){write('lexigo_companion_v1',{stars:num(value.stars),lastDay:value.lastDay||'',day:day(),todayAnswers:num(value.todayAnswers)});window.dispatchEvent(new CustomEvent('lexigo:companion'));}
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  function panel(s=state(),compact=false){
    const box=el('section','companion-card'+(compact?' compact':''));box.companionState=s;box.setAttribute('aria-label','Лекси и мои сокровища');
    const head=el('div','companion-heading');head.append(el('h2',null,'Мои сокровища'),el('span','companion-mood',({happy:'Лекси радуется',playful:'Лекси играет',sleepy:'Лекси отдыхает',missing:'Лекси скучает',ready:'Лекси ждёт игры'})[s.mood]));
    const counts=el('div','companion-counts');counts.append(el('b','companion-gems','💎 '+s.crystals),el('b','companion-stars','⭐ '+s.stars));
    const rule=el('p','companion-rule','💎 1 за новое слово с верным ответом, ещё 2 — за два написания по памяти. ⭐ За раунд из 5+ слов без ошибок.');
    box.append(head,counts);
    const goal=el('div','companion-goal');goal.append(el('span',null,'Пять верных ответов для Лекси'),el('b',null,s.count+'/5'));const bar=el('progress');bar.max=5;bar.value=s.count;bar.setAttribute('aria-label','Пять верных ответов для Лекси: '+s.count+' из 5');goal.append(bar);box.append(goal);
    if(compact){const next=s.items.find(i=>!i.unlocked);box.append(el('p','companion-next',next?next.icon+' '+next.title+' · '+next.goal+' '+(next.kind==='stars'?'звёзд':'кристаллов'):'Все подарки открыты!'));const a=el('a','companion-link','Открыть коллекцию →');a.href='#/profile';box.append(a);}
    else{
      box.append(rule);const collection=el('div','companion-collection');
      for(const item of s.items){const button=el('button','companion-item'+(item.unlocked?' unlocked':''));button.type='button';button.disabled=!item.unlocked;button.setAttribute('aria-pressed',String(read('lexigo_companion_item_v1','')===item.id));button.append(el('span',null,item.icon),el('b',null,item.title),el('small',null,item.unlocked?'Выбрать для Лекси':item.goal+' '+(item.kind==='stars'?'звёзд':'кристаллов')));button.onclick=()=>{write('lexigo_companion_item_v1',item.id);window.dispatchEvent(new CustomEvent('lexigo:companion'));};collection.append(button);}box.append(collection);
    }
    return box;
  }
  function decorateArt(wrap){const s=state();wrap.dataset.mood=s.mood;let gift=wrap.querySelector('.companion-accessory');if(!gift){gift=el('span','companion-accessory');gift.setAttribute('aria-hidden','true');wrap.append(gift);}const item=s.items.find(i=>i.id===read('lexigo_companion_item_v1','')&&i.unlocked);gift.textContent=item?.icon||'';}
  function refresh(){for(const old of document.querySelectorAll('.companion-card')){const next=panel(window.LexiQuest?state():old.companionState,old.classList.contains('compact'));if(old.classList.contains('span-12'))next.classList.add('span-12');old.replaceWith(next);}document.querySelectorAll('.lexi-live').forEach(decorateArt);}
  window.addEventListener('lexigo:companion',refresh);window.addEventListener('lexigo:progress',refresh);
  window.LexiCompanion=Object.freeze({wallet,model,state,sync,panel,decorateArt,day});
})();
