(() => {
  const $ = (sel) => document.querySelector(sel),
    all = (sel) => [...document.querySelectorAll(sel)];
  const drawer = $('[data-drawer]'),
    rail = $('#rail'),
    scrim = $('[data-scrim]');
  const narrow = matchMedia('(max-width:800px)');
  function menu(on, restore = true) {
    if (!drawer) return;
    document.body.classList.toggle('drawer-open', on);
    drawer.setAttribute('aria-expanded', String(on));
    scrim.hidden = !on;
    if (on) {
      rail.removeAttribute('inert');
      $('main').setAttribute('inert', '');
      $('.mobile-bar').setAttribute('inert', '');
      $('[data-drawer-close]').focus();
      document.body.style.overflow = 'hidden';
    } else {
      $('main').removeAttribute('inert');
      $('.mobile-bar').removeAttribute('inert');
      document.body.style.overflow = '';
      if (narrow.matches) rail.setAttribute('inert', '');
      else rail.removeAttribute('inert');
      if (restore && narrow.matches) drawer.focus();
    }
  }
  if (drawer) {
    menu(false, false);
    drawer.onclick = () => menu(true);
    $('[data-drawer-close]').onclick = () => menu(false);
    scrim.onclick = () => menu(false);
    narrow.addEventListener('change', () => menu(false, false));
    window.addEventListener('pageshow', () => menu(false, false));
    document.addEventListener('keydown', (e) => {
      if (!document.body.classList.contains('drawer-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        menu(false);
      }
      if (e.key === 'Tab') {
        const controls = [...rail.querySelectorAll('button,a')];
        const index = controls.indexOf(document.activeElement);
        if (e.shiftKey && index === 0) {
          e.preventDefault();
          controls.at(-1).focus();
        }
        if (!e.shiftKey && index === controls.length - 1) {
          e.preventDefault();
          controls[0].focus();
        }
      }
    });
  }
  const projects = all('.project');
  if (projects.length) {
    const groups = all('[data-group-filter]'),
      devices = all('[data-device]'),
      url = new URL(location.href);
    let group = url.searchParams.get('group') || 'all',
      device = url.searchParams.get('screen') || 'desktop';
    if (!groups.some((b) => b.dataset.groupFilter === group)) group = 'all';
    if (!['desktop', 'mobile'].includes(device)) device = 'desktop';
    const target = document.getElementById(url.hash.slice(1));
    if (target?.matches('.project') && group !== 'all' && target.dataset.group !== group) group = 'all';
    const spans = [7, 5, 5, 7, 4, 4, 4, 7, 5, 6, 6, 5, 7];
    function src(project) {
      const d = project.dataset;
      const img = project.querySelector('.cover'),
        path = 'previews/' + d.variant + '-' + d.state + '-' + device + '.webp';
      if (img.getAttribute('src') !== path) img.src = path;
      const href = 'examples/' + d.variant + '.html?' + new URLSearchParams({ [d.param]: d.state });
      project.querySelectorAll('.live,.project-name').forEach((a) => a.setAttribute('href', href));
      const label = JSON.parse(d.states).find((v) => v[0] === d.state)?.[1] || '';
      const flip = project.querySelector('[data-flip]');
      flip.title = 'Сейчас ' + label + '. Сменить состояние';
      flip.setAttribute(
        'aria-label',
        project.querySelector('.project-name').textContent + '. ' + flip.title,
      );
    }
    function paint() {
      document.body.dataset.view = device;
      let n = 0;
      projects.forEach((project) => {
        const shown = group === 'all' || project.dataset.group === group;
        project.hidden = !shown;
        if (shown) {
          project.dataset.span = spans[n++ % spans.length];
          src(project);
        }
      });
      groups.forEach((b) => b.setAttribute('aria-pressed', String(group === b.dataset.groupFilter)));
      devices.forEach((b) => b.setAttribute('aria-pressed', String(device === b.dataset.device)));
      $('#gallery-status').textContent = 'Показано проектов — ' + n;
    }
    function write() {
      paint();
      const u = new URL(location.href);
      if (group === 'all') u.searchParams.delete('group');
      else u.searchParams.set('group', group);
      if (device === 'desktop') u.searchParams.delete('screen');
      else u.searchParams.set('screen', device);
      if (u.hash && document.getElementById(u.hash.slice(1))?.hidden) u.hash = '';
      history.replaceState(null, '', u);
    }
    groups.forEach(
      (b) =>
        (b.onclick = () => {
          group = b.dataset.groupFilter;
          write();
        }),
    );
    devices.forEach(
      (b) =>
        (b.onclick = () => {
          device = b.dataset.device;
          write();
        }),
    );
    projects.forEach(
      (project) =>
        (project.querySelector('[data-flip]').onclick = () => {
          const choices = JSON.parse(project.dataset.states),
            i = choices.findIndex((v) => v[0] === project.dataset.state);
          project.dataset.state = choices[(i + 1) % choices.length][0];
          src(project);
          $('#gallery-status').textContent =
            project.querySelector('.project-name').textContent +
            ' · ' +
            choices[(i + 1) % choices.length][1];
        }),
    );
    paint();
  }
  const copy = $('[data-copy]');
  if (copy) {
    all('[data-install]').forEach(
      (b) =>
        (b.onclick = () => {
          const which = b.dataset.install;
          $('#command code').textContent = $('#cmd-' + which).content.textContent;
          all('[data-install]').forEach((v) => v.setAttribute('aria-pressed', String(v === b)));
          $('#copy-result').textContent = '';
        }),
    );
    copy.onclick = async () => {
      const code = $('#command code');
      try {
        await navigator.clipboard.writeText(code.textContent);
        $('#copy-result').textContent = 'Скопировано';
      } catch {
        const r = document.createRange();
        r.selectNodeContents(code);
        const sel = getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        $('#copy-result').textContent = 'Команды выделены для копирования';
      }
    };
  }
})();
