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
// The first five keys on each week retain previous local bookings.
const rota = {
  week: [
    [0, 540, 660, 'Food pantry', 'Food team', 1],
    [1, 930, 1020, 'Garden crew', 'Green team', 2],
    [2, 660, 750, 'Book delivery', 'Library', 4],
    [3, 960, 1080, 'Welcome desk', 'Neighbourhood', 2],
    [4, 630, 720, 'Cycle repair', 'Workshop', 3],
    [0, 600, 720, 'Bread run', 'Food team', 2],
    [1, 540, 630, 'Market lift', 'Neighbourhood', 0],
    [2, 840, 960, 'Seed library', 'Green team', 1],
    [4, 780, 855, 'Lunch counter', 'Food team', 0],
  ],
  next: [
    [0, 600, 690, 'Pantry handover', 'Food team', 2],
    [1, 780, 900, 'Greenhouse shift', 'Green team', 1],
    [2, 540, 615, 'Library returns', 'Library', 3],
    [3, 870, 990, 'Visitor welcome', 'Neighbourhood', 0],
    [4, 690, 810, 'Wheel workshop', 'Workshop', 1],
    [0, 630, 720, 'Produce pick-up', 'Food team', 2],
    [2, 870, 930, 'Reading circle', 'Library', 2],
    [3, 720, 810, 'Kitchen crew', 'Food team', 3],
  ],
};
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const clock = (minute) => Math.floor(minute / 60) + ':' + String(minute % 60).padStart(2, '0');
const timeSlot = (s) => clock(s[1]) + '–' + clock(s[2]);
function conflicts(rows, joined, shift) {
  return joined.some(i => {
    const other = rows[i];
    return other && other[0] === shift[0] && other[1] < shift[2] && shift[1] < other[2];
  });
}
const shiftfolk = {
  render(a) {
    const rows = rota[a.view], start = a.view === 'week' ? 8 : 15;
    const joined = a.get('joined' + a.view, []).filter(i => rows[i]);
    const cards = weekdays.map((day, index) => {
      const shifts = rows.map((row,id) => ({row,id})).filter(s => s.row[0] === index).sort((l,r) => l.row[1] - r.row[1]);
      return `<article class="rota-day"><header><span>${day}</span><b>${start+index}</b></header>${shifts.map(({row,id}) => {
        const [, , ,name,team,places] = row, mine = joined.includes(id);
        const clash = !mine && conflicts(rows, joined, row);
        const state = mine ? 'Your shift' : !places ? 'Full' : clash ? 'Time conflict' : places === 1 ? 'Last place' : places + ' places';
        return `<section class="rota-shift tone-${['Food team','Green team','Library','Neighbourhood','Workshop'].indexOf(team)} ${mine?'is-mine':''} ${!places?'is-full':''}">
          <small>${timeSlot(row)}</small><h2>${name}</h2><p>${team}</p><strong>${state}</strong>
          ${button('join',mine?'Leave shift':clash?'Overlaps yours':!places?'Fully booked':'Join shift',id,'',!mine && (clash || !places)?'disabled':'')}</section>`;
      }).join('')}</article>`;
    }).join('');
    const choices = joined.length ? joined.map(i=>`<li><b>${rows[i][3]}</b> ${weekdays[rows[i][0]]} · ${timeSlot(rows[i])}</li>`).join('') : '<li>Choose a shift above to add it to your rota.</li>';
    return side(a,'Neighbourhood rota',`<div class="rota-title"><div><p>Volunteer calendar · June</p><h1>${a.view==='week'?'This week on shift':'The following week'}</h1></div>${button('mine',`My shifts (${joined.length})`)}</div><div class="rota-board">${cards}</div><section class="rota-pocket"><h2>Your week</h2><ul>${choices}</ul></section>`);
  },
  actions: {
    join(a, value) {
      const id = Number(value), rows = rota[a.view], row = rows[id];
      const current = a.get('joined'+a.view,[]);
      if (!row || (!current.includes(id) && (!row[5] || conflicts(rows,current,row)))) return;
      const next = toggle(current,id);
      a.change('joined'+a.view,next,next.includes(id)?'Added to your week':'Shift released');
    },
    mine(a) {
      const rows=rota[a.view];
      const items = a.get('joined'+a.view,[]).filter(i=>rows[i]).map(i=>`<div class="line-item"><b>${rows[i][3]}</b>${weekdays[rows[i][0]]} · ${timeSlot(rows[i])}</div>`);
      a.modal('My shifts',items.join('') || '<p class="empty">Join a shift on the weekly schedule.</p>');
    },
  },
};
export default { thread, trace, proofroom, smallhours, shiftfolk };
