'use strict';
(()=>{
const hero=$('.hero'),header=$('.nav'),shopperLink=$('.buy-frame'),sheets=$$('.scene');
const host=$('#stage'),zone=$('.turn-zone'),chapters=$$('[data-index]'),play=$('.play-state'),coast=$('#coast'),roses=$('#bloom');
const reduced=matchMedia('(prefers-reduced-motion: reduce)'), narrow=matchMedia('(max-aspect-ratio: 1/1)');
const lengths=[6.82,8.5,6.17],clips=[coast,null,roses],group=['wear','beauty','flower'];
let activeScene=0,elapsed=0,paused=editing||reduced.matches||Boolean(navigator.connection?.saveData),isVisible=true,locking=false;
let art=null,failed=false,holder=host,inspectMode=false,detached=false;
let spin=0,pitch=0,offset=0,aimX=0,aimY=0,u=0,v=0,t=0,lastPaint=0,startTouch,rotating;
let dirty=true,frame=0,last=0,autoplayDenied=false,slideToken=0;
const cap=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
const motionOK=()=>!paused&&!reduced.matches;
const still=()=>paused||autoplayDenied||locking||!isVisible||document.hidden||panel.open;
const playIcon=`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4 20 12 7 20Z" fill="currentColor"/></svg>`;
const pauseIcon=`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5V19M15 5V19" stroke-width="2.8"/></svg>`;
const arrow=`<svg viewBox="0 0 32 18" width="32" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 9h29m-8-8 8 8-8 8"/></svg>`;
const turnIcon=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 16c-4-.4-7-2-7-4s4-4 10-4 10 2 10 4-2 3.2-6 4m1-3-3 3 3 3"/></svg>`;
const setLabel=(e,text)=>{e.setAttribute('aria-label',text);e.title=text};
function playLabel(){
  const yes=paused||autoplayDenied;
  hero.classList.toggle('is-still',still());
  setLabel(play,yes?tr('Включить показ','Namoyishni boshlash'):tr('Приостановить показ','Namoyishni to‘xtatish'));
  play.innerHTML=yes?playIcon:pauseIcon;
}
function translate(){
 const index=activeScene,p=item(index+1);
 const copy=tr([
   ['Подборка','Образ','лета','Летнее платье, помада и 11 роз',lookButton()],
   ['Косметика','Цвет','коралла','Помада с тёплым коралловым оттенком','Смотреть помаду'],
   ['Цветы','Садовые','розы','Одиннадцать роз в нежных оттенках','Выбрать букет']
 ],[
   ['To‘plam','Yozgi','obraz','Yozgi ko‘ylak, lab bo‘yog‘i va 11 ta atirgul',lookButton()],
   ['Kosmetika','Marjon','rangi','Iliq marjon rangli lab bo‘yog‘i','Lab bo‘yog‘ini ko‘rish'],
   ['Gullar','Bog‘','atirgullari','Nafis rangdagi o‘n bir dona atirgul','Guldasta tanlash']
 ])[index];
 $('.eyebrow').textContent=copy[0];
 $('h1').innerHTML='<span>'+copy[1]+'</span> <em>'+copy[2]+'</em>';
 $('.lead').textContent=copy[3];
 const action=$('.hero-cta');
 action.innerHTML=copy[4]+arrow;
 action.dataset.act=index===0?'look':index===1?'details':'jump';
 if(!p||index===0&&!look.every(item)){
   action.dataset.act='jump';action.innerHTML=catalog()+arrow;
   $('.lead').textContent=cat(group[index]);
 }
 action.dataset.category=group[index];action.dataset.id=p?.id||'';
 shopperLink.hidden=!p;
 if(p){
  shopperLink.innerHTML=image(p)+'<span>'+name(p)+'<small>'+money(p.price)+'</small></span><i>'+icon('arrow-up-right')+'</i>';
  shopperLink.dataset.id=p.id;
  setLabel(shopperLink,name(p)+' · '+money(p.price));
 }
 chapters.forEach((b,i)=>{
   b.innerHTML='<span>0'+(i+1)+'</span>'+cat(group[i])+'<i></i>';
   b.setAttribute('aria-pressed',String(index===i));
   setLabel(b,cat(group[i])+(i===1?' · 3D':''));
 });
 zone.hidden=index!==1;
 zone.innerHTML='<button type="button" class="turn-hint">'+turnIcon+tr('Повернуть','Aylantirish')+'</button>';
 setLabel(zone.querySelector('button'),tr('Повернуть помаду в 3D','Lab bo‘yog‘ini 3D ko‘rinishda aylantirish'));
 playLabel();progressBar();schedule();
}
function progressBar(){
 const portion=cap(elapsed/lengths[activeScene],0,1);
 chapters[activeScene].style.setProperty('--fraction',String((paused&&portion<.04)?1:portion));
}
function loadFilm(clip){
 const url=(narrow.matches&&clip.dataset.narrow)||clip.dataset.wide;
 if(clip.getAttribute('src')===url)return;
 clip.muted=true;clip.src=url;
}
function isRunning(){
 return !paused&&!locking&&!document.hidden&&isVisible&&!panel.open&&!rotating&&!autoplayDenied;
}
function playFilm(reset=false){
 const clip=clips[activeScene];
 for(const c of clips)if(c&&c!==clip)c.pause();
 if(clip){
   if(!isRunning()){clip.pause();return}
   loadFilm(clip);
   if(reset||Math.abs(clip.currentTime-elapsed)>.7)clip.currentTime=elapsed;
   const token=slideToken;
   clip.play().catch(e=>{
     if(e.name==='NotAllowedError'&&token===slideToken){autoplayDenied=true;playLabel();schedule()}
   });
 }
}
function setScene(i,manual=false){
 const previous=activeScene;
 activeScene=(i+3)%3;elapsed=0;offset=0;spin=0;pitch=0;slideToken++;
 const change=activeScene!==previous;
 if(manual)autoplayDenied=false;
 hero.dataset.chapter=activeScene;
 sheets.forEach((s,j)=>s.classList.toggle('active',activeScene===j));
 translate();playFilm(true);
 if(change&&!reduced.matches){
    for(const [j,el] of [$('.eyebrow'),$('h1 span'),$('h1 em'),$('.lead'),$('.hero-cta'),shopperLink].entries()){
      el.getAnimations().filter(a=>!a.animationName).forEach(a=>a.cancel());
      el.animate([{opacity:0,translate:'0 26px',filter:'blur(6px)'},{opacity:1,translate:'0 0',filter:'blur(0px)'}],
        {duration:640,easing:'cubic-bezier(.15,.83,.3,1)',delay:j*53,fill:'backwards'});
    }
    host.animate([{opacity:0},{opacity:1}],{duration:720});
 }
 schedule();
}
const backup=document.createElement('img');backup.alt='';backup.className='backup';
let loading=false;
function fallback(){
 failed=true;
 holder.querySelector('canvas')?.remove();art=null;
 if(window.ShopAngles){holder.append(backup);return}
 if(loading)return;
 loading=true;
 const script=document.createElement('script');script.src='angles.js';
 script.onload=()=>{holder.append(backup);schedule()};
 script.onerror=()=>{if(item(2))backup.src=imageURL(item(2).image);holder.append(backup)};
 document.head.append(script);
}
function moveArt(next){
 if(holder!==next){holder=next;if(art)art.move(next);if(failed)next.append(backup);dirty=true}
}
const portraitLayout=matchMedia('(max-aspect-ratio:1/1), (max-width:640px)');
function composition(){
 const portrait=portraitLayout.matches;
 if(inspectMode||activeScene!==1||!hero.clientHeight)return {portrait};
 const h=hero.clientHeight;
 const top=header.offsetHeight+6;
 const storyEdge=$('.story').offsetTop+(getComputedStyle($('.eyebrow')).visibility==='hidden'?$('h1').offsetTop:0);
 const bottom=portrait?storyEdge-2:h*.87;
 const center=(top+bottom)*.5/h;
 const size=cap((bottom-top)/h*1.14,.35,portrait?Math.min(.66,hero.clientWidth/h*.98):.91);
 return {portrait,center,size};
}
function draw(progress){
 const isBeauty=activeScene===1||inspectMode;
 if(reduced.matches&&!isBeauty&&paused){host.hidden=true;return}
 host.hidden=false;
 if(!art&&!failed){
   try{art=window.ShopStage.makeViewer(holder,fallback)}catch{fallback()}
 }
 const layout=composition();
 if(art){
  art.draw({layout,kind:inspectMode?1:activeScene,progress,t,x:u,y:v,spin,pitch,drawer:inspectMode,solo:false});
 }else if(failed){
   backup.hidden=!isBeauty;
   backup.style.height=layout.size?layout.size*100+'%':'';
   backup.style.top=layout.center?layout.center*100+'%':'';
   if(isBeauty&&window.ShopAngles){
     const key=Math.round((((spin+(inspectMode?0:1.04*Math.sin(progress*6.28)))/(Math.PI*2))%1+1)%1*32)%32;
     if(backup.dataset.index!==String(key)){backup.src=window.ShopAngles[key];backup.dataset.index=key}
     backup.style.transform='translateY('+Math.sin(t*1.7)*3+'%) rotate('+pitch*20+'deg)';
   }
 }
}
function schedule(){
 dirty=true;
 if(!frame)frame=requestAnimationFrame(loop);
}
function loop(now){
 frame=0;
 if(document.hidden||(!isVisible&&!inspectMode)||(panel.open&&!inspectMode))return;
 const running=isRunning(),dt=last?Math.min(.15,(now-last)/1000):0;
 last=now;
 if(running){
   const clip=clips[activeScene];
   elapsed+=dt;
   if(clip?.readyState>=2&&!clip.paused&&clip.currentTime>0&&Math.abs(elapsed-clip.currentTime)<.75)elapsed=clip.currentTime;
   if(elapsed>=lengths[activeScene]||(clip&&elapsed>lengths[activeScene]-.2&&clip.currentTime<.1)){
     setScene(activeScene+1);return;
   }
   t+=dt;
   progressBar();
 }
 const moving=Math.abs(u-aimX)+Math.abs(v-aimY)>.003;
 const easing=Math.min(.99,dt*6.5);
 u+=(aimX-u)*easing;v+=(aimY-v)*easing;
 const targetHz=rotating||moving?50:activeScene===1?36:25;
 if(dirty||((running||moving)&&now-lastPaint>=(1000/targetHz)-2)){
   dirty=false;lastPaint=now;
   draw(inspectMode?.22:paused&&elapsed===0?.14:elapsed/lengths[activeScene]);
 }
 if((running||moving)&&!frame)frame=requestAnimationFrame(loop);
}
function sync(){last=0;hero.classList.toggle('is-still',still());playFilm();schedule()}
play.onclick=()=>{
 const starting=paused||autoplayDenied;
 paused=!starting;autoplayDenied=false;
 if(!starting){aimX=u;aimY=v}
 playLabel();progressBar();sync();
};
chapters.forEach((b,i)=>b.onclick=()=>setScene(i,true));
hero.addEventListener('pointermove',ev=>{
 if(reduced.matches||paused||ev.pointerType==='touch'||rotating)return;
 const box=hero.getBoundingClientRect();
 aimX=2*(ev.clientX-box.x)/box.width-1;aimY=2*(ev.clientY-box.y)/box.height-1;
 if(!frame)schedule();
});
hero.addEventListener('pointerleave',()=>{if(!paused&&!rotating){aimX=aimY=0;schedule()}});
function interact(el){
 el.addEventListener('pointerdown',e=>{
   if(e.button!==0||e.target.closest('button'))return;
   rotating={x:e.clientX,y:e.clientY,a:spin,b:pitch};
   el.setPointerCapture(e.pointerId);el.classList.add('grabbing');
 });
 el.addEventListener('pointermove',e=>{
   if(!rotating||!el.hasPointerCapture(e.pointerId))return;
   spin=rotating.a+(e.clientX-rotating.x)*.016;
   pitch=cap(rotating.b+(e.clientY-rotating.y)*.007,-.68,.7);schedule();
 });
 el.addEventListener('lostpointercapture',()=>{rotating=null;el.classList.remove('grabbing');sync()});
 el.addEventListener('click',e=>{if(e.target.closest('.turn-hint')){spin+=Math.PI/3;schedule()}});
}
interact(zone);
hero.addEventListener('touchstart',ev=>{
 const a=ev.touches[0];
 startTouch=ev.target.closest('button,.turn-zone')?null:[a.clientX,a.clientY];
},{passive:true});
hero.addEventListener('touchend',ev=>{
 if(!startTouch)return;
 const dx=ev.changedTouches[0].clientX-startTouch[0];
 const dy=ev.changedTouches[0].clientY-startTouch[1];
 if(Math.abs(dx)>58&&Math.abs(dx)>Math.abs(dy)*1.6)setScene(activeScene+(dx<0?1:-1),true);
 startTouch=null;
},{passive:true});
function inspect(){
 const body=$('.detail-photo');
 if(!body||inspectMode)return;
 inspectMode=true;spin=0;pitch=0;u=v=aimX=aimY=0;
 const space=document.createElement('div');space.className='inspection';
 space.innerHTML='<div class="podium"></div><button class="turn-hint" type="button">'+turnIcon+tr('Повернуть','Aylantirish')+'</button>'+
   button('photo',tr('Фото','Surat'),'photo-link');
 body.querySelector('.enlarge').hidden=true;body.querySelector('.open-viewer').hidden=true;
 body.prepend(space);interact(space);moveArt(space.querySelector('.podium'));
 space.querySelector('.photo-link').onclick=()=>{
   body.querySelector('.enlarge').hidden=false;body.querySelector('.open-viewer').hidden=false;
   release();space.remove();body.querySelector('.open-viewer').focus();
 };
 sync();
}
function release(){
 if(!inspectMode)return;
 inspectMode=false;moveArt(host);spin=pitch=0;
}
function dialog(view,id){
 if(view!=='product'&&$('#product-page .detail-photo')){sync();return}
 const was=inspectMode;
 release();
 if(view==='product'&&id===2){
   const btn=document.createElement('button');btn.className='open-viewer';
   btn.innerHTML=turnIcon+tr('Смотреть в 3D','3D ko‘rinish');
   btn.onclick=inspect;$('.detail-photo').append(btn);
   if(was)inspect();
 }
 sync();
}
function page(id){
 release();scrollState();
 if(id===2)dialog('product',2);else sync();
}
function added(id){
 const bag=$('.tools [data-act="cart"]');
 if(!motionOK()||!bag)return;
 bag.animate([{scale:'1'},{scale:'1.26'},{scale:'1'}],{duration:460,delay:320});
 const from=panel.open?$('#panel .detail-photo img'):$('#product-page .detail-photo[data-id="'+id+'"] img')||$('.tile-pic[data-id="'+id+'"] img');
 if(!from||!from.isConnected)return;
 const a=from.getBoundingClientRect(),b=bag.getBoundingClientRect();
 const clone=from.cloneNode();clone.className='flying';clone.alt='';
 const x=a.x+a.width/2-34,y=a.y+a.height/2-34;
 Object.assign(clone.style,{left:x+'px',top:y+'px'});
 document.body.append(clone);
 const dx=b.x+b.width/2-x-34,dy=b.y+b.height/2-y-34;
 const fly=clone.animate([{opacity:0,transform:'scale(1.25)'},{offset:.2,opacity:1,transform:'translate(0,-24px) scale(1)'},{offset:.78,opacity:.94,transform:'translate('+dx*.9+'px,'+dy*.92+'px) scale(.5)'},{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.12)'}],{duration:590,easing:'cubic-bezier(.45,.02,.23,1)'});
 fly.onfinish=fly.oncancel=()=>clone.remove();
}
function revealGrid(){
 if(!motionOK())return;
 $$('.tile').slice(0,8).forEach((el,i)=>el.animate([{opacity:.38,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:460,easing:'cubic-bezier(.18,.83,.3,1)',delay:47*i,fill:'backwards'}));
}
// The first row is already visible. Reveal the remaining photographs once.
const products=$('#catalog .products');
const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
if(window.IntersectionObserver){
 const reveal=new IntersectionObserver((rows,obs)=>{
   let order=0;
   for(const {target,isIntersecting} of rows){
      if(!isIntersecting)continue;
      obs.unobserve(target);
      if(!motionOK()||target.matches(':focus-within'))continue;
      target.animate([{opacity:.42,translate:'0 24px'},{opacity:1,translate:'0 0'}],{
       duration:570,delay:Math.min(order++*54,165),fill:'backwards',easing:'cubic-bezier(.15,.83,.3,1)'});
   }
 },{rootMargin:'0px 0px 24px'});
 function watch(){
   reveal.disconnect();
   for(const tile of $$('.tile'))if(tile.getBoundingClientRect().top>innerHeight+24)reveal.observe(tile);
 }
 watch();
 new MutationObserver(watch).observe(products,{childList:true});
}
let hovered=null;
function resetTilt(){
 if(!hovered)return;
 hovered.style.removeProperty('--rx');hovered.style.removeProperty('--ry');
 hovered.classList.remove('tilt');hovered=null;
}
products.addEventListener('pointermove',ev=>{
 const pic=ev.target.closest('.tile-pic');
 if(pic!==hovered)resetTilt();
 if(!pic||!finePointer.matches||ev.pointerType==='touch'||!motionOK())return;
 const r=pic.getBoundingClientRect();
 hovered=pic;
 pic.style.setProperty('--rx',((.5-(ev.clientY-r.y)/r.height)*5).toFixed(2)+'deg');
 pic.style.setProperty('--ry',(((ev.clientX-r.x)/r.width-.5)*5).toFixed(2)+'deg');
 pic.classList.add('tilt');
});
products.addEventListener('pointerleave',resetTilt);
products.addEventListener('focusin',resetTilt);
function scrollState(){
 const edge=hero.getBoundingClientRect().bottom;
 header.classList.toggle('over-film',edge>0&&scrollY<28&&$('#dropdown').hidden&&SHOP.appearance?.cover!==false);
 const show=edge>header.getBoundingClientRect().bottom+2;
 if(show!==isVisible){isVisible=show;sync()}
}
window.filmShop={translate,dialog,inspect,added,revealGrid,page};
new MutationObserver(()=>{locking=!$('#dropdown').hidden;scrollState();sync()}).observe($('#dropdown'),{attributes:true,attributeFilter:['hidden']});
addEventListener('scroll',scrollState,{passive:true});addEventListener('resize',()=>{scrollState();schedule()});
document.addEventListener('visibilitychange',sync);
narrow.addEventListener('change',()=>{if(activeScene===0)sync()});
reduced.addEventListener('change',()=>{paused=reduced.matches;playLabel();sync()});
hero.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')&&!e.target.matches('.play-state')){paused=true;playLabel();sync()}});
scrollState();setScene(0);
if(!$('#product-page').hidden)page(Number($('#product-page').dataset.id));
})();
