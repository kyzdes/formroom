const config = JSON.parse(document.querySelector('#product-config').textContent);
const modules = {
  studio: () => import('./studio.js'),
  screen: () => import('./screen.js'),
  office: () => import('./office.js'),
  market: () => import('./market.js'),
  place: () => import('./place.js'),
  instrument: () => import('./instrument.js'),
};
const { default: collection } = await modules[config.module]();
const definition = collection[config.id],
  root = document.querySelector('#workspace'),
  dialog = document.querySelector('#work-dialog'),
  status = document.querySelector('#feedback');
const key = 'rakurs/workspace/1/' + config.id;
const read = () => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
};
const known = (v) => config.views.some(([id]) => id === v);
const fromURL = () => {
  const v = new URL(location.href).searchParams.get('view');
  return known(v) ? v : config.views[0][0];
};
let cleanups = [],
  timer = 0;
const a = {
  ...config,
  root,
  dialog,
  view: fromURL(),
  ui: {},
  data: read(),
  get(k, fallback) {
    return Object.hasOwn(this.data, k) ? this.data[k] : fallback;
  },
  put(k, value) {
    this.data = { ...this.data, ...read(), [k]: value };
    try {
      localStorage.setItem(key, JSON.stringify(this.data));
    } catch {}
  },
  change(k, value, message) {
    this.put(k, value);
    this.refresh();
    if (message) this.say(message);
  },
  onCleanup(fn) {
    cleanups.push(fn);
  },
  say(message) {
    clearTimeout(timer);
    status.textContent = message;
    status.hidden = false;
    timer = setTimeout(() => {
      status.hidden = true;
    }, 3800);
  },
  modal(title, html) {
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('.dialog-body').innerHTML = html;
    if (!dialog.open) dialog.showModal();
  },
  close() {
    if (dialog.open) dialog.close();
  },
  setView(v) {
    if (!known(v)) return;
    this.close();
    this.view = v;
    this.ui = {};
    const u = new URL(location.href);
    u.searchParams.set('view', v);
    history.replaceState(null, '', u);
    this.refresh();
  },
  refresh() {
    cleanups.forEach((fn) => fn());
    cleanups = [];
    const active = document.activeElement,
      restore =
        root.contains(active) && active.dataset.do ? [active.dataset.do, active.dataset.val] : null;
    root.innerHTML = definition.render(this);
    root.dataset.ready = 'true';
    root.dataset.view = this.view;
    if (definition.after) definition.after(this);
    if (restore) {
      const target = [...root.querySelectorAll('[data-do]')].find(
        (e) => e.dataset.do === restore[0] && e.dataset.val === restore[1],
      );
      target?.focus({ preventScroll: true });
    }
  },
};
document.addEventListener('click', (event) => {
  const control = event.target.closest('[data-do]');
  if (!control || control.disabled) return;
  const action = control.dataset.do,
    value = control.dataset.val;
  if (action === 'view') a.setView(value);
  else if (action === 'close') a.close();
  else definition.actions?.[action]?.(a, value, control, event);
});
document.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  definition.forms?.[form.dataset.form]?.(a, new FormData(form), form);
});
for (const type of ['input', 'change'])
  document.addEventListener(type, (event) => {
    const field = event.target;
    if (field.dataset.field) definition[type]?.[field.dataset.field]?.(a, field);
  });
dialog.addEventListener('close', () => {
  if (!dialog.open) dialog.querySelector('.dialog-body').replaceChildren();
});
window.addEventListener('popstate', () => {
  a.close();
  a.view = fromURL();
  a.ui = {};
  a.refresh();
});
window.addEventListener('storage', (event) => {
  if (event.key === key) {
    a.data = read();
    if (!dialog.open) a.refresh();
  }
});
a.refresh();
