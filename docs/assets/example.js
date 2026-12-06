(() => {
  const s=JSON.parse(document.querySelector('#project-data').textContent);
  const find=x=>document.querySelector(x),safe=t=>String(t??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const img=x=>x?'../'+x:'',dialog=find('.action-dialog'),modalBody=find('[data-dialog-body]'),main=find('[data-primary]');
  const requested=new URLSearchParams(location.search).get('view');
  const localLight=()=>{const h=new Date().getHours();return h<6||h>=21?3:h<11?0:h<17?2:1};
  let autoLight=s.kind==='light'&&!s.choices.some(o=>o.code===requested);
  let i=autoLight?localLight():Math.max(0,s.choices.findIndex(o=>o.code===requested));
  let temp={},disk={};const key='design-feed-v2/'+s.id;
  try{disk=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch(_){}
  const api={s,esc:safe,asset:img,get i(){return i},get o(){return s.choices[i]},get temp(){return temp},
    get(k,base){return disk[k]??base},set(k,v){disk[k]=v;try{localStorage.setItem(key,JSON.stringify(disk))}catch(_){}},
    active(k,v){return temp[k]??v},say(v){find('[data-announcement]').textContent=v},
    modal(title,html,bind){find('#dialog-heading').textContent=title;modalBody.innerHTML=html;if(bind)bind(modalBody);if(!dialog.open)dialog.showModal();else dialog.scrollTop=0},
    addBag(name,price){const list=api.get('bag',[]),item=list.find(x=>x.name===name);
      if(item)item.qty=Math.min(99,item.qty+1);else list.push({name,price,qty:1});api.set('bag',list)},
    paintMetrics,paintPhoto,paint,select,useLocalTime(){autoLight=true;select(localLight(),true);api.say('Light set to your local time')}};
  api.widgets=DesignWidgets.setup(api);api.visual=DesignVisuals.bind(api);api.activities=DesignActivities.setup(api);
  const host=find('[data-model]');if(host)api.model=SubjectView.mount(host,s.id==='p38'?'visor':s.kind,s);
  function paintMetrics(){
    let facts=api.o.facts.map(r=>[...r]);
    if(s.kind==='sofa'&&api.activities){const f=api.activities.sofa();facts=[['Width',i?'260 cm':'180 cm'],['Upholstery',f.fabric],['Price',f.price]]}
    if(s.kind==='sleep')facts=[['Scene',api.o.en],['Warmth',api.active('warmth',i?2200:3100)+' K'],['Brightness',api.active('sleepOn',true)?api.active('brightness',i?14:62)+'%':'Off']];
    if(s.kind==='slicer'&&api.activities){const p=api.activities.slice();facts=[['Model',p.model],['Layer',p.layerHeightMm+' mm'],['Layers',p.layers]]}
    if(s.kind==='wallet'&&api.walletToken){facts[0][1]=api.walletToken;facts[1][1]='$'+api.walletRate.toLocaleString('en-US')}
    if(s.kind==='issue')facts[2][1]=api.get('issue',{}).status||'Open';
    find('[data-metrics]').innerHTML=facts.map(([k,v])=>'<div><small>'+safe(k)+'</small><strong>'+safe(v)+'</strong></div>').join('');
    find('[data-caption]').textContent=facts.slice(0,2).map(v=>v[1]).join(' / ');
  }
  function paintPhoto(){
    const el=find('[data-main-photo]');if(!el)return;
    let path=api.o.image;if(s.kind==='sofa'){const j=i+(api.active('colour','Ochre')==='Indigo'?2:0);path=api.active('fabric','Weave')==='Bouclé'?'assets/originals/p41b-'+(j+1)+'.webp':s.art[j]}
    if(path){el.src=img(path);el.alt=s.name+' — '+api.o.en}
    const holder=find('[data-contact]');if(holder&&s.layout==='contact'){
      const idx=Math.max(0,s.art.indexOf(path));holder.innerHTML=[1,2].map(k=>s.art[(idx+k)%s.art.length]).filter(Boolean).map(f=>'<img loading="eager" src="'+img(f)+'" alt="Additional study for '+safe(s.name)+'">').join('');
    }
    if(s.kind==='roof'){
      const slot=find('[data-film]');slot.innerHTML='';
      if(!i&&s.layout==='wide'){const v=document.createElement('video');v.muted=true;v.loop=true;v.playsInline=true;v.preload='none';v.poster=img(path);v.src='../assets/slate-film.mp4';v.setAttribute('aria-label','Slate repair film');slot.append(v);
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)v.play().catch(()=>{})}
    }
  }
  function paint(){
    if(api.researchCleanup){api.researchCleanup();api.researchCleanup=null}
    document.body.dataset.selected=api.o.code;
    document.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.choice===api.o.code)));
    find('[data-selected-label]').textContent=api.o.en;find('[data-detail-title]').textContent=api.o.en;find('[data-detail-tag]').textContent=s.control_en;
    find('[data-story]').textContent=api.o.story;main.textContent=s.action;main.removeAttribute('aria-pressed');
    if(s.kind==='sleep')main.textContent=api.active('sleepOn',true)?'Switch lights off':'Switch lights on';
    if(s.kind==='pet')main.textContent=i?'Let Pip rest':'Tap Pip';
    paintPhoto();paintMetrics();api.model?.set(i);
    if(s.kind==='bath'){const stage=find('.model-stage');let ref=stage.querySelector('.site-reference');if(!ref){ref=document.createElement('img');ref.className='site-reference';stage.append(ref)}ref.src=img(api.o.image);ref.alt=api.o.en+' architectural view';stage.style.setProperty('--site-photo','url("'+img(api.o.image)+'")')}api.visual.update();api.widgets.change();api.activities.render();
  }
  function select(n,fromClock=false){
    if(!fromClock)autoLight=false;
    if(n<0||n>=s.choices.length)return;
    const old=temp;i=n;temp={};if(s.kind==='sofa')temp={fabric:old.fabric,colour:old.colour};if(s.kind==='slicer')temp={scale:old.scale,layer:old.layer,section:old.section};
    try{const url=new URL(location.href);url.searchParams.set('view',api.o.code);history.replaceState(null,'',url)}catch(_){}
    paint();api.say(s.control_en+' · '+api.o.en);
  }
  document.querySelectorAll('[data-choice]').forEach(b=>b.addEventListener('click',()=>select(s.choices.findIndex(o=>o.code===b.dataset.choice))));
  find('[data-estimate-footer]')?.addEventListener('click',()=>api.activities.doPrimary());
  main.addEventListener('click',()=>api.activities.doPrimary());find('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',ev=>{if(ev.target!==dialog)return;const r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close()});
  if(s.landing){
    window.LandingProduct={
      get choice(){return api.o}, get index(){return api.i}, read:api.get,
      view(code){const n=s.choices.findIndex(o=>o.code===code);if(n!==i)select(n)},
      add(name,price){api.addBag(name,price);api.activities.bag(true)},
      bag:()=>api.activities.bag(true), primary:()=>api.activities.doPrimary(),
      sofa:api.activities.sofa, slice:api.activities.slice, takeaway:api.widgets.takeaway,
      memory(value){api.set('memory',value);const text=find('[data-memory-text]');if(text)text.textContent=value;const field=find('[data-memory] input');if(field)field.value=value}
    };
  }
  paint();
  if(s.kind==='light')setInterval(()=>{if(autoLight&&localLight()!==i)select(localLight(),true)},60000);
})();
