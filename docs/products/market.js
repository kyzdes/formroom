import { h, photo, button, bar, heading, usd, sum, download, toggle } from './core.js';
const objects = [
  [
    'lamp',
    'Signal Lamp',
    148,
    'Lacquered steel',
    'A low reading lamp with a wide shade and a warm tomato finish.',
  ],
  [
    'glass',
    'Ripple Glass',
    32,
    'Hand-blown glass',
    'A blue drinking glass that bends light across the table.',
  ],
  [
    'vase',
    'Pleat Vessel',
    78,
    'Fired stoneware',
    'Fine vertical folds pressed into lilac stoneware.',
  ],
  [
    'tray',
    'Fold Tray',
    56,
    'Brushed aluminium',
    'A shallow folded tray cut from one sheet of metal.',
  ],
];
function productDetail(a, i) {
  const [key, name, price, material, desc] = objects[i];
  a.modal(
    name,
    `<div class="shop-detail">${photo(key, name)}<div class="stack"><b>${usd(price)}</b><span class="meta">${material}</span><p>${desc}</p>${button('add', 'Add to bag', i, 'solid')}</div></div>`,
  );
}
function bag(a) {
  const quantities = a.get('bag', {}),
    ids = Object.keys(quantities).filter((i) => quantities[i] > 0);
  const last = a.get('receipt', '');
  a.modal(
    'Shopping bag',
    ids.length
      ? `${ids.map((i) => `<div class="bag-item">${photo(objects[i][0], objects[i][1])}<div><b>${objects[i][1]}</b><p>${usd(objects[i][2])} each</p><div class="group">${button('less', '−', i, '', `aria-label="Remove one ${objects[i][1]}"`)}<span>${quantities[i]}</span>${button('more', '+', i, '', `aria-label="Add one ${objects[i][1]}"`)}</div></div><strong>${usd(quantities[i] * objects[i][2])}</strong></div>`).join('')}<div class="line-item"><b>Subtotal</b><b>${usd(sum(ids.map((i) => quantities[i] * objects[i][2])))}</b></div>${button('checkout', 'Place demo order', '', 'solid')}`
      : `<p class="empty">The bag is empty.</p>${last ? `<p>Last order ${h(last)}</p>` : ''}`,
  );
}
function changeQty(a, i, n) {
  const items = { ...a.get('bag', {}) };
  items[i] = Math.max(0, Math.min(99, (items[i] || 0) + n));
  a.put('bag', items);
  a.refresh();
  bag(a);
}
const oddments = {
  render(a) {
    const i = a.view === 'glass' ? 1 : 0;
    return `<header class="shop-top"><b>Oddments<span>®</span></b>${button('bag', `Bag (${sum(Object.values(a.get('bag', {})))})`)}</header><section class="shop-focus"><button class="shop-shot" data-do="detail" data-val="${i}">${photo(objects[i][0], objects[i][1])}</button><article><p class="meta">${objects[i][3]}</p><h1>${objects[i][1]}</h1><p>${objects[i][4]}</p><div class="actions">${button('detail', 'View object', i, 'solid')}<b>${usd(objects[i][2])}</b></div></article></section><section class="shop-collection"><h2>On the shelf</h2><div>${objects.map(([k, n, p], j) => (j === i ? '' : `<button data-do="detail" data-val="${j}">${photo(k, n)}<span><b>${n}</b>${usd(p)}</span></button>`)).join('')}</div></section>`;
  },
  actions: {
    detail(a, v) {
      productDetail(a, +v);
    },
    bag,
    add(a, i) {
      changeQty(a, i, 1);
    },
    less(a, i) {
      changeQty(a, i, -1);
    },
    more(a, i) {
      changeQty(a, i, 1);
    },
    checkout(a) {
      const total = sum(Object.values(a.get('bag', {})));
      if (!total) return;
      const ref = 'OD-' + String(a.get('orders', 0) + 1).padStart(3, '0');
      a.put('orders', a.get('orders', 0) + 1);
      a.put('bag', {});
      a.put('receipt', ref);
      a.refresh();
      a.modal(
        'Order ' + ref,
        `<p>${total} ${total === 1 ? 'object' : 'objects'} on your demo receipt. Saved on this device.</p>`,
      );
    },
  },
};
const cloth = [
  ['Indigo check', 'Cotton', '270 gsm', '#314668', '#d2c3b2'],
  ['Rose twill', 'Linen', '220 gsm', '#a85657', '#e9b4aa'],
  ['Moss stripe', 'Linen', '190 gsm', '#566952', '#dad2a3'],
  ['Oat herringbone', 'Wool', '310 gsm', '#b2936a', '#f4e5cc'],
  ['Orchid rib', 'Merino', '230 gsm', '#82618d', '#d9b9c9'],
  ['Sea moss', 'Cotton', '250 gsm', '#33695a', '#a3c5a1'],
  ['Cinder loop', 'Wool', '330 gsm', '#45444b', '#b9b1ad'],
  ['Honey tuck', 'Merino', '290 gsm', '#b37631', '#efd396'],
];
const swatch = (i) =>
  `<span aria-hidden="true" class="swatch weave-${i % 4}" style="--warp:${cloth[i][3]};--weft:${cloth[i][4]}"></span>`;
function kit(a) {
  const list = a.get('kit', []);
  a.modal(
    'Sample envelope',
    list.length
      ? `<div class="stack">${list.map((i) => `<div class="line-item"><b>${cloth[i][0]}</b>${button('remove', 'Remove', i)}</div>`).join('')}${button('order', 'Request sample set', '', 'solid')}</div>`
      : `<p class="empty">Select a cloth and add a sample.</p>${a.get('lastKit', '') ? `<p>Requested set · ${h(a.get('lastKit', ''))}</p>` : ''}`,
  );
}
const weft = {
  render(a) {
    const ids = a.view === 'loom' ? [0, 1, 2, 3] : [4, 5, 6, 7];
    return `${bar(a, button('kit', `Envelope (${a.get('kit', []).length})`))}<section class="weft-room">${heading(a.view === 'loom' ? 'Woven cloth' : 'Knitted cloth')}<div class="swatch-rack">${ids.map((i) => `<button data-do="detail" data-val="${i}">${swatch(i)}<strong>${cloth[i][0]}</strong><small>${cloth[i][1]} / ${cloth[i][2]}</small></button>`).join('')}</div></section>`;
  },
  actions: {
    detail(a, v) {
      const i = +v;
      a.modal(
        cloth[i][0],
        `<div class="fabric-detail">${swatch(i)}<p>${cloth[i][1]} · ${cloth[i][2]}</p>${button('add', a.get('kit', []).includes(i) ? 'Open envelope' : 'Add sample', i, 'solid')}</div>`,
      );
    },
    add(a, v) {
      a.put('kit', [...new Set([...a.get('kit', []), +v])]);
      a.refresh();
      kit(a);
    },
    kit,
    remove(a, v) {
      a.put(
        'kit',
        a.get('kit', []).filter((i) => i !== +v),
      );
      a.refresh();
      kit(a);
    },
    order(a) {
      const names = a.get('kit', []).map((i) => cloth[i][0]);
      if (!names.length) return;
      a.put('lastKit', names.join(', '));
      a.put('kit', []);
      a.refresh();
      a.modal(
        'Sample request saved',
        `<p>${h(names.join(', '))}</p><p class="meta">Studio sample record · stored on this device</p>`,
      );
    },
  },
};
const equipment = [
  ['rangefinder', 'Rangefinder 35', 'Camera', 32],
  ['lens', 'Portrait 85 mm', 'Lens', 18],
  ['meter', 'Incident meter', 'Meter', 12],
  ['tripod', 'Field tripod', 'Support', 15],
];
function hireForm(a, i) {
  const e = equipment[i];
  a.modal(
    e[1],
    `<div class="hire-detail">${photo(e[0], e[1])}<form data-form="hire" class="stack"><input type="hidden" name="gear" value="${i}"><label class="field">Pickup day<input type="date" name="date" required></label><label class="field">Hire length<select data-field="days" name="days">${[1, 2, 3, 5, 7].map((n) => `<option value="${n}">${n} ${n === 1 ? 'day' : 'days'}</option>`).join('')}</select></label><strong data-total>${usd(e[3])} total</strong><button class="btn solid">Reserve locally</button></form></div>`,
  );
}
const dayhire = {
  render(a) {
    const ids = a.view === 'accessories' ? [1, 2, 3] : [0, 1, 2, 3];
    return `${bar(a, button('rentals', 'My hires'))}<div class="rental-wrap"><aside><h1>Hire desk</h1><p>Collect your equipment at the North Arcade counter.</p><dl><dt>Pickup</dt><dd>10.00–18.00</dd><dt>Rate</dt><dd>Per day</dd></dl></aside><section><h2>${a.view === 'accessories' ? 'Accessories' : 'Available kit'}</h2>${ids
      .map((i) => {
        const e = equipment[i];
        return `<div class="rental-row">${photo(e[0], e[1])}<div><small>${e[2]}</small><h3>${e[1]}</h3></div><strong>${usd(e[3])}<small> / day</small></strong>${button('hire', 'Reserve', i)}</div>`;
      })
      .join('')}</section></div>`;
  },
  actions: {
    hire(a, v) {
      hireForm(a, +v);
    },
    rentals(a) {
      const list = a.get('hires', []);
      a.modal(
        'My hires',
        list.length
          ? list
              .map(
                (r, i) =>
                  `<div class="line-item"><span><b>${equipment[r.gear][1]}</b><br>${h(r.date)} · ${r.days} days</span>${button('cancel', 'Cancel', i)}</div>`,
              )
              .join('')
          : '<p class="empty">Choose a piece of kit and a pickup date.</p>',
      );
    },
    cancel(a, i) {
      a.put(
        'hires',
        a.get('hires', []).filter((_, j) => j !== +i),
      );
      dayhire.actions.rentals(a);
    },
  },
  change: {
    days(a, el) {
      const f = el.form;
      a.dialog.querySelector('[data-total]').textContent =
        usd(equipment[+f.elements.gear.value][3] * +el.value) + ' total';
    },
  },
  forms: {
    hire(a, f) {
      const gear = +f.get('gear'),
        days = +f.get('days'),
        date = f.get('date'),
        list = a.get('hires', []);
      const start = Date.parse(date),
        end = start + days * 86400000;
      if (
        list.some(
          (item) =>
            item.gear === gear &&
            Date.parse(item.date) < end &&
            Date.parse(item.date) + item.days * 86400000 > start,
        )
      ) {
        a.dialog.querySelector('[data-total]').textContent = 'Already reserved on these dates';
        return;
      }
      a.put('hires', [...list, { gear, days, date }]);
      a.refresh();
      dayhire.actions.rentals(a);
    },
  },
};
const recipes = {
  country: [
    'Country loaf',
    825,
    [
      ['Bread flour', 100],
      ['Water', 70],
      ['Starter', 18],
      ['Salt', 2],
    ],
  ],
  rye: [
    'Rye tin',
    670,
    [
      ['Rye flour', 58],
      ['Bread flour', 42],
      ['Water', 77],
      ['Starter', 24],
      ['Salt', 2],
    ],
  ],
};
function ingredients(a) {
  const [, weight, parts] = recipes[a.view],
    loaves = a.get('batch' + a.view, 6),
    total = sum(parts.map((p) => p[1]));
  return parts.map(([n, p]) => [n, Math.round((weight * loaves * p) / total)]);
}
const crumb = {
  render(a) {
    const [n, weight] = recipes[a.view],
      loaves = a.get('batch' + a.view, 6),
      check = a.get('weighed' + a.view, []);
    return `${bar(a)}<div class="bake-spread"><div class="bake-image">${a.view === 'rye' ? photo('rye-tin', 'Sliced dark rye loaf beside its baking tin') : photo('bread', 'A crusted sourdough loaf on a floured linen cloth')}<h1>${n}</h1></div><section><p class="meta">Morning production sheet</p><h2>Scale the batch</h2><div class="loaf-count">${button('scale', '−', -1, '', loaves <= 1 ? 'disabled aria-label="One less loaf"' : 'aria-label="One less loaf"')}<strong>${loaves}</strong>${button('scale', '+', 1, '', loaves >= 80 ? 'disabled aria-label="One more loaf"' : 'aria-label="One more loaf"')}<span>loaves · ${weight} g each</span></div><div class="weigh-list">${ingredients(
      a,
    )
      .map(
        ([name, g], i) =>
          `<label><input data-field="weigh" data-i="${i}" type="checkbox" ${check.includes(i) ? 'checked' : ''}><span>${name}</span><b>${g.toLocaleString('en-US')} g</b></label>`,
      )
      .join('')}</div>${button('sheet', 'Download bake sheet')}</section></div>`;
  },
  actions: {
    scale(a, v) {
      const n = Math.max(1, Math.min(80, a.get('batch' + a.view, 6) + Number(v)));
      a.put('weighed' + a.view, []);
      a.change('batch' + a.view, n);
    },
    sheet(a) {
      download(
        'bake-sheet.txt',
        recipes[a.view][0] +
          '\n' +
          a.get('batch' + a.view, 6) +
          ' loaves\n' +
          ingredients(a)
            .map(([n, v]) => n + ': ' + v + ' g')
            .join('\n'),
      );
    },
  },
  change: {
    weigh(a, el) {
      a.put('weighed' + a.view, toggle(a.get('weighed' + a.view, []), +el.dataset.i));
      a.say(el.checked ? 'Ingredient weighed' : 'Ingredient unchecked');
    },
  },
};
const orders = [
  ['PP-1462', 'Mara B.', 'Rotterdam', 'Ripple glass', 'Glassware', 2],
  ['PP-1463', 'June L.', 'Ghent', 'Desk lamp', 'Lighting', 1],
  ['PP-1464', 'Fern Studio', 'Lyon', 'Fold tray', 'Desk objects', 3],
  ['PP-1465', 'Rika S.', 'Oslo', 'Pleat vase', 'Ceramics', 1],
];
const parcelpress = {
  render(a) {
    const sent = a.get('sent', [3]),
      ids = orders.map((_, i) => i).filter((i) => (a.view === 'dispatch') === sent.includes(i));
    const i = ids.includes(a.ui.order) ? a.ui.order : ids[0],
      o = orders[i];
    return `${bar(a)}<section class="section">${heading(a.view === 'dispatch' ? 'Dispatch log' : 'Packing queue', `<span class="meta">${ids.length} shipments</span>`)}<div class="dispatch-layout"><div>${ids.map((j) => `<button class="order-row" data-do="order" data-val="${j}" aria-pressed="${j === i}"><b>${orders[j][0]}</b><span>${orders[j][1]}</span><small>${orders[j][2]}</small></button>`).join('') || '<p class="empty">No shipments in this view.</p>'}</div>${o ? `<article class="shipping-label"><span>PARCEL PRESS / ${a.view === 'dispatch' ? 'DISPATCHED' : 'PICK LIST'}</span><h2>${o[2]}</h2><p>${o[1]}</p><strong>${o[5]} × ${o[3]}</strong><div class="barcode" aria-hidden="true"></div><b>${o[0]}</b><div class="actions">${a.view === 'queue' ? button('send', 'Mark dispatched', i, 'solid') : ''}${button('label', 'Download label', i)}</div></article>` : `<article class="shipping-label"><h2>${a.view === 'dispatch' ? 'Awaiting dispatch' : 'All packed'}</h2>${button('view', a.view === 'dispatch' ? 'Open packing queue' : 'Open dispatch log', a.view === 'dispatch' ? 'queue' : 'dispatch')}</article>`}</div></section>`;
  },
  actions: {
    order(a, v) {
      a.ui.order = +v;
      a.refresh();
    },
    send(a, v) {
      a.change('sent', [...new Set([...a.get('sent', [3]), +v])], 'Shipment moved to dispatch log');
    },
    label(a, v) {
      const o = orders[+v];
      download(
        o[0] + '-label.txt',
        [o[0], o[1], o[2], o[5] + ' × ' + o[3], 'Studio sample dispatch'].join('\n'),
      );
    },
  },
};
export default { oddments, weft, dayhire, crumb, parcelpress };
