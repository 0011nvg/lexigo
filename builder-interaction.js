/* Shared local/cloud builder: one field, pointer drag-and-swap, tap and keyboard fallback. */
window.LexiBuilderInteraction = function(root, model, actions, C) {
 const initial=model.tiles.map((text,id)=>({text,id})), order=initial.slice();
 const line=C.element('div',null,'builder-line'), tools=C.element('div',null,'builder-tools');
 const hint=C.element('p',model.joiner?'Перетаскивай слова, чтобы поставить их в правильном порядке.':'Перетаскивай буквы, чтобы собрать слово.','muted tiny');
 const status=C.element('p','','muted tiny');
 status.setAttribute('role','status');
 line.setAttribute('role','group');line.setAttribute('aria-label',model.joiner?'Порядок слов':'Порядок букв');
 Object.assign(line.style,{display:'flex',flexWrap:'wrap',justifyContent:'center',alignItems:'center',gap:'8px',userSelect:'none',webkitUserSelect:'none'});
 let done=false,selected=null,drag=null,suppressClick=false;
 const buttons=new Map();
 function announce(){status.textContent='Текущий порядок: '+order.map(p=>p.text).join(' ');}
 function paint(focusId){
  line.replaceChildren(...order.map((p,i)=>{
   const b=buttons.get(p.id);
   b.setAttribute('aria-label',p.text+', позиция '+(i+1)+' из '+order.length);
   b.setAttribute('aria-pressed',String(selected===p.id));
   return b;
  }));
  if(focusId!=null)buttons.get(focusId)?.focus({preventScroll:true});
 }
 function swap(a,b,focus=false){
  if(done||a===b)return;
  const i=order.findIndex(p=>p.id===a),j=order.findIndex(p=>p.id===b);
  if(i<0||j<0)return;
  [order[i],order[j]]=[order[j],order[i]];
  selected=null;paint(focus?a:null);announce();
 }
 function tap(id){
  if(done)return;
  if(selected!=null&&selected!==id){swap(selected,id,true);return;}
  selected=selected===id?null:id;paint(id);
 }
 const clear=C.button('↺ Сначала',()=>{
  if(done)return;
  cancelDrag();order.splice(0,order.length,...initial);selected=null;paint();status.textContent='Исходный порядок восстановлен.';
 },'btn secondary');
 const check=C.button('Проверить',()=>{
  if(done)return;
  cancelDrag();done=true;selected=null;paint();
  for(const b of root.querySelectorAll('button'))b.disabled=true;
  actions.submitBuild(order.map(p=>p.text).join(model.joiner??''));
 });
 function targetAt(x,y){
  const node=document.elementFromPoint(x,y)?.closest('.builder-token');
  return node&&line.contains(node)?node:null;
 }
 function markTarget(node){
  if(!drag||drag.target===node)return;
  if(drag.target)drag.target.style.boxShadow=drag.targetShadow;
  drag.target=node;
  if(node){drag.targetShadow=node.style.boxShadow;node.style.boxShadow='0 0 0 3px #5260ca, 0 0 0 6px rgba(82,96,202,.22)';}
 }
 function cancelDrag(){
  if(!drag)return;
  const d=drag;markTarget(null);drag=null;
  d.ghost?.remove();d.button.style.opacity=d.opacity;d.button.style.cursor='grab';
  if(d.button.hasPointerCapture?.(d.pointerId))d.button.releasePointerCapture(d.pointerId);
 }
 for(const p of initial){
  const b=C.button(p.text,()=>tap(p.id),'builder-token placed');
  b.dataset.tile=String(p.id);
  Object.assign(b.style,{touchAction:'none',cursor:'grab',minWidth:'44px',minHeight:'44px',userSelect:'none',webkitUserSelect:'none'});
  b.draggable=false;
  b.addEventListener('dragstart',e=>e.preventDefault());
  b.addEventListener('pointerdown',e=>{
   if(done||drag||e.button!==0||e.isPrimary===false)return;
   suppressClick=false;
   drag={button:b,id:p.id,pointerId:e.pointerId,x:e.clientX,y:e.clientY,opacity:b.style.opacity,target:null,ghost:null};
   b.setPointerCapture(e.pointerId);
  });
  b.addEventListener('pointermove',e=>{
   if(!drag||drag.pointerId!==e.pointerId||drag.button!==b||done)return;
   if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
   if(!drag.ghost){
    const rect=b.getBoundingClientRect(),ghost=b.cloneNode(true);
    ghost.removeAttribute('id');ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1;
    Object.assign(ghost.style,{position:'fixed',left:'0',top:'0',width:rect.width+'px',height:rect.height+'px',margin:'0',pointerEvents:'none',zIndex:'2147483647',opacity:'.96',boxShadow:'0 10px 24px rgba(0,0,0,.24)',transition:'none',animation:'none',cursor:'grabbing'});
    drag.offsetX=drag.x-rect.left;drag.offsetY=drag.y-rect.top;drag.ghost=ghost;document.body.append(ghost);b.style.opacity='.35';b.style.cursor='grabbing';
   }
   e.preventDefault();
   drag.ghost.style.transform='translate3d('+(e.clientX-drag.offsetX)+'px,'+(e.clientY-drag.offsetY)+'px,0) scale(1.05)';
   const target=targetAt(e.clientX,e.clientY);markTarget(target===b?null:target);
  });
  b.addEventListener('pointerup',e=>{
   if(!drag||drag.pointerId!==e.pointerId||drag.button!==b)return;
   const moved=!!drag.ghost||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=6;
   const target=moved?targetAt(e.clientX,e.clientY):null;
   cancelDrag();
   if(moved){suppressClick=true;e.preventDefault();if(target&&target!==b)swap(p.id,+target.dataset.tile);}
  });
  b.addEventListener('pointercancel',e=>{if(drag?.pointerId===e.pointerId)cancelDrag();});
  b.addEventListener('lostpointercapture',e=>{if(drag?.pointerId===e.pointerId)cancelDrag();});
  b.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){suppressClick=false;e.preventDefault();e.stopImmediatePropagation();}},true);
  b.addEventListener('keydown',e=>{
   if(done)return;
   const i=order.findIndex(item=>item.id===p.id);
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
    if(order[i+step])swap(p.id,order[i+step].id,true);
   }else if(e.key==='Escape'){selected=null;paint(p.id);}
  });
  buttons.set(p.id,b);
 }
 tools.append(clear,check);root.append(hint,line,tools,status);paint();
};
