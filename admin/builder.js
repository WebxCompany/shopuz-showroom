'use strict';
function homeBuilder({$,esc,icon,owner,getData,save,ask,message,compress,url}){
  const area=$('#home'),key=ShopInventory.key+':home-draft:'+(owner?'owner':'demo');
  const names={banner:'Баннер',picks:'Подборка',text:'Текст'};
  const locales=['ru','uz'];
  const screen='<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4M8 21h8"/></svg>';
  const phone='<svg viewBox="0 0 24 24" class="icon" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 19h2"/></svg>';
  let blocks,cover,index,locale=0,night=false,mobile=false,observer,busy=false,frame,cache,unprotected=false;
  const live=()=>getData().items.filter(p=>!p.hidden);
  const target=id=>getData().items.find(p=>p.id===id&&!p.hidden);
  function discard(){
    cache=null;unprotected=false;
    try{sessionStorage.removeItem(key)}catch{}
  }
  function recover(){
    if(cache)return cache;
    try{
      const data=JSON.parse(sessionStorage.getItem(key));
      if(data&&typeof data.cover==='boolean')return {cover:data.cover,home:ShopHome.clean(data.home,true)};
    }catch{}
  }
  const different=()=>cover!==getData().appearance.cover||JSON.stringify(blocks)!==JSON.stringify(getData().home);
  function track(){
    const dirty=different();
    if(dirty){
      cache={home:blocks,cover};
      try{sessionStorage.setItem(key,JSON.stringify(cache));unprotected=false}
      catch{unprotected=true}
    }else discard();
    $('#home-state').textContent=unprotected?'Черновик не помещается в хранилище. Сохраните страницу.':
      dirty?'Черновик в этой вкладке':'Сохранённая версия';
    $('#home-save').disabled=!dirty||busy;
    $('#home-reset').hidden=!dirty;
    $('#home-error').textContent='';
  }
  function paint(scrollTo){
    try{
      frame?.contentWindow?.previewHome?.(blocks,cover,locales[locale],night,scrollTo);
    }catch{$('#viewport-error').hidden=false}
  }
  function resize(){
    const width=mobile?390:1280,viewport=$('#viewport');
    if(!viewport||!frame)return;
    const scale=Math.min(1,viewport.clientWidth/width);
    frame.style.width=width+'px';
    frame.style.height=Math.ceil(viewport.clientHeight/(scale||1))+'px';
    frame.style.transform='scale('+scale+')';
  }
  function preset(type){
    const first=live()[0];
    const draft={type,hidden:false};
    if(type==='banner')return {...draft,title:[...first.title],body:[...first.text].map(t=>t.length<=240?t:''),product:first.id,photo:'',button:['Смотреть товар','Mahsulotni ko‘rish']};
    if(type==='picks')return {...draft,title:['Избранные товары','Tanlangan mahsulotlar'],ids:live().slice(0,4).map(p=>p.id)};
    return {...draft,title:['Как заказать','Buyurtma berish'],body:['Выберите товары и добавьте их в корзину.','Mahsulotlarni tanlang va savatga qo‘shing.']};
  }
  function list(){
    $('#summer').checked=cover;
    const full=blocks.length>=ShopHome.maxBlocks;
    for(const button of area.querySelectorAll('[data-new]'))button.disabled=full;
    $('#outline').innerHTML=blocks.map((b,i)=>{
      const show=!b.hidden&&ShopHome.visible([b],getData().items).length;
      return '<div class="block-line" data-active="'+(i===index)+'">'+
        '<button data-edit-block="'+i+'" aria-pressed="'+(i===index)+'"><span>'+names[b.type]+(show?'':b.hidden?' · скрыт':' · нет товаров')+'</span><b>'+esc(b.title[locale]||'Без заголовка')+'</b></button>'+
        '<button data-up="'+i+'" aria-label="Поднять блок '+(i+1)+'" title="Выше" '+(!i?'disabled':'')+'>'+icon('arrow-up')+'</button>'+
        '<button data-down="'+i+'" aria-label="Опустить блок '+(i+1)+'" title="Ниже" '+(i===blocks.length-1?'disabled':'')+'>'+icon('arrow-up')+'</button></div>';
    }).join('');
  }
  function controls(){
    const box=$('#block-fields'),b=blocks[index];
    box.hidden=!b;
    if(!b){box.replaceChildren();return}
    const lang=locales[locale].toUpperCase();
    const field=(k,label,max)=>{
      const attr=' lang="'+locales[locale]+'" data-copy="'+k+'" maxlength="'+max+'"';
      return '<label>'+label+' · '+lang+(k==='body'?'<textarea'+attr+'>'+esc(b[k][locale])+'</textarea>':
        '<input'+attr+' value="'+esc(b[k][locale])+'">')+'</label>';
    };
    const products=live().map(p=>'<option value="'+p.id+'" '+(b.product===p.id?'selected':'')+'>'+esc(p.title[locale])+' · '+p.id+'</option>').join('');
    let extra='';
    if(b.type==='banner'){
      const product=target(b.product),photo=b.photo||product?.image;
      extra=field('body','Описание',240)+field('button','Кнопка',38)+
        '<label>Переход по кнопке<select id="banner-target"><option value="0">В каталог</option>'+
        (b.product&&!product?'<option selected disabled>Товар недоступен</option>':'')+products+'</select></label>'+
        '<div class="banner-media">'+(photo?'<img alt="" src="'+esc(url(photo))+'">':'')+'<div>'+
        '<button id="banner-load">'+(b.photo?'Заменить фото':'Загрузить фото')+'</button><input id="banner-file" type="file" accept="image/jpeg,image/webp,image/png" hidden>'+
        (b.photo?'<button id="banner-remove">'+(product?'Вернуть фото товара':'Убрать фото')+'</button>':'<small>'+(product?'Сейчас используется фото товара. ':'')+'JPEG, PNG, WebP до 12 МБ</small>')+'</div></div>';
      if(b.product&&!product)extra+='<p>Товар скрыт или удалён. Баннер не появится на витрине.</p>';
    }
    if(b.type==='picks'){
      const selected=new Set(b.ids);
      extra='<label>Товары · '+b.ids.length+' из 8<select id="add-pick" '+(b.ids.length>=8?'disabled':'')+'><option value="">Добавить товар</option>'+
        live().filter(p=>!selected.has(p.id)).map(p=>'<option value="'+p.id+'">'+esc(p.title[locale])+' · '+p.id+'</option>').join('')+'</select></label>'+
        '<div class="pick-list">'+b.ids.map((id,i)=>{
          const p=target(id);
          return '<div>'+(p?'<img src="'+esc(url(p.image))+'" alt="">':'')+
            '<span>'+esc(p?p.title[locale]:'Недоступен · '+id)+'</span><button data-lift="'+i+'" aria-label="Переместить выше" '+(!i?'disabled':'')+'>'+icon('arrow-up')+'</button><button data-drop="'+i+'" aria-label="Убрать товар">'+icon('x')+'</button></div>';
        }).join('')+'</div>';
      if(!b.ids.some(target))extra+='<p>Добавьте видимый товар, чтобы показать подборку.</p>';
    }
    if(b.type==='text')extra=field('body','Текст',900);
    box.innerHTML='<div class="bar"><h3>'+names[b.type]+'</h3><label class="builder-check"><input id="block-visible" type="checkbox" '+(b.hidden?'':'checked')+'>Показывать</label></div>'+
      field('title','Заголовок',80)+extra+'<div class="bar block-links"><button id="copy-block" '+(blocks.length>=ShopHome.maxBlocks?'disabled':'')+'>'+icon('copy')+'Дублировать</button><button class="danger" id="delete-block">'+icon('trash-2')+'Удалить</button></div>';
  }
  function render(scrollTo){
    list();controls();track();paint(scrollTo);
    for(const b of area.querySelectorAll('[data-locale]'))b.setAttribute('aria-pressed',String(+b.dataset.locale===locale));
  }
  function setBusy(value){
    busy=value;
    if(area.hidden)return;
    $('#page-work').inert=value;
    $('#home-save').disabled=value||!different();
    $('#home-reset').disabled=value;
  }
  async function commit(){
    if(busy||!different())return;
    setBusy(true);
    try{
      const data=getData();
      await save({...data,home:blocks,appearance:{...data.appearance,cover}},'home');
      discard();
      blocks=structuredClone(getData().home);
      if(!area.hidden)render();
      message('Главная страница сохранена');
    }catch(err){
      if(area.hidden){message(err.message);return}
      const match=err.message.match(/^Блок (\d+)/);
      if(match){
        index=+match[1]-1;
        locale=err.message.includes('на UZ')?1:err.message.includes('на RU')?0:locale;
        render(index);
        $('#block-fields [data-copy]')?.focus();
      }
      $('#home-error').textContent=err.message;message(err.message);
    }finally{setBusy(false)}
  }
  area.onclick=async e=>{
    const button=e.target.closest('button');
    if(!button||busy)return;
    const {id,dataset:d}=button,b=blocks[index];
    if(id==='home-save'){await commit();return}
    if(id==='home-reset'){
      if(!await ask('Отменить правки главной?','Вернутся блоки и обложка из последней сохранённой версии.','Отменить правки'))return;
      discard();blocks=structuredClone(getData().home);cover=getData().appearance.cover;index=blocks.length?0:-1;render(-1);return;
    }
    if(d.locale!=null){locale=+d.locale;render();return}
    if(d.size){
      mobile=d.size==='mobile';
      for(const el of area.querySelectorAll('[data-size]'))el.setAttribute('aria-pressed',String(el===button));
      resize();paint(index);return;
    }
    if(id==='page-night'){night=!night;button.setAttribute('aria-pressed',String(night));paint();return}
    if(id==='banner-load'){$('#banner-file').click();return}
    if(id==='banner-remove')b.photo='';
    else if(d.new){
      if(blocks.length>=ShopHome.maxBlocks)return;
      if(d.new==='banner'&&!blocks.some(block=>block.type==='banner'))cover=false;
      index=blocks.push(preset(d.new))-1;
    }else if(d.editBlock!=null)index=+d.editBlock;
    else if(d.up!=null||d.down!=null){
      const from=+(d.up??d.down);
      index=from+(d.up!=null?-1:1);
      blocks.splice(index,0,blocks.splice(from,1)[0]);
    }else if(id==='copy-block'){
      blocks.splice(++index,0,structuredClone(b));
    }else if(id==='delete-block'){
      if(!await ask('Удалить блок?',b.title[locale]+' исчезнет из черновика главной страницы.','Удалить'))return;
      blocks.splice(index,1);index=Math.min(index,blocks.length-1);
    }else if(d.lift!=null)b.ids.splice(+d.lift-1,0,b.ids.splice(+d.lift,1)[0]);
    else if(d.drop!=null)b.ids.splice(+d.drop,1);
    else return;
    render(index);
    if(d.editBlock!=null||d.up!=null||d.down!=null)area.querySelector('[data-edit-block="'+index+'"]').focus({preventScroll:true});
    if(d.new||id==='copy-block')$('#block-fields').scrollIntoView({block:'nearest'});
  };
  area.oninput=e=>{
    const field=e.target.dataset.copy;
    if(!field||busy)return;
    blocks[index][field][locale]=e.target.value;
    if(field==='title')list();
    track();paint();
  };
  area.onchange=async e=>{
    if(busy)return;
    const input=e.target,b=blocks[index];
    if(input.id==='summer'){cover=input.checked;track();paint(-1);return}
    if(input.id==='block-visible'){b.hidden=!input.checked;list();track();paint(index);return}
    if(input.id==='add-pick'&&input.value)b.ids.push(+input.value);
    else if(input.id==='banner-target'){
      const old=target(b.product);
      b.product=+input.value;
      const next=target(b.product);
      if(next&&old){
        if(b.title.every((v,i)=>v===old.title[i]))b.title=[...next.title];
        if(b.body.every((v,i)=>v===old.text[i]))b.body=next.text.map(t=>t.length<=240?t:'');
      }
      if(!next)b.button=['В каталог','Katalogga o‘tish'];
      else if(!old)b.button=['Смотреть товар','Mahsulotni ko‘rish'];
    }else if(input.id==='banner-file'&&input.files[0]){
      setBusy(true);
      try{b.photo=await compress(input.files[0])}
      catch(err){input.value='';if(!area.hidden)$('#home-error').textContent=err.message;message(err.message);return}
      finally{setBusy(false)}
      if(area.hidden||!blocks.includes(b))return;
    }else return;
    render(index);
  };
  function close(){
    observer?.disconnect();
    frame=null;area.replaceChildren();
  }
  function open(){
    const draft=recover(),saved=getData();
    blocks=structuredClone(draft?.home??saved.home);
    index=blocks.length?0:-1;cover=draft?.cover??saved.appearance.cover;
    mobile=innerWidth<1100;
    area.innerHTML=`
      <div class="title-row"><h1>Главная</h1><div class="page-actions"><span id="home-state" role="status"></span><button id="home-reset">Отменить правки</button><button class="primary" id="home-save">Сохранить главную</button></div></div>
      <p role="alert" id="home-error"></p>
      <div id="page-work">
        <div class="page-tools">
          <div class="bar builder-row"><h2>Блоки страницы</h2><div class="switch"><button data-locale="0">RU</button><button data-locale="1">UZ</button></div></div>
          <label class="builder-check film-setting"><input type="checkbox" id="summer">Летняя видеообложка</label>
          <div id="outline"></div>
          <div class="new-block">${Object.entries(names).map(([k,v])=>'<button data-new="'+k+'">'+icon('plus')+v+'</button>').join('')}</div>
          <div id="block-fields"></div>
          <div class="catalog-end">Каталог товаров<a href="#products">Изменить ${icon('arrow-up-right')}</a></div>
          <button type="button" class="page-scroll" id="to-preview">К предпросмотру ${icon('arrow-up')}</button>
        </div>
        <div class="page-preview">
          <div class="bar builder-row"><h2>Предпросмотр</h2><div class="switch">
            <button data-size="desktop" aria-pressed="${!mobile}" aria-label="Компьютер" title="Компьютер">${screen}</button>
            <button data-size="mobile" aria-pressed="${mobile}" aria-label="Телефон" title="Телефон">${phone}</button>
            <button id="page-night" aria-pressed="${night}" aria-label="Тёмная тема" title="Тёмная тема">${icon('moon')}</button>
          </div></div>
          <div id="viewport"><iframe tabindex="-1" title="Главная страница магазина"></iframe></div>
          <p id="viewport-error" hidden>Откройте панель через сервер, чтобы включить предпросмотр.</p>
          <button type="button" class="page-scroll" id="to-edit">К редактированию ${icon('arrow-up')}</button>
        </div>
      </div>`;
    frame=area.querySelector('iframe');
    $('#to-preview').onclick=()=>$('.page-preview').scrollIntoView({block:'start'});
    $('#to-edit').onclick=()=>$('#home').scrollIntoView({block:'start'});
    frame.onload=()=>{resize();paint(-1)};
    frame.src='../index.html?editor=1'+(owner?'':'&preview=1');
    observer=new ResizeObserver(resize);observer.observe($('#viewport'));
    render();
    setBusy(busy);
  }
  return {open,close,discard,unsafe:()=>unprotected||busy};
}
