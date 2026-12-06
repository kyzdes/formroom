(() => {
  const body = document.body;
  const modes = {daylight:{name:'Daylight',studio:'luma-studio',room:'luma-room'},
                 amber:{name:'Amber',studio:'luma-amber',room:'luma-room-amber'}};
  let light = new URLSearchParams(location.search).get('light') === 'amber' ? 'amber' : 'daylight';
  const canvas = document.querySelector('#lamp-diagram');
  function diagram() {
    if (!canvas) return;
    const width = canvas.clientWidth, scale = Math.min(devicePixelRatio || 1, 2);
    if (!width) return;
    const height = width * 470/720;
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    const c = canvas.getContext('2d'); c.setTransform(canvas.width/720,0,0,canvas.height/470,0,0);
    const cold = light === 'daylight', glow = cold ? '166,229,233' : '255,177,94';
    const metal='#d2dcd7', fine='#879b99', dim='#566b6b';
    function line(points,color=metal,w=1,dash=[]) {
      c.beginPath(); c.setLineDash(dash); c.strokeStyle=color;c.lineWidth=w;
      points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([]);
    }
    function shape(points,fill,stroke=metal,w=1.15) {
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
      if(fill){c.fillStyle=fill;c.fill()} if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    }
    function oval(x,y,rx,ry,fill,stroke=metal,w=1) {
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
      if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
    }
    function label(t,x,y,color=fine){c.font='12px "IBM Plex Mono",monospace';c.fillStyle=color;c.fillText(t,x,y)}
    for(const [x,y] of [[22,20],[697,20],[22,447],[697,447]]) {
      line([[x-5,y],[x+5,y]],fine);line([[x,y-5],[x,y+5]],fine);
    }
    line([[62,382],[664,382]],fine);line([[132,387],[596,387]],dim,.7);
    line([[478,70],[478,388]],dim,.8,[4,6]);
    line([[118,315],[636,315]],dim,.8,[4,7]);
    const beam=c.createLinearGradient(0,135,0,372);
    beam.addColorStop(0,'rgba('+glow+',0.03)');beam.addColorStop(.8,'rgba('+glow+',0.28)');beam.addColorStop(1,'rgba('+glow+',0.57)');
    shape([[246,135],[367,137],[405,365],[153,365]],beam,null);
    line([[246,136],[153,365]],'rgba('+glow+',.67)',1,[5,5]);line([[367,137],[405,365]],'rgba('+glow+',.67)',1,[5,5]);
    for(let j=0;j<4;j++)line([[111+j*2,365+j*3],[209,352+j*3],[277,368+j*2],[325,350+j*3],[418-j*2,360+j*3]],metal,.8);
    shape([[114,362],[204,345],[273,358],[278,368],[211,355]],'rgba('+glow+',.47)');
    shape([[278,368],[284,355],[327,342],[418,356],[331,351]],'rgba('+glow+',.62)');
    for(let i=0;i<4;i++)line([[146,357+i],[198,348+i*1.6],[227,353+i*1.5]],dim,.6);
    shape([[478,344],[496,340],[335,110],[320,112]],'#313d3e',metal,1.8);
    line([[487,339],[329,114]],fine,1);
    shape([[435,352],[520,352],[520,369],[435,369]],'#30393a',metal,1.6);
    oval(477.5,369,42.5,8,'#30393a',metal,1.4);oval(477.5,351,42.5,8,'#536062',metal,1.5);
    oval(481,345,12,12,'#263032',metal,1.6);oval(481,345,5,5,null,fine,1.1);
    for(let x=441;x<=514;x+=6)line([[x,359],[x,367]],fine,.6);
    shape([[239,116],[376,116],[376,132],[239,132]],'#344041',metal,1.6);
    oval(307.5,131,68.5,12,'#414d4e',metal,1.4);oval(307.5,133,61.5,8,'rgba('+glow+',.62)',metal);
    oval(307.5,116,68.5,12,'#414c4d',metal,1.6);
    line([[246,116],[190,91],[99,91]],fine);label('01  Disc head',96,81,metal);
    line([[488,340],[550,273],[638,273]],fine);label('02  Pivot hinge',539,263,metal);
    line([[166,363],[117,415],[62,415]],fine,.8);label('READING PLANE',64,435);
    line([[594,105],[594,381]],fine,.8);for(const y of [105,381])line([[589,y+4],[599,y-4]],fine);label('A–A',607,236);
  }
  function render() {
    const m=modes[light]; body.dataset.light=light;
    document.querySelectorAll('[data-mode]').forEach(el=>el.textContent=m.name);
    document.querySelectorAll('[data-photo]').forEach(el=>el.src='../assets/'+m[el.dataset.photo]+'.webp');
    const b=document.querySelector('[data-light-switch]'); b.setAttribute('aria-pressed',String(light==='amber'));
    diagram();
  }
  document.querySelector('[data-light-switch]').addEventListener('click',()=>{light=light==='amber'?'daylight':'amber';render()});
  render();
  if(canvas){new ResizeObserver(diagram).observe(canvas);document.fonts.ready.then(diagram)}
})();
