(() => {
  const q = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const data = q('#project-data');
  const project = data ? JSON.parse(data.textContent) : null;
  const name = code => project?.choices.find(c => c.code === code)?.en || code;
  const state = () => document.body.dataset.selected || document.body.dataset.project || document.body.dataset.light;
  const choice = code => q('[data-choice="' + CSS.escape(code) + '"],button[data-project="' + CSS.escape(code) + '"]');
  function select(code) {
    const control = choice(code);
    if (control) control.click();
    else if (document.body.hasAttribute('data-light') && state() !== code) q('[data-light-switch]')?.click();
  }
  function reflect() {
    const code = state();
    all('[data-ed-choice]').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.edChoice === code)));
    all('[data-ed-panel]').forEach(p => {p.hidden = p.dataset.edPanel !== code;});
    all('[data-ed-name]').forEach(el => {el.textContent = name(code);});
    all('[data-ed-stem]').forEach(b => {
      const original = q('[data-stem="' + b.dataset.edStem + '"]');
      if (original) b.setAttribute('aria-pressed', original.getAttribute('aria-pressed'));
    });
    const play = q('[data-ed-play]');
    if (play) {
      const on = document.body.dataset.playing === 'true';
      play.textContent = on ? 'Pause the mix' : 'Play the mix';
      play.setAttribute('aria-pressed',String(on));
    }
  }
  if (q('[data-ed-stem]')) all('[data-stem]').forEach(b => new MutationObserver(reflect).observe(b,{attributes:true,attributeFilter:['aria-pressed']}));
  new MutationObserver(reflect).observe(document.body,{attributes:true,attributeFilter:['data-selected','data-project','data-light','data-playing']});
  reflect();
  const box = q('.edition-lightbox');
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-ed-choice')) select(b.dataset.edChoice);
    if (b.hasAttribute('data-ed-primary')) {
      if (b.dataset.edPrimary) select(b.dataset.edPrimary);
      const main=q('[data-primary]') || q('[data-dossier],[data-light-switch],[data-play]');
      const alreadyPlaying=project?.kind==='music' && b.dataset.edPrimary && main?.getAttribute('aria-pressed')==='true';
      if(!alreadyPlaying) main?.click();
    }
    if (b.hasAttribute('data-ed-play')) q('[data-play]')?.click();
    if (b.hasAttribute('data-ed-stem')) q('[data-stem="' + b.dataset.edStem + '"]')?.click();
    if (b.hasAttribute('data-ed-search')) {
      select(b.dataset.edScope || 'a');
      const input = q('[data-q]');
      if (input) { input.value=b.dataset.edSearch; input.dispatchEvent(new Event('input',{bubbles:true})); input.focus(); }
    }
    if (b.hasAttribute('data-ed-zoom') && box) {
      const img = q('img',b), full = q('img',box);
      full.src = img?.currentSrc || img?.src || b.dataset.edImage;
      full.alt = img?.alt || b.dataset.edAlt || '';
      q('[data-ed-caption]',box).textContent = full.alt;
      box.showModal();
    }
    if (b.hasAttribute('data-ed-close')) box?.close();
  });
  if (box) box.addEventListener('click',e => {
    if (e.target !== box) return;
    const r=box.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) box.close();
  });
  all('[data-ed-wipe]').forEach(input => {
    const figure=q('.ed-wipe',input.closest('section'));
    const paint=()=>figure.style.setProperty('--cut',input.value+'%');
    input.addEventListener('input',paint);paint();
  });
  const pacer=q('[data-pacer]');
  if(pacer) {
    const button=q('button',pacer),dial=q('[data-pacer-dial]',pacer),label=q('output',pacer);
    let timer=null, tick=0;
    function stop(){clearInterval(timer);timer=null;pacer.dataset.running='false';button.textContent='Start a cycle';button.setAttribute('aria-pressed','false');label.textContent='Ready';dial.style.setProperty('--phase','0');}
    function show(){const t=tick%10;const inhale=t<4;label.textContent=(inhale?'Breathe in · ':'Breathe out · ')+(inhale?4-t:10-t);dial.style.setProperty('--phase',String(inhale?t/4:(10-t)/6));}
    button.onclick=()=>{if(timer){stop();return;}tick=0;show();pacer.dataset.running='true';button.textContent='Stop cycle';button.setAttribute('aria-pressed','true');timer=setInterval(()=>{tick++;show();},1000);};
    document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  }
  const clock=q('[data-ed-score]');
  if(clock){
    const original=q('[data-clock]');
    const sync=()=>{const [m,s]=original.textContent.split(':').map(Number);clock.style.setProperty('--elapsed',Math.min(100,(m*60+s)*100/32)+'%');};
    new MutationObserver(sync).observe(original,{subtree:true,childList:true,characterData:true}); sync();
  }
})();
