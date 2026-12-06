window.DesignVisuals = (() => {
  const colourSets=[['#7776b8','#bdd3de','#f3d7d2'],['#263f37','#779475','#d4c890'],['#783b59','#d97547','#ffc58c']];
  function drawn(canvas,w,h){
    const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return null;
    const dpi=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.round(b.width*dpi);canvas.height=Math.round(b.height*dpi);
    const c=canvas.getContext('2d');c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);return c;
  }
  function field(canvas,api,t=0){
    const w=580,h=330,c=drawn(canvas,w,h);if(!c)return;
    const {s,i}=api;
    if(s.edition&&s.id==='p05'){
      // A stippled shoreline and upland contours belong to the two field stations.
      c.fillStyle='#232725';c.fillRect(0,0,w,h);
      const coast=x=>i?146+51*Math.cos(x*.013)+19*Math.sin(x*.036):152+39*Math.sin(x*.014)+24*Math.sin(x*.032+1.2)+10*Math.cos(x*.061);
      for(let x=0;x<w;x+=4){
        const shore=coast(x);
        for(let y=0;y<h;y+=4){
          const d=y-shore,grain=(x*13+y*29+(x*y)%43)%97;
          if(d<0&&grain<13){c.fillStyle='#627269';c.fillRect(x,y,2,2);}
          if(d>=0&&(grain<18||(Math.floor(d/7)%4===0&&grain<62))){c.fillStyle=grain<26?'#bf7747':'#a08c68';c.fillRect(x,y,2.6,2.6);}
        }
      }
      for(let j=-4;j<=5;j++){
        c.beginPath();c.strokeStyle=j===0?'#ffc080':j<0?'#71857a':'#997e5c';c.lineWidth=j===0?2:1;
        for(let x=0;x<=w;x+=4){const y=coast(x)+j*18+Math.sin(x*.026+j+t*.23)*Math.abs(j)*2.3;x?c.lineTo(x,y):c.moveTo(x,y);}
        c.stroke();
      }
      c.fillStyle='#f1dbb5';c.font='11px monospace';c.fillText(i?'UPLAND / HIGHLAND':'SHORELINE / COAST',20,26);
      return;
    }
    if(s.edition&&s.id==='p46'){
      // The sample is shown under two different lighting conditions on the test bench.
      c.fillStyle='#252523';c.fillRect(0,0,w,h);
      c.save();c.translate(w*.53,h*.49);c.rotate(i?-.12:-.22);
      const cw=308,ch=188;
      const sheen=c.createLinearGradient(-cw/2,-ch/2,cw/2,ch/2);
      sheen.addColorStop(0,'#615c50');sheen.addColorStop(.45,i?'#dfb28f':'#c6a281');sheen.addColorStop(.58,'#746958');sheen.addColorStop(1,'#a6947d');
      c.fillStyle=sheen;c.fillRect(-cw/2,-ch/2,cw,ch);
      for(let y=-ch/2+5;y<ch/2-4;y+=4)for(let x=-cw/2+4;x<cw/2-4;x+=4){
        const v=(x*13+y*19+(x*y)%31)%73;
        if(Math.abs(v)<(i?31:17)){c.fillStyle='#4d4941a6';c.fillRect(x,y,2,2);}
      }
      if(!i){
        for(let k=0;k<19;k++){
          const x=-130+(k*53)%260,y=-73+(k*29)%143,r=3+(k%4);
          c.fillStyle='#6a6656';c.beginPath();c.ellipse(x,y,r*1.2,r,0,0,Math.PI*2);c.fill();
          c.fillStyle='#e0d4bc';c.fillRect(x-r/2+Math.sin(t*.4)*.8,y-r/2,2,1.5);
        }
      }else{
        c.strokeStyle='#665548';for(let k=0;k<9;k++){c.beginPath();c.moveTo(-72+k*13,45);c.lineTo(23+k*13,-55);c.stroke();}
      }
      c.restore();c.strokeStyle='#c16f3b';c.strokeRect(21,21,w-42,h-42);
      c.fillStyle='#e6aa78';c.font='11px monospace';c.fillText(i?'PANEL 12 / MATERIALS':'HOUSING 08 / WEATHER',32,h-32);
      return;
    }
    if(s.kind==='research'){
      const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
      c.fillStyle=s.id==='p02'?'#ecede4':'#202220';c.fillRect(0,0,w,h);c.fillStyle=s.id==='p02'?'#2c4135':'#ee873f';
      for(let x=0;x<w;x+=4)for(let y=0;y<h;y+=4){
        const xx=x/w,yy=y/h;
        const wave=s.id==='p02'?.48+.24*Math.sin(13*xx+3*Math.cos(yy*5+t)+(i?3:0))+.27*Math.cos(8*yy-xx*4):
          .48+.24*Math.sin(7*xx+6*yy+Math.sin(t+xx*8))+.28*Math.cos(13*Math.hypot(xx-(i?.25:.68),yy-.48));
        if(wave>(bayer[((y/4|0)%4)*4+((x/4|0)%4)]+.5)/16)c.fillRect(x,y,3.1,3.1);
      }return;
    }
    if(s.kind==='sleep'){
      const a=api.active('sleepOn',true),v=Number(api.active('brightness',i?14:62))/100,k=Number(api.active('warmth',i?2200:3100));
      const center=k<2750?'#f49f64':'#f8d6a1';c.fillStyle='#202b37';c.fillRect(0,0,w,h);
      const halo=c.createRadialGradient(w*.51,h*.48,7,w*.51,h*.48,h*.54);halo.addColorStop(0,a?center:'#39434a');halo.addColorStop(1,'#24313c');c.globalAlpha=a?.35+.65*v:.5;c.fillStyle=halo;c.fillRect(0,0,w,h);c.globalAlpha=1;
      c.lineWidth=1;for(let n=0;n<96;n++){const ang=n/96*Math.PI*2-Math.PI/2,r=99,major=n%8===0;c.strokeStyle=n/96<v&&a?'#f3dec0':'#727d82';c.beginPath();c.moveTo(w*.5+Math.cos(ang)*r,h*.5+Math.sin(ang)*r);c.lineTo(w*.5+Math.cos(ang)*(r+(major?12:6)),h*.5+Math.sin(ang)*(r+(major?12:6)));c.stroke()}
      c.textAlign='center';c.fillStyle='#fff6e9';c.font='46px Inter, sans-serif';c.fillText(a?Math.round(v*100)+'%':'Off',w/2,h/2+15);c.font='12px monospace';c.fillText(k+' K',w/2,h/2+40);return;
    }
    const colors=s.id==='p17'?(i?['#a488aa','#ded1c0','#777f9c']:['#777998','#e3c8a4','#98b1a0']):colourSets[i%3];
    const main=c.createLinearGradient(0,0,w,h);colors.forEach((col,j)=>main.addColorStop(j/2,col));c.fillStyle=main;c.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){const px=(.5+.42*Math.sin(t*.32+j*1.8+i*.6))*w,py=(.5+.46*Math.cos(t*.22+j*2))*h;
      const g=c.createRadialGradient(px,py,2,px,py,w*.56);g.addColorStop(0,colors[j%3]+'ec');g.addColorStop(1,colors[j%3]+'00');c.fillStyle=g;c.fillRect(0,0,w,h)}
    if(s.id==='p17'){for(let x=0;x<w;x+=9){const g=c.createLinearGradient(x,0,x+9,0);g.addColorStop(0,'#fff8e977');g.addColorStop(.32,'#fff8e923');g.addColorStop(.84,'#251c3e36');g.addColorStop(1,'#fff9f325');c.fillStyle=g;c.fillRect(x,0,9,h)}}
  }
  function diagram(canvas,api){
    const w=570,h=340,c=drawn(canvas,w,h);if(!c)return;
    const {s,o,i}=api,[ink,,accent]=s.palette;
    const line=(p,col=ink,width=1,dash=[])=>{c.strokeStyle=col;c.lineWidth=width;c.setLineDash(dash);c.beginPath();p.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([])};
    function ring(x,y,r,col=ink,fill=false){c.beginPath();c.arc(x,y,r,0,2*Math.PI);if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=1;c.stroke()}}
    function txt(t,x,y,sz=11){c.fillStyle=ink;c.font=sz+'px "IBM Plex Mono", monospace';c.fillText(t,x,y)}
    for(let x=26;x<w;x+=30)line([[x,25],[x,h-22]],ink+'26',.5);
    for(let y=25;y<h;y+=30)line([[26,y],[w-20,y]],ink+'26',.5);
    for(const [x,y] of [[26,25],[530,25],[26,304],[530,304]]){line([[x-4,y],[x+4,y]]);line([[x,y-4],[x,y+4]])}
    const id=s.id;
    if(id==='p03'||id==='p14'||id==='p23'||id==='p15'){
      line([[55,247],[515,247]],ink,1.5);
      if(id==='p03'){
        const end=i?[413,181]:[299,189];const mid=i?[282,103]:[230,92];
        line([[113,237],[160,147],mid,end],ink,13);for(const p of [[113,236],[160,147],mid,end]){ring(...p,11,ink,true);ring(...p,4,accent,true)}line([end,[end[0]+12,end[1]+12],[end[0]+26,end[1]+7]],accent,4);txt('Two-finger gripper',300,78);line([[345,83],[end[0],end[1]-13]],accent,1,[3,3]);
      }else{const px=id==='p15'?126:id==='p14'?302:178;const y=i?86:117;line([[px,y],[px+33,y],[px+33,y+15],[px,y+15],[px,y]],ink,3);
        c.fillStyle=accent+'69';c.beginPath();c.moveTo(px+19,y+14);c.lineTo(95,245);c.lineTo(414,245);c.closePath();c.fill();line([[px+19,y+14],[95,245]],accent);line([[px+19,y+14],[414,245]],accent);txt(id==='p14'?'Optical throw':'Light path',px+45,y+5)}
    } else if(id==='p41'){
      const count=i+2;for(let j=0;j<count;j++){c.fillStyle=accent+'50';c.strokeStyle=ink;c.fillRect(74+j*120,116,115,92);c.strokeRect(74+j*120,116,115,92);c.strokeRect(78+j*120,122,107,14)}
      line([[74,230],[74+count*120-5,230]]);for(const x of [74,74+count*120-5])line([[x,224],[x,236]]);txt(o.facts[0][1],145,255);
    } else {
      for(let j=0;j<13;j++){const pts=[];for(let k=0;k<=110;k++){const a=k/110*Math.PI*2,rr=23+j*10+8*Math.sin(a*3+j*.22)+9*Math.cos(a*5+i);pts.push([270+Math.cos(a)*rr*1.47,161+Math.sin(a)*rr*.75])}line(pts,ink+'67',.85)}
      const pts=[[64,234],[121,219],[157,179],[218,188],[264,130],[327,150],[382,109],[465,91]];line(pts,accent,4);for(const j of [0,4,7]){ring(...pts[j],5,ink,true);ring(...pts[j],3,'#faf8e8',true)}txt(id==='p09'?'Survey traverse':'Route profile',65,80);
    }
    txt(o.en.toUpperCase(),37,43,12);txt(o.facts[0][0]+' / '+o.facts[0][1],39,287,10);txt('A—'+String(i+1).padStart(2,'0'),474,287,10);
  }
  function lineChart(canvas,values,color='#737fb2',fill=false){
    const w=540,h=115,c=drawn(canvas,w,h);if(!c)return;
    for(let j=1;j<4;j++){c.strokeStyle='#8495a332';c.beginPath();c.moveTo(0,j*h/4);c.lineTo(w,j*h/4);c.stroke()}
    const max=Math.max(...values)*1.1;
    const pts=values.map((v,i)=>[8+i*(w-16)/Math.max(1,values.length-1),h-8-v/max*(h-18)]);
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=3;c.stroke();
    if(fill){c.lineTo(pts.at(-1)[0],h);c.lineTo(pts[0][0],h);c.closePath();c.fillStyle=color+'28';c.fill()}
    pts.forEach(([x,y])=>{c.beginPath();c.fillStyle=color;c.arc(x,y,3,0,Math.PI*2);c.fill()});
  }
  function bind(api){
    const canvas=document.querySelector('[data-field]'),diagramEl=document.querySelector('[data-diagram]');
    let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,handle=0,t=0,last=0;
    const staticHero=['p02','p05'].includes(api.s.id);
    const el=document.querySelector('[data-motion]'),caption=document.querySelector('[data-field-caption]');
    function controls(){
      if(el){el.hidden=staticHero||api.s.kind==='sleep';el.textContent=paused?'Resume motion':'Pause motion';el.setAttribute('aria-pressed',String(paused))}
      if(caption){caption.textContent=api.s.kind==='gradient'?api.o.en+' / Proof':api.s.id==='p17'?(api.i?'Breathe in.':'Find stillness.') :''}
    }
    function animate(stamp=0){cancelAnimationFrame(handle);if(!visible||!canvas)return;
      if(!paused&&!staticHero&&api.s.kind!=='sleep'&&stamp-last>48){t+=.055;last=stamp}
      field(canvas,api,t);
      if(!paused&&!staticHero&&api.s.kind!=='sleep')handle=requestAnimationFrame(animate);
    }
    if(canvas){new ResizeObserver(()=>animate()).observe(canvas);new IntersectionObserver(es=>{visible=es[0].isIntersecting;animate()}).observe(canvas);
      el.addEventListener('click',()=>{paused=!paused;controls();animate()})}
    if(diagramEl)new ResizeObserver(()=>diagram(diagramEl,api)).observe(diagramEl);
    return {update(){controls();if(canvas)animate();if(diagramEl)diagram(diagramEl,api)},palette(){return colourSets[api.i%3]},field,diagram};
  }
  return {bind,lineChart};
})();
