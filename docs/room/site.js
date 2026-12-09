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
  const gallery = $('#gallery');
  if (gallery) {
    const root = gallery.dataset.root || '';
    const projects = [...gallery.querySelectorAll('.project')];
    const topic = $('#gallery-topic');
    const deviceButtons = all('[data-device]');
    const formatButtons = all('[data-format-choice]');
    const params = new URLSearchParams(location.search);
    let group = params.get('group') || 'all';
    const collection = gallery.dataset.collection || 'all';
    let format = collection === 'all' ? params.get('format') || 'all' : collection;
    if (!formatButtons.some(b => b.dataset.formatChoice === format)) format = 'all';
    let device = params.get('screen') === 'mobile' ? 'mobile' : 'desktop';
    let visible = [];
    if (![...topic.options].some((option) => option.value === group)) group = 'all';
    const fragment = document.getElementById(location.hash.slice(1));
    if (fragment?.matches('.project') && fragment.dataset.group !== group) group = 'all';
    if (fragment?.matches('.project') && fragment.dataset.format !== format) format = 'all';

    function updatePreview(project) {
      const data = project.dataset;
      const image = project.querySelector('.cover');
      const base = root + 'wall/' + data.variant + '-' + data.state;
      const revision = data.revision ? '?v=' + data.revision : '';
      const source = base + (device === 'mobile' ? '-mobile.webp' : '.webp') + revision;
      if (image.getAttribute('src') !== source) {
        if (device === 'mobile') image.removeAttribute('srcset');
        else image.srcset = base + '-480.webp' + revision + ' 480w, ' + base + '.webp' + revision + ' 960w';
        image.src = source;
      }
      const state = JSON.parse(data.states).find(([value]) => value === data.state);
      project.querySelector('.live').href =
        root + 'examples/' + data.variant + '.html?' + new URLSearchParams({ [data.param]: data.state });
      const flip = project.querySelector('[data-flip]');
      flip.title = 'Сейчас ' + state[1] + '. Сменить состояние';
      flip.setAttribute(
        'aria-label',
        project.querySelector('.project-name').textContent + '. ' + flip.title,
      );
    }

    function tileDepth(project) {
      const depth = Number(project.dataset.depth);
      return device === 'mobile' ? 16 + (depth % 7) : depth;
    }

    function layout() {
      if (!visible.length) return;
      const style = getComputedStyle(gallery);
      const columns = Math.min(Number(style.getPropertyValue('--tracks')) || 3, visible.length);
      const gap = parseFloat(style.columnGap) || 0;
      const width = gallery.clientWidth;
      gallery.style.setProperty('--columns', columns);
      const levels = Array(columns).fill(0);
      function place(project, column, depth, span = 1) {
        project.style.setProperty('--column', column + 1 + ' / span ' + span);
        project.style.setProperty('--row', levels[column] + 1);
        project.style.setProperty('--height', depth);
        project.querySelector('.cover').sizes = Math.ceil(((width + gap) * span) / columns - gap) + 'px';
        levels.fill(levels[column] + depth, column, column + span);
      }
      let index = 0;
      if (device === 'desktop' && width <= 550 && columns === 2 && visible.length > 2) {
        const lead = visible[index++];
        place(lead, 0, Math.min(16, tileDepth(lead) * 2), 2);
      }
      const tailStart = visible.length - columns;
      for (; index < tailStart; index++) {
        const shortest = levels.indexOf(Math.min(...levels));
        place(visible[index], shortest, tileDepth(visible[index]));
      }
      // Give each column a final tile with a common lower edge, including filtered views.
      const last = visible.slice(index);
      const order = levels.map((_, i) => i).sort((a, b) => levels[a] - levels[b] || a - b);
      const idealBottom = Math.round(
        (levels.reduce((sum, h) => sum + h, 0) + last.reduce((sum, p) => sum + tileDepth(p), 0)) / columns,
      );
      const bottom = Math.max(Math.max(...levels) + (device === 'mobile' ? 13 : 8), idealBottom);
      last.forEach((project, i) => {
        const column = order[i];
        place(project, column, bottom - levels[column]);
      });
      gallery.dataset.laidOut = 'true';
    }

    function paint() {
      document.body.dataset.view = device;
      for (const option of topic.options) {
        option.disabled = option.value !== 'all' && !projects.some(p => p.dataset.group === option.value && (format === 'all' || p.dataset.format === format));
      }
      if (topic.querySelector('option[value="' + group + '"]').disabled) group = 'all';
      topic.value = group;
      visible = projects.filter((project) => {
        project.hidden = (group !== 'all' && project.dataset.group !== group) || (format !== 'all' && project.dataset.format !== format);
        return !project.hidden;
      });
      deviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.device === device)));
      formatButtons.forEach(link => {
        const active = link.dataset.formatChoice === format;
        if (link.tagName === 'A') {
          if (active) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
          const address = new URL(link.href);
          if (device === 'mobile') address.searchParams.set('screen', device);
          else address.searchParams.delete('screen');
          link.href = address.toString();
        } else link.setAttribute('aria-pressed', String(active));
      });
      layout();
      visible.forEach(updatePreview);
      const selectedFormat = formatButtons.find(button => button.dataset.formatChoice === format);
      $('#gallery-status').textContent = [selectedFormat.textContent, topic.selectedOptions[0].textContent, 'Работ в ленте ' + visible.length].join('. ');
    }
    function applyFilters() {
      paint();
      const url = new URL(location.href);
      if (format === 'all' || collection !== 'all') url.searchParams.delete('format');
      else url.searchParams.set('format', format);
      if (group === 'all') url.searchParams.delete('group');
      else url.searchParams.set('group', group);
      if (device === 'desktop') url.searchParams.delete('screen');
      else url.searchParams.set('screen', device);
      if (document.getElementById(url.hash.slice(1))?.hidden) url.hash = '';
      history.replaceState(null, '', url);
    }
    topic.onchange = () => {
      group = topic.value;
      applyFilters();
    };
    formatButtons.filter(button => button.tagName === 'BUTTON').forEach(button => button.addEventListener('click', () => {
      format = button.dataset.formatChoice;
      applyFilters();
    }));
    deviceButtons.forEach(
      (button) =>
        (button.onclick = () => {
          device = button.dataset.device;
          applyFilters();
        }),
    );
    projects.forEach(
      (project) =>
        (project.querySelector('[data-flip]').onclick = () => {
          const states = JSON.parse(project.dataset.states);
          const current = states.findIndex(([value]) => value === project.dataset.state);
          const [value, label] = states[(current + 1) % states.length];
          project.dataset.state = value;
          updatePreview(project);
          $('#gallery-status').textContent =
            project.querySelector('.project-name').textContent + ' · ' + label;
        }),
    );
    paint();
    let measuredWidth = gallery.clientWidth;
    new ResizeObserver(() => {
      if (gallery.clientWidth === measuredWidth) return;
      measuredWidth = gallery.clientWidth;
      layout();
    }).observe(gallery.parentElement);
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
