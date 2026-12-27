'use strict';
function versionLog({$,esc,owner,api,getData,getVersion,save,ask,message,report}){
  const actions={product:'Правка товара',delete:'Удаление товара',groups:'Категории',design:'Оформление',
    home:'Главная страница',bulk:'Массовая правка',import:'Импорт копии',restore:'Восстановление версии'};
  const date=t=>new Date(t).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'});
  let rows=[],request=0;
  // Demo snapshots live outside the storefront localStorage quota.
  async function demo(mode,run){
    const db=await new Promise((ok,fail)=>{
      const req=indexedDB.open(ShopInventory.key+':history',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('snapshots',{keyPath:'id',autoIncrement:true});
      req.onsuccess=()=>ok(req.result);
      req.onerror=()=>fail(req.error);
    });
    try{
      return await new Promise((ok,fail)=>{
        const tx=db.transaction('snapshots',mode);
        let value;
        tx.oncomplete=()=>ok(value);
        tx.onabort=()=>fail(tx.error);
        run(tx.objectStore('snapshots'),v=>value=v);
      });
    }finally{db.close()}
  }
  async function record(data,action){
    try{
      await demo('readwrite',store=>{
        store.add({data,action,time:Date.now()});
        store.getAllKeys().onsuccess=e=>{
          for(const id of e.target.result.slice(0,-12))store.delete(id);
        };
      });
    }catch{
      $('#issue').textContent='Изменения сохранены. Для истории версий разрешите хранение данных в браузере.';
    }
  }
  function changes(from,to){
    const lines=[];
    function diff(name,a,b){
      if(JSON.stringify(a)===JSON.stringify(b))return;
      lines.push({name,before:a,after:b});
    }
    diff('Название магазина',from.brand,to.brand);
    const labels={accent:'Цвет',radius:'Скругление',palette:'Палитра',font:'Шрифт',layout:'Логотип и название',cover:'Летняя обложка'};
    const values={true:'Включена',false:'Выключена',warm:'Тёплая',neutral:'Нейтральная',cool:'Холодная',sans:'Jost',system:'Системный',serif:'EB Garamond',text:'Название',logo:'Логотип',both:'Вместе'};
    for(const [key,label] of Object.entries(labels)){
      const style=d=>values[d.appearance[key]]??d.appearance[key];
      diff(label,style(from),style(to));
    }
    const media=(name,a,b)=>{
      if(JSON.stringify(a)!==JSON.stringify(b))diff(name,a?'Текущее изображение':'Нет',b?'Изображение из копии':'Нет');
    };
    media('Логотип',from.appearance.logo,to.appearance.logo);
    for(const key of new Set([...Object.keys(from.categories),...Object.keys(to.categories)])){
      diff('Категория',from.categories[key]?.join(' / '),to.categories[key]?.join(' / '));
    }
    const types={banner:'Баннер',picks:'Подборка',text:'Текст'};
    for(let i=0;i<Math.max(from.home.length,to.home.length);i++){
      const a=from.home[i],b=to.home[i],title='Блок '+(i+1);
      const describe=v=>v&&[types[v.type],v.hidden?'Скрыт':'Виден',...v.title,...(v.body||[]),...(v.button||[]),
        ...(v.ids||[]).map(id=>'M-'+id),v.product?'M-'+v.product:v.type==='banner'?'Каталог':''].filter(Boolean).join(' · ');
      diff(title,describe(a),describe(b));
      media(title+' · фото',a?.photo,b?.photo);
    }
    const before=new Map(from.items.map(p=>[p.id,p])),after=new Map(to.items.map(p=>[p.id,p]));
    for(const id of new Set([...before.keys(),...after.keys()])){
      const a=before.get(id),b=after.get(id),label='M-'+String(id).padStart(4,'0')+' · '+(a||b).title[0];
      if(!a||!b){diff(label,a?.title[0],b?.title[0]);continue}
      const describe=(p,d)=>[p.title.join(' / '),p.text.join(' / '),d.categories[p.category].join(' / '),p.tone||'',(p.sizes||[]).join(', ')];
      const left=describe(a,from),right=describe(b,to);
      ['Название','Описание','Категория','Цвет','Размеры'].forEach((key,i)=>diff(label+' · '+key,left[i],right[i]));
      const amount=p=>p.price.toLocaleString('ru-RU')+' сум';
      diff(label+' · цена',amount(a),amount(b));
      diff(label+' · остаток',a.stock??'Без учёта',b.stock??'Без учёта');
      diff(label+' · показ',a.hidden?'Скрыт':'На витрине',b.hidden?'Скрыт':'На витрине');
      media(label+' · фото',[a.image,...(a.gallery||[])],[b.image,...(b.gallery||[])]);
    }
    if(!lines.length&&from.items.some((p,i)=>to.items[i]?.id!==p.id))diff('Порядок товаров','Текущий','Из выбранной версии');
    return lines;
  }
  async function compare(index){
    const id=++request,row=rows[index],box=$('#comparison');
    box.hidden=false;box.textContent='Сравниваем версии…';
    for(const [i,el] of [...$('#timeline').children].entries())el.setAttribute('aria-pressed',String(i===index));
    try{
      const payload=owner?await api('revision',{version:getVersion(),id:row.id}):
        await demo('readonly',(s,set)=>{s.get(row.id).onsuccess=e=>set(e.target.result)});
      if(id!==request)return;
      const snapshot=ShopInventory.clean(payload.data,SHOP),now=getData();
      const lines=changes(now,snapshot);
      box.innerHTML='<div class="version-head"><h2>Что изменится</h2><p>'+esc(date(row.time))+' · '+esc(snapshot.brand)+' · товаров '+snapshot.items.length+'</p></div>'+
        (lines.length?'<div class="version-diff"><div class="diff-label"><span>Сейчас</span><span>После возврата</span></div>'+
          lines.map(d=>'<div><b>'+esc(d.name)+'</b><span>'+esc(d.before??'Нет')+'</span><span>'+esc(d.after??'Нет')+'</span></div>').join('')+
          '</div><div class="version-foot"><button class="primary" id="restore-version">Восстановить версию</button></div>':
          '<p class="none">Содержимое совпадает с текущей версией.</p>');
      if(lines.length)$('#restore-version').onclick=async()=>{
        if(!await ask('Вернуть версию от '+date(row.time)+'?','Товары, главная и оформление вернутся к выбранному состоянию. Текущая версия останется в истории.','Восстановить'))return;
        if(getData()!==now||request!==id)return;
        try{
          await save({...snapshot,next:Math.max(now.next,snapshot.next)},'restore');
          message('Версия восстановлена');await show();
        }catch(e){report(e)}
      };
    }catch{if(id===request)box.textContent='Не удалось прочитать версию. Обновите страницу.'}
  }
  async function show(){
    const list=$('#timeline'),id=++request;
    $('#comparison').hidden=true;
    list.textContent='Загружаем историю…';
    if(!owner){
      try{
        const result=await demo('readonly',(s,set)=>{
          const entries=[];
          s.openCursor(null,'prev').onsuccess=e=>{
            const cursor=e.target.result;
            if(!cursor){set(entries);return}
            const {id,time,action}=cursor.value;
            entries.push({id,time,action});cursor.continue();
          };
        });
        if(request!==id)return;
        rows=result;
      }catch{list.textContent='История недоступна. Проверьте разрешения браузера.';return}
    }
    list.innerHTML=rows.map((r,i)=>'<button data-version="'+i+'"><span>'+esc(date(r.time))+'</span><b>'+esc(actions[r.action]||'Изменение магазина')+'</b></button>').join('')||
      '<p class="none">После первого сохранения здесь появится предыдущая версия.</p>';
    list.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      compare(+b.dataset.version);
      if(innerWidth<761)$('#comparison').scrollIntoView({block:'start'});
    };
    if(rows.length)await compare(0);
  }
  return {record,show,set:history=>{rows=history||[]},clear:()=>demo('readwrite',s=>s.clear())};
}
