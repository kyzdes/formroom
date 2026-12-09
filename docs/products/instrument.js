import { h, button, bar, download, drawCanvas, canvasWatch } from './core.js';
const patterns = {
  break: ['10001010', '00100010', '10101011', '00010100'],
  pulse: ['10101010', '00001000', '11111111', '01000100'],
};
const tracks = ['Kick', 'Snare', 'Hat', 'Tone'];
function pattern(a) {
  return a.get('grid' + a.view, patterns[a.view]);
}
function beat(ctx, row) {
  const now = ctx.currentTime,
    g = ctx.createGain();
  g.connect(ctx.destination);
  g.gain.setValueAtTime([0.32, 0.16, 0.08, 0.12][row], now);
  g.gain.exponentialRampToValueAtTime(0.001, now + [0.17, 0.09, 0.045, 0.15][row]);
  if (row === 1 || row === 2) {
    const n = Math.round(ctx.sampleRate * 0.12),
      buf = ctx.createBuffer(1, n, ctx.sampleRate),
      data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = row === 2 ? 6500 : 750;
    noise.buffer = buf;
    noise.connect(f);
    f.connect(g);
    noise.start();
    noise.stop(now + 0.12);
  } else {
    const osc = ctx.createOscillator();
    osc.type = row ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(row ? 330 : 124, now);
    osc.frequency.exponentialRampToValueAtTime(row ? 248 : 42, now + 0.13);
    osc.connect(g);
    osc.start();
    osc.stop(now + 0.18);
  }
}
const stepwell = {
  render(a) {
    const p = pattern(a),
      tempo = a.get('tempo', 108);
    return `${bar(a, button('export', 'Save pattern'))}<section class="drum-machine"><header><h1>Rhythm matrix</h1><b class="tempo-read">${tempo}<small> BPM</small></b></header><div class="drum-grid"><span></span>${Array.from({ length: 8 }, (_, i) => `<span class="step-number" data-step="${i}">${i + 1}</span>`).join('')}${tracks.map((t, r) => `<strong>${t}</strong>${Array.from(p[r], (bit, col) => button('pad', '', r + '-' + col, 'pad', `aria-pressed="${bit === '1'}" aria-label="${t}, step ${col + 1}"`)).join('')}`).join('')}</div><div class="transport">${button('play', '▶ Play loop', '', 'solid', 'aria-pressed="false"')}<label class="field">Tempo<input data-field="tempo" type="range" min="60" max="170" value="${tempo}"></label></div></section>`;
  },
  actions: {
    pad(a, v, el) {
      const [r, col] = v.split('-').map(Number),
        p = [...pattern(a)],
        row = p[r].split('');
      row[col] = row[col] === '1' ? '0' : '1';
      p[r] = row.join('');
      a.put('grid' + a.view, p);
      el.setAttribute('aria-pressed', String(row[col] === '1'));
    },
    async play(a, _, el) {
      if (a.ui.stop) {
        a.ui.stop();
        return;
      }
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) {
        a.say('Audio playback is unavailable in this browser');
        return;
      }
      const ctx = new C();
      let stopped = false,
        step = 0,
        timer;
      const stop = () => {
        stopped = true;
        clearTimeout(timer);
        if (ctx.state !== 'closed') ctx.close().catch(() => {});
        a.ui.stop = null;
        el.textContent = '▶ Play loop';
        el.setAttribute('aria-pressed', 'false');
        a.root.querySelectorAll('.current').forEach((n) => n.classList.remove('current'));
      };
      a.ui.stop = stop;
      a.onCleanup(() => {
        if (!stopped) stop();
      });
      try {
        await ctx.resume();
      } catch {
        stop();
        return;
      }
      if (stopped) return;
      el.textContent = '■ Stop';
      el.setAttribute('aria-pressed', 'true');
      function tick() {
        if (stopped) return;
        pattern(a).forEach((row, r) => {
          if (row[step] === '1') beat(ctx, r);
        });
        a.root
          .querySelectorAll('[data-step]')
          .forEach((n, i) => n.classList.toggle('current', i === step));
        step = (step + 1) % 8;
        timer = setTimeout(tick, 30000 / a.get('tempo', 108));
      }
      tick();
    },
    export(a) {
      download(
        'stepwell-pattern.json',
        JSON.stringify({ tempo: a.get('tempo', 108), tracks, steps: pattern(a) }, null, 2),
        'application/json',
      );
    },
  },
  input: {
    tempo(a, el) {
      a.put('tempo', +el.value);
      a.root.querySelector('.tempo-read').innerHTML = +el.value + '<small> BPM</small>';
    },
  },
};
const typeFamilies = {
  roman: ['Newsreader', 'A softer edge'],
  display: ['Archivo Black', 'MAKE ROOM'],
};
const typecase = {
  render(a) {
    const [font, initial] = typeFamilies[a.view],
      words = a.get('phrase' + a.view, initial),
      size = a.get('size' + a.view, 110),
      space = a.get('space' + a.view, -4);
    return `${bar(a)}<div class="type-desk"><section><div class="specimen-meta"><span>${font}</span><span>Latin specimen</span></div><h1 class="type-preview" style="--size:${size}px;--tracking:${space / 100}em;font-family:'${font}',serif">${h(words)}</h1><p class="type-alphabet" style="font-family:'${font}',serif">Aa Bb Cc Dd Ee Ff Gg<br>1234567890 &amp; ? !</p></section><aside><h2>Compose</h2><label class="field">Sample text<textarea maxlength="55" data-field="phrase">${h(words)}</textarea></label><label class="field">Type size <output id="font-size">${size} px</output><input data-field="size" type="range" min="32" max="160" value="${size}"></label><label class="field">Tracking <output id="font-space">${space / 100} em</output><input data-field="space" type="range" min="-8" max="12" value="${space}"></label>${button('css', 'Download CSS', '', 'solid')}</aside></div>`;
  },
  input: {
    phrase(a, el) {
      a.put('phrase' + a.view, el.value);
      a.root.querySelector('.type-preview').textContent = el.value || 'Aa';
    },
    size(a, el) {
      a.put('size' + a.view, +el.value);
      a.root.querySelector('.type-preview').style.setProperty('--size', el.value + 'px');
      a.root.querySelector('#font-size').textContent = el.value + ' px';
    },
    space(a, el) {
      a.put('space' + a.view, +el.value);
      a.root.querySelector('.type-preview').style.setProperty('--tracking', el.value / 100 + 'em');
      a.root.querySelector('#font-space').textContent = el.value / 100 + ' em';
    },
  },
  actions: {
    css(a) {
      download(
        'typecase-specimen.css',
        `.specimen {\n  font-family: "${typeFamilies[a.view][0]}", ${a.view === 'roman' ? 'Georgia, serif' : 'Arial, sans-serif'};\n  font-size: ${a.get('size' + a.view, 110)}px;\n  letter-spacing: ${a.get('space' + a.view, -4) / 100}em;\n}\n`,
        'text/css',
      );
    },
  },
};
const inks = [
  ['Lagoon & vermilion', '#103f59', '#ef4e37', '#f4db9c'],
  ['Mulberry & iris', '#692950', '#7363bf', '#f1d4ce'],
  ['Forest & ochre', '#204a40', '#dc803b', '#e7dbac'],
];
function paintPoster(a, c, w, height) {
  const [, ink, over, paper] = inks[a.get('ink', 0)],
    name = a.get('title' + a.view, a.view === 'tide' ? 'HIGH TIDE' : 'FOLD / FORM');
  c.save();
  c.scale(w / 440, height / 550);
  c.fillStyle = paper;
  c.fillRect(0, 0, 440, 550);
  c.save();
  c.beginPath();
  c.rect(15, 15, 410, 414);
  c.clip();
  c.fillStyle = over;
  c.beginPath();
  c.arc(280, 164, 118, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = 5;
  if (a.view === 'tide') {
    for (let j = -4; j < 34; j++) {
      c.beginPath();
      for (let x = 0; x <= 450; x += 4) {
        const y = 200 + j * 10 + 55 * Math.sin(x / 64 + j * 0.044) + 25 * Math.cos(x / 37);
        x ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
  } else {
    for (let j = -10; j < 21; j++) {
      c.beginPath();
      c.moveTo(25 * j, 405);
      c.lineTo(145 + j * 9, 50);
      c.lineTo(305 + j * 13, 360);
      c.stroke();
    }
  }
  c.restore();
  c.fillStyle = ink;
  c.textAlign = 'left';
  c.font = '700 68px "Barlow Condensed",sans-serif';
  c.fillText(name || 'PRINT STUDY', 15, 492, 408);
  c.font = '14px "IBM Plex Mono",monospace';
  c.fillText('OVERPRINT  /  TWO-COLOUR EDITION', 17, 527);
  c.restore();
}
function repaint(a) {
  drawCanvas(a.root.querySelector('.print-canvas'), (c, w, h) => paintPoster(a, c, w, h));
}
const overprint = {
  render(a) {
    const ink = a.get('ink', 0),
      title = a.get('title' + a.view, a.view === 'tide' ? 'HIGH TIDE' : 'FOLD / FORM');
    return `${bar(a)}<div class="print-workshop"><section><canvas class="print-canvas" role="img" aria-label="Two-ink poster preview"></canvas></section><aside><h1>Print bench</h1><label class="field">Poster title<input maxlength="24" data-field="title" value="${h(title)}"></label><fieldset><legend>Ink pair</legend>${inks.map(([n, x, y], i) => `<button type="button" data-do="ink" data-val="${i}" aria-pressed="${i === ink}" class="ink-row"><i style="background:${x}"></i><i style="background:${y}"></i>${n}</button>`).join('')}</fieldset>${button('png', 'Export poster PNG', '', 'solid')}<p class="meta">1760 × 2200 px</p></aside></div>`;
  },
  after(a) {
    canvasWatch(a, '.print-canvas', (c, w, h) => paintPoster(a, c, w, h));
    document.fonts.ready.then(() => {
      if (a.root.isConnected) repaint(a);
    });
  },
  input: {
    title(a, el) {
      a.put('title' + a.view, el.value);
      repaint(a);
    },
  },
  actions: {
    ink(a, v) {
      a.change('ink', +v);
    },
    png(a) {
      const c = document.createElement('canvas');
      c.width = 1760;
      c.height = 2200;
      paintPoster(a, c.getContext('2d'), c.width, c.height);
      c.toBlob((blob) => {
        if (blob) {
          download('overprint-' + a.view + '.png', blob, 'image/png');
          a.say('Poster exported');
        }
      }, 'image/png');
    },
  },
};
const decks = {
  cafe: [
    ['Un caffè, per favore.', 'A coffee, please.'],
    ['Il conto, grazie.', 'The bill, thank you.'],
    ['Un tavolo per due.', 'A table for two.'],
    ['Senza zucchero.', 'Without sugar.'],
    ['È libero questo posto?', 'Is this seat free?'],
    ['Vorrei del pane.', 'I would like some bread.'],
  ],
  rail: [
    ['A che ora parte?', 'What time does it leave?'],
    ['Un biglietto di andata.', 'A one-way ticket.'],
    ['Dov’è il binario?', 'Where is the platform?'],
    ['Il treno è in orario?', 'Is the train on time?'],
    ['Devo cambiare?', 'Do I need to change?'],
    ['Questo è il mio posto.', 'This is my seat.'],
  ],
};
const queue = (a) =>
  a.get(
    'queue' + a.view,
    decks[a.view].map((_, i) => i),
  );
const parola = {
  render(a) {
    const deck = decks[a.view],
      q = queue(a),
      card = deck[q[0]],
      back = !!a.ui.back;
    return `${bar(a)}<section class="phrase-room"><div class="phrase-ledger"><b>Italian / English</b><span>${deck.length - q.length} of ${deck.length} learned</span></div>${card ? `<article class="phrase-card ${back ? 'reverse' : ''}"><small>${back ? 'English' : 'Italian'}</small><h1 lang="${back ? 'en' : 'it'}">${card[back ? 1 : 0]}</h1>${back ? `<p lang="it">${card[0]}</p>` : ''}</article><div class="phrase-actions">${back ? button('grade', 'Practice again', 'again') + button('grade', 'I know this', 'known', 'solid') : button('flip', 'Show translation', '', 'solid')}</div>` : `<article class="phrase-card"><small>Session complete</small><h1>Ben fatto.</h1><p>All six phrases learned.</p></article><div class="phrase-actions">${button('restart', 'Practice again', '', 'solid')}</div>`}</section>`;
  },
  actions: {
    flip(a) {
      a.ui.back = true;
      a.refresh();
    },
    grade(a, v) {
      const [id, ...rest] = queue(a);
      if (id === undefined) return;
      a.ui.back = false;
      a.change('queue' + a.view, v === 'again' ? [...rest, id] : rest);
    },
    restart(a) {
      a.ui.back = false;
      a.change(
        'queue' + a.view,
        decks[a.view].map((_, i) => i),
      );
    },
  },
};
const bikes = { city: ['City No. 3', 1240], tour: ['Long Distance', 2815] },
  parts = [
    ['Chain', 600],
    ['Brake pads', 900],
    ['Tyres', 1600],
  ];
const odometer = (a) => a.get('odometer' + a.view, bikes[a.view][1]);
const serviceDate = new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric'});
function serviceRecord(a, part) {
  const saved = a.get('service' + a.view + part, null);
  if (typeof saved === 'number') return {km:saved, date:null};
  return saved || {km:bikes[a.view][1] - [185,430,790][part], date:Date.UTC(2026, [10,9,8][part], [19,22,3][part], 12)};
}
function drawBike(c,w,h,part,touring) {
  const scale=Math.min(w/650,h/320), ox=(w-650*scale)/2, oy=(h-320*scale)/2;
  c.save();c.translate(ox,oy);c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
  const line=(points,color,width)=>{
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  const ring=(x,y,r,color,width)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.lineWidth=width;c.strokeStyle=color;c.stroke();};
  c.strokeStyle='#8da9b03b';c.lineWidth=.7;
  for(let x=20;x<650;x+=24){line([[x,24],[x,296]],'#7d9ca131',.7);}
  for(let y=32;y<300;y+=24){line([[20,y],[630,y]],'#7d9ca131',.7);}
  const ink='#344c53',metal='#859b9e',red='#bb4e35',active='#d14d24';
  for(const x of [158,476]){
    ring(x,202,83,part===2?active:ink,9);ring(x,202,77,'#c0c5b2',3);ring(x,202,73,metal,2);
    for(let i=0;i<30;i++){const angle=i*Math.PI/15;line([[x+5*Math.cos(angle+.65),202+5*Math.sin(angle+.65)],[x+73*Math.cos(angle),202+73*Math.sin(angle)]],metal,1);}
    ring(x,202,7,ink,3);
  }
  line([[158,202],[254,95],[296,215],[158,202]],red,7);
  line([[254,95],[397,touring?87:105],[410,123],[296,215]],red,10);
  line([[410,123],[476,202]],red,8);
  line([[254,95],[242,62]],ink,5);line([[218,60],[240,62],[260,57]],ink,9);
  line([[398,96],[388,66],[414,54],[446,56]],ink,5);
  line(touring?[[431,55],[450,60],[452,76],[442,83]]:[[431,55],[446,55],[460,50]],ink,7);
  line([[435,58],[419,75],[423,125],[445,149]],metal,2);
  if(touring){line([[76,111],[187,111],[200,120],[158,202],[108,113]],ink,2);}
  const chain=part===0?active:ink;
  ring(295,215,20,chain,4);ring(158,202,11,chain,3);
  line([[157,191],[296,195],[312,205]],chain,3);line([[158,213],[291,234],[307,232]],chain,3);
  line([[295,215],[320,235],[332,235]],ink,4);line([[295,215],[272,198],[262,198]],ink,3);
  for(const [x,y] of [[442,148],[203,143]]){
    line([[x-11,y-6],[x,y-12],[x+8,y-2]],part===1?active:metal,4);
    line([[x-10,y-2],[x-6,y+4]],part===1?active:ink,5);
  }
  const marks=[[268,198,325,38],[441,148,521,56],[108,262,49,92]];
  const [x,y,end,labelY]=marks[part];ring(x,y,12,active,2);
  line([[x,y-12],[end,labelY+10],[end+42,labelY+10]],active,1.8);
  c.fillStyle='#163e47';c.font='bold 15px monospace';c.fillText(parts[part][0],end-4,labelY+4);c.restore();
}

const spoke = {
  render(a) {
    const [name] = bikes[a.view],
      km = odometer(a),
      part = a.ui.part ?? 0,
      service = serviceRecord(a, part);
    return `${bar(a)}<div class="bike-bench"><section><p class="meta">Workshop / ${a.view === 'city' ? 'Commuter' : 'Touring bike'}</p><h1>${name}</h1><canvas class="canvas wheel" role="img" aria-label="Bicycle schematic highlighting ${parts[part][0]}"></canvas><p class="bench-reading">${parts[part][0]} · last serviced at ${service.km.toLocaleString('en-US')} km${service.date ? ' · ' + serviceDate.format(service.date) : ''}</p><div class="bike-odo">${km.toLocaleString('en-US')} <small>km ridden</small></div></section><aside><h2>Service record</h2>${parts
      .map(([n, interval], i) => {
        const last = serviceRecord(a, i).km;
        return `<button class="part-row" data-do="part" data-val="${i}" aria-pressed="${part === i}"><b>${n}</b><small>${km - last} km since service</small><meter min="0" max="${interval}" value="${Math.min(interval, km - last)}"></meter></button>`;
      })
      .join(
        '',
      )}${button('service', 'Log ' + parts[part][0].toLowerCase() + ' service', part)}${button('ride', '+ Log a ride', '', 'solid')}</aside></div>`;
  },
  after(a) {
    canvasWatch(a, '.wheel', (c,w,h) => drawBike(c,w,h,a.ui.part ?? 0,a.view === 'tour'));
  },
  actions: {
    part(a, v) {
      a.ui.part = +v;
      a.refresh();
    },
    service(a, v) {
      a.change('service' + a.view + v, {km:odometer(a), date:Date.now()}, parts[+v][0] + ' service logged');
    },
    ride(a) {
      a.modal(
        'Log a ride',
        `<form class="stack" data-form="ride"><label class="field">Distance in km<input type="number" name="km" min="1" max="1000" required></label><button class="btn solid">Add ride</button></form>`,
      );
    },
  },
  forms: {
    ride(a, f) {
      a.close();
      a.change('odometer' + a.view, odometer(a) + Number(f.get('km')), 'Ride added');
    },
  },
};
const distance = (a) => (a.view === 'ten' ? 10 : 21.0975);
const goal = (a) => a.get('goal' + a.view, a.view === 'ten' ? 50 : 110);
function splits(a) {
  const km = distance(a),
    points = [5, 10, 15, 20].filter((d) => d < km - 0.001);
  return [...points, km].map((d) => [Number(d.toFixed(2)), Math.round((goal(a) * 60 * d) / km)]);
}
function stamp(s) {
  const hrs = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    ss = String(s % 60).padStart(2, '0');
  return hrs ? hrs + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
}
const pacecard = {
  render(a) {
    const pace = stamp(Math.round((goal(a) * 60) / distance(a)));
    return `${bar(a)}<section class="race-layout"><div class="race-poster"><p class="meta">Race pace / ${a.view === 'ten' ? '10 km' : 'Half marathon'}</p><h1>${pace}<small>/km</small></h1><div class="track-rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div><aside><h2>Split card</h2><form data-form="goal" class="race-form"><label class="field">Target finish · minutes<input type="number" name="goal" value="${goal(a)}" min="15" max="500" required></label><button class="btn">Calculate</button></form>${splits(
      a,
    )
      .map(([d, s]) => `<div class="split-line"><span>${d} km</span><b>${stamp(s)}</b></div>`)
      .join('')}${button('export', 'Export splits', '', 'solid')}</aside></section>`;
  },
  forms: {
    goal(a, f) {
      a.change('goal' + a.view, Number(f.get('goal')), 'Split card recalculated');
    },
  },
  actions: {
    export(a) {
      download(
        'pacecard-splits.csv',
        'Distance km,Elapsed time\n' +
          splits(a)
            .map(([d, s]) => d + ',' + stamp(s))
            .join('\n'),
        'text/csv',
      );
    },
  },
};
export default { stepwell, typecase, overprint, parola, spoke, pacecard };
