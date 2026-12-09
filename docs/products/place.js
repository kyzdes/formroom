import { h, photo, button, bar, heading, usd, download, toggle, canvasWatch } from './core.js';
const seatCodes = Array.from({ length: 40 }, (_, i) => 'ABCDE'[Math.floor(i / 8)] + ((i % 8) + 1));
function occupied(a) {
  return [
    ...(a.view === 'matinee'
      ? ['A2', 'B4', 'D5', 'D6', 'E6']
      : ['A1', 'A2', 'B5', 'C2', 'C3', 'D7']),
    ...a.get('reserved' + a.view, []),
  ];
}
const house = {
  render(a) {
    const taken = occupied(a),
      selected = a.ui.seats || [],
      price = a.view === 'evening' ? 24 : 18;
    return `${bar(a, button('tickets', 'My tickets'))}<div class="theatre-shell"><aside class="show-poster">${photo('curtain', 'Crimson velvet curtains')}<div><p>North Arcade Theatre</p><h1>The Glass Room</h1><span>${a.view === 'evening' ? 'Saturday · 19.30' : 'Sunday · 14.00'}</span></div></aside><section class="seat-room"><h2>Choose your seats</h2><div class="stage-line">Stage</div><div class="seats">${seatCodes.map((s, i) => button('seat', s, s, 'seat', `aria-pressed="${selected.includes(s)}" aria-label="Seat ${s}${taken.includes(s) ? ', booked' : ''}" ${taken.includes(s) ? 'disabled' : ''} style="--arc:${Math.round(Math.abs(3.5 - (i % 8)) ** 2 * 0.7)}px"`)).join('')}</div><div class="seat-footer"><span>${selected.length ? selected.join(', ') : 'Select up to four seats'}</span><b>${usd(price * selected.length)}</b>${button('reserve', 'Reserve seats', '', 'solid', selected.length ? '' : 'disabled')}</div></section></div>`;
  },
  actions: {
    seat(a, id) {
      let selected = a.ui.seats || [];
      if (occupied(a).includes(id)) return;
      if (!selected.includes(id) && selected.length === 4) {
        a.say('Four seats per reservation');
        return;
      }
      a.ui.seats = toggle(selected, id);
      a.refresh();
    },
    reserve(a) {
      const selected = a.ui.seats || [];
      if (!selected.length || selected.some((s) => occupied(a).includes(s))) return;
      a.put('reserved' + a.view, [...a.get('reserved' + a.view, []), ...selected]);
      a.ui.seats = [];
      a.refresh();
      a.modal(
        'Seats reserved',
        `<p>The Glass Room · ${a.view === 'evening' ? 'Saturday evening' : 'Sunday matinee'}</p><h3>${selected.join(' · ')}</h3><p class="meta">Demo tickets saved on this device.</p>`,
      );
    },
    tickets(a) {
      a.modal(
        'My tickets',
        a.views
          .map(
            ([id, label]) =>
              `<div class="line-item"><b>${label}</b>${a.get('reserved' + id, []).join(', ') || 'No reservations'}</div>`,
          )
          .join(''),
      );
    },
  },
};
const layouts = [
  [16, 24, 2],
  [39, 22, 4],
  [68, 21, 2],
  [85, 42, 2],
  [19, 62, 4],
  [46, 68, 6],
  [73, 72, 4],
];
const guests = {
  supper: [
    ['Lena', 2],
    ['Hale', 4],
    ['Marin', 6],
    ['Vale', 2],
  ],
  lunch: [
    ['Noor', 2],
    ['East Studio', 4],
    ['Moss', 2],
  ],
};
const tables = (a) => a.get('tables' + a.view, { 2: ['Reed', 2] });
const waiting = (a, t) =>
  guests[a.view].filter(
    ([name]) =>
      !a.get('served' + a.view, []).includes(name) &&
      !Object.values(t).some(([seated]) => seated === name),
  );
const banquette = {
  render(a) {
    const seats = tables(a),
      available = waiting(a, seats);
    const party = available.find((g) => g[0] === a.ui.party) || available[0];
    return `${bar(a)}<div class="host-room"><div class="host-heading">${heading('Dining room')}<span class="meta">${a.view === 'supper' ? 'Dinner service · 19.00' : 'Lunch service · 12.30'}</span></div><div class="host-grid"><section class="floor-map" aria-label="Table plan"><div class="kitchen-wall">Kitchen</div><span class="entrance">Entrance</span>${layouts.map(([x, y, n], i) => `<button class="table-shape ${n === 2 ? 'round' : ''}" style="left:${x}%;top:${y}%" data-do="table" data-val="${i}" aria-label="Table ${i + 1}, ${n} seats${seats[i] ? ', occupied' : ''}" aria-pressed="${!!seats[i]}"><b>T${i + 1}</b><small>${seats[i] ? h(seats[i][0]) : n + ' seats'}</small></button>`).join('')}</section><aside><h2>Waitlist</h2>${available.map(([name, n]) => button('party', `${name} · ${n} guests`, name, 'wait-party', `aria-pressed="${party?.[0] === name}"`)).join('') || '<p class="empty">Everyone is seated.</p>'}<p class="host-help">${party ? 'Choose a table for ' + h(party[0]) + '.' : 'Select an occupied table to clear it.'}</p></aside></div></div>`;
  },
  actions: {
    party(a, v) {
      a.ui.party = v;
      a.refresh();
    },
    table(a, v) {
      const t = tables(a);
      if (t[v]) {
        a.modal(
          'Table ' + (+v + 1),
          `<p>${h(t[v][0])} · ${t[v][1]} guests</p><div class="actions">${button('clear', 'Clear table', v, 'solid')}</div>`,
        );
        return;
      }
      const list = waiting(a, t);
      const party = list.find((g) => g[0] === a.ui.party) || list[0];
      if (!party) {
        a.say('No parties waiting');
        return;
      }
      if (layouts[v][2] < party[1]) {
        a.say('Choose a table with at least ' + party[1] + ' seats');
        return;
      }
      a.ui.party = '';
      a.change('tables' + a.view, { ...t, [v]: party }, party[0] + ' seated at T' + (+v + 1));
    },
    clear(a, v) {
      const t = { ...tables(a) };
      if (!t[v]) return;
      a.put('served' + a.view, [...new Set([...a.get('served' + a.view, []), t[v][0]])]);
      delete t[v];
      a.close();
      a.change('tables' + a.view, t, 'Table cleared');
    },
  },
};
const trains = [
  ['07.45', '09.14', 22, 'Coastal local'],
  ['10.10', '11.32', 29, 'Harbour express'],
  ['14.25', '16.00', 19, 'Valley line'],
];
const carriage = {
  render(a) {
    const outbound = a.view === 'outbound',
      i = a.ui.train ?? 0,
      t = trains[i],
      journey = outbound ? ['Port Lune', 'Vale Central'] : ['Vale Central', 'Port Lune'];
    return `${bar(a, button('passes', 'Ticket wallet'))}<section class="rail-board"><div class="station-head"><p class="meta">Regional departures</p><h1>${journey[0]} <span>→</span><br>${journey[1]}</h1></div><div class="rail-connect"><i></i><i></i><i></i><i></i></div><div class="train-layout"><section class="train-list">${trains.map((tr, j) => `<button data-do="train" data-val="${j}" aria-pressed="${i === j}"><b>${tr[0]}</b><div><strong>${tr[3]}</strong><small>Arrives ${tr[1]}</small></div><span>${usd(tr[2])}</span></button>`).join('')}</section><aside class="rail-pass"><small>PASSENGER TICKET</small><h2>${t[3]}</h2><p>${journey.join(' → ')}</p><div class="line-item">${t[0]} – ${t[1]} <b>${usd(t[2])}</b></div>${button('book', 'Save demo ticket', i, 'solid')}</aside></div></section>`;
  },
  actions: {
    train(a, i) {
      a.ui.train = +i;
      a.refresh();
    },
    book(a, i) {
      const id = a.view + '/' + i,
        l = a.get('passes', []);
      a.put('passes', [...new Set([...l, id])]);
      a.refresh();
      carriage.actions.passes(a);
    },
    passes(a) {
      const list = a.get('passes', []);
      a.modal(
        'Ticket wallet',
        list
          .map((k) => {
            const [d, i] = k.split('/');
            return `<div class="line-item"><span><b>${trains[i][3]}</b><br>${d === 'outbound' ? 'Port Lune → Vale Central' : 'Vale Central → Port Lune'}</span>${trains[i][0]} ${button('cancel', 'Remove', k)}</div>`;
          })
          .join('') || '<p class="empty">Choose a departure and save a ticket.</p>',
      );
    },
    cancel(a, k) {
      a.put(
        'passes',
        a.get('passes', []).filter((v) => v !== k),
      );
      carriage.actions.passes(a);
    },
  },
};
const trails = {
  ridge: {
    name: 'Cairn Ridge',
    distance: '8.4 km',
    height: '460 m',
    places: ['Pine gate', 'High saddle', 'Stone cairn', 'North lookout'],
    xy: [
      [0.1, 0.77],
      [0.3, 0.49],
      [0.53, 0.61],
      [0.77, 0.24],
    ],
  },
  lake: {
    name: 'Alder Loop',
    distance: '5.7 km',
    height: '180 m',
    places: ['East jetty', 'Alder grove', 'Low bridge', 'Shore bend'],
    xy: [
      [0.13, 0.54],
      [0.38, 0.24],
      [0.71, 0.38],
      [0.68, 0.71],
    ],
  },
};
function terrain(c, w, h, trail, stops) {
  c.fillStyle = '#e9e6c9'; c.fillRect(0, 0, w, h);
  const hill = (x,y) => 0.6*Math.sin(x*6.5+y*2.8)+0.45*Math.sin(y*8-x*2)+0.19*Math.cos(x*12+y*3);
  // Linear crossings trace contours of one continuous terrain surface.
  const step=9;
  for(let y=0;y<h;y+=step) for(let x=0;x<w;x+=step) {
    const corners=[[x,y],[x+step,y],[x+step,y+step],[x,y+step]];
    const heights=corners.map(([a,b])=>hill(a/w,b/h));
    for(let band=Math.ceil(Math.min(...heights)*11);band<=Math.floor(Math.max(...heights)*11);band++){
      const level=band/11, cross=[];
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        if((heights[j]<level)===(heights[k]<level)) continue;
        const f=(level-heights[j])/(heights[k]-heights[j]);
        cross.push([corners[j][0]+(corners[k][0]-corners[j][0])*f,corners[j][1]+(corners[k][1]-corners[j][1])*f]);
      }
      c.strokeStyle=band%4===0?'#919273':'#b6b59b'; c.lineWidth=band%4===0?1.25:.65;
      c.beginPath();for(let n=1;n<cross.length;n+=2){c.moveTo(...cross[n-1]);c.lineTo(...cross[n]);}c.stroke();
    }
  }
  c.fillStyle='#b5d4c8';c.strokeStyle='#638c83';c.lineWidth=1.2;c.beginPath();
  if(trail===trails.lake){c.ellipse(w*.47,h*.55,w*.19,h*.105,-.33,0,Math.PI*2);c.fill();c.stroke();}
  else {c.moveTo(-10,h*.47);c.bezierCurveTo(w*.38,h*.2,w*.47,h,w*1.02,h*.79);c.strokeStyle='#a1c5bb';c.lineWidth=5;c.stroke();}
  c.strokeStyle='#b34424';c.lineWidth=3.5;c.lineJoin='round';c.lineCap='round';c.beginPath();
  trail.xy.forEach(([x,y],i)=>{
    if(!i){c.moveTo(x*w,y*h);return;}
    const [px,py]=trail.xy[i-1];
    c.lineTo((px*.65+x*.35)*w,(py*.55+y*.45)*h-11);
    c.lineTo((px*.38+x*.62)*w,(py*.35+y*.65)*h+8);
    c.lineTo(x*w,y*h);
  });c.stroke();
  trail.xy.forEach(([x,y],i)=>{
    const active=stops.includes(i);
    c.fillStyle=active?'#214c3e':'#f8f1d8';c.strokeStyle=active?'#f9f4df':'#87553d';c.lineWidth=2;
    c.beginPath();c.arc(x*w,y*h,active?10:6,0,Math.PI*2);c.fill();c.stroke();
    if(active){c.fillStyle='#fffdf2';c.textAlign='center';c.font='bold 10px monospace';c.fillText(i+1,x*w,y*h+3);}
    c.textAlign=x>.63?'right':'left';c.font='600 '+(w<480?11:14)+'px sans-serif';
    const lx=x*w+(x>.63?-9:9), ly=y*h-13;
    c.lineWidth=4;c.strokeStyle='#f2efd6';c.strokeText(trail.places[i],lx,ly);c.fillStyle=active?'#1d4536':'#5e5d4c';c.fillText(trail.places[i],lx,ly);
  });
  c.textAlign='left';
  c.fillStyle='#3d6257';c.font='italic '+(w<480?13:18)+'px Georgia';c.fillText(trail===trails.lake?'Alder Water':'Copper Burn',w*.38,h*.87);
}
const trailDetails = {
  ridge: {scale:'500 m', elevations:[240,548,612,492], km:[0,2.2,4.9,8.4], agency:'West Range', notes:'Open fell, a stony saddle and a final shelf above Copper Burn.'},
  lake: {scale:'300 m', elevations:[94,164,108,132], km:[0,1.3,3.6,5.7], agency:'Water District', notes:'An easy lakeside traverse through alder woods, returning along the low shore.'},
};
const ridgebook = {
  render(a) {
    const t=trails[a.view], d=trailDetails[a.view], stops=a.get('stops'+a.view,[0,3]);
    return `${bar(a)}<div class="atlas-layout"><section class="atlas-map"><canvas class="canvas terrain" role="img" aria-label="${t.name}. Selected stops: ${t.places.filter((_,i)=>stops.includes(i)).join(', ')||'none'}"></canvas><div class="trail-north" aria-hidden="true">↑ N</div><p class="map-key">${d.agency} <span>⊢ ${d.scale} ⊣</span></p></section><aside><p class="meta">Field map / ${d.agency}</p><h1>${t.name}</h1><p class="trail-note">${d.notes}</p><p class="meta">${t.distance} · ${t.height} ascent</p><h2>Itinerary stops</h2>${t.places.map((n,i)=>`<label class="stop"><input type="checkbox" data-field="stop" data-i="${i}" ${stops.includes(i)?'checked':''}><span>${n}</span><small>${d.km[i]} km</small></label>`).join('')}<p class="trail-count">${stops.length} of ${t.places.length} stops in your notes</p>${button('save','Download itinerary','','solid',stops.length?'':'disabled')}</aside></div>`;
  },
  after(a) {canvasWatch(a,'.terrain',(c,w,h)=>terrain(c,w,h,trails[a.view],a.get('stops'+a.view,[0,3])));},
  change: {
    stop(a,el) {
      const i=Number(el.dataset.i);
      a.change('stops'+a.view,toggle(a.get('stops'+a.view,[0,3]),i),'Itinerary updated');
      a.root.querySelector(`[data-field="stop"][data-i="${i}"]`)?.focus({preventScroll:true});
    },
  },
  actions: {
    save(a) {
      const t=trails[a.view],d=trailDetails[a.view],stops=a.get('stops'+a.view,[0,3]);
      download('ridgebook-itinerary.txt',[t.name,t.distance+' / '+t.height+' ascent',...t.places.flatMap((p,i)=>stops.includes(i)?[p+' · '+d.km[i]+' km · '+d.elevations[i]+' m']:[])].join('\n'));
    },
  },
};
const crops = [
  ['Peas', '#589667'],
  ['Chard', '#bb6581'],
  ['Squash', '#e5aa52'],
  ['Basil', '#76a776'],
];
const defaultBeds = [0, 0, -1, 2, 1, -1, 3, 1, 0, -1, 2, 3];
const seedline = {
  render(a) {
    const selected = a.ui.crop ?? 0,
      arr = a.get('beds' + a.view, a.view === 'north' ? defaultBeds : [...defaultBeds].reverse());
    return `${bar(a)}<section class="plant-room"><aside><h1>${a.view === 'north' ? 'North beds' : 'South beds'}</h1><p>Choose a crop, then plant a square.</p><div class="seed-palette">${[...crops, ['Clear bed', '#e1d8ba']].map(([n, col], i) => `<button data-do="crop" data-val="${i}" aria-pressed="${i === selected}"><i style="background:${col}"></i>${n}</button>`).join('')}</div></aside><div><div class="garden-grid">${arr.map((g, i) => `<button data-do="plant" data-val="${i}" style="--leaf:${g < 0 ? '#d9d1ae' : crops[g][1]}" class="bed bed-${g}" aria-label="Bed ${i + 1}, ${g < 0 ? 'empty' : crops[g][0]}"><small>${String(i + 1).padStart(2, '0')}</small><i aria-hidden="true"></i><b>${g < 0 ? 'Fallow' : crops[g][0]}</b></button>`).join('')}</div><p class="plant-total">${arr.filter((i) => i >= 0).length} planted / 12 beds</p></div></section>`;
  },
  actions: {
    crop(a, v) {
      a.ui.crop = +v;
      a.refresh();
    },
    plant(a, v) {
      const arr = [
          ...a.get('beds' + a.view, a.view === 'north' ? defaultBeds : [...defaultBeds].reverse()),
        ],
        c = a.ui.crop ?? 0;
      arr[+v] = c === 4 ? -1 : c;
      a.change('beds' + a.view, arr, 'Bed ' + (+v + 1) + ' updated');
    },
  },
};
const constellations = {
  lyra: [
    'Lyra',
    ['Vega', 'Zeta Lyrae', 'Delta Lyrae', 'Sulafat', 'Sheliak'],
    [
      [0.29, 0.28],
      [0.44, 0.43],
      [0.64, 0.39],
      [0.71, 0.68],
      [0.48, 0.74],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 1],
    ],
  ],
  cygnus: [
    'Cygnus',
    ['Deneb', 'Sadr', 'Gienah', 'Albireo', 'Fawaris'],
    [
      [0.66, 0.2],
      [0.51, 0.43],
      [0.75, 0.56],
      [0.3, 0.75],
      [0.26, 0.36],
    ],
    [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ],
  ],
};
const commonsky = {
  render(a) {
    const n = constellations[a.view],
      star = a.ui.star ?? 0,
      log = a.get('log', []);
    return `${bar(a, button('log', `Notebook (${log.length})`))}<div class="sky-room"><section><canvas class="canvas star-chart" role="img" aria-label="Schematic finder chart for ${n[0]}"></canvas><span class="sky-caption">Northern sky · finder chart</span></section><aside><p class="meta">Constellation field notes</p><h1>${n[0]}</h1><div class="star-list">${n[1].map((s, i) => button('star', s, i, '', `aria-pressed="${i === star}"`)).join('')}</div>${button('observe', 'Log observation', star, 'solid')}</aside></div>`;
  },
  after(a) {
    const [, names, xy, edges] = constellations[a.view],
      star = a.ui.star ?? 0;
    canvasWatch(a, '.star-chart', (c, w, h) => {
      c.fillStyle = '#171c3c';
      c.fillRect(0, 0, w, h);
      for (let i = 1; i <= 260; i++) {
        const x = ((((Math.sin(i * 78.23) * 43758) % 1) + 1) % 1) * w,
          y = ((((Math.sin(i * 145.2) * 35854) % 1) + 1) % 1) * h;
        c.fillStyle = i % 5 ? '#8e92aa' : '#f0e8c8';
        c.fillRect(x, y, i % 6 === 0 ? 2 : 1, 1.5);
      }
      for (const [i, j] of edges) {
        c.beginPath();
        c.moveTo(xy[i][0] * w, xy[i][1] * h);
        c.lineTo(xy[j][0] * w, xy[j][1] * h);
        c.strokeStyle = '#9388c9';
        c.lineWidth = 1.5;
        c.stroke();
      }
      xy.forEach(([x, y], i) => {
        c.beginPath();
        c.arc(w * x, h * y, i === star ? 7 : 4, 0, Math.PI * 2);
        c.fillStyle = i === star ? '#ffdew0' : '#e4e7ff';
        c.fill();
        c.font = '13px monospace';
        c.fillText(names[i], w * x + 8, h * y + 18);
      });
    });
  },
  actions: {
    star(a, v) {
      a.ui.star = +v;
      a.refresh();
    },
    observe(a, v) {
      a.modal(
        'Log ' + constellations[a.view][1][+v],
        `<form class="stack" data-form="observe"><label class="field">Observation<textarea name="note" maxlength="220" required></textarea></label><button class="btn solid">Save observation</button></form>`,
      );
    },
    log(a) {
      const l = a.get('log', []);
      a.modal(
        'Observation notebook',
        l
          .map((e) => `<div class="line-item"><b>${h(e.star)}</b><span>${h(e.note)}</span></div>`)
          .join('') || '<p class="empty">Select a star and log your first observation.</p>',
      );
    },
  },
  forms: {
    observe(a, f) {
      const note = f.get('note').trim();
      if (!note) return;
      const star = constellations[a.view][1][a.ui.star ?? 0];
      a.close();
      a.change('log', [...a.get('log', []), { star, note }], 'Observation saved');
    },
  },
};
const tideHeight = (hour, view) =>
  1.7 + 1.05 * Math.cos(((hour - (view === 'cove' ? 8 : 11)) * Math.PI) / 6.2);
const slackwater = {
  render(a) {
    const hour = a.ui.hour ?? 8,
      station = a.view === 'cove' ? 'Alder Cove' : 'West Point';
    return `${bar(a, button('list', 'Session book'))}<section class="tide-room"><div class="tide-head"><div><p class="meta">Studio tide model</p><h1>${station}</h1></div><div><b>${tideHeight(hour, a.view).toFixed(1)} m</b><p>Water level at ${String(hour).padStart(2, '0')}.00</p></div></div><canvas class="canvas tide-chart" role="img" aria-label="Modelled water level through the day"></canvas><div class="tide-controls"><label class="field">Session hour<input type="range" min="0" max="23" value="${hour}" data-field="hour"></label>${button('save', 'Save session', '', 'solid')}</div></section>`;
  },
  after(a) {
    canvasWatch(a, '.tide-chart', (c, w, h) => {
      c.fillStyle = '#193f57';
      c.fillRect(0, 0, w, h);
      for (let j = 1; j < 5; j++) {
        c.strokeStyle = '#447182';
        c.beginPath();
        c.moveTo(0, (j * h) / 5);
        c.lineTo(w, (j * h) / 5);
        c.stroke();
      }
      c.beginPath();
      for (let i = 0; i <= 160; i++) {
        const y = h - (tideHeight((i * 23) / 160, a.view) * h) / 3.4;
        i ? c.lineTo((i * w) / 160, y) : c.moveTo(0, y);
      }
      c.strokeStyle = '#9de2d2';
      c.lineWidth = 3;
      c.stroke();
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.fillStyle = '#57bcb369';
      c.fill();
      const x = ((a.ui.hour ?? 8) * w) / 23;
      c.fillStyle = '#ffd191';
      c.fillRect(x - 1, 0, 2, h);
    });
  },
  change: {
    hour(a, el) {
      a.ui.hour = +el.value;
      a.refresh();
      a.root.querySelector('[data-field=hour]').focus({ preventScroll: true });
    },
  },
  actions: {
    save(a) {
      const key = a.view + ' / ' + String(a.ui.hour ?? 8).padStart(2, '0') + '.00';
      a.change('sessions', [...new Set([...a.get('sessions', []), key])], 'Session saved');
    },
    list(a) {
      const list = a.get('sessions', []);
      a.modal(
        'Session book',
        list
          .map((x) => `<div class="line-item">${h(x)}${button('remove', 'Remove', x)}</div>`)
          .join('') || '<p class="empty">Set an hour and save a session.</p>',
      );
    },
    remove(a, v) {
      a.put(
        'sessions',
        a.get('sessions', []).filter((x) => x !== v),
      );
      slackwater.actions.list(a);
    },
  },
};
export default { house, banquette, carriage, ridgebook, seedline, commonsky, slackwater };
