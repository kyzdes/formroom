window.DesignWidgets=(()=>{
  function setup(api) {
    const {s,esc,asset}=api,host=document.querySelector('[data-workspace]');
    let ctx,source,amp,offset=s.id==='p57'?102:0,start=0,playing=false,timer=0,track=0,previousChoice=-1,workStart=0,workHandle=0,elapsed=0,cooking=false,recipeStep=0;
    let query='',token='ETH',walletAmount=null;
    const nowSongs=[['Low Tide',236],['Salt Line',196],['Nocturne Quay',212],['Half Moon',188]];
    const vinylSongs=[['After Dark',125],['Blue Rain',143]];
    const songs=s.id==='p57'?nowSongs:vinylSongs;
    const lyrics=['The quay turns silver in the light','A thread of foam unwinds the night','The tide takes back the harbour line','And leaves a little morning behind.'];
    const ingredients=['1 whole chicken','2 lemons','4 garlic cloves','2 tbsp olive oil','4 thyme sprigs','1 onion','400 g waxy potatoes','1 tsp salt','Black pepper'];
    const steps=['Heat the oven to 200°C. Wash the produce and pat the chicken dry with paper towel.','Halve the lemons and onion. Put one lemon half, garlic and thyme in the cavity.','Rub the chicken with olive oil, salt and pepper.','Cut the potatoes and arrange them around the chicken with the remaining lemon and onion.','Roast until the thickest meat reaches 74°C. Use a food thermometer and extend cooking if needed.','Rest for 10 minutes, then carve and serve with the potatoes and pan juices.'];
    const earlierPins=[
      ['Fluted glass','glass amber bottle still life','p28-1'],['Road shoe','object footwear trainer','p26-1'],['Arco chair','ash chair wool furniture','p54-1'],
      ['Crescent bag','bag oxblood fabric','p35-1'],['Celadon bowl','ceramic clay glaze','p32-2'],['Print pleats','print texture white','p04-1'],
      ['Cedar court','architecture daylight courtyard','p15-1'],['Textile mill','brick loft industrial architecture','p47-1'],['Dining alcove','lighting interior table','p23-2'],
      ['Harbour bath','water wood Copenhagen','p44-1'],['Kyoto house','cedar timber garden','p25-1'],['Alpine cabin','forest wood mountain','p29-1']];
    const searchBank = s.archive ? [...s.archive, ...earlierPins] : earlierPins;
    const by=(sel)=>host?.querySelector(sel);
    const time=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0');
    const local=k=>api.get(k,[]);
    function musicTime(){return playing?Math.min(songs[track][1],offset+ctx.currentTime-start):offset}
    function paintMusic(){
      const t=musicTime();if(!by('[data-time]'))return;
      by('[data-time]').textContent=time(t);by('[data-seek]').value=t;by('[data-play]').textContent=playing?'Pause':'Play';
      const main=document.querySelector('[data-primary]');main.textContent=playing?'Pause':'Play';main.setAttribute('aria-pressed',String(playing));
      if(playing&&t>=songs[track][1]){stopMusic();offset=0;paintMusic()}
    }
    function stopMusic(){
      if(playing){offset=musicTime();playing=false;try{source.stop()}catch(_){}source.disconnect();clearInterval(timer)}
    }
    const sampleCache=new Map();
    function sample(n){
      if(sampleCache.has(n))return sampleCache.get(n);
      const sr=22050,len=8*sr,buf=ctx.createBuffer(1,len,sr),d=buf.getChannelData(0),roots=[130.81,146.83,110,164.81];
      const root=roots[n%4],tau=Math.PI*2;
      for(let j=0;j<len;j++){const t=j/sr,k=Math.floor(t*2),u=t*2-k,b=t%2,f=root*[1,1.1892,1.4983,1.7818][Math.floor(k/4)%4];
        const gate=Math.min(1,t/.06,(8-t)/.1);const bass=.12*Math.sin(tau*root/2*t)*(.6+.4*Math.cos(tau*t/2));
        const melody=.13*Math.sin(tau*f*(k%3===0?2:1)*u/2)*Math.min(1,u/.045)*Math.exp(-3*u);
        d[j]=gate*(bass+melody+.045*Math.sin(tau*(root*1.498)*t)*(.5+.5*Math.sin(tau*t/8))+.017*Math.sin(tau*f*4*b)*Math.exp(-3*b));
      }sampleCache.set(n,buf);return buf;
    }
    async function toggleMusic(){
      if(playing){stopMusic();paintMusic();return}
      try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();await ctx.resume();
        if(playing)return;amp=amp||ctx.createGain();amp.gain.value=.72;amp.disconnect();amp.connect(ctx.destination);
        source=ctx.createBufferSource();source.buffer=sample(track);source.loop=true;source.connect(amp);
        start=ctx.currentTime;source.start(start,offset%8);playing=true;clearInterval(timer);timer=setInterval(paintMusic,200);paintMusic();
      }catch(_){api.say('Audio could not start. Try Play again.')}
    }
    function changeTrack(n){const resume=playing;stopMusic();track=(n+songs.length)%songs.length;offset=0;
      if(s.id==='p11'&&api.i!==track){api.select(track);if(resume)toggleMusic();return}
      draw();if(resume)toggleMusic();
    }
    function player(){
      if(s.id==='p11'&&api.i!==previousChoice){stopMusic();track=api.i;offset=0}
      previousChoice=api.i;
      const title=songs[track][0],image=asset(s.art[track%s.art.length]);
      const queue=songs.map((r,j)=>[r,j]).filter(([,j])=>j!==track);
      host.innerHTML='<div class="music-player"><div class="music-pair"><img src="'+image+'" alt="Original record sleeve"><div><small>'+(s.id==='p57'?'Mara Lin':'Needle Library')+'</small><h2>'+esc(title)+'</h2><div class="music-controls"><button data-prev aria-label="Previous track">‹</button><button data-play>Play</button><button data-next aria-label="Next track">›</button></div></div></div><input type="range" data-seek aria-label="Playback position" min="0" max="'+songs[track][1]+'" value="'+Math.floor(offset)+'"><div class="music-time"><span data-time></span><span>'+time(songs[track][1])+'</span></div><hr class="rule"><div data-record-panel></div></div>';
      if(s.id==='p57'){by('[data-record-panel]').innerHTML=api.i?'<h3>Up next</h3>'+queue.map(([r,n])=>'<button data-track="'+n+'">'+esc(r[0])+' · '+time(r[1])+'</button>').join(' '):'<h3>Lyrics</h3><p>'+lyrics.join('<br>')+'</p>'}
      else by('[data-record-panel]').innerHTML='<p>'+esc(api.o.story)+'</p>';
      by('[data-play]').onclick=toggleMusic;by('[data-prev]').onclick=()=>changeTrack(track-1);by('[data-next]').onclick=()=>changeTrack(track+1);
      host.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>changeTrack(+b.dataset.track));
      by('[data-seek]').oninput=e=>{const resume=playing;stopMusic();offset=Number(e.target.value);paintMusic();if(resume)toggleMusic()};
      paintMusic();
    }
    function wallet(){
      const rates={ETH:2400,BTC:64000,USDC:1};
      if(walletAmount===null)walletAmount=api.i?0.1:250;
      host.innerHTML='<div class="wallet"><div class="widget-bar"><strong>Lilt Wallet</strong><small>Sample quote</small></div><div class="amounts"><label>Amount<input type="number" min="0" step="any" aria-label="Amount" data-amount></label><label>Asset<select data-token aria-label="Token">'+Object.keys(rates).map(k=>'<option>'+k+'</option>').join('')+'</select></label></div><hr class="rule"><p><span class="coin">'+({ETH:'Ξ',BTC:'₿',USDC:'$'}[token])+'</span><span data-rate></span></p><p class="display-num" data-quote></p><p class="small-print">Illustrative fee 0.8%</p></div>';
      by('[data-token]').value=token;by('[data-amount]').value=walletAmount;
      const recalc=()=>{let amt=Math.max(0,Number(walletAmount)||0);const total=api.i?amt*rates[token]*.992:amt/rates[token]*.992;by('[data-quote]').textContent=api.i?'$'+total.toFixed(2):Number(total.toFixed(6))+' '+token;by('[data-rate]').textContent='1 '+token+' = $'+rates[token].toLocaleString('en-US');api.quote=by('[data-quote]').textContent;api.walletToken=token;api.walletRate=rates[token];api.paintMetrics()};
      by('[data-amount]').oninput=e=>{walletAmount=e.target.value;recalc()};by('[data-token]').onchange=e=>{token=e.target.value;wallet()};recalc();
    }
    function wellness(){
      const i=api.i;
      host.innerHTML='<div class="well-top"><strong>Calmly</strong><input data-search-well type="search" aria-label="Search dashboard" placeholder="Search"><button data-notice aria-label="Notifications">Bell</button><small>Mira K.</small></div><div class="well-cards"><article class="dark wide"><h3>Mental Health</h3><small class="well-legend"><i></i>Stress '+(i?38:29)+' <i></i>Dopamine '+(i?64:68)+' <i></i>Calm '+(i?74:82)+'</small><div class="barcode" style="--score:'+(i?48:66)+'%"></div></article><article class="dark"><h3>Step Count</h3><canvas class="walk-icon" width="56" height="70" data-walker aria-hidden="true"></canvas><strong class="display-num">'+(i?'6,810':'8,240')+'</strong></article><article><h3>Weekly training appointment</h3><p><span class="trainer-chip"><i>MS</i>M. Silva</span><br>'+(i?'Strength · 09:00':'Mobility · 10:30')+'</p><small>Bring your mat.</small></article><article><h3>Sleep and Recovery</h3><p>'+(i?'79 · 64 · 73%':'86 · 70 · 81%')+'</p><div class="dot-matrix"></div><hr class="rule"><h3>Achievements and Goals</h3><p class="goal-list"><span>Walk 6,000 steps</span><span>Finish mobility</span></p></article><article><h3>Nutrition Tracking</h3><p>Protein 64 g · Carbs 212 g · Fat 58 g</p><div class="gauge"></div><strong>'+(i?'1,640':'1,860')+' kcal</strong></article></div>';
      const walk=by('[data-walker]');if(walk){const c=walk.getContext('2d');c.strokeStyle='#d3e991';c.fillStyle='#e3efab';c.lineWidth=4.5;c.lineCap='round';c.shadowColor='#c9ed75';c.shadowBlur=5;
        c.beginPath();c.arc(32,10,4.8,0,2*Math.PI);c.fill();
        const paths=[[[30,20],[27,32],[23,40]],[[29,24],[38,31],[44,28]],[[28,23],[20,30],[15,29]],[[24,39],[31,49],[40,55]],[[24,40],[19,52],[12,61]]];
        for(const line of paths){c.beginPath();line.forEach(([x,y],n)=>n?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}}
      by('[data-search-well]').oninput=e=>{const q=e.target.value.toLowerCase();host.querySelectorAll('article').forEach(el=>el.hidden=!el.textContent.toLowerCase().includes(q))};
      by('[data-notice]').onclick=()=>api.modal('Notifications','<p>Your next training appointment is listed in your daily dashboard.</p>');
    }
    function meeting(){
      const series=api.i?[2.4,3.8,2.8,4.5,3.3]:[1.5,2.7,1.9,3.4,2.9];
      host.innerHTML='<div class="widget-bar"><strong>Team overview</strong><small>'+esc(api.o.en)+'</small></div><p class="display-num">'+esc(api.o.facts[1][1])+'</p><p>Time in meetings</p><canvas class="chart" data-chart aria-label="Hours by weekday"></canvas><div class="music-time"><span>Monday</span><span>Friday</span></div><hr class="rule"><p>Participation &nbsp; <strong>'+esc(api.o.facts[2][1])+'</strong></p>';
      requestAnimationFrame(()=>{const c=by('[data-chart]');if(c)DesignVisuals.lineChart(c,series,api.s.palette[2],true)});
    }
    function searchItems(){
      const bank=searchBank.slice(api.i?6:0,api.i?12:6),grid=by('[data-pins]');
      const q=query.trim().toLowerCase(),items=bank.filter(r=>(r[0]+' '+r[1]).toLowerCase().includes(q)),saved=local('pins');
      grid.innerHTML=items.length?items.map(([name,,file])=>'<figure><img src="../assets/originals/'+file+'.webp" alt="'+esc(name)+'"><button type="button" data-pin="'+file+'" aria-pressed="'+saved.includes(file)+'">'+esc(name)+(saved.includes(file)?' ✓':' ＋')+'</button></figure>').join(''):'<p>No references match. Try another material.</p>';
      grid.querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{const key=b.dataset.pin;let list=local('pins');list=list.includes(key)?list.filter(k=>k!==key):[...list,key];api.set('pins',list);searchItems()});
    }
    function search(){host.innerHTML='<div class="widget-bar"><strong>Reference library</strong><small>'+esc(api.o.en)+'</small></div><input class="search-input" data-q aria-label="Search references" type="search" placeholder="Search by subject or material"><div class="mini-grid" data-pins></div>';by('[data-q]').value=query;by('[data-q]').oninput=e=>{query=e.target.value;searchItems()};searchItems()}
    function shopping(){
      const list=api.i?[['Desk clock','$42','$60',2],['Fleece jacket','$68','$95',3]]:[['Pleat tote','$48','',0],['Cobalt lamp','$92','',1]];
      host.innerHTML='<div class="widget-bar"><strong>'+esc(api.o.en)+'</strong><small>Turn Market</small></div><div class="mini-grid" style="grid-template-columns:1fr 1fr">'+list.map(([name,price,old,j])=>'<figure><img alt="'+name+'" src="'+asset(s.art[j])+'"><h3>'+name+'</h3><p>'+(old?'<s>'+old+'</s> ':'')+price+'</p><button data-buy="'+name+'" data-price="'+price+'">Add to bag</button></figure>').join('')+'</div>';
      host.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{api.addBag(b.dataset.buy,b.dataset.price);b.textContent='Added';api.say('Added to bag')});
    }
    function clockRead(){return elapsed+(workStart?(Date.now()-workStart)/1000:0)}
    function clockPaint(){const el=by('[data-session-time]');if(el)el.textContent=time(clockRead());const main=document.querySelector('[data-primary]');if(s.kind==='workout'||s.kind==='hike'){main.textContent=workStart?'Pause session':elapsed?'Resume session':s.action;main.setAttribute('aria-pressed',String(!!workStart))}}
    function startSession(){
      if(workStart){elapsed=clockRead();workStart=0;clearInterval(workHandle)}else{workStart=Date.now();clearInterval(workHandle);workHandle=setInterval(clockPaint,300)}
      draw();clockPaint();
    }
    function endSession(){
      const count=Math.round(clockRead());if(!count&&!workStart&&!elapsed)return;
      let log=local('sessions');log.push({name:api.o.en,seconds:count,date:new Date().toLocaleDateString('en-GB')});api.set('sessions',log);workStart=0;elapsed=0;clearInterval(workHandle);draw();api.say('Session saved');
    }
    function session(){
      const hike=s.kind==='hike',saved=local('sessions');
      const route=hike?'<img class="route-photo" src="'+asset(api.o.image)+'" alt="'+esc(api.o.en)+'"><canvas class="route-line" data-route aria-label="Route elevation profile"></canvas>':'<canvas class="chart" data-route aria-label="Session interval pattern"></canvas>';
      host.innerHTML='<div class="widget-bar"><strong>'+esc(api.o.en)+'</strong><small>'+(hike?'Trailhead':'Activity')+'</small></div>'+route+'<div class="workline"><strong class="display-num" data-session-time></strong><button data-session>'+ (workStart?'Pause':elapsed?'Resume':hike?'Start hike':'Start workout')+'</button>'+((workStart||elapsed)?'<button data-finish>Finish &amp; save</button>':'')+'</div>'+(hike?'<p>'+api.o.facts.map(a=>esc(a[1])).join(' · ')+'</p>':'<p>'+esc(api.o.facts[1][1])+' · '+esc(api.o.facts[2][1])+'</p>')+
        (s.id==='p52'?'<hr class="rule"><p><strong>Trailhead weather</strong> &nbsp; '+(api.i?'10°C · Overcast':'12°C · Light cloud')+'</p><h3>Saved routes</h3><div class="workline">'+['Lake Lookout','Glen Path','Stone Col'].map((name,k)=>'<button data-route-card="'+k+'">'+name+'</button>').join('')+'</div>':'')+
        (saved.length?'<p class="small-print">Last saved: '+esc(saved.at(-1).name)+' · '+time(saved.at(-1).seconds)+'</p>':'');
      by('[data-session]').onclick=startSession;if(by('[data-finish]'))by('[data-finish]').onclick=endSession;
      host.querySelectorAll('[data-route-card]').forEach((b,j)=>b.onclick=()=>api.modal(b.textContent,'<img style="width:100%" alt="" src="'+asset(s.art[j+1])+'"><p>'+['7.2 km · 310 m · 2 h 15','5.1 km · 180 m · 1 h 30','8.6 km · 440 m · 3 h'][j]+'</p>'));
      const points=hike?(api.i?[4,8,15,24,33,25,17,15,11]:[2,12,16,32,48,42,57,39,32]):(api.i?[2,5,7,8,7,6,9,6,3]:[3,9,4,10,4,10,3,7,2]);
      requestAnimationFrame(()=>{if(by('[data-route]'))DesignVisuals.lineChart(by('[data-route]'),points,s.palette[2],true)});clockPaint();
    }
    function recipe(){
      const checked=local('ingredients');const stage=cooking||api.i===1;
      host.innerHTML='<div class="recipe-pair"><img src="'+asset(s.art[stage?1:0])+'" alt="Roast chicken with lemon"><div><small>Mise / Recipe</small><h2>Lemon roast chicken</h2><p>4 people · 75 min</p></div></div><hr class="rule">'+(stage?'<h3>Step '+(recipeStep+1)+' of 6</h3><p>'+steps[recipeStep]+'</p><div class="workline"><button data-back '+(!recipeStep?'disabled':'')+'>Back</button><button data-step>'+(recipeStep===5?'Finish cooking':'Next step')+'</button></div>':'<h3>Ingredients · '+checked.length+'/9</h3><div class="recipe-checks">'+ingredients.map((v,i)=>'<label><input type="checkbox" data-ingredient="'+i+'" '+(checked.includes(i)?'checked':'')+'> '+esc(v)+'</label>').join('')+'</div>');
      host.querySelectorAll('[data-ingredient]').forEach(n=>n.onchange=()=>{const i=+n.dataset.ingredient;api.set('ingredients',n.checked?[...new Set([...local('ingredients'),i])]:local('ingredients').filter(x=>x!==i));recipe()});
      if(by('[data-step]')){by('[data-back]').onclick=()=>{recipeStep=Math.max(0,recipeStep-1);recipe()};by('[data-step]').onclick=()=>{if(recipeStep<5){recipeStep++;recipe()}else{api.modal('Cooking complete','<p>The six-step recipe is complete. Your ingredient checklist remains saved on this device.</p>');cooking=false;recipeStep=0;api.select(0)}}}
    }
    function startCooking(){cooking=true;recipeStep=0;api.select(1);recipe()}
    function draw(){if(!host)return;
      ({music:player,wallet,wellness,meeting,search,shopapp:shopping,workout:session,hike:session,recipe}[s.kind]||(()=>{}))();
    }
    function change(){if(s.kind==='wallet')walletAmount=api.i?.10:250;
      if(s.kind==='recipe'){cooking=api.i===1;recipeStep=0}
      if(s.kind==='search')query='';
      if((s.kind==='hike'||s.kind==='workout')&&previousChoice>=0&&previousChoice!==api.i){if(workStart||elapsed){let log=local('sessions');log.push({name:s.choices[previousChoice].en,seconds:Math.round(clockRead()),date:new Date().toLocaleDateString('en-GB')});api.set('sessions',log)}clearInterval(workHandle);workStart=0;elapsed=0}
      if(s.kind!=='music')previousChoice=api.i;
      draw();
    }
    window.addEventListener('pagehide',()=>{stopMusic();clearInterval(workHandle)});
    function takeaway(){
      if(s.kind==='recipe')return ingredients.filter((_,i)=>!local('ingredients').includes(i));
      if(s.kind==='search')return searchBank.filter(row=>local('pins').includes(row[2])).map(row=>row[0]);
      if(s.kind==='music')return lyrics.slice();
      return [];
    }
    return {draw,change,toggleMusic,startSession,startCooking,searchBank,takeaway};
  }
  return {setup};
})();
