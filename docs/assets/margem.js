(() => {
  const projects={
    tide:{name:'Tide House',code:'.01',number:'01 / 02',place:'Foz do Arelho',year:'2025',area:'148 m²',materials:'Concrete & cedar',kind:'Coastal residence',story:'A long concrete roof follows the dune line. Cedar screens open the living rooms to a sheltered terrace facing the Atlantic.',image:'tide-house',alt:'Long concrete and cedar residence overlooking Atlantic dunes'},
    clay:{name:'Clay Court',code:'.02',number:'02 / 02',place:'Évora',year:'2024',area:'96 m²',materials:'Terracotta brick & lime plaster',kind:'Courtyard studio',story:'Brick walls fold around a planted courtyard. A narrow pool reflects daylight back into the studio and the shaded passage.',image:'clay-court',alt:'Terracotta brick courtyard with an olive tree and a reflecting pool in Évora'}
  };
  const dialog=document.querySelector('.project-dialog'), canvas=document.querySelector('#floorplan');
  let selected=new URLSearchParams(location.search).get('project')==='clay'?'clay':'tide';
  function draw(){if(canvas)drawFloorPlan(canvas,selected)}
  function render(){
    const p=projects[selected];
    document.body.dataset.project=selected;
    document.querySelectorAll('[data-fact]').forEach(el=>el.textContent=p[el.dataset.fact]);
    document.querySelectorAll('[data-project-photo]').forEach(img=>{img.src='../assets/'+p.image+'.webp';img.alt=p.alt});
    document.querySelectorAll('button[data-project]').forEach(b=>b.setAttribute('aria-pressed',String(selected===b.dataset.project)));
    if(canvas)canvas.setAttribute('aria-label',selected==='tide'?'Tide House plan with a linear living wing facing a terrace':'Clay Court plan around a central patio and pool');
    draw();
  }
  document.querySelectorAll('button[data-project]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.project;render()}));
  document.querySelector('[data-dossier]').addEventListener('click',()=>dialog.showModal());
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
  render();if(canvas){new ResizeObserver(draw).observe(canvas);document.fonts.ready.then(draw)}
})();
