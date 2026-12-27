'use strict';
(()=>{
  const page=$('#product-page'), hero=$('.hero'), grid=$('#catalog');
  const directions={1:['41% 7%','84% 77%'],2:['71% 8%','28% 80%'],3:['54% 26%','54% 90%'],
    4:['56% 74%','80% 6%'],5:['47% 20%','50% 70%'],6:['48% 23%','13% 74%'],7:['74% 14%','25% 80%'],
    8:['55% 14%','74% 62%'],9:['33% 48%','64% 85%'],10:['35% 45%','68% 60%'],11:['32% 5%','50% 74%'],12:['49% 16%','50% 81%']};
  let product, index=0, variant='', quantity=1, slides=[], focusOrigin=null;
  const text=(ru,uz)=>esc(tr(ru,uz));
  const attr=(k,v)=>' '+k+'="'+esc(v)+'"';
  const pageButton=(key,title,css='',props='')=>button('p-'+key,title,css,props);
  const galleryPicture=i=>{
    const slide=slides[i];
    return '<img src="'+esc(imageURL(slide.file))+'" alt="'+name(product)+'" style="--zoom:'+slide.zoom+';--at:'+slide.at+'">';
  };
  function composeSlides(p){
    const files=[p.image,...(p.gallery||[])];
    const views=files.map(file=>({file,zoom:1,at:'50% 50%'}));
    for(const at of directions[p.id]||['50% 27%','50% 71%']){
      if(views.length>=3)break;
      views.push({file:p.image,zoom:2.05,at});
    }
    return views;
  }
  function gallery(p){
    const label=tr('Увеличить фото','Rasmni kattalashtirish');
    return '<div class="gallery"><div class="rail">'+slides.map((slide,i)=>pageButton('photo',galleryPicture(i),'mini',
      attr('aria-label',(slide.zoom>1?tr('Деталь','Tafsilot'):tr('Фото','Surat'))+' '+(i+1))+attr('aria-pressed',i===index)+attr('data-photo',i))).join('')+
      '</div><div class="detail-photo" data-id="'+p.id+'">'+pageButton('zoom',galleryPicture(index)+icon('expand'),'enlarge',attr('aria-label',label))+
      '<span class="frame-number">'+(index+1)+' / '+slides.length+'</span></div></div>';
  }
  function navigatePhoto(i){
    const inViewer=$('.inspection');
    if(inViewer)inViewer.querySelector('.photo-link').click();
    index=(i+slides.length)%slides.length;
    const viewer=preview.open?$('#preview .magnified'):$('#product-page .enlarge');
    $('#product-page .enlarge').innerHTML=galleryPicture(index)+icon('expand');
    if(preview.open)viewer.innerHTML=galleryPicture(index);
    $$('.mini').forEach((el,n)=>el.setAttribute('aria-pressed',n===index));
    $$('.frame-number').forEach(el=>el.textContent=(index+1)+' / '+slides.length);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)viewer.animate([{opacity:.55},{opacity:1}],{duration:270});
  }
  function zoom(){
    preview.className='full-photo';
    preview.innerHTML='<div class="magnified">'+galleryPicture(index)+'</div>'+closeBtn()+
      control('p-before','arrow-left',tr('Предыдущее фото','Oldingi surat'))+control('p-after','arrow-right',tr('Следующее фото','Keyingi surat'))+
      '<span class="frame-number">'+(index+1)+' / '+slides.length+'</span>';
    preview.setAttribute('aria-label',local(product.title));preview.showModal();
  }
  preview.addEventListener('close',()=>{preview.className='';preview.replaceChildren()});
  const maxQty=()=>{
    if(!product)return 0;
    const existing=lines.find(l=>l.id===product.id&&l.size===variant)?.n||0;
    return Math.max(0,Math.min(stock(product)-count(product.id),99-existing));
  };
  function update(){
    if(!product||!$('#p-buy'))return;
    const max=maxQty();
    quantity=Math.max(1,Math.min(quantity,max));
    $('#p-qty').textContent=quantity;
    $('[data-act=p-minus]').disabled=quantity<=1;
    $('[data-act=p-plus]').disabled=quantity>=max;
    const btn=$('#p-buy');
    btn.disabled=!inStock(product);
    btn.innerHTML=btn.disabled?sold():max?icon('shopping-bag')+addText()+'<span>'+money(quantity*product.price)+'</span>':bag()+icon('arrow-right');
    $('#p-stock').textContent=!inStock(product)?sold():product.stock!=null?tr('В наличии · ','Sotuvda · ')+product.stock:tr('В наличии','Sotuvda bor');
    $('#p-bag').hidden=!count(product.id);
    $('#p-bag').textContent=tr('В корзине · ','Savatda · ')+count(product.id);
  }
  function details(p){
    const sizing=p.sizes?'<fieldset class="size"><legend>'+sizeText()+'</legend><div class="checks">'+p.sizes.map(s=>pageButton('size',esc(s),'option',attr('data-size',s)+attr('aria-pressed',s===variant))).join('')+'</div><p id="p-error" class="error" role="alert" hidden>'+sizeHint()+'</p></fieldset>':'';
    const copy=tr('Скопировать ссылку','Havolani nusxalash');
    const order=live?tr('Отправьте заказ в Telegram. Доставку и оплату согласуйте с магазином в чате.','Buyurtmani Telegram orqali yuboring. Yetkazib berish va to‘lovni do‘kon bilan kelishing.'):
      tr('Можно собрать корзину и проверить текст заказа. Отправка и оплата в демоверсии отключены.','Savatni to‘ldirib, buyurtma matnini tekshirishingiz mumkin. Sinovda yuborish va to‘lov o‘chirilgan.');
    return '<div class="p-info"><div class="p-sku">'+cat(p.category)+'<span>'+tr('Арт.','Art.')+' '+sku(p)+'</span></div>'+
      '<h1 class="display" tabindex="-1">'+name(p)+'</h1><div class="p-amount">'+money(p.price)+'</div>'+
      '<p class="p-description">'+esc(local(p.text))+'</p>'+
      (p.tone?'<div class="p-tone"><b>'+tr('Цвет','Rang')+'</b>'+swatch(p.tone)+'</div>':'')+sizing+
      '<div class="p-status"><span id="p-stock"></span>'+button('cart','','under','id="p-bag"')+'</div>'+
      '<div class="purchase"><div class="step">'+control('p-minus','minus',tr('Убавить','Kamaytirish'))+'<span id="p-qty"></span>'+control('p-plus','plus',tr('Добавить','Ko‘paytirish'))+'</div>'+
      pageButton('buy','','btn','id="p-buy"')+heart(p)+'</div>'+
      '<details class="p-order"><summary>'+tr('Заказ и доставка','Buyurtma va yetkazib berish')+icon('chevron-down')+'</summary><p>'+order+'</p></details>'+
      (document.body.classList.contains('preview-mode')||location.hostname==='127.0.0.1'?'':pageButton('copy',icon('copy')+copy,'p-copy'))+'</div>';
  }
  function related(p){
    const others=items.filter(q=>q.id!==p.id&&inStock(q));
    const weight=q=>look.includes(p.id)&&look.includes(q.id)?2:q.category===p.category?1:0;
    const matches=others.sort((a,b)=>weight(b)-weight(a)).slice(0,4);
    if(!matches.length)return '';
    return '<section class="pairing"><div><h2>'+tr('Вам может понравиться','Sizga yoqishi mumkin')+'</h2>'+pageButton('catalog',catalog()+icon('arrow-right'),'under')+'</div><div class="products">'+matches.map(tile).join('')+'</div></section>';
  }
  function render(){
    const p=product;
    if(!p)return;
    const rotate=!!page.querySelector('.inspection');
    document.title=local(p.title)+' · '+brand;
    page.dataset.id=p.id;
    page.innerHTML='<nav class="crumbs" aria-label="'+text('Навигация','Navigatsiya')+'">'+pageButton('back',icon('arrow-left')+(history.state?.fromItem?tr('Назад','Orqaga'):catalog()))+
      '<i>/</i>'+button('jump',cat(p.category),'','data-category="'+p.category+'"')+'<i>/</i><span>'+name(p)+'</span></nav>'+
      '<div class="p-layout">'+gallery(p)+details(p)+'</div>'+related(p);
    window.filmShop?.page(p.id);
    if(rotate&&p.id===2)window.filmShop?.inspect();
    updateButtons();
  }
  function pageState(){
    return {y:scrollY,category,query,sort,applied,origin:panel.open&&['wishes','search'].includes(view)?view:'',phrase};
  }
  function restore(state){
    if(!state?.applied)return;
    ({category,query,sort,applied,phrase}=state);
    renderGrid();
  }
  function route(state){
    const match=location.hash.match(/^#product\/(\d+)$/);
    dismiss();if(preview.open)preview.close();
    page.replaceChildren();
    product=match&&item(match[1]);
    const inner=!!match;
    page.hidden=!inner;grid.hidden=hero.hidden=inner;
    document.body.classList.toggle('on-item',inner);
    if(product){
      index=0;quantity=1;variant=applied.sizes.length===1&&product.sizes?.includes(applied.sizes[0])?applied.sizes[0]:'';
      slides=composeSlides(product);
      render();page.querySelector('h1').focus({preventScroll:true});
    }else{
      document.title=brand+' · '+catalog();
      window.filmShop?.page(0);
      if(inner)page.innerHTML=empty('search',tr('Товар недоступен','Mahsulot mavjud emas'),'',emptyCTA());
      else restore(state);
    }
    const y=state?.y??(location.hash==='#catalog'?grid.getBoundingClientRect().top+scrollY-$('.nav').offsetHeight:0);
    window.scrollTo({top:y,behavior:'instant'});
    if(!inner&&state?.origin)show(state.origin);
    else if(!inner&&focusOrigin)grid.querySelector('.tile-pic[data-id="'+focusOrigin+'"]')?.focus({preventScroll:true});
  }
  function open(id,spin=false){
    focusOrigin=id;
    history.replaceState({...history.state,...pageState()},'');
    history.pushState({fromPage:true,fromItem:!!product},'','#product/'+id);
    route();
    if(spin)window.filmShop?.inspect();
  }
  function catalogPage(){
    if(!page.hidden||location.hash!=='#catalog')history.pushState(null,'','#catalog');
    route();grid.focus({preventScroll:true});
  }
  function leave(){
    if(history.state?.fromPage)history.back();else catalogPage();
  }
  async function share(){
    try{
      await navigator.clipboard.writeText(location.href);
      notify(tr('Ссылка скопирована','Havola nusxalandi'));
    }catch{window.prompt(tr('Скопируйте ссылку','Havolani nusxalang'),location.href)}
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b||!product)return;
    switch(b.dataset.act){
      case 'p-back':leave();break;
      case 'p-catalog':catalogPage();break;
      case 'p-copy':share();break;
      case 'p-zoom':zoom();break;
      case 'p-photo':navigatePhoto(+b.dataset.photo);break;
      case 'p-before':navigatePhoto(index-1);break;
      case 'p-after':navigatePhoto(index+1);break;
      case 'p-size':
        variant=b.dataset.size;
        for(const el of b.parentNode.children)el.setAttribute('aria-pressed',el===b);
        $('#p-error').hidden=true;update();break;
      case 'p-minus':quantity--;update();break;
      case 'p-plus':quantity++;update();break;
      case 'p-buy':
        if(!maxQty()){show('cart');break}
        if(product.sizes&&!variant){
          $('#p-error').hidden=false;
          $('[data-act=p-size]').focus({preventScroll:true});page.querySelector('.size').scrollIntoView({block:'center'});break;
        }
        put([{id:product.id,size:variant,n:quantity}]);quantity=1;update();break;
    }
  });
  document.addEventListener('keydown',e=>{
    if(!product||panel.open)return;
    if(e.key==='Escape'&&!preview.open&&$('#dropdown').hidden){leave();return}
    if(preview.open||e.target.closest('.gallery')){
      if(e.key==='ArrowRight')navigatePhoto(index+1);
      if(e.key==='ArrowLeft')navigatePhoto(index-1);
    }
  });
  let start;
  document.addEventListener('touchstart',e=>{
    start=e.target.closest('#product-page .enlarge,#preview .magnified')&&e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  document.addEventListener('touchend',e=>{
    if(!start||!product)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)navigatePhoto(index+(dx<0?1:-1));
    start=null;
  },{passive:true});
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  addEventListener('popstate',e=>route(e.state));
  window.productPage={open,update,catalog:catalogPage,translate:render};
  if(location.hash)route(history.state);
})();
