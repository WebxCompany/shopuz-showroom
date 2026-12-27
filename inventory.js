'use strict';
// A single catalog format for the store, the sandbox and the local owner service.
const ShopInventory=(()=>{
  const key='shopuz:showroom:v3', maxSize=3_800_000;
  const file=/^(?:[1-9]|1[0-2]|roses-look)\.webp$/;
  function check(condition,message){
    if(!condition)throw Error(message);
  }
  function clean(raw,base){
    const ids=new Set();
    function words(value,length){
      check(typeof value==='string'&&value.trim()&&value.trim().length<=length,'Проверьте длину полей товара.');
      return value.trim();
    }
    function photo(url){
      check(typeof url==='string'&&(
        file.test(url)||
        url.length<500000&&/^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]{40,}={0,2}$/.test(url)
      ),'Выберите фотографию товара.');
      return url;
    }
    check(Array.isArray(raw.items)&&raw.items.length<=500,'В каталоге может быть до 500 товаров.');
    const categories={};
    for(const [key,names] of Object.entries(raw.categories||base.categories)){
      check(/^(?:wear|beauty|flower|c[0-9]{1,14})$/.test(key),'Проверьте код категории.');
      const pair=[words(names[0],35),words(names[1],35)];
      check(!Object.values(categories).some(prev=>pair.some((v,i)=>v.toLowerCase()===prev[i].toLowerCase())),'Такое название категории уже есть.');
      categories[key]=pair;
    }
    check(Object.keys(categories).length<=30,'Для витрины доступно до 30 категорий.');
    const items=raw.items.map(p=>{
      check(Number.isSafeInteger(p.id)&&p.id>0&&p.id<=999999&&!ids.has(p.id),'Повторяется артикул.');
      ids.add(p.id);
      check(typeof p.category==='string'&&Object.hasOwn(categories,p.category)&&(!p.tone||typeof p.tone==='string'&&Object.hasOwn(base.tones,p.tone)),'Проверьте категорию и цвет.');
      check(Number.isInteger(p.price)&&p.price>=1&&p.price<=999999999,'Укажите цену в сумах.');
      check(p.stock==null||Number.isInteger(p.stock)&&p.stock>=0&&p.stock<=99999,'Проверьте остаток.');
      const entry={id:p.id,category:p.category,price:p.price,image:photo(p.image),
        title:[words(p.title[0],70),words(p.title[1],70)],text:[words(p.text[0],800),words(p.text[1],800)]};
      if(p.tone)entry.tone=p.tone;
      if(p.hidden)entry.hidden=true;
      if(p.stock!=null)entry.stock=p.stock;
      if(p.sizes?.length){
        const sizes=p.sizes.map(s=>words(s,12));
        check(sizes.length<=20&&sizes.length===new Set(sizes).size,'Укажите до 20 разных размеров.');
        entry.sizes=sizes;
      }
      if(p.gallery?.length){
        check(p.gallery.length<=3,'Для одного товара можно добавить до 4 фотографий.');
        entry.gallery=p.gallery.map(photo);
      }
      return entry;
    });
    check(items.some(p=>!p.hidden),'Оставьте хотя бы один товар на витрине.');
    const next=Math.max(...ids)+1;
    const design=typeof window!=='undefined'?window.ShopAppearance:require('./appearance.js');
    const page=typeof window!=='undefined'?window.ShopHome:require('./home.js');
    const result={...design.clean(raw,base),home:page.clean(raw.home),categories,next:Number.isSafeInteger(raw.next)?Math.max(next,raw.next):next,items};
    check(JSON.stringify(result).length<maxSize,'Не хватает места для фото. Уберите часть снимков или уменьшите их размер.');
    return result;
  }
  function read(base){
    const saved=localStorage.getItem(key);
    return clean(saved?JSON.parse(saved):base,base);
  }
  return {key,clean,read};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ShopInventory;
else if(new URLSearchParams(location.search).has('preview')&&document.querySelector('#product-page')){
  try{
    const previewData=ShopInventory.read(SHOP);
    Object.assign(SHOP,previewData,{items:previewData.items.filter(p=>!p.hidden)});
    SHOP.telegram='';
    document.body.classList.add('preview-mode');
  }catch{document.body.classList.add('preview-error')}
}
