'use strict';
// A page is an ordered list of typed blocks. Product photos and prices stay in the catalog.
const ShopHome=(()=>{
  const maxBlocks=12;
  function clean(blocks=[],draft=false){
    if(!Array.isArray(blocks)||blocks.length>maxBlocks)throw Error('На главной можно разместить до 12 блоков.');
    return blocks.map((raw,i)=>{
      const fail=msg=>{throw Error('Блок '+(i+1)+'. '+msg)};
      if(!['banner','picks','text'].includes(raw?.type))fail('Неизвестный тип блока.');
      const pair=(field,max,required=false)=>{
        const value=raw[field];
        if(!Array.isArray(value)||value.length!==2)fail('Нужны поля RU и UZ.');
        return value.map((s,l)=>{
          if(typeof s!=='string'||s.length>max)fail('Проверьте длину текста.');
          if(!draft&&required&&!s.trim())fail('Заполните '+({title:'заголовок',body:'текст',button:'кнопку'})[field]+' на '+(l?'UZ':'RU')+'.');
          return draft?s:s.trim();
        });
      };
      const b={type:raw.type,hidden:raw.hidden===true,title:pair('title',80,true)};
      const valid=id=>Number.isSafeInteger(id)&&id>0&&id<=999999;
      if(b.type==='picks'){
        const ids=raw.ids;
        if(!Array.isArray(ids)||ids.length>8||new Set(ids).size!==ids.length||!ids.every(valid))fail('Выберите до 8 разных товаров.');
        b.ids=[...ids];
      }else b.body=pair('body',b.type==='banner'?240:900,b.type==='text');
      if(b.type==='banner'){
        if(!valid(raw.product)&&raw.product!==0)fail('Проверьте товар для баннера.');
        b.product=raw.product;
        b.button=pair('button',38,true);
        b.photo=raw.photo??'';
        if(typeof b.photo!=='string'||b.photo.length>320000||b.photo&&!/^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/]{40,}={0,2}$/.test(b.photo))fail('Загрузите фотографию ещё раз.');
        if(!draft&&!b.product&&!b.photo)fail('Для перехода в каталог добавьте фотографию.');
      }
      return b;
    });
  }
  // An unavailable target hides the entire promotion, including its uploaded media.
  function visible(blocks,items){
    const live=new Set(items.filter(p=>!p.hidden).map(p=>p.id));
    return blocks.flatMap(b=>{
      if(b.hidden||b.product&&!live.has(b.product))return [];
      if(b.type!=='picks')return [b];
      const ids=b.ids.filter(id=>live.has(id));
      return ids.length?[{...b,ids}]:[];
    });
  }
  function render(){
    const area=document.getElementById('home-blocks');
    area.innerHTML=(SHOP.home||[]).map((b,i)=>{
      if(b.hidden)return '';
      const product=b.product?item(b.product):null;
      if(b.product&&!product)return '';
      const title='<h2>'+esc(local(b.title))+'</h2>';
      const text=b.body&&local(b.body)?'<p>'+esc(local(b.body))+'</p>':'';
      let content;
      if(b.type==='picks'){
        const picks=b.ids.map(item).filter(Boolean);
        if(!picks.length)return '';
        content=title+'<div class="products">'+picks.map(tile).join('')+'</div>';
      }else if(b.type==='banner'){
        const photo=b.photo||product?.image;
        const to=product?'data-act="details" data-id="'+product.id+'" href="#product/'+product.id+'"':'data-act="jump" href="#catalog"';
        content='<div>'+title+text+'<a class="btn" '+to+'>'+esc(local(b.button))+icon('arrow-right')+'</a></div>'+
          (photo?'<img alt="" src="'+esc(imageURL(photo))+'">':'');
      }else content=title+text;
      return '<section class="home-'+b.type+'" data-block="'+i+'">'+content+'</section>';
    }).join('');
  }
  return {clean,visible,render,maxBlocks};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ShopHome;
else window.ShopHome=ShopHome;
