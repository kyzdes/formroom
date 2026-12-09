window.DesignActivities=(()=>{
  function setup(api){
    const {s,esc:e,asset}=api, extra=document.querySelector('[data-extra]');
    const facts=o=>'<ul class="list-data">'+o.facts.map(([k,v])=>'<li><span>'+e(k)+'</span><strong>'+e(v)+'</strong></li>').join('')+'</ul>';
    const block=(title,body)=>'<section class="detail-block"><h3>'+e(title)+'</h3>'+body+'</section>';
    const shopKinds=['shop','kiln','checkout','sofa'];
    function cards(indices=s.choices.map((_,j)=>j)){
      return '<div class="thumb-grid">'+indices.map(i=>{const o=s.choices[i];return '<figure>'+(o.image?'<img loading="lazy" alt="'+e(o.en)+'" src="'+asset(o.image)+'">':'')+'<button type="button" data-entry="'+i+'"><strong>'+e(o.en)+'</strong><span>'+e(o.facts.map(p=>p[1]).join(' · '))+'</span></button></figure>'}).join('')+'</div>';
    }
    function photoRoll(){
      if(!s.art.length)return '';
      return '<div class="thumb-grid">'+s.art.slice(0,4).map((src,i)=>'<figure><img loading="lazy" src="'+asset(src)+'" alt="'+e(s.name)+' study '+(i+1)+'"></figure>').join('')+'</div>';
    }
    function catalogueEntries(){
      const format=document.body.dataset.end;
      const edited=Boolean(document.body.dataset.storyForm);
      if(!s.edition||(!edited&&format==='counter'))return cards();
      return '<ol class="ed-inventory">'+s.choices.map((o,i)=>{
        let mark='';
        if(format==='bound'||format==='counter')mark=o.image&&!edited?'<img src="'+asset(o.image)+'" alt="" loading="lazy">':'<span class="inventory-mark">'+String(i+1).padStart(2,'0')+'</span>';
        return '<li><button type="button" data-entry="'+i+'">'+mark+'<strong>'+e(o.en)+'</strong><small>'+o.facts.map(f=>e(f[1])).join(' · ')+'</small></button></li>';
      }).join('')+'</ol>';
    }
    const binder=(root,selector,event,fn)=>root.querySelectorAll(selector).forEach((b,i)=>b.addEventListener(event,x=>fn(b,i,x)));
    function commonBind(root){binder(root,'[data-entry]','click',b=>{api.select(+b.dataset.entry);document.querySelector('#selection').scrollIntoView({block:'center'})})}
    function dataFile(name,body,type='text/plain'){
      const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
    }
    function note(title=api.o.en,story=api.o.story){
      api.modal(title,(api.o.image?'<figure><img alt="'+e(api.o.en)+'" src="'+asset(api.o.image)+'"></figure>':'')+'<p>'+e(story)+'</p>'+facts(api.o));
    }
    function dispatch(){
      if(!api.o.letter){
        const last=api.i?'At the next stop a station clock showed two minutes to departure. We watched the platform slide away before uncovering the thermos.':'By the fish market a folded chart lay drying on the bench. We followed its blue pencil marks from slipway to rope shed.';
        return note(api.o.en,api.o.story+' '+last);
      }
      const paragraphs=[api.o.story,...api.o.letter].map(p=>'<p>'+e(p)+'</p>').join('');
      api.modal(api.o.en,'<figure><img src="'+e(asset(api.o.image))+'" alt="'+e(api.o.en)+'"></figure>'+paragraphs+facts(api.o));
    }
    function report(){
      const o=api.o;api.modal(s.name+' / '+o.en,'<p>'+e(o.story)+'</p>'+facts(o)+'<p class="small-print">Illustrative project data.</p><button data-download>Download CSV</button>',root=>{
        root.querySelector('[data-download]').onclick=()=>{
          const cell=x=>'"'+String(x).replaceAll('"','""')+'"';
          const lines=[['Period','Metric','Value'],...o.facts.map(([k,v])=>[o.en,k,v])].map(r=>r.map(cell).join(','));
          dataFile(s.id+'-'+o.code+'.csv',lines.join('\r\n'),'text/csv;charset=utf-8');
        };
      });
    }
    function enquiry(title=s.action,topic=api.o.en,newsletter=false){
      const date=new Date(),min=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
      api.modal(title,'<p>'+e(topic)+'</p><form class="form-stack" data-request><label>Email<input name="email" type="email" autocomplete="email" required placeholder="you@example.com"></label>'+(!newsletter?'<label>Preferred date<input type="date" name="date" min="'+min+'" required></label><label>Time<select name="time"><option>10:00</option><option>14:00</option><option>16:00</option></select></label>':'')+'<p class="form-note">This demo saves the request on this device.</p><button type="submit">'+(newsletter?'Save subscription':'Save request')+'</button></form>',root=>{
        root.querySelector('form').onsubmit=ev=>{
          ev.preventDefault();const fd=new FormData(ev.currentTarget),entry={topic,email:String(fd.get('email')),date:String(fd.get('date')||''),time:String(fd.get('time')||'')};
          api.set('request',entry);api.modal(newsletter?'Subscription saved':'Request saved','<p>'+e(topic)+(entry.date?' · '+e(entry.date)+' at '+e(entry.time):'')+'</p><p>Saved on this device for '+e(entry.email)+'.</p>');
        };
      });
    }
    function bag(checkout=false){
      checkout=checkout||Boolean(s.landing);
      const list=api.get('bag',[]);
      if(s.landing&&s.id==='p12'&&list.some(item=>!item.price)){
        list.forEach(item=>{if(!item.price)item.price='$38'});api.set('bag',list);
      }
      const rows=list.map((v,i)=>'<li><span>'+e(v.name)+'<br><small>'+e(v.price||'')+'</small></span><span><button data-minus="'+i+'" aria-label="Remove one '+e(v.name)+'">−</button> '+v.qty+' <button data-plus="'+i+'" aria-label="Add one '+e(v.name)+'">+</button></span></li>').join('');
      const hasPrices=list.length&&list.every(v=>v.price&&/[£€$]/.test(v.price));
      const total=hasPrices?list.reduce((v,b)=>v+Number(b.price.replace(/[^0-9.]/g,''))*b.qty,0):null;
      const symbol=hasPrices?list[0].price.match(/[£€$]/)[0]:'';
      api.modal('Shopping bag',list.length?'<ul class="list-data">'+rows+'</ul>'+(hasPrices?'<p><strong>Total '+symbol+total.toLocaleString('en-US')+'</strong></p>':'')+(checkout?'<button data-delivery>Choose delivery</button>':''):'<p>Your bag is empty.</p>',root=>{
        for(const [sel,delta] of [['[data-minus]',-1],['[data-plus]',1]])binder(root,sel,'click',b=>{
          const n=Number(delta===1?b.dataset.plus:b.dataset.minus),items=api.get('bag',[]);
          if(items[n]){items[n].qty=Math.min(99,items[n].qty+delta);api.set('bag',items.filter(x=>x.qty>0))}bag(checkout);
        });
        if(root.querySelector('[data-delivery]'))root.querySelector('[data-delivery]').onclick=()=>{
          const summary=s.landing?'<ul class="list-data">'+list.map(item=>'<li><span>'+e(item.name)+' × '+item.qty+'</span><span>'+e(item.price||'')+' each</span></li>').join('')+'</ul>'+(hasPrices?'<p><strong>Order total '+e(symbol)+total.toLocaleString('en-US')+'</strong></p>':''):'';
          api.modal('Delivery',summary+'<form class="form-stack"><label>Delivery method<select name="method"><option>Store pickup</option><option>Standard delivery</option></select></label><label>Contact email<input name="email" type="email" required autocomplete="email"></label><p class="form-note">Sample order saved on this device.</p><button type="submit">Place sample order</button></form>',r=>r.querySelector('form').onsubmit=ev=>{
            ev.preventDefault();const form=new FormData(ev.currentTarget),order={items:api.get('bag',[]),method:form.get('method'),email:form.get('email')};api.set('lastOrder',order);api.set('bag',[]);
            api.modal('Order confirmed','<p>'+e(order.method)+' · '+e(order.email)+'</p><p>'+order.items.reduce((v,b)=>v+b.qty,0)+' item(s) saved in your sample order.</p>'+summary);
          });
        };
      });
    }
    function buy(){
      if(s.id==='p12'){api.modal('Shop the forms',cards()+'<div class="workline"><button data-add-form>Add '+e(api.o.en)+' to bag</button></div>',r=>{
        binder(r,'[data-entry]','click',b=>{api.select(+b.dataset.entry);buy()});
        r.querySelector('[data-add-form]').onclick=()=>{api.addBag('Crescent / '+api.o.en,s.landing?'$38':'');bag()};
      });return}
      const price=api.o.facts.find(a=>/price/i.test(a[0]))?.[1]||'';
      api.addBag(s.id==='p03'?'Bench arm':s.id==='p14'?'Pro Status':api.o.en,price);bag(s.kind==='checkout');
    }
    function persona(){api.select(1-api.i);api.say(api.o.en)}
    function clean(){
      const col=api.get('cleans',{}),jobs=api.i?['Tile edges','Central aisle','Docking route']:['Rug perimeter','Open floor','Docking route'];
      col[api.o.code]={time:new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),jobs};api.set('cleans',col);
      api.modal('Cleaning complete','<p>'+e(api.o.en)+' · '+e(col[api.o.code].time)+'</p><ul>'+jobs.map(j=>'<li>'+j+' — complete</li>').join('')+'</ul>');render();
    }
    function issue(){
      api.modal('Inspection status','<p>'+e(api.o.en)+' · Mechanical riser PR-04</p><form class="form-stack"><label>Status<select name="status"><option>Open</option><option>Inspection scheduled</option><option>Resolved</option></select></label><label>Inspection note<input name="note" maxlength="160" placeholder="Add a local note"></label><button>Save status</button></form>',r=>{
        const f=r.querySelector('form'),old=api.get('issue',{});f.elements.status.value=old.status||'Open';f.elements.note.value=old.note||'';
        f.onsubmit=ev=>{ev.preventDefault();api.set('issue',{status:f.elements.status.value,note:f.elements.note.value});api.modal('Status saved','<p>'+e(f.elements.status.value)+'</p>');render();api.paintMetrics()};
      });
    }
    function doPrimary(){
      if(s.landing&&['booking','garden','portfolio'].includes(s.kind)){
        const counter=document.querySelector('#offer');
        if(counter){
          counter.scrollIntoView({block:'start'});
          const field=counter.querySelector('[name=date],[name=subject]');
          field?.focus({preventScroll:true});
          return;
        }
      }
      if(shopKinds.includes(s.kind)&&s.kind!=='sofa')return buy();
      const cases={
        report,meeting:report,case:()=>note(),research:()=>note(),crystal:()=>note(),bath:()=>note(),
        wallet:()=>api.modal('Exchange preview','<p>'+e(api.o.en)+' · '+e(api.quote||'')+'</p><p>Illustrative quote including a 0.8% fee.</p>'),
        wellness:()=>note('Daily summary'),music:()=>api.widgets.toggleMusic(),garden:()=>enquiry('Join a volunteer shift'),portfolio:()=>enquiry(),
        gradient:()=>{const colors=api.visual.palette();dataFile('gradient-'+api.o.code+'.json',JSON.stringify({palette:api.o.en,stops:colors},null,2),'application/json');api.say('Palette exported')},
        light:()=>api.useLocalTime(),
        booking:()=>enquiry(),roof:()=>enquiry(),reserve:()=>enquiry(),property:()=>enquiry(),
        clean,pet:persona,travel:dispatch,
        search:()=>{const pins=api.get('pins',[]),items=api.widgets.searchBank.filter(v=>pins.includes(v[2]));api.modal('Saved board',items.length?'<div class="mini-grid">'+items.map(([n,,f])=>'<figure><img src="../assets/originals/'+f+'.webp" alt="'+e(n)+'"><small>'+e(n)+'</small></figure>').join('')+'</div>':'<p>Use the buttons under reference images to add them to your board.</p>')},
        issue,shopapp:()=>bag(),workout:()=>api.widgets.startSession(),hike:()=>api.widgets.startSession(),recipe:()=>api.widgets.startCooking(),
        sleep:()=>{api.temp.sleepOn=!api.active('sleepOn',true);api.paint();api.say(api.temp.sleepOn?'Lights on':'Lights off')},
        sofa:()=>{const v=sofa();api.set('configuration',v);api.modal('Configuration saved','<p>'+e(v.description)+'</p><p>'+e(v.price)+'</p>')},
        slicer:()=>{const v=slice();dataFile('slice-'+s.id+'.json',JSON.stringify(v,null,2),'application/json');api.say('Slice summary exported')}
      };
      (cases[s.kind]||(()=>note()))();
    }
    function sofa(){const n=api.i+2,material=api.active('fabric','Weave'),color=api.active('colour','Ochre');const p=(n===2?1600:2250)+(material==='Bouclé'?180:0);
      return {seats:n,fabric:material,colour:color,price:'€'+p.toLocaleString('en-US'),description:n+' seats · '+material+' · '+color}};
    function slice(){const scale=Number(api.active('scale',1)),layer=Number(api.active('layer',.20)),height=api.model?.height?.()||((api.i?46:82)*scale);
      return {model:api.active('customName',api.o.en),scale,layerHeightMm:layer,layers:Math.ceil(height/layer),section:Number(api.active('section',.66))}};
    const fnotes=['Applied structures in a periodic cell','Learning stable surface energies','Neighbour graphs for candidate crystals','Screening routes for porous solids'];
    const awards=['Higashi House Study','Timber Detail Citation','Courtyard Design Selection','Regional Craft Commendation','House & Garden Shortlist','Neighbourhood Design Award','Compact Home Selection','Material Study Citation','Section Drawing Prize','Garden Room Commendation','Residential Research Award','River Site Selection'];
    function render(){
      let html='';const k=s.kind,id=s.id,o=api.o;
      const hasProjectIndex=s.edition&&['p25','p44','p54'].includes(id);
      if(!hasProjectIndex&&['case','portfolio','booking','property','bath','shop','kiln','reserve','roof','travel','garden'].includes(k))html+=block(s.list_title||(k==='portfolio'||k==='bath'?'Selected work':shopKinds.includes(k)?'Collection':k==='travel'?'Dispatches':'Explore the selection'),catalogueEntries());
      if(k==='report')html+=block('Report library',s.choices.map((v,i)=>'<button data-report="'+i+'">'+e(v.en)+' annual report</button>').join(' ')+'<p class="small-print">Figures are illustrative for this investor-relations concept.</p>');
      if(k==='research')html+=block('Research section','<div class="research-demo"><canvas data-section-field aria-label="Animated dither study"></canvas><button data-section-motion>Pause animation</button></div>'+cards());
      if(k==='gradient')html+=block('Palette stops','<div class="workline">'+api.visual.palette().map(c=>'<span class="colour-chip" style="--chip:'+c+'">'+c+'</span>').join('')+'</div>');
      if(k==='sofa')html+=block('Upholstery options','<div class="workline"><label>Fabric<select data-fabric><option>Weave</option><option>Bouclé</option></select></label><label>Colour<select data-colour><option>Ochre</option><option>Indigo</option></select></label></div><p data-sofa-total>'+e(sofa().description)+' · '+sofa().price+'</p>');
      if(k==='sleep')html+=block('Lamp settings','<div class="workline"><label>Brightness <output data-bright-label></output><input aria-label="Brightness" data-bright type="range" min="1" max="100"></label><label>Warmth <output data-warm-label></output><input aria-label="Warmth" data-warm type="range" min="2000" max="4500" step="50"></label></div>');
      if(k==='slicer')html+=block('Slicing settings','<div class="workline"><label>Import model (.stl)<input type="file" accept=".stl" data-stl></label><button type="button" data-orient>Turn part 90°</button><button type="button" data-export-stl>Export prepared STL</button></div><p data-import-status role="status"></p><div class="workline"><label>Scale <select data-scale><option value="0.75">75%</option><option value="1">100%</option><option value="1.25">125%</option></select></label><label>Layer height <select data-layer><option value="0.12">0.12 mm</option><option value="0.2">0.20 mm</option><option value="0.3">0.30 mm</option></select></label><label>Layer preview <input data-section type="range" min="0" max="100" aria-label="Layer preview"></label></div><p data-slice-summary></p>');
      if(k==='issue')html+=block('Maintenance ticket','<p>Asset PR-04 · Mechanical services · Basement</p><p>Current status: <strong>'+e(api.get('issue',{}).status||'Open')+'</strong> '+e(api.get('issue',{}).note||'')+'</p>');
      if(k==='clean'){const olog=api.get('cleans',{})[o.code];html+=block('Last room report',olog?'<p>'+e(olog.time)+'</p><ul>'+olog.jobs.map(j=>'<li>'+e(j)+'</li>').join('')+'</ul>':'<p>'+e(o.story)+'</p>')}
      if(k==='pet')html+=block('Memory','<form data-memory class="workline"><label>One thing to remember<input name="memory" maxlength="120" required></label><button>Save memory</button></form><p data-memory-text>'+e(api.get('memory',''))+'</p>');
      if(k==='travel')html+=block('Letters from the line','<p>Receive the next travel dispatch.</p><button data-news>Subscribe to letters</button>');
      if(k==='garden')html+=block('Planting calendar','<ul class="list-data"><li>April <span>Radish · sow outdoors</span></li><li>May <span>Beans · add supports</span></li><li>July <span>Tomato · tie and water</span></li></ul>')+(s.edition?block('At the gate','<p>Bring a pencil to the tool shed. Mark the row you worked on the plot register before returning the hand tools.</p>'):block('From the plot',photoRoll()));
      if(k==='roof')html+=block('Repair in motion','<video controls playsinline preload="none" class="film-player" poster="../assets/originals/p21-1.webp" src="../assets/slate-film.mp4"></video>')+block('Services and process','<div class="detail-grid"><article><h4>Survey</h4><p>Measure the roof and record the slate condition.</p></article><article><h4>Repair</h4><p>Relay slate, replace flashing and finish the ridge.</p></article><article><h4>Handover</h4><p>Review the photographs and the agreed scope.</p></article></div>')+block('Project record','<p>18 example repairs · 4 local service areas · 2 inspection stages</p>')+block('Sample homeowner reviews','<p>“The before and after photographs made the repair easy to follow.” — Alex, sample project</p>')+block('Questions','<details><summary>What does the estimate include?</summary><p>A site survey, slate condition notes and an itemised repair scope.</p></details><details><summary>Do you repair flashing?</summary><p>Flashing and ridge details can be included in the survey.</p></details>');
      if(k==='kiln')html+=block('At the kiln','<video class="film-player" controls playsinline preload="none" src="../assets/kiln-film.mp4" poster="../assets/originals/p55b-3.webp"></video>')+block('Market dates','<ul class="list-data"><li>12 June · Truro <span>Market Square</span></li><li>26 June · St Ives <span>Harbour Hall</span></li></ul><button data-wholesale>Wholesale enquiry</button>');
      if(id==='p25')html+=block('Practice','<p>We set timber screens against concrete walls to bring a garden into the rooms of each house.</p>')+block('Studio distinctions','<ol class="distinctions">'+awards.map((p,i)=>'<li>'+e(p)+' · '+(2025-Math.floor(i/3))+'</li>').join('')+'</ol><p class="small-print">Fictional distinctions for this studio concept.</p>');
      if(id==='p28')html+=block('Clients','<p>Facet Glass · Mono Works · Blue Object · Low Light Studio</p>')+(s.edition?'':block('Contact prints',photoRoll()));
      if(k==='bath')html+=block('The practice','<p>Fourteen architects in Copenhagen work across public buildings, housing and waterside infrastructure.</p><button data-enquiry>Contact the practice</button>');
      if(k==='crystal')html+=block('Research areas','<div class="detail-grid"><article><h4>Structure discovery</h4><p>Explore periodic cells.</p></article><article><h4>Property prediction</h4><p>Estimate material response.</p></article><article><h4>Inverse design</h4><p>Search target properties.</p></article></div>')+block('Recent papers','<ul>'+fnotes.map((t,n)=>'<li><button data-paper="'+n+'">'+t+'</button></li>').join('')+'</ul>')+block('Open roles','<p>Research engineer · Computational materials scientist</p><button data-enquiry>Enquire about a role</button>');
      if(id==='p54')html+=block('Showrooms','<div class="detail-grid"><article><h4>Milan</h4><p>Via del Telaio 18, Milano</p></article><article><h4>New York</h4><p>42 Mercer Lane, New York</p></article></div><p class="small-print">Illustrative showroom addresses.</p>');
      if(id==='p47'||id==='p56')html+=block('The old textile mill','<p>The long brick bays once held looms under north-facing windows. Their iron columns now define the apartments. Residents share a planted winter garden and a canal-side courtyard.</p>');
      if(id==='p48')html+=block('Customer stories',s.choices.map(o=>'<article><h4>'+e(o.en)+' operation</h4><p>'+e(o.story)+'</p></article>').join(''));
      if(k==='reserve'){html+=block('Optical specification',facts(o)+(s.edition?'':photoRoll()));if(s.layout!=='plate')html+=block('Inspect the visor','<div class="model-stage"><div data-detail-model tabindex="0" role="img" aria-label="Rotate the visor"></div><div class="model-tools"><button data-turn="-1" aria-label="Rotate visor left">↶</button><span>Rotate model</span><button data-turn="1" aria-label="Rotate visor right">↷</button></div></div>')}
      if(!html&&!s.edition)html=block('Selected details',facts(o));
      api.detailModel?.destroy();api.detailModel=null;extra.innerHTML=html;commonBind(extra);
      const visor=extra.querySelector('[data-detail-model]');if(visor){api.detailModel=SubjectView.mount(visor,'visor',s);api.detailModel.set(api.i)}
      binder(extra,'[data-report]','click',b=>{api.select(+b.dataset.report);report()});
      binder(extra,'[data-enquiry]','click',b=>enquiry(b.textContent));binder(extra,'[data-wholesale]','click',()=>enquiry('Wholesale enquiry'));binder(extra,'[data-news]','click',()=>enquiry('Subscribe','Letters from the line',true));
      binder(extra,'[data-paper]','click',b=>note(fnotes[+b.dataset.paper],['Compare local atomic arrangements under a repeating boundary.','Estimate surface behaviour from a small reference set.','Represent neighbouring sites as a graph and evaluate edge distances.','Screen pore topology before experimental assessment.'][+b.dataset.paper]));
      const memory=extra.querySelector('[data-memory]');if(memory)memory.onsubmit=ev=>{ev.preventDefault();const val=memory.elements.memory.value.trim();if(val){api.set('memory',val);extra.querySelector('[data-memory-text]').textContent=val;api.say('Memory saved')}};
      if(k==='sofa'){const mat=extra.querySelector('[data-fabric]'),col=extra.querySelector('[data-colour]');mat.value=sofa().fabric;col.value=sofa().colour;
        const sync=()=>{api.temp.fabric=mat.value;api.temp.colour=col.value;api.paintPhoto();api.paintMetrics();extra.querySelector('[data-sofa-total]').textContent=sofa().description+' · '+sofa().price};mat.onchange=sync;col.onchange=sync;}
      if(k==='sleep'){const br=extra.querySelector('[data-bright]'),wa=extra.querySelector('[data-warm]');br.value=api.active('brightness',api.i?14:62);wa.value=api.active('warmth',api.i?2200:3100);
        const sync=()=>{api.temp.brightness=+br.value;api.temp.warmth=+wa.value;extra.querySelector('[data-bright-label]').textContent=br.value+'%';extra.querySelector('[data-warm-label]').textContent=wa.value+' K';api.visual.update();api.paintMetrics()};br.oninput=sync;wa.oninput=sync;sync();}
      if(k==='slicer'){const sc=extra.querySelector('[data-scale]'),la=extra.querySelector('[data-layer]'),se=extra.querySelector('[data-section]');const v=slice();sc.value=String(v.scale);la.value=String(v.layerHeightMm);se.value=100*v.section;
        const sync=()=>{api.temp.scale=+sc.value;api.temp.layer=+la.value;api.temp.section=+se.value/100;const config=slice();api.model.configure(config.scale,config.section,config.layerHeightMm);const p=slice();extra.querySelector('[data-slice-summary]').textContent='Layer '+Math.max(1,Math.round(p.layers*p.section))+' of '+p.layers+' · '+p.layerHeightMm+' mm';api.paintMetrics()};sc.onchange=sync;la.onchange=sync;se.oninput=sync;sync();
        const file=extra.querySelector('[data-stl]'),status=extra.querySelector('[data-import-status]');
        file.onchange=async()=>{if(!file.files.length)return;try{const f=file.files[0];api.model.loadSTL(await f.arrayBuffer());api.temp.customName=f.name;status.textContent='Loaded '+f.name;sync()}catch(err){status.textContent=err.message}};
        extra.querySelector('[data-orient]').onclick=()=>{api.model.turnPart();sync();status.textContent='Part rotated 90° on the bed.'};
        extra.querySelector('[data-export-stl]').onclick=()=>dataFile('prepared-model.stl',api.model.exportSTL(),'model/stl');
      }
      if(k==='research'){const can=extra.querySelector('[data-section-field]'),btn=extra.querySelector('[data-section-motion]');let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
        let tick=0,seen=false,last=0,raf=0;
        function play(t=0){cancelAnimationFrame(raf);if(!can.isConnected||!seen)return;if(t-last>70||!t){api.visual.field(can,api,tick);last=t;tick+=.10}if(!paused)raf=requestAnimationFrame(play)}
        const ob=new IntersectionObserver(es=>{seen=es[0].isIntersecting;if(!can.isConnected)ob.disconnect();else play()});ob.observe(can);api.researchCleanup=()=>{ob.disconnect();cancelAnimationFrame(raf)};
        btn.textContent=paused?'Resume animation':'Pause animation';btn.onclick=()=>{paused=!paused;btn.textContent=paused?'Resume animation':'Pause animation';play()};
      }
    }
    return {render,doPrimary,sofa,slice,bag};
  }
  return {setup};
})();
