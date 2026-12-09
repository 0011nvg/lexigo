/* Shared word builder: one persistent field, live insertion, pointer/keyboard support. */
window.LexiBuilderInteraction = function(root, model, actions, C) {
 const initial=model.tiles.map((text,id)=>({text,id})), order=initial.slice();
 const line=C.element('div',null,'builder-line'), tools=C.element('div',null,'builder-tools');
 const hint=C.element('p',model.joiner?'Перетащи слово на нужное место.':'Зажми букву и перетащи её на нужное место.','muted tiny');
 const status=C.element('p','','muted tiny');
 status.setAttribute('role','status');
 Object.assign(status.style,{position:'absolute',width:'1px',height:'1px',overflow:'hidden',clipPath:'inset(50%)',whiteSpace:'nowrap'});
 line.setAttribute('role','group');line.setAttribute('aria-label',model.joiner?'Порядок слов':'Порядок букв');
 Object.assign(line.style,{display:'flex',flexWrap:'wrap',justifyContent:'center',alignItems:'center',gap:'8px',userSelect:'none',webkitUserSelect:'none',touchAction:'none',padding:'12px',minHeight:'72px',borderStyle:'solid',borderColor:'#dce3f7'});
 let done=false,selected=null,drag=null;
 const buttons=new Map(), motion=new Map();
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
 function refreshSelection(){
  for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(selected===id));
 }
 function move(id,to,{focus=false,animate=true}={}){
  const from=order.findIndex(p=>p.id===id);
  if(done||from<0||to<0||to>=order.length||from===to)return;
  const before=new Map();
  if(animate&&!reduced())for(const [key,b] of buttons)before.set(key,b.getBoundingClientRect());
  for(const a of motion.values())a.cancel();motion.clear();
  const [tile]=order.splice(from,1);order.splice(to,0,tile);paint(focus?id:null);
  if(animate&&!reduced())for(const [key,b] of buttons){
   if(key===drag?.id)continue;
   const first=before.get(key),last=b.getBoundingClientRect();if(!first)continue;
   const dx=first.left-last.left,dy=first.top-last.top;
   if((Math.abs(dx)>1||Math.abs(dy)>1)&&b.animate){
    motion.set(key,b.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],{duration:190,easing:'cubic-bezier(.2,.8,.2,1)'}));
   }
  }
  if(!drag)announce();
 }
 function tap(id){
  if(done)return;
  if(selected!=null&&selected!==id){const picked=selected;selected=null;move(picked,order.findIndex(p=>p.id===id),{focus:true});refreshSelection();return;}
  selected=selected===id?null:id;refreshSelection();
 }
 function stopDrag(restore=false){
  if(!drag)return;
  const d=drag;drag=null;
  d.ghost?.remove();
  if(d.moved){
   Object.assign(d.button.style,d.originalStyle);
   selected=null;
   if(restore){for(const a of motion.values())a.cancel();motion.clear();order.splice(0,order.length,...d.originalOrder);paint();}
   refreshSelection();announce();
  }else{selected=d.previousSelection;refreshSelection();}
  if(line.hasPointerCapture?.(d.pointerId))line.releasePointerCapture(d.pointerId);
 }
 const clear=C.button('↺ Сначала',()=>{
  if(done)return;
  stopDrag(true);for(const a of motion.values())a.cancel();motion.clear();
  order.splice(0,order.length,...initial);selected=null;paint();status.textContent='Исходный порядок восстановлен.';
 },'btn secondary');
 const check=C.button('Проверить',()=>{
  if(done)return;
  stopDrag(false);done=true;selected=null;refreshSelection();
  for(const b of root.querySelectorAll('button'))b.disabled=true;
  actions.submitBuild(order.map(p=>p.text).join(model.joiner??''));
 });
 function startVisual(d){
  d.moved=true;
  for(const a of motion.values())a.cancel();motion.clear();
  const rect=d.button.getBoundingClientRect(),ghost=d.button.cloneNode(true),font=getComputedStyle(d.button);
  d.slots=order.map(p=>{const r=buttons.get(p.id).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};});
  d.offsetX=d.x-rect.left;d.offsetY=d.y-rect.top;d.width=rect.width;d.height=rect.height;
  d.originalStyle={color:d.button.style.color,background:d.button.style.background,border:d.button.style.border,boxShadow:d.button.style.boxShadow,outline:d.button.style.outline,cursor:d.button.style.cursor};
  ghost.removeAttribute('id');ghost.setAttribute('aria-hidden','true');ghost.setAttribute('aria-pressed','false');ghost.tabIndex=-1;
  Object.assign(ghost.style,{position:'fixed',left:'0',top:'0',width:rect.width+'px',height:rect.height+'px',margin:'0',padding:'0',pointerEvents:'none',zIndex:'2147483647',background:'linear-gradient(145deg,#7184ff,#4658d4)',color:'#fff',border:'2px solid #fff',borderRadius:'14px',boxShadow:'0 10px 24px rgba(48,64,160,.45),0 0 0 3px #8997ff',outline:'none',fontSize:font.fontSize,fontFamily:font.fontFamily,fontWeight:'800',display:'grid',placeItems:'center',boxSizing:'border-box',transition:'none',animation:'none',cursor:'grabbing'});
  document.body.append(ghost);d.ghost=ghost;
  Object.assign(d.button.style,{color:'transparent',background:'rgba(112,132,255,.13)',border:'2px dashed #6c80ef',boxShadow:'none',outline:'none',cursor:'grabbing'});
 }
 function updateDrag(e){
  const d=drag;if(!d||done||d.pointerId!==e.pointerId)return;
  if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return;
  if(!d.moved)startVisual(d);
  e.preventDefault();
  const bounds=line.getBoundingClientRect();
  const clamp=(n,min,max)=>Math.max(min,Math.min(Math.max(min,max),n));
  const gx=clamp(e.clientX-d.offsetX,bounds.left,bounds.right-d.width);
  const gy=clamp(e.clientY-d.offsetY,bounds.top,bounds.bottom-d.height);
  const lift=d.pointerType==='touch'?Math.min(12,Math.max(0,gy-bounds.top+4)):0;
  d.ghost.style.transform='translate3d('+gx+'px,'+(gy-lift)+'px,0) scale(1.12)';
  // Stable slot centres avoid feedback loops while neighbouring tiles animate.
  const x=e.clientX-d.offsetX+d.width/2,y=e.clientY-d.offsetY+d.height/2;
  let to=order.findIndex(p=>p.id===d.id),best=Infinity;
  for(let i=0;i<d.slots.length;i++){
   const s=d.slots[i],dist=(s.x-x)**2+2*(s.y-y)**2;
   if(dist<best){best=dist;to=i;}
  }
  move(d.id,to);
 }
 for(const p of initial){
  const b=C.button(p.text,()=>{},'builder-token placed');
  b.dataset.tile=String(p.id);
  Object.assign(b.style,{touchAction:'none',cursor:'grab',minWidth:'44px',minHeight:'44px',userSelect:'none',webkitUserSelect:'none',animation:'none',transition:'none'});
  if(!model.joiner)Object.assign(b.style,{width:'clamp(44px, 7vw, 56px)',height:'52px',padding:'0',flex:'0 0 auto',display:'inline-grid',placeItems:'center',fontSize:'22px',boxSizing:'border-box'});
  b.draggable=false;
  b.addEventListener('dragstart',e=>e.preventDefault());
  b.addEventListener('click',e=>{if(e.detail===0&&!drag)tap(p.id);});
  b.addEventListener('keydown',e=>{
   if(done||drag)return;
   const i=order.findIndex(item=>item.id===p.id);
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
    selected=p.id;move(p.id,i+step,{focus:true});refreshSelection();
   }else if(e.key==='Escape'){selected=null;refreshSelection();}
  });
  buttons.set(p.id,b);
 }
 // Capture on the persistent field, not the tile: reordering children never loses the gesture.
 line.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.builder-token');
  if(done||drag||!b||!line.contains(b)||e.button!==0||e.isPrimary===false)return;
  const id=+b.dataset.tile;
  drag={id,button:b,pointerId:e.pointerId,pointerType:e.pointerType,x:e.clientX,y:e.clientY,moved:false,originalOrder:order.slice(),previousSelection:selected};
  selected=id;refreshSelection();line.setPointerCapture(e.pointerId);
 });
 line.addEventListener('pointermove',updateDrag);
 line.addEventListener('pointerup',e=>{
  if(!drag||drag.pointerId!==e.pointerId)return;
  updateDrag(e);
  const d=drag,moved=d.moved;stopDrag(false);
  if(moved)e.preventDefault();else tap(d.id);
 });
 line.addEventListener('pointercancel',e=>{if(drag?.pointerId===e.pointerId)stopDrag(true);});
 line.addEventListener('lostpointercapture',e=>{if(drag?.pointerId===e.pointerId)stopDrag(true);});
 line.addEventListener('contextmenu',e=>{if(drag)e.preventDefault();});
 tools.append(clear,check);root.append(hint,line,tools,status);paint();
};
