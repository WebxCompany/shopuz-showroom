'use strict';
/* Shared by the storefront, admin preview and the owner service. */
const ShopAppearance = (() => {
  const fonts = {
    sans: '"Jost",system-ui,sans-serif',
    serif: '"EB Garamond",Georgia,serif',
    system: 'system-ui,sans-serif'
  };
  const palettes = {
    neutral: ['#ffffff','#f3f4f4','#1d2224','#61676a','#dedfe1','#171a1c','#24574d'],
    warm:    ['#fcf8f2','#f1e9df','#312620','#736158','#e1d8ce','#211b18','#8b4137'],
    cool:    ['#f3f6fa','#e7edf4','#192939','#536478','#d6dfe8','#121a24','#285897']
  };
  const hex = /^#[\da-f]{6}$/i;
  const maxLogo = 240000;
  function clean(raw = {}, base = {}) {
    const name = raw.brand ?? base.brand ?? 'Market';
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 40 || /[\u0000-\u001f]/.test(name)) {
      throw Error('Введите название от 1 до 40 символов.');
    }
    const a = raw.appearance ?? base.appearance ?? {};
    const palette = typeof a.palette === 'string' && Object.hasOwn(palettes, a.palette) ? a.palette : 'neutral';
    const logo = a.logo ?? '';
    if (typeof logo !== 'string' || logo.length > maxLogo ||
        (logo && !/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/]{40,}={0,2}$/.test(logo))) {
      throw Error('Загрузите логотип заново.');
    }
    return {
      brand: name.trim(),
      appearance: {
        palette,
        accent: typeof a.accent === 'string' && hex.test(a.accent) ? a.accent.toLowerCase() : palettes[palette][6],
        font: typeof a.font === 'string' && Object.hasOwn(fonts, a.font) ? a.font : 'sans',
        radius: [0,8,18].includes(a.radius) ? a.radius : 8,
        cover: a.cover !== false,
        logo,
        layout: a.layout === 'text' || (logo && a.layout === 'logo') ? a.layout : 'both'
      }
    };
  }

  // The chosen button colour stays exact. Adjust only its label and small text on the page.
  const rgb = color => color.slice(1).match(/../g).map(c => parseInt(c,16));
  function luminance(color) {
    return rgb(color).reduce((sum,n,i) => {
      const c = n/255;
      return sum + [0.2126,0.7152,0.0722][i]*(c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
    },0);
  }
  function readable(color, background) {
    const bg = luminance(background);
    const channels = rgb(color);
    for(let i=0; i<=20; i++){
      const adjusted = '#' + channels.map(c => Math.round(c + ((bg>.18 ? 0 : 255)-c)*i/20).toString(16).padStart(2,'0')).join('');
      const ratio = (luminance(adjusted)+.05)/(bg+.05);
      if (ratio>=4.5 || ratio<=1/4.5) return adjusted;
    }
  }
  function style(target, a, dark) {
    const [day,soft,ink,muted,line,night] = palettes[a.palette];
    const bg = dark ? night : day;
    const label = luminance(a.accent) > .179 ? '#000000' : '#ffffff';
    const vars = {
      bg, paper: dark ? 'color-mix(in srgb,'+night+' 94%,white)' : '#fff',
      soft: dark ? 'color-mix(in srgb,'+night+' 89%,white)' : soft,
      ink: dark ? '#fbfbfb' : ink, muted: dark ? '#bec2c5' : muted, line: dark ? '#474a4d' : line,
      action:a.accent, label, accent:readable(a.accent,bg), 'p-accent':readable(a.accent,'#f8f8f8'),
      'brand-footer':night, 'font-display':fonts[a.font], 'font-text':a.font==='system' ? fonts.system : fonts.sans,
      'display-weight':a.font==='serif' ? 400 : 550, r:a.radius+'px'
    };
    for(const [key,value] of Object.entries(vars)) target.style.setProperty('--'+key,value);
    target.dataset.typeface = a.font;
    target.dataset.cover = a.cover ? 'on' : 'off';
    return bg;
  }

  const bag = '<svg aria-hidden="true" viewBox="0 0 32 32" fill="currentColor"><path fill-rule="evenodd" d="M10 10V8a6 6 0 0 1 12 0v2h5l2 18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2L5 10zm3 0h6V8a3 3 0 0 0-6 0zm-4 5a7 7 0 0 0 14 0h-3a4 4 0 0 1-8 0z"/></svg>';
  function wordmark(node,{brand,appearance:a}) {
    const label = document.createElement('span');
    label.textContent = brand;
    node.setAttribute('aria-label',brand);
    node.title = brand;
    node.dataset.layout = a.layout;
    node.dataset.long = brand.length > 10 ? 'yes' : 'no';
    node.replaceChildren(label);
    if(a.layout==='text') return;
    if(!a.logo) { node.insertAdjacentHTML('afterbegin',bag); return; }
    const img = new Image();
    img.alt = '';
    img.onerror = () => { img.remove(); label.hidden=false; };
    img.src = a.logo;
    label.hidden = a.layout==='logo';
    node.prepend(img);
  }
  function apply(shop) {
    const root = document.documentElement;
    const settings = clean(shop);
    const {brand,appearance:a} = settings;
    const bg = style(root,a,root.dataset.theme==='dark');
    document.querySelectorAll('.head .brand,.foot .brand').forEach(node => wordmark(node,settings));
    const favicon = document.querySelector('link[rel="icon"]');
    if(favicon){
      const builtIn = 'data:image/svg+xml,' + encodeURIComponent(bag.replace('aria-hidden="true"','xmlns="http://www.w3.org/2000/svg"').replace('currentColor',readable(a.accent,'#ffffff')));
      const icon = a.logo && a.layout!=='text' ? a.logo : builtIn;
      if(favicon.getAttribute('href')!==icon) favicon.href=icon;
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if(meta) meta.content=bg;
    for(const [key,value] of [['site_name',brand],['title',document.title]]){
      const tag = document.querySelector('meta[property="og:'+key+'"]') || document.createElement('meta');
      tag.setAttribute('property','og:'+key);
      tag.content = value;
      if(!tag.isConnected) document.head.append(tag);
    }
  }

  // Rasterise the local file before storing it. The original, including any SVG markup,
  // never becomes part of the catalog, and the same data travels with offline backups.
  async function importLogo(file) {
    if(!/^image\/(?:png|jpeg|webp|svg\+xml)$/.test(file.type) || file.size>5*1024*1024) {
      throw Error('Выберите PNG, JPG, WebP или SVG до 5 МБ.');
    }
    const img = new Image();
    img.src = await new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(Error('Не удалось открыть файл.'));
      reader.readAsDataURL(file);
    });
    await img.decode().catch(() => { throw Error('Не удалось прочитать изображение. Выберите другой файл.'); });
    const w = img.naturalWidth, h = img.naturalHeight;
    if(!w || !h || w*h>32000000) throw Error('Выберите изображение до 32 мегапикселей.');
    const factor = Math.min(800/w,320/h,file.type==='image/svg+xml' ? Infinity : 1);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1,Math.round(w*factor));
    canvas.height = Math.max(1,Math.round(h*factor));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const data = canvas.toDataURL('image/webp',.94);
    if(data.length>maxLogo) throw Error('Логотип занимает слишком много места. Уменьшите изображение.');
    return data;
  }

  function mount(container, initial, onSave) {
    let saved = clean(initial), logo = '', night = false;
    const form = document.createElement('form');
    form.className = 'ap-editor';
    form.innerHTML = `
      <fieldset class="ap-controls">
        <label>Название магазина<input type="text" name="brand" maxlength="40" required autocomplete="off"></label>
        <div>
          <div class="ap-label">Логотип</div>
          <div class="ap-upload">
            <div class="ap-thumbnail" aria-hidden="true"></div>
            <div>
              <input name="file" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
              <div class="ap-row">
                <button type="button" class="ap-pick">Загрузить логотип</button>
                <button type="button" class="ap-remove" hidden>Удалить</button>
              </div>
              <small>PNG, JPG, WebP или SVG до 5 МБ</small>
            </div>
          </div>
          <label class="ap-layout">В шапке и подвале
            <select name="layout">
              <option value="both">Логотип и название</option>
              <option value="text">Только название</option>
              <option value="logo">Только логотип</option>
            </select>
          </label>
        </div>
        <fieldset class="ap-presets">
          <legend>Палитра</legend>
          <div>
            <label><input type="radio" name="palette" value="neutral"><span>Нейтральная</span></label>
            <label><input type="radio" name="palette" value="warm"><span>Тёплая</span></label>
            <label><input type="radio" name="palette" value="cool"><span>Холодная</span></label>
          </div>
        </fieldset>
        <div class="ap-color">
          <label for="ap-hex">Цвет кнопок и акцентов</label>
          <div>
            <input name="picker" type="color" aria-label="Выбрать цвет">
            <input id="ap-hex" name="accent" type="text" required maxlength="7" pattern="#?[a-fA-F0-9]{6}" spellcheck="false" autocomplete="off">
          </div>
        </div>
        <div class="ap-grid">
          <label>Шрифт<select name="font">
            <option value="sans">Jost</option><option value="serif">EB Garamond</option><option value="system">Системный</option>
          </select></label>
          <label>Скругление<select name="radius">
            <option value="0">Без скругления</option><option value="8">Небольшое</option><option value="18">Заметное</option>
          </select></label>
        </div>
        <label class="ap-check"><input type="checkbox" name="cover">
          <span>Показывать обложку<small>Выключите, чтобы сразу открывался каталог без летней подборки.</small></span>
        </label>
      </fieldset>
      <div class="ap-demo">
        <div class="ap-row"><b>Предпросмотр</b>
          <button type="button" class="ap-night" aria-pressed="false">Тёмная тема</button>
        </div>
        <div class="ap-example" aria-hidden="true">
          <div class="ap-bar"><svg class="icon"><use href="#i-menu"></use></svg><div class="ap-mark"></div><svg class="icon"><use href="#i-shopping-bag"></use></svg></div>
          <div class="ap-cover"><strong>Образ лета</strong><span>Собрать образ &nbsp; →</span></div>
          <div class="ap-catalog"><strong>Каталог</strong><div class="ap-products"></div></div>
        </div>
      </div>
      <div class="ap-actions">
        <output role="status"></output>
        <button type="button" class="ap-undo">Отменить изменения</button>
        <button type="submit" class="primary">Сохранить оформление</button>
      </div>`;
    const find = selector => form.querySelector(selector);
    const fields = form.elements;
    const controls = find('.ap-controls'), demo = find('.ap-example'), status = find('output');
    const submit = find('[type=submit]'), undo = find('.ap-undo'), remove = find('.ap-remove');
    const layoutLogo = find('[value=logo]');
    for(const input of fields.palette) {
      const palette = palettes[input.value];
      input.parentElement.style.setProperty('--swatch',palette[6]);
      input.parentElement.style.setProperty('--sample',palette[3]);
      input.parentElement.style.setProperty('--surface',palette[1]);
    }
    const items = initial.items ?? (typeof SHOP !== 'undefined' ? SHOP.items : []);
    for(const item of items.filter(item=>!item.hidden).slice(0,2)) {
      const card = document.createElement('div'), pic = new Image(), name = document.createElement('span');
      pic.src = item.image.startsWith('data:image/') ? item.image : '../images/'+item.image;
      pic.alt = '';
      name.textContent = item.title[0];
      const add = document.createElement('span');
      add.className = 'ap-buy';
      add.textContent = 'В корзину';
      card.append(pic,name,add);
      find('.ap-products').append(card);
    }
    function message(text,error=false) {
      status.textContent=text;
      status.classList.toggle('ap-error',error);
    }
    function value() {
      return { brand:fields.brand.value.trim(),appearance:{
        palette:fields.palette.value,accent:fields.picker.value,font:fields.font.value,
        radius:Number(fields.radius.value),cover:fields.cover.checked,logo,layout:fields.layout.value
      }};
    }
    function preview() {
      const draft = value();
      style(demo,draft.appearance,night);
      wordmark(find('.ap-mark'),draft);
      fields.brand.setCustomValidity(draft.brand ? '' : 'Введите название магазина.');
      const dirty = !fields.accent.validity.valid || JSON.stringify(draft)!==JSON.stringify(saved);
      undo.disabled = submit.disabled = !dirty || controls.disabled;
      message(dirty ? 'Есть несохранённые изменения' : '');
    }
    function showLogo(data) {
      logo=data;
      const thumb = find('.ap-thumbnail');
      if(logo) {
        const image = new Image();
        image.alt='';
        image.src=logo;
        thumb.replaceChildren(image);
      } else thumb.innerHTML=bag;
      layoutLogo.disabled = remove.hidden = !logo;
      find('.ap-pick').textContent=logo ? 'Заменить' : 'Загрузить логотип';
    }
    function restore() {
      const {brand,appearance:a} = saved;
      fields.brand.value=brand;
      fields.palette.value=a.palette;
      fields.picker.value=fields.accent.value=a.accent;
      fields.accent.setCustomValidity('');
      fields.font.value=a.font;
      fields.radius.value=a.radius;
      fields.cover.checked=a.cover;
      showLogo(a.logo);
      fields.layout.value=a.layout;
      preview();
    }
    find('.ap-night').onclick = event => {
      night=!night;
      event.currentTarget.setAttribute('aria-pressed',String(night));
      style(demo,value().appearance,night);
    };
    find('.ap-pick').onclick = () => fields.file.click();
    fields.file.onchange = async () => {
      const [file]=fields.file.files;
      fields.file.value='';
      if(!file) return;
      controls.disabled=submit.disabled=undo.disabled=true;
      message('Загружаю логотип…');
      try {
        showLogo(await importLogo(file));
        if(fields.layout.value==='text') fields.layout.value='both';
        controls.disabled=false;
        preview();
      } catch(error) {
        controls.disabled=false;
        preview();
        message(error.message,true);
      }
    };
    remove.onclick = () => {
      if(fields.layout.value==='logo') fields.layout.value='text';
      showLogo('');
      preview();
      find('.ap-pick').focus();
    };
    form.oninput = ({target}) => {
      if(target===fields.file) return;
      if(target.name==='palette') fields.picker.value=palettes[target.value][6];
      if(target===fields.picker||target.name==='palette') {
        fields.accent.value=fields.picker.value;
        fields.accent.setCustomValidity('');
      } else if(target===fields.accent) {
        const code = '#'+target.value.replace(/^#/,'');
        fields.accent.setCustomValidity(hex.test(code) ? '' : 'Укажите шесть цифр или букв от A до F, например #24574d.');
        if(hex.test(code)) fields.picker.value=code;
      }
      preview();
    };
    undo.onclick = () => {restore(); fields.brand.focus();};
    form.onsubmit = async event => {
      event.preventDefault();
      if(controls.disabled||submit.disabled) return;
      const draft = clean(value());
      controls.disabled=submit.disabled=undo.disabled=true;
      message('Сохраняю…');
      try {
        await onSave(draft);
        saved=draft;
        controls.disabled=false;
        restore();
        message('Оформление сохранено');
      } catch(error) {
        controls.disabled=false;
        preview();
        message(error.message||'Не удалось сохранить оформление.',true);
      }
    };
    container.replaceChildren(form);
    restore();
  }
  return { clean, apply, mount };
})();
if(typeof module!=='undefined' && module.exports) module.exports=ShopAppearance;
else window.ShopAppearance=ShopAppearance;
