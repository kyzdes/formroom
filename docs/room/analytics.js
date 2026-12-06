/* Owner's separate, cookieless Umami property. The distributable plugin does not load this file. */
(() => {
  if (
    location.hostname !== 'kyzdes.github.io' ||
    !location.pathname.startsWith('/formroom/') ||
    navigator.webdriver ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === '1'
  )
    return;
  const collector = 'https://stats.budka.app',
    id = '52f66f88-0e6a-495e-ab2e-b04449aa8f6c';
  const seen = new Set(),
    pending = [];
  const allowed = new Set([
    'open-work',
    'open-board',
    'open-method',
    'to-download',
    'github',
    'download-plugin',
    'release-download',
    'read-end',
    'preview-device',
    'preview-state',
    'filter-gallery',
    'copy-install',
    'board-select',
    'board-revise',
    'board-approve',
  ]);
  const galleryProjects = new Set(Array.from(document.querySelectorAll('#gallery [data-series]'), tile => tile.dataset.series));
  function track(event, project) {
    if (!allowed.has(event)) return;
    const data = galleryProjects.has(project) ? { project } : {};
    const key = event + '/' + (data.project || '');
    if (seen.has(key)) return;
    seen.add(key);
    if (window.umami) window.umami.track(event, data);
    else pending.push([event, data]);
  }
  window.formroomBeforeSend = (_type, payload) => {
    if (navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return false;
    const clean = (value) => String(value).split(/[?#]/)[0];
    if (payload?.url) payload.url = clean(payload.url);
    if (payload?.referrer) payload.referrer = clean(payload.referrer);
    return payload;
  };
  const script = document.createElement('script');
  script.src = collector + '/script.js';
  script.defer = true;
  script.dataset.websiteId = id;
  script.dataset.hostUrl = collector;
  script.dataset.domains = 'kyzdes.github.io';
  script.dataset.beforeSend = 'formroomBeforeSend';
  script.dataset.excludeSearch = 'true';
  script.dataset.excludeHash = 'true';
  script.onload = () => {
    if (window.umami) pending.splice(0).forEach(([name, data]) => window.umami.track(name, data));
  };
  document.head.append(script);
  const controlEvents = [
    ['[data-flip]', 'preview-state'],
    ['[data-device]', 'preview-device'],
    ['[data-format-choice]', 'filter-gallery'],
    ['[data-copy]', 'copy-install'],
    ['.route .select', 'board-select'],
    ['.decision #revise', 'board-revise'],
    ['.confirm-box .solid', 'board-approve'],
  ];
  const clickTargets = ['[data-event]', ...controlEvents.map(([selector]) => selector)].join(', ');
  document.addEventListener('click', (event) => {
    if (!event.isTrusted || !event.target.closest) return;
    const control = event.target.closest(clickTargets);
    if (!control) return;
    const name =
      control.dataset.event || controlEvents.find(([selector]) => control.matches(selector))?.[1];
    track(name, control.closest('[data-series]')?.dataset.series);
  });
  document.querySelector('#gallery-topic')?.addEventListener('change', (event) => {
    if (event.isTrusted) track('filter-gallery');
  });
  const footer = document.querySelector('.site-foot,.gallery-return,.board-shell footer');
  if (footer && 'IntersectionObserver' in window)
    new IntersectionObserver((entries, observer) => {
      if (entries.some((e) => e.isIntersecting)) {
        track('read-end');
        observer.disconnect();
      }
    }).observe(footer);
})();
