const h = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );
const media = (name) => new URL('./media/' + encodeURIComponent(name), import.meta.url).href;
const asset = (key) => media(key + '.webp');
const photo = (key, alt, cls = '') =>
  `<img class="${h(cls)}" src="${h(asset(key))}" alt="${h(alt)}" decoding="async">`;
const button = (action, label, value = '', cls = '', extra = '') =>
  `<button type="button" class="btn ${h(cls)}" data-do="${h(action)}" data-val="${h(value)}" ${extra}>${h(label)}</button>`;
const tabs = (a) =>
  `<nav class="view-tabs" aria-label="Workspace views">${a.views.map(([v, n]) => button('view', n, v, '', `aria-pressed="${v === a.view}"`)).join('')}</nav>`;
const bar = (a, extra = '') =>
  `<header class="app-bar"><strong class="app-brand">${h(a.name)}</strong>${tabs(a)}${extra}</header>`;
const heading = (title, aside = '') => `<div class="heading"><h1>${h(title)}</h1>${aside}</div>`;
const usd = (n) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  }).format(n);
const sum = (values) => values.reduce((acc, x) => acc + x, 0);
const timecode = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n) % 60).padStart(2, '0');
const download = (filename, content, type = 'text/plain;charset=utf-8') => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
function toggle(items, value) {
  return items.includes(value) ? items.filter((x) => x !== value) : [...items, value];
}
function drawCanvas(canvas, paint) {
  if (!canvas) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  paint(ctx, width, height);
}
function canvasWatch(a, selector, paint) {
  const node = a.root.querySelector(selector);
  if (!node) return;
  const draw = () => drawCanvas(node, paint);
  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(node);
  a.onCleanup(() => observer.disconnect());
}
export {
  h,
  media,
  asset,
  photo,
  button,
  tabs,
  bar,
  heading,
  usd,
  sum,
  timecode,
  download,
  toggle,
  drawCanvas,
  canvasWatch,
};
