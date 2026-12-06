import {
  h,
  photo,
  button,
  tabs,
  bar,
  heading,
  usd,
  sum,
  download,
  toggle,
  canvasWatch,
} from './core.js';
function side(a, caption, inside, extra = '') {
  return `<div class="office-shell"><aside class="office-rail"><strong class="app-brand">${h(a.name)}</strong><p>${h(caption)}</p>${tabs(a)}${extra}</aside><section class="office-content">${inside}</section></div>`;
}
const initialDeals = [
  ['Anemone Press', 'Nora Vale', 3600, 'Enquiry'],
  ['Salt House', 'Cal Moore', 4800, 'Pitch'],
  ['Kiosk Studio', 'Mia Bell', 2700, 'Signed'],
  ['Round Field', 'Luca Hart', 1850, 'Enquiry'],
  ['East Editions', 'June Moss', 6200, 'Pitch'],
  ['Common Clay', 'Sam Neri', 2300, 'Enquiry'],
];
const stages = ['Enquiry', 'Pitch', 'Signed'];
const deals = (a) => a.get('deals', initialDeals);
function dealDialog(a, n) {
  const d = deals(a)[n];
  if (!d) return;
  a.modal(
    d[0],
    `<form class="stack" data-form="stage"><p>${h(d[1])} · ${usd(d[2])}</p><input type="hidden" name="index" value="${n}"><label class="field">Commission stage<select name="stage">${stages.map((k) => `<option ${d[3] === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label><button class="btn solid">Save stage</button></form>`,
  );
}
const thread = {
  render(a) {
    const ds = deals(a);
    const board = `<div class="kanban">${stages.map((s, j) => `<section class="lane lane-${j}"><h2><i></i>${s}<small>${ds.filter((d) => d[3] === s).length}</small></h2>${ds.map((d, i) => (d[3] === s ? `<button class="deal" data-do="deal" data-val="${i}"><small>${h(d[1])}</small><strong>${h(d[0])}</strong><span>${usd(d[2])}</span></button>` : '')).join('')}<p class="lane-total">${usd(sum(ds.filter((d) => d[3] === s).map((d) => d[2])))}</p></section>`).join('')}</div>`;
    const contacts = `<div class="address-book">${ds
      .map(
        (d, i) =>
          `<button data-do="deal" data-val="${i}"><i>${h(
            d[1]
              .split(' ')
              .map((s) => s[0])
              .join(''),
          )}</i><b>${h(d[1])}</b><span>${h(d[0])}</span><small>${d[3]}</small></button>`,
      )
      .join('')}</div>`;
    return side(
      a,
      'Studio commissions',
      `${heading(a.view === 'contacts' ? 'Address book' : 'Commission board', button('new', '+ Add commission', '', 'solid'))}<div class="board-summary"><span>${ds.length} commissions</span><span>${usd(sum(ds.filter((d) => d[3] !== 'Signed').map((d) => d[2])))} in progress</span></div>${a.view === 'contacts' ? contacts : board}`,
    );
  },
  actions: {
    deal(a, v) {
      dealDialog(a, +v);
    },
    new(a) {
      a.modal(
        'New commission',
        `<form class="stack" data-form="new"><label class="field">Client studio<input name="client" maxlength="50" required></label><label class="field">Contact name<input name="person" maxlength="50" required></label><label class="field">Fee in USD<input name="fee" type="number" min="1" max="10000000" value="2500" required></label><button class="btn solid">Add commission</button></form>`,
      );
    },
  },
  forms: {
    new(a, f) {
      const client = f.get('client').trim(),
        person = f.get('person').trim();
      if (!client || !person) {
        a.say('Enter a client and contact name');
        return;
      }
      a.close();
      a.change(
        'deals',
        [...deals(a), [client, person, Number(f.get('fee')), 'Enquiry']],
        'Commission added',
      );
    },
    stage(a, f) {
      const id = +f.get('index');
      a.close();
      a.change(
        'deals',
        deals(a).map((d, i) => (i === id ? [...d.slice(0, 3), f.get('stage')] : d)),
        'Commission updated',
      );
    },
  },
};
const serviceNames = ['Edge gateway', 'Media delivery', 'Job queue'];
function samples(service, week) {
  return Array.from({ length: 48 }, (_, i) =>
    Math.round(
      42 +
        service * 24 +
        Math.abs(Math.sin(i * 0.57 + service)) * 20 +
        Math.cos(i * 0.29) * 12 +
        (i % 17 === 10 ? 80 : 0) +
        (week ? 12 : 0),
    ),
  );
}
const trace = {
  render(a) {
    const sv = a.ui.service || 0,
      week = a.view === 'week',
      values = samples(sv, week),
      seen = a.get('seen', []);
    return `${bar(a, button('export', 'Download log'))}<section class="section">${heading('Service pulse', `<span class="health">● Sample telemetry</span>`)}<div class="trace-shell"><aside><h2>Services</h2>${serviceNames.map((s, i) => button('service', s, i, 'service', `aria-pressed="${sv === i}"`)).join('')}</aside><article><div class="trace-metric"><span>${serviceNames[sv]} / latency</span><strong>${values.at(-1)}<small> ms</small></strong></div><canvas class="canvas trace-graph" role="img" aria-label="Response time across the selected period"></canvas><div class="trace-axis"><span>${week ? 'Mon' : '00.00'}</span><span>${week ? 'Thu' : '12.00'}</span><span>${week ? 'Sun' : '24.00'}</span></div></article></div><section class="incident-strip"><strong>Event log</strong><span>${serviceNames[sv]} · Slow response window</span>${button('ack', seen.includes(sv) ? 'Acknowledged' : 'Acknowledge', sv, '', seen.includes(sv) ? 'disabled' : '')}</section></section>`;
  },
  after(a) {
    const values = samples(a.ui.service || 0, a.view === 'week');
    canvasWatch(a, '.trace-graph', (c, w, h) => {
      c.strokeStyle = '#305151';
      c.lineWidth = 1;
      for (let y = 12; y < h; y += h / 5) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      const pts = values.map((v, i) => [(i * w) / (values.length - 1), h - (v / 220) * (h - 10)]);
      c.beginPath();
      pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.strokeStyle = '#85edbd';
      c.lineWidth = 3;
      c.stroke();
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fillStyle = '#80dfae27';
      c.fill();
    });
  },
  actions: {
    service(a, v) {
      a.ui.service = +v;
      a.refresh();
    },
    ack(a, v) {
      a.change('seen', [...new Set([...a.get('seen', []), +v])], 'Event acknowledged');
    },
    export(a) {
      download(
        'trace-garden-latency.csv',
        'Sample,Latency in ms\n' +
          samples(a.ui.service || 0, a.view === 'week')
            .map((v, i) => `${i + 1},${v}`)
            .join('\n'),
        'text/csv',
      );
    },
  },
};
const photoSets = {
  harbour: ['dock-ladder', 'The dock ladder'],
  studio: ['folded-studio', 'Paper folds and sphere'],
};
function pins(a) {
  return a.get('pins-' + a.view, [
    { x: 35, y: 38, text: 'Keep this detail in the final crop.', done: false },
    { x: 72, y: 63, text: 'Check the shadow density.', done: false },
  ]);
}
const proofroom = {
  render(a) {
    const [key, label] = photoSets[a.view],
      list = pins(a);
    return `${bar(a)}<div class="proof-spread"><div class="proof-stage"><figure>${photo(key, label)}${list.map((p, i) => `<button class="pin" style="left:${p.x}%;top:${p.y}%" data-do="pin" data-val="${i}" aria-label="Open note ${i + 1}">${i + 1}</button>`).join('')}</figure><p class="meta">${label} / Client proof</p></div><aside><h1>Proof notes</h1><p class="meta">${list.filter((p) => !p.done).length} open notes</p>${list.map((p, i) => `<div class="proof-note ${p.done ? 'closed' : ''}"><span>${i + 1}</span><div>${h(p.text)}<br>${button('resolve', p.done ? 'Reopen' : 'Resolve', i, 'plain')}</div></div>`).join('')}${button('new', '+ Pin a note', '', 'solid')}</aside></div>`;
  },
  actions: {
    pin(a, v) {
      const p = pins(a)[+v];
      a.modal(
        'Note ' + (+v + 1),
        `<p>${h(p.text)}</p><div class="actions">${button('resolve', p.done ? 'Reopen note' : 'Resolve note', v, 'solid')}</div>`,
      );
    },
    resolve(a, v) {
      a.close();
      a.change(
        'pins-' + a.view,
        pins(a).map((p, i) => (i === +v ? { ...p, done: !p.done } : p)),
        'Review updated',
      );
    },
    new(a) {
      a.modal(
        'Pin a note',
        `<form data-form="pin" class="stack"><label class="field">Review note<textarea name="note" required maxlength="280"></textarea></label><label class="field">Position on photograph<select name="spot"><option value="25,25">Upper left</option><option value="73,26">Upper right</option><option value="50,50">Centre</option><option value="27,76">Lower left</option><option value="75,75">Lower right</option></select></label><button class="btn solid">Pin note</button></form>`,
      );
    },
  },
  forms: {
    pin(a, f) {
      const [x, y] = f.get('spot').split(',').map(Number),
        text = f.get('note').trim();
      if (!text) return;
      a.close();
      a.change('pins-' + a.view, [...pins(a), { x, y, text, done: false }], 'Review note pinned');
    },
  },
};
const invData = {
  edition: [
    'Aster Press',
    'EP–062',
    [
      ['Book design', 1, 1250],
      ['Cover studies', 3, 175],
      ['Print proofs', 2, 65],
    ],
  ],
  identity: [
    'Cove Studio',
    'CS–017',
    [
      ['Identity system', 1, 1800],
      ['Brand workshop', 2, 240],
    ],
  ],
};
const rows = (a) => a.get('lines' + a.view, invData[a.view][2]);
const smallhours = {
  render(a) {
    const [client, num] = invData[a.view],
      lines = rows(a),
      total = sum(lines.map((r) => r[1] * r[2])),
      paid = a.get('paid' + a.view, false);
    return `${bar(a)}<section class="invoice-layout"><aside><h1>Studio ledger</h1><p>Invoice to ${client}</p><b class="invoice-balance">${usd(paid ? 0 : total)}</b><span class="meta">Outstanding balance</span><div class="stack">${button('paid', paid ? 'Reopen invoice' : 'Mark paid', '', 'solid')}${button('export', 'Download CSV')}</div></aside><article class="invoice-sheet"><header><b>Small Hours<br>Studio</b><span>${num}<br>${paid ? 'Paid' : 'Open'}</span></header><h2>Invoice</h2><p>Bill to &nbsp; <strong>${client}</strong></p><div class="invoice-lines">${lines.map((r, i) => `<div><strong>${h(r[0])}</strong><small>${r[1]} × ${usd(r[2])}</small><b>${usd(r[1] * r[2])}</b>${paid ? '' : button('remove', '×', i, '', `aria-label="Remove ${h(r[0])}"`)}</div>`).join('')}</div>${paid ? '' : button('new', '+ Line item')}<div class="invoice-total"><span>Total due</span><b>${usd(total)}</b></div></article></section>`;
  },
  actions: {
    paid(a) {
      if (!rows(a).length) {
        a.say('Add an invoice line first');
        return;
      }
      a.change('paid' + a.view, !a.get('paid' + a.view, false), 'Invoice status updated');
    },
    remove(a, id) {
      a.change(
        'lines' + a.view,
        rows(a).filter((_, i) => i !== +id),
        'Line removed',
      );
    },
    new(a) {
      a.modal(
        'New invoice line',
        `<form class="stack" data-form="line"><label class="field">Description<input name="title" maxlength="65" required></label><label class="field">Quantity<input name="qty" type="number" min="1" max="999" value="1" required></label><label class="field">Unit price, USD<input name="rate" type="number" min="0.01" step=".01" max="100000" required></label><button class="btn solid">Add line</button></form>`,
      );
    },
    export(a) {
      const safe = (v) =>
        '"' +
        String(v)
          .replace(/^[=+@-]/, "'$&")
          .replaceAll('"', '""') +
        '"';
      download(
        'small-hours-invoice.csv',
        'Item,Quantity,Unit price,Amount\n' +
          rows(a)
            .map((r) => [safe(r[0]), r[1], r[2], (r[1] * r[2]).toFixed(2)].join(','))
            .join('\n'),
        'text/csv',
      );
    },
  },
  forms: {
    line(a, f) {
      const title = f.get('title').trim();
      if (!title) return;
      a.close();
      a.change(
        'lines' + a.view,
        [...rows(a), [title, +f.get('qty'), +f.get('rate')]],
        'Invoice line added',
      );
    },
  },
};
const shifts = [
  ['Mon', '09.00', 'Food pantry', 3, 'Food team'],
  ['Tue', '15.30', 'Garden crew', 2, 'Green team'],
  ['Wed', '11.00', 'Book delivery', 4, 'Library'],
  ['Thu', '16.00', 'Welcome desk', 2, 'Neighbourhood'],
  ['Fri', '10.30', 'Cycle repair', 3, 'Workshop'],
];
const shiftfolk = {
  render(a) {
    const next = a.view === 'next',
      joined = a.get('joined' + a.view, []);
    return side(
      a,
      'Neighbourhood rota',
      `${heading(next ? 'The following week' : 'This week on shift', button('mine', `My shifts (${joined.length})`))}<div class="week-dates"><span>Volunteer schedule</span><b>${next ? '15–19 June' : '08–12 June'}</b></div><div class="shift-week">${shifts.map(([day, at, name, limit, team], i) => `<article><header><span>${day}</span><b>${(next ? 15 : 8) + i}</b></header><div class="shift-card s${i}"><small>${at}</small><h2>${name}</h2><p>${team}</p><small>${limit - (joined.includes(i) ? 1 : 0)} places open</small>${button('join', joined.includes(i) ? 'Leave shift' : 'Join shift', i, joined.includes(i) ? 'solid' : '')}</div></article>`).join('')}</div>`,
    );
  },
  actions: {
    join(a, v) {
      const l = toggle(a.get('joined' + a.view, []), +v);
      a.change(
        'joined' + a.view,
        l,
        l.includes(+v) ? 'You joined the shift' : 'You left the shift',
      );
    },
    mine(a) {
      const l = a.get('joined' + a.view, []);
      a.modal(
        'My shifts',
        l
          .map(
            (i) =>
              `<div class="line-item"><b>${shifts[i][2]}</b>${shifts[i][0]} · ${shifts[i][1]}</div>`,
          )
          .join('') || '<p class="empty">Join a shift on the weekly schedule.</p>',
      );
    },
  },
};
export default { thread, trace, proofroom, smallhours, shiftfolk };
