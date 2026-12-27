'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const root=document.documentElement, panel=$('#panel'), preview=$('#preview'), toast=$('#toast');
const editing=window.self!==window.top&&new URLSearchParams(location.search).has('editor');
if(editing)root.classList.add('editing');
const storageKey=document.body.classList.contains('preview-mode')?'market-preview-cart':'shop-uz-4';
const old=(()=>{try{return !editing&&JSON.parse(localStorage.getItem(storageKey))||{}}catch{return {}}})();
const {items,look,categories,brand,tones={}}=SHOP;
const username=SHOP.telegram.trim().replace(/^@/,'');
const live=/^[a-zA-Z][a-zA-Z0-9_]{3,30}[a-zA-Z0-9]$/.test(username);
const item=id=>items.find(p=>p.id===Number(id));
const validLine=l=>l&&item(l.id)&&(item(l.id).sizes||['']).includes(l.size)&&Number.isInteger(l.n)&&l.n>0&&l.n<=99;
const stock=p=>p.stock??Infinity;
const inStock=p=>stock(p)>0;
const sold=()=>tr('Нет в наличии','Sotuvda yo‘q');
let lines=[];
for(const row of Array.isArray(old.lines)?old.lines.filter(validLine):[]){
  const left=stock(item(row.id))-lines.reduce((s,l)=>s+(l.id===row.id?l.n:0),0);
  if(left>0)lines.push({...row,n:Math.min(row.n,left)});
}
let wishes=new Set(Array.isArray(old.wishes)?old.wishes.filter(id=>item(id)):[]);
let lang=root.lang, dark=root.dataset.theme==='dark', category='',sort='default';
const save=()=>{if(editing)return;try{localStorage.setItem(storageKey,JSON.stringify({lang,dark,lines,wishes:[...wishes]}))}catch{}};
const tr=(a,b)=>lang==='uz'?b:a, local=pair=>tr(...pair);
const icon=i=>'<svg class="icon" aria-hidden="true"><use href="#i-'+i+'"></use></svg>';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const name=p=>esc(local(p.title)),cat=k=>k&&categories[k]?esc(local(categories[k])):tr('Все товары','Barchasi');
const categoryKeys=()=>Object.keys(categories).filter(k=>items.some(p=>p.category===k));
const count=(id)=>lines.reduce((n,l)=>n+(!id||l.id===id?l.n:0),0);
const amount=()=>lines.reduce((n,l)=>n+l.n*item(l.id).price,0);
const money=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u00a0')+tr(' сум',' so‘m');
const sizeText=()=>tr('Размер','O‘lcham');
const bag=()=>tr('Корзина','Savat'),fav=()=>tr('Избранное','Sevimlilar'),catalog=()=>tr('Каталог','Katalog');
const help=()=>tr('Как заказать','Buyurtma berish'), search=()=>tr('Поиск','Qidiruv'),filters=()=>tr('Фильтры','Filtrlar');
const addText=()=>tr('В корзину','Savatga qo‘shish'),closeText=()=>tr('Закрыть','Yopish');
const sizeHint=()=>tr('Выберите размер','O‘lchamni tanlang');
const lookTitle=()=>tr('Образ лета','Yozgi obraz'),lookButton=()=>tr('Собрать образ','Obrazni yig‘ish');
const control=(act,i,title,props='',cls='')=>'<button type="button" class="ico '+cls+'" data-act="'+act+'" aria-label="'+title+'" title="'+title+'" '+props+'>'+icon(i)+'</button>';
const button=(act,label,cls='nav-link',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attrs+'>'+label+'</button>';
const primary=(act,label,ic='arrow-right')=>button(act,label+(ic?icon(ic):''),'btn');
const imageURL=file=>file.startsWith('data:')?file:typeof embedded==='object'?embedded[file]:'images/'+file;
const image=(p,lazy=false,thumbnail=false)=>'<img '+(thumbnail&&/^\d+\.webp$/.test(p.image)&&typeof embedded==='undefined'?('srcset="images/small/'+esc(p.image)+' 376w, images/'+esc(p.image)+' 555w" sizes="(max-width:760px) 46vw, (max-width:980px) 30vw, 23vw" '):'')+'src="'+esc(imageURL(p.image))+'" alt="'+name(p)+'" width="555" height="695" '+(lazy?'loading="lazy"':'')+'>';
const langSwitch=()=>'<div class="lang">'+['ru','uz'].map(l=>'<button type="button" data-lang="'+l+'" lang="'+l+'" aria-pressed="'+(l===lang)+'" aria-label="'+(l==='ru'?'Русский':'O‘zbekcha')+'">'+l.toUpperCase()+'</button>').join('<span aria-hidden="true">/</span>')+'</div>';
const minus=Math.min(...items.map(p=>p.price)),max=Math.max(...items.map(p=>p.price));
const defaults=()=>({low:'',high:'',sizes:[],tones:[],available:false});
let query='';
let applied=defaults(),pending=defaults(),phrase='',view='',active=null,selected='',picked=new Set(),lookSize={};
let shopper={person:'',tel:''},source=null,origin=null,prevFocus='',timer;
const byAct=act=>$('[data-act="'+act+'"]');
const isChosen=(f=applied)=>Boolean(f.low||f.high||f.sizes.length||f.tones.length||f.available);
const loveLabel=p=>(wishes.has(p.id)?tr('Убрать из избранного','Sevimlilardan olib tashlash'):tr('В избранное','Sevimlilarga qo‘shish'))+' · '+name(p);
const heart=p=>control('love','heart',loveLabel(p),'data-id="'+p.id+'" aria-pressed="'+wishes.has(p.id)+'"','love');
const logo=()=>$('.head .brand').outerHTML;
function shell(){
  root.lang=lang;
  root.dataset.theme=dark?'dark':'light';
  $('meta[name="theme-color"]').content=dark?'#181a19':'#fcfaf7';
  document.title=brand+' · '+catalog();
  $('.skip-link').textContent=tr('Перейти к товарам','Mahsulotlarga o‘tish');
  $('.brand span').textContent=brand;
  $('.head-links').innerHTML=control('mobile','menu',tr('Меню','Menyu'),'aria-haspopup="dialog"','only-small')+
    control('theme',dark?'sun':'moon',dark?tr('Светлая тема','Yorug‘ mavzu'):tr('Тёмная тема','Qorong‘i mavzu'),'','only-small')+
    button('menu',catalog()+icon('chevron-down'),'nav-link wide','aria-expanded="false" aria-controls="dropdown"')+
    button('look',tr('Подборка','To‘plam'),'nav-link wide')+button('help',help(),'nav-link wide');
  const theme=dark?tr('Светлая тема','Yorug‘ mavzu'):tr('Тёмная тема','Qorong‘i mavzu');
  $('.tools').innerHTML=langSwitch()+control('theme',dark?'sun':'moon',theme,'','theme')+'<i class="vr"></i>'+
    control('search','search',search(),'','wide')+control('wishes','heart',fav(),'','wide')+control('cart','shopping-bag',bag());
  $('#dropdown').hidden=true;
  window.filmShop?.translate();
  $('#catalog h2 span').textContent=catalog();
  $('.foot').innerHTML=logo()+'<div class="foot-links">'+button('jump',catalog())+button('help',help())+button('wishes',fav())+button('cart',bag())+'</div>'+langSwitch()+'<a class="ico" href="#top" aria-label="'+tr('Наверх','Yuqoriga')+'">'+icon('arrow-up')+'</a>';
  window.ShopAppearance?.apply(SHOP);
  ShopHome.render();
  $('#find-item').placeholder=tr('Поиск по каталогу','Katalogdan qidirish');
  $('#find-item').setAttribute('aria-label',$('#find-item').placeholder);
  if(document.body.matches('.preview-mode,.preview-error')){
    let strip=$('#sandbox');
    if(!strip){strip=document.createElement('a');strip.id='sandbox';strip.href='admin/';document.body.prepend(strip)}
    strip.textContent=document.body.matches('.preview-error')?'Не удалось открыть копию · В панель':tr('Предпросмотр  ·  Вернуться в панель','Ko‘rib chiqish  ·  Panelga qaytish');
  }
  renderGrid();
}
function updateButtons(){
  for(const [act,n,label] of [['cart',count(),bag()],['wishes',wishes.size,fav()]]){
    for(const btn of $$('.tools [data-act="'+act+'"],.options [data-act="'+act+'"]')){
    btn.querySelector('.dot')?.remove();
    if(n)btn.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="dot">'+n+'</span>');
    btn.setAttribute('aria-label',label+' · '+n);
    }
  }
  for(const b of $$('.add')){
    const p=item(b.dataset.id),n=count(p.id);
    b.innerHTML=n?icon('check')+n:icon('plus');
    b.disabled=!inStock(p);
    b.classList.toggle('has',!!n);
    b.setAttribute('aria-label',(!inStock(p)?sold():p.sizes?sizeHint():addText())+' · '+local(p.title)+(n?' · '+n:''));
  }
  for(const b of $$('.love')){
    const p=item(b.dataset.id);
    b.setAttribute('aria-pressed',wishes.has(p.id));
    b.setAttribute('aria-label',loveLabel(p));b.title=loveLabel(p);
  }
  save();window.productPage?.update();
}
function menuCards(){
  return ['',...categoryKeys()].map((key,i)=>{
    const p=(key?items.find(p=>p.category===key):item(4))||items[0];
    return button('jump',image(p)+'<span>'+cat(key)+icon('arrow-up-right')+'</span>','menu-card','data-category="'+key+'"');
  }).join('');
}
const sku=p=>'M-'+String(p.id).padStart(4,'0');
const matchesQuery=(p,q)=>{
  const text=norm([...p.title,...categories[p.category],...(tones[p.tone]||[]).slice(0,2),sku(p),...(p.sizes||[])].join(' '));
  return norm(q).split(/\s+/).every(word=>text.includes(word));
};
const swatch=k=>tones[k]?'<i class="swatch" style="--tone:'+tones[k][2]+'"></i>'+esc(local(tones[k])):'';
function subset(f){
  return items.filter(p=>(!category||p.category===category)&&(!f.low||p.price>=+f.low)&&(!f.high||p.price<=+f.high)&&(!f.sizes.length||p.sizes?.some(s=>f.sizes.includes(s)))&&(!f.tones.length||f.tones.includes(p.tone))&&(!f.available||inStock(p))&&(!query||matchesQuery(p,query)))
     .sort((a,b)=>sort==='asc'?a.price-b.price:sort==='desc'?b.price-a.price:sort==='name'?local(a.title).localeCompare(local(b.title),lang):0);
}
function tile(p,i){
  const id='data-id="'+p.id+'"';
  const href=' href="#product/'+p.id+'" data-act="details" '+id;
  const desc=inStock(p)?swatch(p.tone):sold();
  return '<article class="tile"><a class="tile-pic"'+href+' aria-label="'+name(p)+'">'+image(p,i>=2,true)+'</a>'+heart(p)+
    (p.id===2?button('spin','<span aria-hidden="true">◇</span> 3D','spin-link',id+' aria-label="'+tr('Рассмотреть помаду в 3D','Lab bo‘yog‘ini 3D ko‘rinishda ko‘rish')+'"'):'')+
    '<div class="caption"><div><h3><a'+href+'>'+name(p)+'</a></h3><div class="tile-attrs">'+desc+'</div><div class="price">'+money(p.price)+'</div></div>'+
    control('quick','plus',addText(),id,'add')+'</div></article>';
}
function renderGrid(){
  const list=subset(applied);
  $('#number').textContent=list.length;
  $('.categories').innerHTML=['',...categoryKeys()].map(k=>button('category',cat(k),'tab','aria-pressed="'+(category===k)+'" data-category="'+k+'"')).join('');
  const orders={default:tr('По умолчанию','Odatiy tartib'),asc:tr('Сначала дешевле','Avval arzonlari'),desc:tr('Сначала дороже','Avval qimmatlari'),name:tr('По названию','Nomi bo‘yicha')};
  $('.options').innerHTML=control('search','search',search(),'','only-small')+control('wishes','heart',fav(),'','only-small')+button('filters',icon('sliders-horizontal')+'<span>'+filters()+'</span>','nav-link'+(isChosen()?' active':''),'aria-label="'+filters()+'"')+
    '<label class="sort">'+icon('chevron-down')+icon('arrow-down-up')+
    '<select aria-label="'+tr('Сортировка','Saralash')+'">'+Object.keys(orders).map(k=>'<option value="'+k+'" '+(sort===k?'selected':'')+'>'+orders[k]+'</option>').join('')+'</select></label>';
  const entries=[...(applied.low?[[tr('От ','Dan · ')+money(applied.low),'low']]:[]),...(applied.high?[[tr('До ','Gacha · ')+money(applied.high),'high']]:[]),
    ...applied.sizes.map(s=>[esc(s),'size:'+s]),...applied.tones.map(k=>[swatch(k),'tone:'+k]),...(applied.available?[[tr('В наличии','Sotuvda bor'),'available']]:[])];
  $('#find-item').value=query;
  $('#chosen').innerHTML=entries.map(([v,k])=>button('clear-one',v+icon('x'),'','data-value="'+esc(k)+'"')).join('')+(entries.length?button('reset',tr('Сбросить все','Tozalash'),'under'):'');
  $('#catalog .products').innerHTML=list.map(tile).join('');
  $('#empty').hidden=!!list.length;
  if(!list.length)$('#empty').innerHTML=empty('sliders-horizontal',tr('Нет подходящих товаров','Mos mahsulot topilmadi'),tr('Попробуйте другой размер или диапазон цен.','Boshqa o‘lcham yoki narx oralig‘ini tanlang.'),primary('reset',tr('Сбросить фильтры','Filtrlarni tozalash')));
  updateButtons();
}
function showCatalog(key=''){
  category=categoryKeys().includes(key)?key:'';query='';applied=defaults();dismiss();renderGrid();window.productPage.catalog();
}
function empty(i,title,hint,cta){
  return '<div class="blank">'+icon(i)+'<p class="display">'+title+'</p><p>'+hint+'</p>'+cta+'</div>';
}
const emptyCTA=()=>primary('jump',tr('В каталог','Katalogga o‘tish'));
const closeBtn=()=>control('close','x',closeText());
function dismiss(){
  if(panel.open)panel.close();
  $('#dropdown').hidden=true;
  byAct('menu').setAttribute('aria-expanded','false');
  clearTimeout(timer);toast.hidden=true;
}
function notify(text,act='',label=''){
  clearTimeout(timer);
  toast.innerHTML=icon('check')+'<span>'+text+'</span>'+(act?button(act,label,'under'):'');
  toast.hidden=false;timer=setTimeout(()=>toast.hidden=true,3200);
}
function show(next,keep=false){
  const wasOpen=panel.open;
  if(!wasOpen){
    origin=prevFocus||document.activeElement;
    if(origin?.closest('#dropdown'))origin=byAct('menu');
    source=null;
    dismiss();
  }
  view=next;
  const scroll=keep?$('.pane-body')?.scrollTop||0:0;
  let title='',body='',actions='',back='',className='';
  switch(view){
    case 'mobile':
      title=tr('Меню','Menyu');
      body='<div class="mobile-links">'+menuCards()+'</div><div class="mobile-extra">'+button('search',search()+icon('search'))+button('wishes',fav()+icon('heart'))+button('look',lookTitle()+icon('arrow-up-right'))+button('help',help()+icon('chevron-right'))+button('theme',(dark?tr('Светлая тема','Yorug‘ mavzu'):tr('Тёмная тема','Qorong‘i mavzu'))+icon(dark?'sun':'moon'))+'</div>';break;
    case 'help':
      title=help();
      body=helpContent();actions=emptyCTA();break;
    case 'product':
      title=cat(active.category);className='product';
      if(source)back=source;
      body=detail();actions=primary('add',addText(),'shopping-bag');break;
    case 'look':
      title=lookTitle();body=lookContent();actions=primary('add-look',addText(),'shopping-bag');break;
    case 'search':
      title=search();body=searchContent();break;
    case 'wishes':
      title=fav();
      body=wishes.size?[...wishes].map(id=>result(item(id),true)).join(''):empty('heart',tr('Здесь будут ваши находки','Sevimli mahsulotlar shu yerda'),tr('Нажмите на сердце рядом с товаром, чтобы сохранить его.','Saqlash uchun mahsulot yonidagi yurakchani bosing.'),emptyCTA());break;
    case 'filters':
      title=filters();body=filterContent();actions=primary('apply','')+button('reset-filters',tr('Сбросить','Tozalash'),'under');break;
    case 'cart':
      title=bag();body=cartContent();actions=lines.length?cartTotal()+primary('checkout',tr('Оформить заказ','Buyurtma berish'))+button('continue',tr('Продолжить покупки','Xaridni davom ettirish'),'under'):'';break;
    case 'checkout':
      title=tr('Оформление','Buyurtma berish');body=checkoutContent();back='cart';
      actions=cartTotal()+'<button type="submit" class="btn" form="checkout">'+tr('Проверить заказ','Buyurtmani tekshirish')+icon('arrow-right')+'</button>';break;
    case 'draft':
      title=tr('Ваш заказ','Buyurtmangiz');back='checkout';body=draftContent();
      actions=(live?primary('telegram',tr('Открыть Telegram','Telegramni ochish'),'send'):'')+button('copy',icon('copy')+tr('Скопировать заказ','Buyurtmani nusxalash'),live?'under':'btn')+button('cart',tr('Изменить состав','Tarkibni o‘zgartirish'),'under');break;
  }
  panel.className=className;
  panel.innerHTML='<div class="panel-top">'+(back?control('back','arrow-left',tr('Назад','Orqaga'),'data-page="'+back+'"'):'')+
    '<h2 id="heading" tabindex="-1">'+title+'</h2>'+langSwitch()+closeBtn()+'</div><div class="pane-body">'+body+'</div>'+
    (actions?'<div class="pane-end">'+actions+'</div>':'');
  if(view==='search'){$('#query').value=phrase;results()}
  if(view==='look')lookTotal();
  if(view==='filters')filterCount();
  if(view==='checkout')for(const key of ['person','tel'])$('#'+key).value=shopper[key];
  if(view==='draft')$('#order-text').textContent=draft();
  if(!wasOpen)panel.showModal();
  window.filmShop?.dialog(view,active?.id);
  $('.pane-body').scrollTop=scroll;
  const field=view==='search'?$('#query'):$('#heading');
  field.focus({preventScroll:true});
  if(view==='search')field.setSelectionRange(phrase.length,phrase.length);
}

function helpContent(){
  const rows=tr([
    ['Выберите товары','Откройте карточку товара. Если есть размеры, выберите подходящий и добавьте товар в корзину.'],
    ['Проверьте корзину','Измените количество, укажите имя и номер телефона. В итог входят только товары.'],
    ['Подтвердите в Telegram',live?'Откройте чат и нажмите «Отправить». Условия доставки и оплаты уточните у магазина.':'Сейчас доступна проверка заказа. Аккаунт магазина пока не подключён, сообщение можно скопировать.']
  ],[
    ['Mahsulotlarni tanlang','Mahsulot sahifasini oching. O‘lchamlar bo‘lsa, mosini tanlang va mahsulotni savatga qo‘shing.'],
    ['Savatni tekshiring','Mahsulotlar sonini belgilang, ism va telefon raqamingizni kiriting. Jami summaga faqat mahsulotlar narxi kiradi.'],
    ['Telegramda tasdiqlang',live?'Suhbatni ochib, «Yuborish» tugmasini bosing. Yetkazib berish va to‘lov shartlarini do‘kondan so‘rang.':'Hozir buyurtmani tekshirish mumkin. Do‘konning Telegram hisobi hali ulanmagan. Xabarni nusxalashingiz mumkin.']
  ]);
  return rows.map(([t,h],i)=>'<div class="instruction"><span>0'+(i+1)+'</span><div><h3>'+t+'</h3><p>'+h+'</p></div></div>').join('');
}
function sizes(p,value){
  if(!p.sizes)return '';
  return '<fieldset class="size"><legend>'+sizeText()+'</legend><div class="checks">'+p.sizes.map(s=>button('size',esc(s),'option','data-id="'+p.id+'" data-size="'+esc(s)+'" aria-pressed="'+(s===value)+'"')).join('')+'</div><p id="error-'+p.id+'" class="error" role="alert" hidden>'+sizeHint()+'</p></fieldset>';
}
function detail(){
  return '<div class="detail-photo">'+button('zoom',image(active)+icon('zoom-in'),'enlarge','aria-label="'+tr('Увеличить фото','Rasmni kattalashtirish')+'"')+heart(active)+'</div><div class="detail-meta"><h3 class="display">'+name(active)+'</h3><div class="price">'+money(active.price)+'</div>'+
    sizes(active,selected)+'<p class="description">'+esc(local(active.text))+'</p></div>';
}
function lookContent(){
  return '<p class="muted">'+tr('Оставьте в подборке то, что хотите купить.','To‘plamda sotib olmoqchi bo‘lganlaringizni qoldiring.')+'</p>'+
    look.map(item).filter(p=>p&&inStock(p)).map(p=>'<div class="look-item" data-product="'+p.id+'"><div class="look-row">'+
      button('pick',image(p)+'<span class="spacer">'+name(p)+'<span class="price">'+money(p.price)+'</span></span><i class="box">'+icon('check')+'</i>','','data-id="'+p.id+'" aria-pressed="'+picked.has(p.id)+'"')+'</div>'+
      (picked.has(p.id)?sizes(p,lookSize[p.id]):'')+'</div>').join('')+'<p class="error" id="look-error" hidden role="alert"></p>';
}
function lookTotal(){
  const val=[...picked].reduce((n,id)=>n+item(id).price,0);
  byAct('add-look').innerHTML=addText()+'<span>·</span>'+money(val);
  byAct('add-look').disabled=!picked.size;
}
function validateSize(p,size){
  if(!p.sizes||size)return true;
  panel.querySelector('#error-'+p.id).hidden=false;
  panel.querySelector('[data-act="size"][data-id="'+p.id+'"]').focus();return false;
}
function result(p,canRemove){
  const detailButton=button('details',image(p)+'<span class="spacer">'+name(p)+'<span class="price">'+money(p.price)+'</span></span>'+(canRemove?'':icon('chevron-right')),'go','data-id="'+p.id+'"');
  return '<div class="result">'+detailButton+(canRemove?heart(p):'')+'</div>';
}
function searchContent(){
  return '<label class="search-input">'+icon('search')+'<input autocomplete="off" type="search" id="query" aria-label="'+search()+'" placeholder="'+tr('Название или категория','Nomi yoki toifasi')+'"></label><div id="results" aria-live="polite"></div>';
}
const norm=v=>v.toLowerCase().replace(/ё/g,'е').replace(/['’‘ʻʼ`]/g,'').trim();
function results(){
  const hits=items.filter(p=>matchesQuery(p,phrase));
  $('#results').innerHTML=hits.length?hits.map(p=>result(p,false)).join(''):empty('search',tr('Ничего не нашлось','Hech narsa topilmadi'),tr('Попробуйте другое название или категорию.','Boshqa nom yoki toifani kiriting.'),button('erase',tr('Очистить поиск','Qidiruvni tozalash'),'under'));
}
function filterContent(){
  const options=[...new Set(items.filter(p=>!category||p.category===category).flatMap(p=>p.sizes||[]))];
  const colors=Object.keys(tones).filter(k=>items.some(p=>p.tone===k&&(!category||p.category===category)));
  return '<fieldset><legend>'+tr('Цена, сум','Narx, so‘m')+'</legend><div class="checks">'+['low','high'].map((k,i)=>'<label class="spacer">'+(i?tr('До','Gacha'):tr('От','Dan'))+
    '<input id="'+k+'" type="text" inputmode="numeric" maxlength="12" value="'+esc(pending[k])+'" placeholder="'+(i?max:minus)+'"></label>').join('')+
    '</div><p class="error" id="range-error" role="alert" hidden>'+tr('Минимальная цена выше максимальной.','Eng past narx eng yuqori narxdan katta.')+'</p></fieldset>'+
    (options.length?'<fieldset class="size"><legend>'+sizeText()+'</legend><div class="checks">'+options.map(s=>button('size-filter',esc(s),'option','aria-pressed="'+pending.sizes.includes(s)+'" data-size="'+esc(s)+'"')).join('')+'</div></fieldset>':'')+
    (colors.length?'<fieldset class="size"><legend>'+tr('Цвет','Rang')+'</legend><div class="checks">'+colors.map(k=>button('color-filter',swatch(k),'option','aria-pressed="'+pending.tones.includes(k)+'" data-value="'+k+'"')).join('')+'</div></fieldset>':'')+
    '<label class="available-filter"><input type="checkbox" id="available" '+(pending.available?'checked':'')+'>'+tr('Только в наличии','Faqat sotuvdagilar')+'</label>';
}
function filterCount(){
  const bad=pending.low&&pending.high&&+pending.low>+pending.high;
  $('#range-error').hidden=!bad;byAct('apply').disabled=!!bad;
  byAct('apply').textContent=tr('Показать товары','Mahsulotlarni ko‘rish')+' · '+subset(pending).length;
}
function put(batch){
  const trial=lines.map(l=>({...l}));
  for(const {id,size,n=1} of batch){
    const row=trial.find(l=>l.id===id&&l.size===size);
    if((row?.n||0)+n>99||trial.reduce((s,l)=>s+(l.id===id?l.n:0),0)+n>stock(item(id))){
      show('cart');$('#limit').hidden=false;return
    }
    if(row)row.n+=n;else trial.push({id,size,n});
  }
  lines=trial;updateButtons();window.filmShop?.added(batch[0].id);
  if(view==='look'&&panel.open){show('cart');return}
  dismiss();
  notify(tr('В корзине','Savatda')+' · '+money(amount()),'cart',bag());
}
function cartContent(){
  if(!lines.length)return empty('shopping-bag',tr('Корзина пока пуста','Savat hozircha bo‘sh'),tr('Выберите товары в каталоге.','Katalogdan mahsulot tanlang.'),emptyCTA());
  return '<p class="error" hidden id="limit">'+tr('Достигнут лимит или закончилось доступное количество.','Mavjud miqdor yoki limitga yetildi.')+'</p>'+lines.map(({id,n,size},i)=>{
    const p=item(id),attrs='data-line="'+i+'"',which=' · '+name(p)+' '+esc(size);
    return '<div class="line">'+image(p)+'<div class="spacer"><div class="labels"><h3>'+name(p)+'</h3>'+control('remove','x',tr('Удалить','O‘chirish')+which,attrs)+'</div>'+
      '<div class="meta">'+(size?'<label class="change-size">'+sizeText()+'<select aria-label="'+sizeText()+' · '+name(p)+'" data-variant="'+i+'">'+p.sizes.map(s=>'<option '+(s===size?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select>'+icon('chevron-down')+'</label> · ':'')+money(p.price)+tr(' / шт.',' / dona')+'</div>'+
      '<div class="price-line"><div class="step">'+control('dec','minus',tr('Убавить','Kamaytirish')+which,attrs)+'<span>'+n+'</span>'+control('inc','plus',tr('Добавить','Ko‘paytirish')+which,attrs+(n>=99||count(id)>=stock(p)?' disabled':''))+'</div><span class="price">'+money(n*p.price)+'</span></div></div></div>';
  }).join('');
}
const totalLabel=()=>tr('Итого','Jami');
const cartTotal=()=>'<div class="summary"><span>'+totalLabel()+'</span><strong>'+money(amount())+'</strong></div>';
const personLabel=()=>tr('Имя','Ism'),telLabel=()=>tr('Телефон','Telefon');
function checkoutContent(){
  return '<form id="checkout" novalidate><label for="person">'+personLabel()+'</label>'+
    '<input id="person" maxlength="64" required aria-describedby="person-err" autocomplete="'+(live?'name':'off')+'" placeholder="'+tr('Как к вам обращаться','Ismingizni kiriting')+'">'+
    '<p class="error" id="person-err" hidden>'+tr('Напишите имя буквами.','Ismingizni harflar bilan yozing.')+'</p>'+
    '<label for="tel">'+telLabel()+'</label><input id="tel" type="tel" inputmode="tel" required maxlength="24" autocomplete="'+(live?'tel':'off')+'" placeholder="+998 90 000 00 00" aria-describedby="tel-err">'+
    '<p class="error" id="tel-err" hidden>'+tr('Введите 9 цифр после +998.','+998 dan keyin 9 ta raqam kiriting.')+'</p>'+
    '<p class="note">'+(live?tr('На следующем шаге вы проверите текст для Telegram.','Keyingi bosqichda Telegram uchun xabarni tekshirasiz.'):tr('Демонстрация без отправки. Введите тестовые данные.','Sinov rejimi. Namuna ma’lumotlarini kiriting. Xabar yuborilmaydi.'))+'</p><p id="validation" role="status"></p></form>'+
    '<div class="labels review"><h3>'+tr('Состав заказа','Buyurtma tarkibi')+'</h3>'+button('cart',tr('Изменить','O‘zgartirish'),'under')+'</div>'+
    lines.map(l=>'<div class="review-line"><span>'+name(item(l.id))+(l.size?' · '+esc(l.size):'')+' × '+l.n+'</span><span>'+money(l.n*item(l.id).price)+'</span></div>').join('');
}
function valid(key){
  const raw=shopper[key].trim();
  const ok=key==='person'?/^[\p{L}][\p{L}\p{M} .’‘ʻʼ'\-]*$/u.test(raw):/^(?:\+?998)?[1-9]\d{8}$/.test(raw.replace(/[\s()-]/g,''));
  $('#'+key).setAttribute('aria-invalid',!ok);$('#'+key+'-err').hidden=ok;
  return ok;
}
function draft(){
  const phone=shopper.tel.replace(/\D/g,'').slice(-9).replace(/(\d{2})(\d{3})(\d{2})(\d{2})/,'+998 $1 $2 $3 $4');
  return [tr('Мой заказ','Buyurtmam')+' · '+brand,'',...lines.map((l,i)=>{
    const p=item(l.id);
    return (i+1)+'. '+local(p.title)+(l.size?' ('+l.size+')':'')+'\n'+(l.n>1?l.n+' × '+money(p.price)+' = ':'')+money(p.price*l.n);
  }),'',totalLabel()+' · '+money(amount()),'',personLabel()+' · '+shopper.person.trim(),telLabel()+' · '+phone].join('\n').replaceAll('\u00a0',' ');
}
function draftContent(){
  return '<pre id="order-text" tabindex="0"></pre><p class="note">'+(live?
    tr('Имя, телефон и состав заказа передаются Telegram в ссылке. В чате @','Ism, telefon va buyurtma tarkibi havola orqali Telegramga uzatiladi. @')+esc(username)+tr(' нажмите «Отправить».',' bilan suhbatda «Yuborish» tugmasini bosing.'):
    tr('Черновик для Telegram. Магазин пока не подключён, заказ остаётся на устройстве.','Telegram uchun qoralama. Do‘kon hali ulanmagan, buyurtma qurilmangizda qoladi.'))+'</p><p role="status" id="copy-status"></p>';
}
async function copyOrder(){
  const message=draft(),status=$('#copy-status');let ok=false;
  try{await navigator.clipboard.writeText(message);ok=true}catch{
    const range=document.createRange(),selection=window.getSelection();
    if(!$('#order-text'))return;
    range.selectNodeContents($('#order-text'));selection.removeAllRanges();selection.addRange(range);
    try{ok=document.execCommand('copy')}catch{}
    if(ok)selection.removeAllRanges();
  }
  status.textContent=ok?tr('Заказ скопирован','Buyurtma nusxalandi'):tr('Скопируйте выделенный текст вручную.','Belgilangan matnni qo‘lda nusxalang.');
}

panel.addEventListener('close',()=>{
  if(panel.open)return;
  panel.replaceChildren();
  const back=origin?.isConnected&&origin.getClientRects().length?origin:$('.tools [data-act="cart"]');
  if(document.activeElement===$('body')||document.activeElement===panel)back?.focus({preventScroll:true});
  view='';source=null;
  window.filmShop?.dialog('',0);
});
for(const sheet of [panel,preview]){
  sheet.addEventListener('click',e=>{
    if(e.target!==sheet)return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)sheet.close();
  });
}
function shutMenu(){
  $('#dropdown').hidden=true;byAct('menu').setAttribute('aria-expanded','false');
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('#dropdown').hidden){shutMenu();byAct('menu').focus()}
});
document.addEventListener('focusin',e=>{if(!e.target.closest('.nav'))shutMenu()});
document.addEventListener('change',e=>{
  if(e.target.matches('[data-variant]')){
    const i=+e.target.dataset.variant,row=lines[i],next=e.target.value;
    if(next===row.size)return;
    const match=lines.find(l=>l.id===row.id&&l.size===next);
    if(match&&match.n+row.n>99){e.target.value=row.size;$('#limit').hidden=false;return}
    if(match){match.n+=row.n;lines.splice(i,1)}else row.size=next;
    updateButtons();show('cart',true);focusAgain('[data-variant="'+lines.indexOf(match||row)+'"]');return;
  }
  if(e.target.matches('.sort select')){sort=e.target.value;renderGrid();$('.sort select').focus({preventScroll:true})}
});
document.addEventListener('input',e=>{
  const field=e.target,k=field.id;
  if(k==='find-item'){query=field.value;renderGrid()}
  if(k==='available'){pending.available=field.checked;filterCount()}
  if(k==='query'){phrase=field.value;results()}
  if(k==='low'||k==='high'){field.value=field.value.replace(/\D/g,'');pending[k]=field.value;filterCount()}
  if(k==='person'||k==='tel'){
    shopper[k]=field.value;
    if(field.getAttribute('aria-invalid')==='true')valid(k);
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='checkout')return;
  e.preventDefault();
  const bad=['person','tel'].filter(key=>{shopper[key]=$('#'+key).value;return !valid(key)});
  if(bad.length){$('#'+bad[0]).focus();return}
  if(lines.length)show('draft');
});
function switchLanguage(l){
  lang=l;save();shell();
  window.productPage?.translate();
  if(panel.open)show(view,true);
  (panel.open?panel:document).querySelector('[data-lang="'+lang+'"]')?.focus({preventScroll:true});
}
function focusAgain(selector){
  const button=$(selector);
  if(button&&!button.disabled)button.focus({preventScroll:true});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a[data-act]');
  if(b?.tagName==='A'){
    if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey||e.button!==0)return;
    e.preventDefault();
  }
  if(!e.target.closest('#dropdown,[data-act=menu]'))shutMenu();
  if(!b)return;
  if(!panel.open)prevFocus=b;
  const {act,lang:l,category:key,size,line,page,value}=b.dataset,id=Number(b.dataset.id);
  if(l){switchLanguage(l);return}
  switch(act){
    case 'menu':{
      const menu=$('#dropdown');
      if(!menu.hidden){shutMenu();break}
      menu.innerHTML='<div class="wrap">'+menuCards()+'</div>';
      menu.hidden=false;b.setAttribute('aria-expanded','true');
      if(e.detail===0)menu.querySelector('button').focus();
      break;
    }
    case 'close':b.closest('dialog').close();break;
    case 'back':show(page);break;
    case 'mobile':case 'help':case 'cart':case 'wishes':case 'checkout':show(act);break;
    case 'theme':
      dark=!dark;save();
      root.dataset.theme=dark?'dark':'light';
      $('meta[name="theme-color"]').content=dark?'#181a19':'#fcfaf7';
      window.ShopAppearance?.apply(SHOP);
      const text=dark?tr('Светлая тема','Yorug‘ mavzu'):tr('Тёмная тема','Qorong‘i mavzu');
      for(const btn of $$('.head [data-act=theme]')){btn.innerHTML=icon(dark?'sun':'moon');btn.title=text;btn.setAttribute('aria-label',text);}
      if(panel.open){show(view,true);focusAgain('#panel [data-act=theme]')}
      break;
    case 'jump':showCatalog(key);break;
    case 'continue':dismiss();window.productPage.catalog();break;
    case 'category':
      category=key;applied.sizes=[];applied.tones=[];renderGrid();window.filmShop?.revealGrid();
      focusAgain('.tab[aria-pressed=true]');break;
    case 'love':
      if(wishes.has(id))wishes.delete(id);else wishes.add(id);
      updateButtons();
      if(panel.open&&view==='wishes'){show('wishes',true);focusAgain('#panel .love')}
      else if(!panel.open)notify(wishes.has(id)?tr('Сохранено в избранном','Sevimlilarga qo‘shildi'):tr('Удалено из избранного','Sevimlilardan olib tashlandi'),'wishes',fav());
      break;
    case 'search':phrase='';show('search');break;
    case 'erase':phrase='';$('#query').value='';results();$('#query').focus();break;
    case 'look':
      picked=new Set(look.filter(i=>item(i)&&inStock(item(i))));
      if(!picked.size){showCatalog();break}
      lookSize={};show('look');break;
    case 'pick':
      if(picked.has(id))picked.delete(id);else picked.add(id);
      show('look',true);focusAgain('[data-act=pick][data-id="'+id+'"]');break;
    case 'add-look':
      if(picked.size&&[...picked].every(id=>validateSize(item(id),lookSize[id])))put(look.filter(id=>picked.has(id)).map(id=>({id,size:lookSize[id]||''})));break;
    case 'details':case 'spin':
      window.productPage.open(id,act==='spin');break;
    case 'quick':
      if(act==='quick'&&!item(id).sizes){put([{id,size:''}]);break}
      if(!$('#product-page').hidden){window.productPage.open(id);break}
      source=panel.open?view:null;
      active=item(id);selected='';
      if(applied.sizes.length===1&&active.sizes?.includes(applied.sizes[0]))selected=applied.sizes[0];
      show('product');break;
    case 'zoom':
      preview.innerHTML=image(active)+closeBtn();preview.setAttribute('aria-label',name(active));preview.showModal();break;
    case 'size':
      if(view==='look')lookSize[id]=size;else selected=size;
      panel.querySelector('#error-'+id).hidden=true;
      for(const el of b.parentNode.children)el.setAttribute('aria-pressed',el===b);
      break;
    case 'add':if(validateSize(active,selected))put([{id:active.id,size:selected}]);break;
    case 'inc':case 'dec':case 'remove':{
      const row=lines[+line];
      if(act==='remove'||(row.n===1&&act==='dec'))lines.splice(+line,1);
      else row.n=Math.min(99,row.n+(act==='inc'?1:-1));
      updateButtons();show('cart',true);focusAgain('[data-act="'+act+'"][data-line="'+Math.min(+line,lines.length-1)+'"]');break;
    }
    case 'filters':pending={...applied,sizes:[...applied.sizes],tones:[...applied.tones]};show('filters');break;
    case 'color-filter':
      if(pending.tones.includes(value))pending.tones=pending.tones.filter(k=>k!==value);else pending.tones.push(value);
      b.setAttribute('aria-pressed',pending.tones.includes(value));filterCount();break;
    case 'size-filter':
      if(pending.sizes.includes(size))pending.sizes=pending.sizes.filter(s=>s!==size);else pending.sizes.push(size);
      b.setAttribute('aria-pressed',pending.sizes.includes(size));filterCount();break;
    case 'reset-filters':pending=defaults();show('filters');break;
    case 'apply':applied=pending;dismiss();renderGrid();$('#catalog').scrollIntoView();focusAgain('[data-act=filters]');break;
    case 'clear-one':
      if(value.startsWith('tone:'))applied.tones=applied.tones.filter(k=>k!==value.slice(5));
      else if(value.startsWith('size:'))applied.sizes=applied.sizes.filter(s=>s!==value.slice(5));
      else applied[value]=defaults()[value];
      renderGrid();focusAgain('[data-act=filters]');break;
    case 'reset':applied=defaults();query='';renderGrid();focusAgain('[data-act=filters]');break;
    case 'copy':copyOrder();break;
    case 'telegram':
      if(live){
        const url='https://t.me/'+username+'?text='+encodeURIComponent(draft());
        if(url.length<4000)window.open(url,'_blank','noopener,noreferrer');
        else{
          $('#copy-status').textContent=tr('Заказ длинный. Скопируйте его и вставьте в чат.','Buyurtma uzun. Uni nusxalab, suhbatga joylang.');
          byAct('telegram').outerHTML='<a class="btn" href="https://t.me/'+username+'" target="_blank" rel="noopener noreferrer">'+tr('Открыть чат','Suhbatni ochish')+icon('send')+'</a>';
        }
      }
      break;
  }
});
shell();
if(editing){
  // The same-origin editor drives this viewport. Never update the shopper's preferences.
  document.body.inert=true;
  window.previewHome=(blocks,cover,language,night,scrollTo)=>{
    SHOP.home=ShopHome.clean(blocks,true);
    if(lang!==language||dark!==night||SHOP.appearance.cover!==cover){
      SHOP.appearance.cover=cover;lang=language;dark=night;shell();
    }else{ShopHome.render();updateButtons()}
    if(scrollTo===-1||scrollTo===0&&!cover)window.scrollTo(0,0);
    else if(scrollTo!=null){
      const selected=document.querySelector('[data-block="'+scrollTo+'"]');
      if(selected)window.scrollTo(0,scrollY+selected.getBoundingClientRect().top-$('.nav').offsetHeight-18);
    }
    window.dispatchEvent(new Event('scroll'));
  };
}
