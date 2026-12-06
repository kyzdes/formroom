(() => {
  const duration=32, sampleRate=22050, names=['Swell','Bass','Chimes'];
  const enabled=[true,new URLSearchParams(location.search).get('bass')!=='off',true];
  const buttons=[...document.querySelectorAll('[data-stem]')];
  const waves=[...document.querySelectorAll('[data-wave]')];
  const clock=document.querySelector('[data-clock]'), head=document.querySelector('.playhead');
  const playButton=document.querySelector('[data-play]'), status=document.querySelector('[data-transport-status]');
  let samples, envelopes, context, output, buffers, gains, sources=[];
  let offset=0, startedAt=0, playing=false, starting=false, frame=0;
  const sin=Math.sin, tau=2*Math.PI;
  function generateLoop(){
    if(samples)return;
    const length=sampleRate*duration;
    samples=names.map(()=>new Float32Array(length));
    const roots=[146.832,116.541,174.614,130.813];
    const thirds=[1.189207,1.259921,1.259921,1.259921], fifth=1.498307;
    const bassPattern=[1,1,.749154,1,1.498307,1,1.259921,.749154];
    const bellPattern=[2*fifth,4,2.378414,2*fifth,4.48985,2.519842,4,2*fifth];
    for(let bar=0;bar<4;bar++){
      const f=roots[bar], third=thirds[bar];
      for(let i=0;i<sampleRate*8;i++){
        const t=i/sampleRate, global=bar*8*sampleRate+i, phase=tau*f*t;
        const swell=Math.min(1,t/.62,(8-t)/.8);
        const pulse=.57+.43*(.5-.5*Math.cos(tau*t/4));
        samples[0][global]=swell*pulse*(.116*sin(phase)+.064*sin(phase*third)+.054*sin(phase*fifth)+.025*sin(phase*2.002));
        const step=Math.floor(t), beat=t-step;
        const bassPhase=tau*(f/2)*bassPattern[step]*beat;
        const gate=Math.min(1,beat/.022,(1-beat)/.08);
        samples[1][global]=(.11*sin(bassPhase)+.035*sin(2*bassPhase)+.015*sin(3*bassPhase))*Math.exp(-beat*2.9)*gate;
        const bellStep=Math.floor(t/2), local=t-bellStep*2-.16;
        if(local>0){
          const p=tau*f*bellPattern[(bar+bellStep*2)%8]*local;
          const env=Math.min(1,local/.017,(1.84-local)/.14)*Math.exp(-local*2.9);
          samples[2][global]=env*(.09*sin(p)+.032*sin(2.006*p)+.013*sin(3.97*p));
        }
      }
    }
    const count=1152, per=length/count;
    envelopes=samples.map(data=>{
      const values=new Float32Array(count);let max=0;
      for(let i=0;i<count;i++){
        let peak=0;
        for(let j=Math.floor(i*per);j<Math.floor((i+1)*per);j++)peak=Math.max(peak,Math.abs(data[j]));
        values[i]=peak;max=Math.max(peak,max);
      }
      return {values,max};
    });
  }
  function paintWaves(){
    if(!waves.length)return;
    generateLoop();
    for(const el of waves){
      const track=Number(el.dataset.wave), box=el.getBoundingClientRect();
      if(!box.width||!box.height)continue;
      const dpi=Math.min(2,devicePixelRatio||1);
      el.width=Math.round(box.width*dpi);el.height=Math.round(box.height*dpi);
      const c=el.getContext('2d');c.scale(dpi,dpi);
      const w=box.width,h=box.height,mid=h/2, peaks=envelopes[track];
      c.fillStyle=getComputedStyle(el).color;c.globalAlpha=enabled[track]?.99:.48;
      c.fillRect(0,mid,w,.7);
      for(let x=1;x<w;x+=2.5){
        const start=Math.floor(x/w*peaks.values.length);
        const end=Math.min(peaks.values.length,Math.ceil((x+2.5)/w*peaks.values.length));
        let a=0;for(let i=start;i<end;i++)a=Math.max(a,peaks.values[i]);
        const height=Math.max(.7,a/peaks.max*h*.416);
        c.fillRect(x,mid-height,1.7,height*2);
      }
    }
  }
  function initAudio(){
    if(!context){
      const Audio=window.AudioContext||window.webkitAudioContext;
      context=new Audio();
      output=context.createGain();output.gain.value=.69;output.connect(context.destination);
      gains=names.map((_,i)=>{
        const gain=context.createGain();gain.gain.value=enabled[i]?1:0;
        if(context.createStereoPanner){
          const pan=context.createStereoPanner();pan.pan.value=[-.23,0,.28][i];
          gain.connect(pan);pan.connect(output);
        } else gain.connect(output);
        return gain;
      });
    }
    return context;
  }
  function time(){return playing?(offset+context.currentTime-startedAt)%duration:offset}
  function timeText(elapsed){return '00:'+String(Math.floor(Math.max(0,elapsed))).padStart(2,'0')}
  function paintClock(){
    const t=time();clock.textContent=timeText(t);
    if(head)head.style.left=(t/duration*100)+'%';
    if(playing)frame=requestAnimationFrame(paintClock);
  }
  function showTransport(){
    document.body.dataset.playing=String(playing);
    const label=playing?'Pause':'Play';playButton.setAttribute('aria-label',label);
    playButton.setAttribute('aria-pressed',String(playing));
    playButton.querySelector('[data-play-label]').textContent=label;
    if(status)status.textContent=playing?'Playing':'Paused';
  }
  function showStems(){
    for(const b of buttons){
      const i=Number(b.dataset.stem);
      b.setAttribute('aria-pressed',String(enabled[i]));
      b.querySelector('.stem-state').textContent=enabled[i]?'On':'Off';
      const lane=b.closest('[data-lane]');if(lane)lane.classList.toggle('muted',!enabled[i]);
    }
    const master=document.querySelector('[data-master-download]');
    if(master){
      const active=names.filter((_,i)=>enabled[i]);
      master.disabled=!active.length;
      document.querySelector('[data-mix-summary]').textContent=active.length
        ?active.join(' + ')+' · Stereo WAV · 32 seconds'
        :'Choose at least one stem for the master.';
    }
    paintWaves();
  }
  const master=document.querySelector('[data-master-download]');
  if(master)master.form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!enabled.some(Boolean))return;
    generateLoop();
    const count=samples[0].length,bytes=new ArrayBuffer(44+count*4),data=new DataView(bytes);
    const tag=(at,text)=>{for(let i=0;i<text.length;i++)data.setUint8(at+i,text.charCodeAt(i))};
    tag(0,'RIFF');data.setUint32(4,bytes.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');
    data.setUint32(16,16,true);data.setUint16(20,1,true);data.setUint16(22,2,true);
    data.setUint32(24,sampleRate,true);data.setUint32(28,sampleRate*4,true);
    data.setUint16(32,4,true);data.setUint16(34,16,true);tag(36,'data');data.setUint32(40,count*4,true);
    const pans=[-.23,0,.28].map(p=>(p+1)*Math.PI/4);
    const left=pans.map((a,i)=>enabled[i] ? .69*Math.cos(a) : 0);
    const right=pans.map((a,i)=>enabled[i] ? .69*Math.sin(a) : 0);
    for(let i=0;i<count;i++){
      let l=0,r=0;
      for(let s=0;s<samples.length;s++){l+=samples[s][i]*left[s];r+=samples[s][i]*right[s]}
      data.setInt16(44+i*4,Math.round(Math.max(-1,Math.min(1,l))*32767),true);
      data.setInt16(46+i*4,Math.round(Math.max(-1,Math.min(1,r))*32767),true);
    }
    const url=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'})),a=document.createElement('a');
    const active=names.filter((_,i)=>enabled[i]);a.href=url;a.download='Low-Water-'+active.join('-')+'.wav';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
    document.querySelector('[data-lp-receipt]').textContent='Your master is ready · '+active.join(' + ')+' · Stereo, 22.05 kHz.';
  });
  function pause(){
    if(!playing)return;
    const pos=time();playing=false;offset=pos;
    for(const source of sources){source.stop();source.disconnect()}sources=[];
    cancelAnimationFrame(frame);showTransport();paintClock();
  }
  async function togglePlay(){
    if(playing){pause();return}if(starting)return;
    starting=true;
    try {
      initAudio();await context.resume();generateLoop();
      if(!buffers)buffers=samples.map(s=>{const b=context.createBuffer(1,s.length,sampleRate);b.copyToChannel(s,0);return b});
      startedAt=context.currentTime;
      sources=buffers.map((buffer,i)=>{
        const source=context.createBufferSource();source.buffer=buffer;source.loop=true;source.loopStart=0;source.loopEnd=duration;
        source.connect(gains[i]);source.start(startedAt,offset);return source;
      });
      playing=true;showTransport();paintClock();
    } catch(error){
      const msg=document.createElement('span');msg.className='audio-error';
      msg.setAttribute('role','alert');msg.textContent='Audio could not start. Press Play to try again.';
      if(!document.querySelector('.audio-error'))playButton.after(msg);
    } finally{starting=false}
    if(playing)document.querySelector('.audio-error')?.remove();
  }
  playButton.addEventListener('click',togglePlay);
  for(const b of buttons)b.addEventListener('click',()=>{
    const i=Number(b.dataset.stem);enabled[i]=!enabled[i];
    if(gains)gains[i].gain.setTargetAtTime(enabled[i]?1:0,context.currentTime,.015);
    showStems();
  });
  if(waves.length){const observer=new ResizeObserver(paintWaves);waves.forEach(el=>observer.observe(el.parentElement))}
  window.addEventListener('pagehide',pause);
  showStems();showTransport();paintClock();
})();
