'use strict';
(()=>{
  const $=s=>document.querySelector(s), edit=$('#edit'), form=$('#product'), field=k=>form.elements.namedItem(k);
  const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const icon=i=>'<svg aria-hidden="true" class="icon"><use href="#i-'+i+'"></use></svg>';
  const owner=location.hostname==='127.0.0.1'&&new URLSearchParams(location.search).has('owner');
  const url=v=>v.startsWith('data:')?v:'../images/'+v;
  const sku=p=>'M-'+String(p.id).padStart(4,'0');
  const price=v=>v.toLocaleString('ru-RU');
  const state=p=>p.hidden?'hidden':p.stock===0?'empty':'live';
  const states={all:'Все',live:'В наличии',empty:'Закончились',hidden:'Скрытые'};
  const norm=s=>s.toLowerCase().replace(/ё/g,'е').replace(/['’‘ʻʼ`]/g,'').trim();
  const options=obj=>Object.entries(obj).map(([v,n])=>'<option value="'+esc(v)+'">'+esc(n[0])+'</option>').join('');
  let data,version,tab='all',current,photos=[],flashTimer,dirty=false,reading=false,busy=false;
  function message(text){
    clearTimeout(flashTimer);$('#flash').textContent=text;$('#flash').hidden=false;
    flashTimer=setTimeout(()=>$('#flash').hidden=true,3600);
  }
  function report(e){$('#issue').textContent=e.message;message(e.message)}
  async function ask(question,context,yes){
    const dialog=$('#ask');
    if(dialog.open)return false;
    $('#question').textContent=question;$('#context').textContent=context;$('#yes').textContent=yes;
    dialog.returnValue='no';dialog.showModal();
    return new Promise(resolve=>dialog.addEventListener('close',()=>resolve(dialog.returnValue==='yes'),{once:true}));
  }
  async function api(command,body){
    const res=await fetch('/api/'+command,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body||{})});
    const result=await res.json();
    if(!res.ok)throw Error(result.error||'Не удалось выполнить действие.');
    return result;
  }
  const context={$,esc,icon,options,owner,api,getData:()=>data,getVersion:()=>version,save,message,report,ask,price,compress,url};
  const narrow=matchMedia('(max-width:540px)');
  const searchLabel=()=>{$('#q').placeholder=narrow.matches?'Найти товар':'Название или артикул'};
  searchLabel();narrow.addEventListener('change',searchLabel);
  const versions=versionLog(context),bulk=bulkEditor(context),builder=homeBuilder(context);
  const views=ShopViews.mount({...context,states,getTab:()=>tab,setTab:value=>{tab=value},render,reset});
  async function save(next,action='product'){
    if(busy)throw Error('Дождитесь сохранения.');
    const clean=ShopInventory.clean(next,SHOP);
    busy=true;
    try{
      if(owner){
        const payload=await api('save',{version,data:clean,action});
        version=payload.version;versions.set(payload.history);
      }else{
        if(localStorage.getItem(ShopInventory.key)!==version)throw Error('Каталог изменили в другой вкладке. Обновите страницу, чтобы увидеть изменения.');
        const raw=JSON.stringify(clean);
        localStorage.setItem(ShopInventory.key,raw);version=raw;
        $('#issue').textContent='';
        await versions.record(data,action);
      }
      data=clean;if(owner)$('#issue').textContent='';render();
    }finally{busy=false}
  }
  function render(){
    $('#name').textContent=data.brand;
    $('.admin-brand img').src=data.appearance?.logo&&data.appearance.layout!=='text'?data.appearance.logo:'../flower.svg';
    $('.admin-brand img').style.objectFit='contain';
    document.title=data.brand+' · Управление магазином';
    $('#number').textContent=data.items.length;
    const filter=$('#category').value;
    $('#category').innerHTML='<option value="">Все категории</option>'+options(data.categories);
    if(data.categories[filter])$('#category').value=filter;
    field('category').innerHTML=options(data.categories);
    $('#tabs').innerHTML=Object.entries(states).map(([key,title])=>{
      const n=key==='all'?data.items.length:data.items.filter(p=>state(p)===key).length;
      return '<button data-tab="'+key+'" aria-pressed="'+(tab===key)+'">'+title+' <span>'+n+'</span></button>';
    }).join('');
    listing();
  }
  function listing(){
    const q=norm($('#q').value), cat=$('#category').value, order=$('#sort').value;
    const items=data.items.filter(p=>views.matches(p)&&(tab==='all'||state(p)===tab)&&(!cat||p.category===cat)&&norm([...p.title,sku(p)].join(' ')).includes(q));
    if(order==='new')items.sort((a,b)=>b.id-a.id);
    if(order==='price')items.sort((a,b)=>a.price-b.price);
    if(order==='stock')items.sort((a,b)=>(a.stock??Infinity)-(b.stock??Infinity));
    $('#rows').innerHTML=items.map(p=>{
      const s=state(p);
      const status=p.hidden?'Скрыт':p.stock===0?'Нет в наличии':'На витрине';
      return '<div class="select-row"><label><input type="checkbox" data-select="'+p.id+'" aria-label="Выбрать · '+esc(p.title[0])+'"></label>'+
        '<button class="row entry" data-edit="'+p.id+'" aria-label="Изменить · '+esc(p.title[0])+'">'+
        '<span class="item"><img loading="lazy" src="'+esc(url(p.image))+'" alt=""><span><b>'+esc(p.title[0])+'</b><small>'+sku(p)+'</small></span></span>'+
        '<span class="category">'+esc(data.categories[p.category][0])+'</span>'+
        '<span class="price">'+price(p.price)+'</span><span class="stock">'+(p.stock??'Без учёта')+'</span>'+
        '<span class="state '+s+'">'+status+'</span>'+icon('chevron-right')+'</button></div>';
    }).join('')||'<p class="none">По этим условиям товаров нет.</p>';
    $('#result-count').textContent='Показано '+items.length+' из '+data.items.length;
    $('#clear').hidden=!(q||cat||tab!=='all'||order!=='base'||views.active());
    bulk.refresh();
  }
  function reset(){
    views.reset();tab='all';$('#q').value='';$('#category').value='';$('#sort').value='base';render();
  }
  function route(){
    $('#flash').hidden=true;
    const key=location.hash.slice(1);
    const id=['design','home','versions','backup'].includes(key)?key:'products';
    for(const a of document.querySelectorAll('nav a')){
      if(a.hash==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    }
    $('#goods').hidden=id!=='products';
    for(const section of ['home','design','versions','backup'])$('#'+section).hidden=id!==section;
    if(id==='home')builder.open();else builder.close();
    if(id==='versions')versions.show();
    if(id==='design'){
      ShopAppearance.mount($('#appearance'),{brand:data.brand,appearance:{...data.appearance},items:data.items.filter(p=>!p.hidden)},async v=>{
        await save({...data,...v},'design');
        message('Оформление сохранено');
      });
    }
  }
  function showPhotos(){
    $('#photos').innerHTML=photos.map((src,i)=>'<div class="pic"><button type="button" class="cover" data-first="'+i+'" aria-label="'+(i?'Сделать обложкой':'Обложка')+'"><img src="'+esc(url(src))+'" alt=""></button>'+
      '<button type="button" class="discard" data-discard="'+i+'" aria-label="Убрать фото">'+icon('x')+'</button></div>').join('')+
      (photos.length>=4?'':'<button type="button" class="upload">'+icon('plus')+'Фото</button>');
  }
  function open(p,duplicate=false){
    current=p&&!duplicate?p:null;
    photos=p?[p.image,...(p.gallery||[])]:[];
    $('#edit-title').textContent=current?'Товар '+sku(p):'Новый товар';
    form.reset();
    field('ru').value=p?.title[0]||'';field('uz').value=p?.title[1]||'';
    field('desc').value=p?.text[0]||'';field('descUz').value=p?.text[1]||'';
    field('category').value=p?.category||$('#category').value||Object.keys(data.categories)[0];
    field('tone').value=p?.tone||'';field('sizes').value=p?.sizes?.join(', ')||'';
    field('price').value=p?.price??'';field('stock').value=p?.stock??'';
    field('hidden').checked=duplicate||!!p?.hidden;
    $('#hero-hint').hidden=!SHOP.look.includes(current?.id);
    $('.other').hidden=!current;$('#edit-error').textContent='';
    dirty=duplicate;showPhotos();if(!edit.open)edit.showModal();
    $('.fields').scrollTop=0;$('#close').focus({preventScroll:true});
  }
  function readForm(){
    const str=k=>field(k).value.trim();
    if(!photos.length)throw Error('Добавьте хотя бы одну фотографию.');
    if(['ru','uz','desc','descUz'].some(k=>!str(k)))throw Error('Заполните названия и описания на обоих языках.');
    const p={id:current?.id||data.next,title:[str('ru'),str('uz')],text:[str('desc'),str('descUz')],
      category:str('category'),tone:str('tone'),price:+str('price'),stock:str('stock')===''?null:+str('stock'),
      sizes:str('sizes').split(',').map(s=>s.trim()).filter(Boolean),image:photos[0],gallery:photos.slice(1),hidden:field('hidden').checked};
    return p;
  }
  async function close(){
    if(reading||busy)return;
    if(dirty&&!await ask('Закрыть без сохранения?','Изменения этой карточки будут потеряны.','Закрыть карточку'))return;
    dirty=false;edit.close();
  }
  async function compress(file){
    // Some file pickers leave WebP's MIME type empty. Validate the bytes before decoding.
    const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const signature=String.fromCharCode(...bytes);
    const type=signature.startsWith('RIFF')&&signature.slice(8)==='WEBP'?'image/webp':
      signature.startsWith('\x89PNG\r\n\x1a\n')?'image/png':signature.startsWith('\xff\xd8\xff')?'image/jpeg':'';
    if(!type||file.size>12*1024*1024)throw Error('Загрузите JPEG, PNG или WebP до 12 МБ.');
    const pic=await createImageBitmap(file.slice(0,file.size,type)).catch(()=>{throw Error('Не удалось прочитать изображение. Выберите другой файл.')});
    try{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      for(const size of [1180,920,720,540]){
        const ratio=Math.min(1,size/Math.max(pic.width,pic.height));
        canvas.width=Math.max(1,Math.round(pic.width*ratio));canvas.height=Math.max(1,Math.round(pic.height*ratio));
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height);
        let value=canvas.toDataURL('image/webp',.84);
        if(!value.startsWith('data:image/webp'))value=canvas.toDataURL('image/jpeg',.84);
        if(value.length<320000)return value;
      }
      throw Error('Уменьшите разрешение фотографии.');
    }finally{pic.close?.()}
  }
  $('#photo').onchange=async e=>{
    const files=[...e.target.files];e.target.value='';
    if(!files.length)return;
    reading=true;$('#save').disabled=true;$('#edit-error').textContent='Подготовка фото…';
    try{
      if(photos.length+files.length>4)throw Error('Выберите до четырёх фотографий для товара.');
      const prepared=[];for(const f of files)prepared.push(await compress(f));
      photos.push(...prepared);dirty=true;showPhotos();$('#edit-error').textContent='';
    }catch(err){$('#edit-error').textContent=err.message}
    finally{reading=false;$('#save').disabled=false}
  };
  $('#photos').onclick=e=>{
    const b=e.target.closest('button');
    if(!b||reading)return;
    if(b.matches('.upload')){$('#photo').click();return}
    if(b.hasAttribute('data-first'))photos.unshift(...photos.splice(+b.dataset.first,1));
    else photos.splice(+b.dataset.discard,1);
    dirty=true;showPhotos();
  };
  form.addEventListener('input',()=>{dirty=true;$('#edit-error').textContent=''});
  form.onsubmit=async e=>{
    e.preventDefault();if(reading||busy)return;
    try{
      const p=readForm();
      const items=current?data.items.map(x=>x.id===p.id?p:x):[p,...data.items];
      await save({...data,items});dirty=false;edit.close();
      if(!current)reset();
      message('Товар сохранён');
    }catch(error){$('#edit-error').textContent=error.message}
  };
  $('#remove').onclick=async()=>{
    if(!current||reading||busy||!await ask('Удалить товар?',current.title[0]+' будет удалён из каталога. Его можно скрыть, если планируете вернуть в продажу.','Удалить'))return;
    try{await save({...data,items:data.items.filter(p=>p.id!==current.id)},'delete');dirty=false;edit.close();message('Товар удалён')}
    catch(e){$('#edit-error').textContent=e.message}
  };
  $('#duplicate').onclick=()=>{
    if(reading||busy||!form.reportValidity())return;
    try{open(readForm(),true)}catch(e){$('#edit-error').textContent=e.message}
  };
  $('#cancel').onclick=$('#close').onclick=close;
  edit.oncancel=e=>{e.preventDefault();close()};
  edit.addEventListener('close',()=>{
    if(edit.open)return;
    const returnTo=$('[data-edit="'+current?.id+'"]')||$('#create');
    returnTo.focus({preventScroll:true});
  });
  window.addEventListener('beforeunload',e=>{if(dirty||busy||builder.unsafe()){e.preventDefault();e.returnValue=''}});
  $('#create').onclick=()=>open();
  $('#rows').onclick=e=>{
    const b=e.target.closest('[data-edit]');
    if(b)open(data.items.find(p=>p.id===Number(b.dataset.edit)));
  };
  $('#tabs').onclick=e=>{
    const b=e.target.closest('[data-tab]');
    if(b){tab=b.dataset.tab;render();$('[data-tab="'+tab+'"]').focus({preventScroll:true})}
  };
  $('#q').oninput=$('#category').onchange=$('#sort').onchange=listing;$('#clear').onclick=reset;
  const groups=$('#group-dialog'), list=$('#group-list');
  function groupRow(key,pair){
    const used=data.items.filter(p=>p.category===key).length;
    const row=document.createElement('div');
    row.dataset.group=key;
    row.innerHTML=pair.map((v,i)=>'<label>'+(i?'UZ':'RU')+'<input required maxlength="35" value="'+esc(v)+'"></label>').join('')+
      (used?'<span title="Товаров в категории">'+used+'</span>':'<button type="button" aria-label="Удалить категорию">'+icon('trash-2')+'</button>');
    row.querySelector('button')?.addEventListener('click',()=>{row.remove();dirty=true});
    list.append(row);
    return row;
  }
  $('#groups').onclick=()=>{
    dirty=false;list.replaceChildren();$('#group-error').textContent='';
    for(const [key,pair] of Object.entries(data.categories))groupRow(key,pair);
    groups.showModal();$('#group-close').focus();
  };
  groups.oninput=()=>{dirty=true};
  $('#more').onclick=()=>{
    if(list.children.length>=30){$('#group-error').textContent='Для витрины доступно до 30 категорий.';return}
    dirty=true;groupRow('c'+Date.now(),['','']).querySelector('input').focus();
  };
  $('#group-close').onclick=$('#group-cancel').onclick=async()=>{
    if(!dirty||await ask('Закрыть без сохранения?','Названия категорий останутся без изменений.','Закрыть')){dirty=false;groups.close()}
  };
  groups.oncancel=e=>{e.preventDefault();$('#group-close').click()};
  $('#group-form').onsubmit=async e=>{
    e.preventDefault();
    const categories=Object.fromEntries([...list.children].map(r=>[r.dataset.group,[...r.querySelectorAll('input')].map(el=>el.value)]));
    try{await save({...data,categories},'groups');dirty=false;groups.close();message('Категории сохранены')}
    catch(error){$('#group-error').textContent=error.message}
  };
  $('#export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='catalog-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
  $('#import').onclick=()=>$('#json').click();
  $('#json').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>8000000)throw Error('Выберите копию каталога до 8 МБ.');
      const imported=ShopInventory.clean(JSON.parse(await file.text()),SHOP);
      if(!await ask('Заменить текущие данные?',imported.brand+' · товаров в копии '+imported.items.length+'. Товары, главная и оформление будут заменены.','Восстановить'))return;
      await save(imported,'import');reset();message('Копия восстановлена');
    }catch(err){report(err instanceof SyntaxError?Error('Выберите файл JSON из этого раздела.'):err)}
  };
  $('#reset').onclick=async()=>{
    if(owner||busy||!await ask('Сбросить изменения?','Удалить копию, историю, фильтры и черновик главной в этом браузере и вернуть исходный магазин?','Сбросить'))return;
    if(localStorage.getItem(ShopInventory.key)!==version){report(Error('Изменения в другой вкладке. Обновите страницу.'));return}
    try{await versions.clear()}catch{report(Error('Не удалось очистить историю. Проверьте доступ к хранилищу.'));return}
    builder.discard();views.clear();
    localStorage.removeItem(ShopInventory.key);version=null;data=ShopInventory.clean(SHOP,SHOP);
    reset();$('#issue').textContent='';message('Восстановлена исходная версия');
  };
  $('#publish').onclick=async()=>{
    if(!owner||busy||!await ask('Обновить общую витрину?',data.brand+' · товаров на витрине '+data.items.filter(p=>!p.hidden).length+'. Будут опубликованы сохранённые блоки главной, оформление и видимые товары. Черновики не попадут на сайт.','Опубликовать'))return;
    busy=true;$('#publish').disabled=true;$('#publish').textContent='Публикуем…';
    try{
      const result=await api('publish',{version});
      $('#issue').textContent='';message(result.message);
    }catch(e){report(e)}
    finally{busy=false;$('#publish').disabled=false;$('#publish').textContent='Опубликовать'}
  };
  async function start(){
    if(owner){
      const token=new URLSearchParams(location.hash.slice(1)).get('access');
      if(token)history.replaceState(null,'',location.pathname+location.search);
      const payload=await api('read',{token});
      data=payload.data;version=payload.version;versions.set(payload.history);
      $('#mode').textContent='Панель владельца. Изменения хранятся на компьютере до публикации.';
      $('#publish').hidden=!payload.canPublish;
      $('#reset-block').hidden=true;$('#visit').href='../';
    }else{
      version=localStorage.getItem(ShopInventory.key);data=ShopInventory.read(SHOP);
      $('#mode').textContent='Демоверсия. Изменения видны только в этом браузере. Откройте витрину, чтобы их проверить.';
    }
    field('tone').insertAdjacentHTML('beforeend',options(SHOP.tones));
    render();route();addEventListener('hashchange',route);
  }
  start().catch(e=>{$('#mode').textContent=owner?'Откройте панель через файл запуска на компьютере.':'Панель недоступна. Проверьте доступ к хранилищу браузера.';report(e)});
})();
