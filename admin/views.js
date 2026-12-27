'use strict';
// A saved filter contains search criteria only. Results always reflect current inventory.
const ShopViews=(()=>{
  function clean(filters){
    const fail=()=>{throw Error('Проверьте параметры фильтра.')};
    if(!Array.isArray(filters)||filters.length>20)fail();
    const names=new Set();
    return filters.map(({title,q,tab,category,sort,min,max,stock})=>{
      if(typeof title!=='string'||!title.trim()||title.length>40||names.has(title.trim().toLowerCase()))fail();
      names.add(title.trim().toLowerCase());
      if(typeof q!=='string'||q.length>80||!['all','hidden','empty','live'].includes(tab)||
        typeof category!=='string'||category&&!/^(?:wear|beauty|flower|c[0-9]{1,14})$/.test(category)||
        !['base','new','price','stock'].includes(sort))fail();
      for(const n of [min,max,stock])if(n!==null&&(!Number.isInteger(n)||n<0||n>999999999))fail();
      if(stock>99999||max===0||max!=null&&max<min)fail();
      return {title:title.trim(),q,tab,category,sort,min,max,stock};
    });
  }
  function mount({$,esc,icon,owner,api,getTab,setTab,states,render,reset,price,ask}){
    const dialog=$('#views-dialog'),form=$('#views-form'),error=$('#view-error'),saved=$('#saved-views');
    const key=ShopInventory.key+':views',field=name=>form.elements.namedItem(name);
    let list=[],version,limits={},busy=false;
    const visible=f=>!f.category||[...$('#category').options].some(o=>o.value===f.category);
    function conditions(f){
      return [f.min!=null?'От '+price(f.min)+' сум':'',f.max!=null?'До '+price(f.max)+' сум':'',
        f.stock!=null?'Остаток до '+f.stock+' шт.':''].filter(Boolean).join(' · ');
    }
    function setLimits(f){
      limits={min:f.min,max:f.max,stock:f.stock};
      const text=conditions(limits);
      $('#view-label span').textContent=text;
      $('#view-label').hidden=!text;
    }
    function apply(f){
      setTab(f.tab);$('#q').value=f.q;$('#category').value=f.category;$('#sort').value=f.sort;
      setLimits(f);render();dialog.close();
    }
    function show(){
      saved.innerHTML=list.map((f,i)=>'<div><button type="button" data-load-view="'+i+'" '+(!visible(f)?'disabled':'')+'>'+esc(f.title)+(visible(f)?'':' · категория удалена')+'</button>'+
        '<button type="button" data-remove-view="'+i+'" aria-label="Удалить фильтр '+esc(f.title)+'">'+icon('trash-2')+'</button></div>').join('');
    }
    async function update(filters){
      busy=true;
      try{
        const valid=clean(filters);
        if(owner)version=(await api('views',{version,filters:valid})).version;
        else{
          if(localStorage.getItem(key)!==version)throw Error('Фильтры изменились. Откройте их ещё раз.');
          const raw=JSON.stringify(valid);
          localStorage.setItem(key,raw);version=raw;
        }
        list=valid;show();
      }finally{busy=false}
    }
    $('#views').onclick=async()=>{
      if(busy)return;
      error.textContent='';form.reset();
      form.querySelector('[type=submit]').textContent='Применить';
      for(const name of ['min','max','stock'])field(name).value=limits[name]??'';
      $('#view-context').textContent=[states[getTab()],$('#category').selectedOptions[0].textContent,$('#sort').selectedOptions[0].textContent,$('#q').value].filter(Boolean).join(' · ');
      saved.replaceChildren();dialog.showModal();busy=true;
      try{
        if(owner){
          const payload=await api('views');version=payload.version;list=clean(payload.filters);
        }else{version=localStorage.getItem(key);list=clean(JSON.parse(version||'[]'))}
        show();
      }catch{list=[];error.textContent='Не удалось загрузить сохранённые фильтры.'}
      finally{busy=false}
    };
    dialog.oncancel=e=>{if(busy)e.preventDefault()};
    form.querySelector('.square').onclick=()=>{if(!busy)dialog.close()};
    $('#view-label button').onclick=()=>{setLimits({});render()};
    $('#view-clear').onclick=()=>{if(!busy){reset();dialog.close()}};
    saved.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b||busy)return;
      if(b.dataset.loadView!=null){apply(list[+b.dataset.loadView]);return}
      const i=+b.dataset.removeView;
      if(!await ask('Удалить фильтр?',list[i].title+'. Сами товары останутся в каталоге.','Удалить'))return;
      try{await update(list.filter((_,index)=>index!==i))}
      catch(err){error.textContent=err.message}
    };
    form.oninput=()=>{
      error.textContent='';
      form.querySelector('[type=submit]').textContent=field('title').value.trim()?'Сохранить и применить':'Применить';
    };
    form.onsubmit=async e=>{
      e.preventDefault();if(busy)return;
      const number=k=>field(k).value===''?null:+field(k).value;
      const f={title:field('title').value.trim(),q:$('#q').value,category:$('#category').value,sort:$('#sort').value,tab:getTab(),
        min:number('min'),max:number('max'),stock:number('stock')};
      if(f.max!==null&&f.min>f.max){error.textContent='Минимальная цена выше максимальной.';return}
      try{
        if(f.title){
          if(list.length>=20)throw Error('Уже сохранено 20 фильтров. Сначала удалите один.');
          if(list.some(x=>x.title.toLowerCase()===f.title.toLowerCase()))throw Error('Такое имя уже есть. Укажите другое.');
          await update([...list,f]);
        }
        apply(f);
      }catch(err){error.textContent=err.message}
    };
    return {
      matches:p=>(limits.min==null||p.price>=limits.min)&&(limits.max==null||p.price<=limits.max)&&
        (limits.stock==null||p.stock!=null&&p.stock<=limits.stock),
      reset:()=>setLimits({}),active:()=>!$('#view-label').hidden,clear:()=>localStorage.removeItem(key)
    };
  }
  return {clean,mount};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ShopViews;
