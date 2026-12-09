(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('landing-data').textContent);
  const product = window.LandingProduct;
  const form = document.querySelector('[data-lp-form]');
  const receipt = document.querySelector('[data-lp-receipt]');
  const review = form.querySelector('[data-lp-review]');
  const offer = document.getElementById('offer');
  const find = selector => document.querySelector(selector);
  const text = selector => find(selector)?.textContent.trim() || '';
  const value = selector => find(selector)?.value || '';
  const selected = () => product?.choice?.code || document.body.dataset.project || document.body.dataset.light || '';
  const name = () => product?.choice?.en || form.elements.choice?.selectedOptions[0]?.textContent || data.name;
  const facts = () => product?.choice?.facts || [];
  const factLine = () => facts().map(([key,item]) => key+' · '+item).join('\n');
  const shortFacts = () => facts().map(([,item]) => item).join(' · ');
  const key = 'landing-story/'+data.id;
  function localRecord() {
    try {return JSON.parse(localStorage.getItem(key)) || {}} catch {return {}}
  }
  function remember(object) {
    try {localStorage.setItem(key,JSON.stringify(object))} catch {}
  }
  function file(filename, content, type='text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([content],{type}));
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url),5000);
  }
  function dayString(date) {
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  function atDay(date) {
    const [year,month,day] = date.split('-').map(Number);
    return new Date(year,month-1,day,12);
  }
  function addDays(date, count) {
    const d = atDay(date);
    d.setDate(d.getDate()+count);
    return dayString(d);
  }
  const readableDay = date => date ? atDay(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '';
  const notices = {
    ingredients:['[data-ingredient]','a'], wallet:['[data-amount]'], pins:['[data-q]'],
    fabric:['[data-fabric]'], slice:['[data-scale]'], light:['[data-bright]']
  };
  const shopping = {
    'Pleat tote':['$48','a'], 'Cobalt lamp':['$92','a'], 'Desk clock':['$42','b'], 'Fleece jacket':['$68','b']
  };
  function view(code) {
    if(product) {product.view(code);return}
    if(data.id==='margem') find('button[data-project="'+CSS.escape(code)+'"]')?.click();
    if(data.id==='luma' && selected()!==code) find('[data-light-switch]')?.click();
  }
  function editableFields() {
    if(!form.elements.choice) return;
    const code = selected();
    if(code && form.elements.choice.value!==code) form.elements.choice.value=code;
  }
  function bindTabs() {
    document.querySelectorAll('.lp-tabs').forEach(tabs => {
      const buttons = [...tabs.querySelectorAll('[role=tab]')];
      function activate(button) {
        buttons.forEach(b => {
          const on = b===button;
          b.setAttribute('aria-selected',String(on));
          b.tabIndex = on ? 0 : -1;
          document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
        });
      }
      tabs.addEventListener('click',e => {const b=e.target.closest('button');if(b)activate(b)});
      tabs.addEventListener('keydown',e => {
        const i=buttons.indexOf(document.activeElement);
        if(i<0)return;
        const next={ArrowRight:(i+1)%buttons.length,ArrowLeft:(i+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1}[e.key];
        if(next===undefined)return;
        e.preventDefault();activate(buttons[next]);buttons[next].focus();
      });
    });
  }
  function bookingTitle() {
    if(data.id==='p29')return 'Cabin for two';
    if(data.id==='p38')return 'Arc Visor fitting';
    if(data.id==='p47')return 'Mill viewing';
    return name();
  }
  const gardenDay = () => product.index===0 ? 6 : 3;
  function setupDate(changeProgramme=false) {
    const date=form.elements.date;
    if(!date)return;
    const today=dayString(new Date());
    date.min=today;
    if(!date.value)date.value=addDays(today,1);
    if(data.id==='p27'){
      const month=product.index===0?3:6;
      let year=new Date().getFullYear();
      let first,last,earliest;
      do {
        first=dayString(new Date(year,month,1,12));last=dayString(new Date(year,month+1,0,12));
        earliest=first>today?first:today;
        earliest=addDays(earliest,(gardenDay()-atDay(earliest).getDay()+7)%7);
        year++;
      } while(earliest>last);
      date.min=first>today?first:today;date.max=last;
      if(changeProgramme || !date.dataset.initialized){
        const starting=date.value>=date.min && date.value<=last ? date.value : earliest;
        const proposed=addDays(starting,(gardenDay()-atDay(starting).getDay()+7)%7);
        date.value=proposed<=last?proposed:earliest;
      }
      form.elements.time.value=data.booking.times[product.index];
      Array.from(form.elements.time.options).forEach((o,i) => {o.disabled=i!==product.index});
      const wrong=date.value && atDay(date.value).getDay()!==gardenDay();
      date.setCustomValidity(wrong?'Choose a '+(product.index===0?'Saturday':'Wednesday')+' for this shift.':'');
    }
    date.dataset.initialized='true';
  }
  function bookingSummary() {
    const date=form.elements.date.value;
    if(!date)return 'Choose a date to review the visit.';
    const span=data.booking.durations[product?.index || 0] || data.booking.durations[0];
    const start=readableDay(date);
    if(form.elements.time)return bookingTitle()+' · '+start+' at '+form.elements.time.value+' · '+span+' min · '+data.booking.location;
    const end=addDays(date, data.id==='p29'?span:span-1);
    return bookingTitle()+' · '+start+' – '+readableDay(end)+' · '+(data.id==='p29'?'2 guests · 2 nights':span+' days');
  }
  const escCal = str => String(str).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
  function calTime(date, clock, delay) {
    const [year,month,day]=date.split('-').map(Number);
    const [h,m]=clock.split(':').map(Number);
    const wall=Date.UTC(year,month-1,day,h,m);
    let utc=wall;
    const zone=data.booking.zone;
    if(zone){
      const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      for(let i=0;i<3;i++){
        const parts=Object.fromEntries(formatter.formatToParts(new Date(utc)).map(p=>[p.type,p.value]));
        const difference=wall-Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute);
        if(!difference)break;
        utc+=difference;
      }
    }
    return new Date(utc+delay*60000).toISOString().slice(0,19).replace(/[-:]/g,'')+(zone?'Z':'');
  }
  // RFC 5545 allows 75 bytes per physical line, including continuation whitespace.
  function foldCalendarLine(line) {
    const enc=new TextEncoder();let result='',used=0;
    for(const ch of line){
      const len=enc.encode(ch).length;
      if(used+len>74){result+='\r\n ';used=1}
      result+=ch;used+=len;
    }
    return result;
  }
  function calendar() {
    const date=form.elements.date.value,time=form.elements.time?.value;
    const span=data.booking.durations[product?.index || 0] || data.booking.durations[0];
    const days=d=>d.replace(/-/g,'');
    const start=time?'DTSTART:'+calTime(date,time,0):'DTSTART;VALUE=DATE:'+days(date);
    const end=time?'DTEND:'+calTime(date,time,span):'DTEND;VALUE=DATE:'+days(addDays(date,span));
    const summary=data.name+' / '+bookingTitle();
    const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Design Gallery//Studio Visits//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',
      'UID:'+data.id+'-'+selected()+'-'+days(date)+'-'+(time||'stay').replace(':','')+'@design-gallery.local',
      'DTSTAMP:'+new Date().toISOString().slice(0,19).replace(/[-:]/g,'')+'Z',start,end,
      'SUMMARY:'+escCal(summary),'LOCATION:'+escCal(data.booking.location),
      'DESCRIPTION:'+escCal(bookingSummary()+'\n'+shortFacts()+'\nSample itinerary.'),'END:VEVENT','END:VCALENDAR'];
    const label=bookingSummary();
    file(data.id+'-'+date+'.ics',lines.map(foldCalendarLine).join('\r\n')+'\r\n','text/calendar;charset=utf-8');
    remember({summary:label,date,time,choice:selected()});
    receipt.textContent='Calendar pass created. '+label+'.';
  }
  function briefing() {
    const subject=form.elements.subject.value.trim(),note=form.elements.note.value.trim();
    const lines=[data.name,text('#offer .lp-label'),'','Reference / '+name(),factLine(),'',
      form.elements.subject.labels[0].childNodes[0].textContent,subject,'',form.elements.note.labels[0].childNodes[0].textContent,note,'',
      'For the first conversation',...methodNotes()];
    const filename=data.id+'-project-brief.txt';
    file(filename,lines.join('\n'));
    remember({subject,note,reference:name(),summary:'Brief prepared for '+subject+'.'});
    receipt.textContent='Brief prepared for '+subject+'. Your reference is '+name()+'.';
  }
  function methodNotes() {
    const groups=[...document.querySelectorAll('.lp-entries>div,.lp-flaps details,.lp-page')];
    return groups.map(el => Array.from(el.children).map(x=>x.textContent.trim()).join(' — '));
  }
  function refresh() {
    editableFields();
    const photo=offer.querySelector('[data-lp-item-photo]');
    const specimen=offer.querySelector('[data-lp-item-spec]');
    if(photo || specimen){
      let src=product?.choice?.image, item=name(), detail=product?.choice?.facts?.find(([k])=>k==='Price')?.[1]||'';
      if(data.id==='p33'){
        item=form.elements.market.value;detail=shopping[item][0];
        src='assets/originals/p33-'+(Object.keys(shopping).indexOf(item)+1)+'.webp';
      }
      if(data.id==='p12'){item='Crescent / '+name();detail='$38'}
      if(data.id==='p14')item='Pro Status / '+name();
      if(data.id==='p03')item='Bench arm / '+name();
      if(data.id==='luma'){src=selected()==='amber'?'assets/luma-amber.webp':'assets/luma-studio.webp';item='Luma 02 / '+name();detail='€148'}
      if(photo && src && photo.getAttribute('src')!=='../'+src)photo.src='../'+src;
      if(specimen){
        const field=specimen.parentElement.dataset.fact;
        let value=facts().find(([label])=>label===field)?.[1] || name();
        if(data.id==='p33')value=shopping[item][1]==='a'?'New arrivals':'Sale';
        specimen.textContent=value;
      }
      offer.querySelector('[data-lp-item-name]').textContent=item;
      offer.querySelector('[data-lp-item-detail]').textContent=detail;
    }
    if(!review)return;
    let summary=shortFacts();
    if(data.kind==='booking'){
      setupDate();summary=bookingSummary();
      const date=form.elements.date.value;
      offer.querySelector('[data-lp-pass-day]').textContent=date?date.slice(-2):'—';
      offer.querySelector('[data-lp-pass-month]').textContent=date?atDay(date).toLocaleDateString('en-GB',{month:'short',year:'numeric'}):'';
    }
    if(data.kind==='lamp')summary='Luma 02 + charging cable · '+name()+' · €148';
    if(data.kind==='shop')summary=(data.id==='p03'?'Desktop bench arm':data.id==='p14'?'Pro Status':name())+' · '+summary;
    if(data.id==='p51')summary=product.takeaway().length+' of 9 ingredients left to buy';
    if(data.id==='p19'){const n=product.takeaway().length;summary=n?n+' saved reference'+(n===1?'':'s'):'Your contact sheet is empty. Pin a reference to start.'}
    if(data.id==='p06')summary=text('[data-rate]')+' · Quote '+text('[data-quote]');
    if(data.id==='p18'){const log=product.read('cleans',{})[selected()];summary=log?'Completed at '+log.time+' · '+log.jobs.join(' / '):'No run saved for '+name()+'. Run a cycle to create the report.'}
    if(data.id==='p41')summary=text('[data-sofa-total]');
    if(data.id==='p34')summary=text('[data-bright-label]')+' · '+text('[data-warm-label]');
    if(data.id==='p49')summary=text('[data-slice-summary]');
    if(data.id==='p57')summary='Mara Lin · Low Tide · 3:56';
    review.textContent=summary;
  }
  function shop() {
    if(data.id==='p33'){
      const item=form.elements.market.value, [price,code]=shopping[item];
      view(code);product.add(item,price);return;
    }
    if(data.id==='p12'){product.add('Crescent / '+name(),'$38');return}
    product.primary();
  }
  function takeaway() {
    let lines=[data.name+' / '+data.documentTitle,'',name(),factLine(),'',product.choice.story,'',...methodNotes()];
    let filename=data.exportName+'-'+selected()+'.txt',type='text/plain;charset=utf-8',contents;
    const note=form.elements.note?.value.trim(),current=selected();
    switch(data.id){
      case 'p01': case 'p36': case 'p43': {
        const cell=s=>'"'+String(s).replace(/"/g,'""')+'"';
        const rows=[['Period','Metric','Value'],...facts().map(([k,v])=>[name(),k,v])];
        filename=data.exportName+'-'+current+'.csv';type='text/csv;charset=utf-8';contents=rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';break;
      }
      case 'p51': {
        const list=product.takeaway();
        lines=['Mise / Lemon roast chicken','Serves four · 75 minutes','','Still to buy',...(list.length?list.map(x=>'[ ] '+x):['Everything on the checklist is ready.'])];
        filename='Mise-shopping-list.txt';break;
      }
      case 'p19': {
        const pins=product.takeaway();
        if(!pins.length){receipt.textContent='Pin a reference in the library to create your contact sheet.';return}
        const safe=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
        const plates=pins.map(name=>{
          const record=data.boardPrint[name];
          return '<figure><img alt="'+safe(name)+'" src="'+record.image+'"><figcaption><strong>'+safe(name)+'</strong><small>'+safe(record.tags)+'</small></figcaption></figure>';
        }).join('');
        const css='*{box-sizing:border-box}body{margin:0 auto;padding:5vw;max-width:1380px;background:#eee9dc;color:#302f29;font:16px system-ui,sans-serif}header{padding:0 0 1em;border-bottom:2px solid;margin-bottom:2em}header p{font:12px monospace}h1{font:500 clamp(36px,6vw,82px)/1 Georgia,serif;letter-spacing:-.05em;margin:.2em 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:20px}figure{margin:0;break-inside:avoid}img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}figcaption{padding:9px 0;border-bottom:1px solid}small{display:block;padding-top:5px}@media print{body{padding:0}main{grid-template-columns:repeat(3,1fr)}}';
        contents='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pinfield · My contact sheet</title><style>'+css+'</style></head><body><header><p>Pinfield / Saved references</p><h1>My contact sheet</h1></header><main>'+plates+'</main></body></html>';
        type='text/html;charset=utf-8';filename='Pinfield-contact-sheet.html';break;
      }
      case 'p57':
        lines=['Mara Lin / Low Tide','Digital liner · 3:56','',...product.takeaway()];filename='Mara-Lin-Low-Tide-lyrics.txt';break;
      case 'p40': {
        const memory=form.elements.memory.value.trim();
        product.memory(memory);lines=['Pip Loop / My pocket card','Mood · '+name(),'Orange cord / dot-matrix face','','Memory',memory];break;
      }
      case 'p10': case 'p11':
        lines=[data.name+' / '+data.documentTitle,new Date().toLocaleDateString('en-GB'),'',name(),factLine(),'','My note',note];break;
      case 'p06': {
        const token=value('[data-token]'),amount=Number(value('[data-amount]'));
        if(!Number.isFinite(amount)||amount<=0){receipt.textContent='Enter a positive amount in the wallet to create a quote.';return}
        const unit=product.index?token:'USD',fee=(amount*.008).toLocaleString('en-US',{maximumFractionDigits:8});
        lines=['Lilt Wallet / Illustrative exchange slip',name(),'Amount · '+amount+' '+unit,text('[data-rate]'),'Fee · 0.8% ('+fee+' '+unit+')','Quoted output · '+text('[data-quote]')];break;
      }
      case 'p37':
        lines=['Post by Rail / '+name(),factLine(),'',product.choice.story,'',...(product.choice.letter||[]).flatMap(p=>[p,''])];break;
      case 'p18': {
        const log=product.read('cleans',{})[current];
        if(!log){receipt.textContent='Run the selected room once to create its dock report.';return}
        lines=['Dot Domestic / Dock log',name(),factLine(),'','Run completed · '+log.time,...log.jobs.map(j=>'Complete · '+j)];break;
      }
      case 'p34': case 'p49': case 'p41': {
        const spec=data.id==='p49'?product.slice():data.id==='p41'?{...product.sofa(),width:facts()[0][1]}:
          {scene:name(),brightnessPercent:Number(value('[data-bright]')),warmthKelvin:Number(value('[data-warm]'))};
        filename=data.exportName+'-'+current+'.json';type='application/json';contents=JSON.stringify(spec,null,2);break;
      }
      default:
        if(['p16','p05','p09','p46','p53','p02'].includes(data.id))lines.push('','Observation / _______________________________','Date / ___________________');
    }
    file(filename,contents??lines.join('\n')+'\n',type);
    if(note){const old=localRecord();remember({...old,notes:{...old.notes,[current]:note}})}
    receipt.textContent='File ready · '+filename;
  }
  function openEditor(target) {
    if(target==='clean'){product.primary();refresh();return}
    const [selector,code]=notices[target]||[];
    if(code)view(code);
    const input=selector&&find(selector);
    if(input){input.scrollIntoView({block:'center'});input.focus({preventScroll:true})}
  }
  function lamp() {
    const method=form.elements.collection.value,summary='Luma 02 reading set · '+name()+' · €148 · '+method;
    file('Luma-02-reservation.txt',[summary,'','Brushed aluminium lamp and charging cable.','Sample reservation stored on this device.'].join('\n'));
    remember({summary,choice:selected(),method});
    receipt.textContent='Reading set reserved on this device. '+summary+'.';
  }
  bindTabs();
  if(data.kind==='master')return;
  const prior=localRecord();
  if(data.kind==='brief'){
    form.elements.subject.value=prior.subject||'';form.elements.note.value=prior.note||'';
  }else if(form.elements.note){form.elements.note.value=prior.notes?.[selected()]||''}
  if(form.elements.memory)form.elements.memory.value=product.read('memory','');
  if(prior.summary)receipt.textContent='Last saved on this device · '+prior.summary;
  let lastChoice=selected();
  form.elements.choice?.addEventListener('change',e=>{
    view(e.target.value);
    if(data.kind==='booking')setupDate(true);
    refresh();
  });
  form.elements.market?.addEventListener('change',e=>view(shopping[e.target.value][1]));
  new MutationObserver(()=>{
    if(lastChoice!==selected() && data.kind==='export' && form.elements.note){
      form.elements.note.value=localRecord().notes?.[selected()]||'';
    }
    lastChoice=selected();
    if(data.id==='p33'){
      const field=form.elements.market;
      if(shopping[field.value][1]!==selected())field.value=Object.keys(shopping).find(k=>shopping[k][1]===selected());
    }
    if(data.id==='p27')setupDate(true);
    refresh();
  }).observe(document.body,{attributes:true,attributeFilter:['data-selected','data-light','data-project']});
  if(data.id==='p33' && selected()==='b')form.elements.market.value='Desk clock';
  offer.querySelector('[data-lp-edit]')?.addEventListener('click',e=>openEditor(e.currentTarget.dataset.lpEdit));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    for(const input of form.querySelectorAll('textarea[required],input[required]:not([type=date])')){
      if(!input.value.trim()){input.setCustomValidity('Add a few words to continue.');input.reportValidity();return}
    }
    ({shop,booking:calendar,lamp,brief:briefing,export:takeaway}[data.kind])();
    refresh();
  });
  document.addEventListener('input',e=>{
    if(e.target.matches('[required]') && e.target.type!=='date')e.target.setCustomValidity('');
    if(e.target===form.elements.choice || e.target===form.elements.market)return;
    if(e.target.matches('[data-memory] input') && form.elements.memory)form.elements.memory.value=e.target.value;
    refresh();
  });
  document.addEventListener('change',()=>refresh());
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-pin],[data-ingredient],[data-close]'))refresh();
  });
  if(data.id==='p40'){
    document.addEventListener('submit',e=>{
      if(e.target.matches('[data-memory]'))form.elements.memory.value=product.read('memory','');
    });
  }
  refresh();
})();
