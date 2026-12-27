'use strict';
function bulkEditor({$,esc,icon,options,getData,save,message,price}){
  const dialog=$('#batch'),all=$('#select-page');
  const boxes=()=>[...document.querySelectorAll('#rows [data-select]')];
  const selection=()=>boxes().filter(b=>b.checked).map(b=>+b.dataset.select);
  function refresh(){
    const total=boxes().length,n=selection().length;
    all.disabled=!total;all.checked=!!total&&n===total;all.indeterminate=n>0&&n<total;
    all.nextElementSibling.textContent=n?'Выбрано '+n:'Выбрать все';
    $('#selection-actions').hidden=!n;
    for(const input of boxes())input.closest('.select-row').classList.toggle('selected',input.checked);
  }
  all.onchange=()=>{for(const b of boxes())b.checked=all.checked;refresh()};
  $('#unselect').onclick=()=>{all.checked=false;all.onchange();all.focus()};
  $('#rows').onchange=refresh;
  $('#bulk-open').onclick=()=>{
    const chosen=new Set(selection()),data=getData();
    if(!chosen.size)return;
    dialog.innerHTML=`
      <form>
        <div class="bar"><h2 id="batch-title">Изменить товары · ${chosen.size}</h2><button class="square" type="button" aria-label="Закрыть">${icon('x')}</button></div>
        <div class="batch-options">
          <label>Цена<select name="pricing"><option value="">Не менять</option><option value="set">Установить, сум</option><option value="down">Снизить на %</option><option value="up">Повысить на %</option></select></label>
          <label>Значение<input type="number" step="1" min="1" disabled required inputmode="numeric" name="amount"></label>
          <label>Остаток<select name="inventory"><option value="">Не менять</option><option value="set">Установить, шт.</option><option value="clear">Без учёта</option></select></label>
          <label>Количество<input type="number" step="1" min="0" max="99999" disabled required inputmode="numeric" name="quantity"></label>
          <label>Категория<select name="group"><option value="">Не менять</option>${options(data.categories)}</select></label>
          <label>На витрине<select name="visibility"><option value="">Не менять</option><option value="show">Показать</option><option value="hide">Скрыть</option></select></label>
        </div>
        <h3>Проверка изменений</h3>
        <div id="batch-review"></div>
        <p id="batch-error" role="alert"></p>
        <div class="bar"><button class="outline" type="button">Отмена</button><button type="submit" class="primary" disabled>Применить</button></div>
      </form>`;
    const form=dialog.querySelector('form'),f=form.elements,submit=form.querySelector('[type=submit]');
    let saving=false;
    const close=()=>{if(!saving)dialog.close()};
    form.querySelector('.square').onclick=form.querySelector('.outline').onclick=close;
    dialog.oncancel=e=>{if(saving)e.preventDefault()};
    function review(){
      const pricing=f.pricing.value,inventory=f.inventory.value;
      f.amount.disabled=!pricing;
      f.amount.max=pricing==='down'?99:pricing==='up'?1000:999999999;
      f.quantity.disabled=inventory!=='set';
      const lines=[];
      const items=data.items.map(p=>{
        if(!chosen.has(p.id))return p;
        const result={...p},diff=[];
        if(pricing&&f.amount.validity.valid){
          const n=+f.amount.value;
          result.price=pricing==='set'?n:Math.round(p.price*(100+(pricing==='down'?-n:n))/100);
          if(p.price!==result.price)diff.push(price(p.price)+' → '+price(result.price)+' сум');
        }
        if(inventory==='clear')delete result.stock;
        if(inventory==='set'&&f.quantity.validity.valid)result.stock=+f.quantity.value;
        if(result.stock!==p.stock)diff.push('Остаток '+(p.stock??'без учёта')+' → '+(result.stock??'без учёта'));
        if(f.group.value&&p.category!==f.group.value){
          result.category=f.group.value;
          diff.push(data.categories[p.category][0]+' → '+data.categories[result.category][0]);
        }
        if(f.visibility.value){
          result.hidden=f.visibility.value==='hide';
          if(!!p.hidden!==result.hidden)diff.push(result.hidden?'Будет скрыт':'Появится на витрине');
        }
        if(diff.length)lines.push('<div><b>'+esc(p.title[0])+'</b><span>'+esc(diff.join(' · '))+'</span></div>');
        return result;
      });
      $('#batch-review').innerHTML=lines.join('')||'<p>Выберите, какие поля изменить. Остальные останутся прежними.</p>';
      let error='';
      if(items.every(p=>p.hidden))error='Оставьте хотя бы один товар на витрине.';
      else if(items.some(p=>p.price<1||p.price>999999999))error='Итоговая цена должна быть от 1 до 999 999 999 сум.';
      else if(pricing&&f.amount.value&&!f.amount.validity.valid)error='Введите целое число от 1 до '+f.amount.max+'.';
      else if(!f.quantity.disabled&&f.quantity.value&&!f.quantity.validity.valid)error='Укажите остаток от 0 до 99 999.';
      $('#batch-error').textContent=error;
      submit.disabled=saving||!!error||!lines.length||!f.amount.disabled&&!f.amount.validity.valid||!f.quantity.disabled&&!f.quantity.validity.valid;
      submit.textContent=lines.length?'Применить · '+lines.length:'Применить';
      return items;
    }
    form.oninput=review;
    form.onsubmit=async e=>{
      e.preventDefault();
      const items=review();
      if(submit.disabled||getData()!==data)return;
      submit.disabled=saving=true;
      try{
        await save({...data,items},'bulk');
        dialog.close();all.focus({preventScroll:true});message('Товары обновлены. Предыдущая версия доступна в истории.');
      }catch(err){$('#batch-error').textContent=err.message;submit.disabled=false}
      finally{saving=false}
    };
    review();dialog.showModal();f.pricing.focus();
  };
  return {refresh};
}
