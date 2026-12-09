import { button, download, media, photo, tabs } from './core.js';

const lots = {
  clock: {
    num: '017',
    name: 'Flip clock',
    tag: 'Timepieces',
    year: '1972',
    dimension: '18 × 10 × 8 cm',
    material: 'Tangerine ABS and chrome',
    photo: 'lot-clock',
    price: 160,
    step: 10,
    report:
      'The flip mechanism advances cleanly. A small rub is visible at the back of the orange case.',
  },
  fan: {
    num: '018',
    name: 'Table fan',
    tag: 'Small machinery',
    year: '1964',
    dimension: '26 × 22 × 14 cm',
    material: 'Enamel and polished steel',
    photo: 'lot-fan',
    price: 220,
    step: 20,
    report:
      'The wire cage is complete. The teal enamel shows light wear along the foot. Supplied as a display object.',
  },
};
const money = (n) => '£' + n.toLocaleString('en-GB');
const ledger = (a) => a.get('bids-' + a.view, []);
const lotline = {
  render(a) {
    const lot = lots[a.view],
      bids = ledger(a),
      high = bids.at(-1) ?? lot.price;
    return `<header class="auction-head"><b>Lotline</b><span>Design sale / Domestic objects</span>${tabs(a)}</header><div class="auction-room"><figure class="lot-photo">${photo(lot.photo, lot.material + ' ' + lot.name)}<figcaption>Lot ${lot.num} <b>${lot.year}</b></figcaption></figure><section class="auction-bid"><p class="lot-id">Lot ${lot.num} / ${lot.tag}</p><h1>${lot.name}</h1><p>${lot.material}<br>${lot.dimension}</p><div class="hammer-price"><span>Current bid</span><strong>${money(high)}</strong></div>${button('offer', 'Place bid', '', 'solid')} ${button('condition', 'Condition report')}<p class="auction-demo">Practice sale · bids stay on this device.</p><h2>Bid record</h2><ol class="bid-record">${bids
      .map((n) => ['Your paddle', n])
      .reverse()
      .concat([['Opening bid', lot.price]])
      .map(([label, n]) => `<li><span>${label}</span><b>${money(n)}</b></li>`)
      .join('')}</ol></section></div>`;
  },
  actions: {
    condition(a) {
      const lot = lots[a.view];
      a.modal('Condition · Lot ' + lot.num, `<p>${lot.report}</p>`);
    },
    offer(a) {
      const lot = lots[a.view],
        floor = (ledger(a).at(-1) ?? lot.price) + lot.step;
      a.modal(
        'Bid on ' + lot.name,
        `<form class="stack" data-form="bid"><label class="field">Your bid in GBP<input type="number" name="amount" min="${floor}" step="${lot.step}" value="${floor}" required></label><p>Minimum ${money(floor)} · increments of ${money(lot.step)}</p><button class="btn solid">Confirm demo bid</button></form>`,
      );
    },
  },
  forms: {
    bid(a, form) {
      const lot = lots[a.view],
        amount = Number(form.get('amount')),
        bids = ledger(a),
        floor = (bids.at(-1) ?? lot.price) + lot.step;
      if (
        !Number.isSafeInteger(amount) ||
        amount < floor ||
        (amount - floor) % lot.step
      ) {
        lotline.actions.offer(a);
        return;
      }
      a.close();
      a.change(
        'bids-' + a.view,
        [...bids, amount],
        'Your bid is in the record',
      );
    },
  },
};

const checks = {
  table: {
    venue: 'Bar Alba',
    label: 'Friday supper',
    table: '04',
    people: ['Rae', 'Kit', 'Noor'],
    lines: [
      ['Charred peppers', 1200],
      ['Lemon pasta', 1800],
      ['Pasta al pomodoro', 1600],
      ['Olive plate', 750],
      ['Sparkling water', 550],
    ],
  },
  brunch: {
    venue: 'Early Bird',
    label: 'Sunday brunch',
    table: '11',
    people: ['Rae', 'Kit', 'Bo'],
    lines: [
      ['Ricotta toast', 1450],
      ['Coffee for two', 820],
      ['Seasonal fruit', 775],
      ['Soft eggs', 1275],
    ],
  },
};
const cents = (n) => '£' + (n / 100).toFixed(2);
function splitCheck(a) {
  const bill = checks[a.view],
    allocations = a.get('seats-' + a.view, {}),
    totals = bill.people.map(() => 0);
  for (const [i, line] of bill.lines.entries()) {
    const assigned = allocations[i] ?? -1;
    if (assigned >= 0 && assigned < totals.length) totals[assigned] += line[1];
    else
      totals.forEach((_, j) => {
        totals[j] +=
          Math.floor(line[1] / totals.length) +
          (j < line[1] % totals.length ? 1 : 0);
      });
  }
  return {
    bill,
    allocations,
    totals,
    total: bill.lines.reduce((n, l) => n + l[1], 0),
  };
}
const supper = {
  render(a) {
    const { bill, allocations, totals, total } = splitCheck(a);
    return `<header class="supper-head"><strong>Supper Split</strong>${tabs(a)}</header><div class="supper-desk"><section class="supper-how"><p>Table ${bill.table} · ${bill.label}</p><h1>Who had<br>what?</h1><p>Assign a dish to a guest. Shared dishes are split evenly to the penny.</p><div class="supper-totals">${bill.people.map((n, i) => `<div><span class="seat seat-${i}">${n[0]}</span><strong>${n}</strong><b>${cents(totals[i])}</b></div>`).join('')}</div>${button('slip', 'Save split receipt', '', 'solid')}</section><section class="receipt-paper"><header><strong>${bill.venue}</strong><p>Table ${bill.table} / ${bill.people.length} guests</p></header>${bill.lines.map(([n, price], i) => `<div class="meal-row"><div><b>${n}</b><span>${cents(price)}</span></div><label>For <select data-field="payer" data-i="${i}" aria-label="Who had ${n}">${['Everyone', ...bill.people].map((guest, j) => `<option value="${j - 1}" ${(allocations[i] ?? -1) === j - 1 ? 'selected' : ''}>${guest}</option>`).join('')}</select></label></div>`).join('')}<p class="meal-total">Total <strong>${cents(total)}</strong></p></section></div>`;
  },
  change: {
    payer(a, el) {
      const i = Number(el.dataset.i),
        v = Number(el.value);
      a.change(
        'seats-' + a.view,
        { ...a.get('seats-' + a.view, {}), [i]: v },
        'Shares updated',
      );
      a.root
        .querySelector(`[data-field="payer"][data-i="${i}"]`)
        ?.focus({ preventScroll: true });
    },
  },
  actions: {
    slip(a) {
      const { bill, allocations, totals, total } = splitCheck(a);
      download(
        'supper-split.txt',
        [
          bill.venue + ' · ' + bill.label,
          ...bill.lines.map(
            ([n, p], i) =>
              n +
              ' / ' +
              cents(p) +
              ' / ' +
              (bill.people[allocations[i]] ?? 'Everyone'),
          ),
          '',
          ...bill.people.map((n, i) => n + ' ' + cents(totals[i])),
          'Total ' + cents(total),
        ].join('\n'),
      );
      a.say('Split receipt saved');
    },
  },
};

const sessions = {
  ferry: {
    title: 'First ferry',
    lines: [
      {
        person: 'Mara',
        text: 'At five the river is still grey.',
        file: 'rush-ferry-0.wav',
        duration: 1.867,
      },
      {
        person: 'Ellis',
        text: 'The bell rings once before the ropes come in.',
        file: 'rush-ferry-1.wav',
        duration: 2.54,
      },
      {
        person: 'Mara',
        text: 'You can hear the deck wake up under our feet.',
        file: 'rush-ferry-2.wav',
        duration: 2.44,
      },
      {
        person: 'Ellis',
        text: 'By the far bank the whole water is gold.',
        file: 'rush-ferry-3.wav',
        duration: 2.44,
      },
    ],
  },
  press: {
    title: 'Night edition',
    lines: [
      {
        person: 'Ellis',
        text: 'We set the first line by hand.',
        file: 'rush-press-0.wav',
        duration: 2.139,
      },
      {
        person: 'Mara',
        text: 'A fresh roller leaves a soft edge on the ink.',
        file: 'rush-press-1.wav',
        duration: 2.608,
      },
      {
        person: 'Ellis',
        text: 'Look at the small gap where the blue comes through.',
        file: 'rush-press-2.wav',
        duration: 2.836,
      },
      {
        person: 'Mara',
        text: 'That is the sheet we kept.',
        file: 'rush-press-3.wav',
        duration: 1.511,
      },
    ],
  },
};

const usedLines = (a) =>
  a.get(
    'kept-' + a.view,
    sessions[a.view].lines.map((_, i) => i),
  );
const clockText = (sec) =>
  String(Math.floor(sec / 60)).padStart(2, '0') +
  ':' +
  String(Math.floor(sec % 60)).padStart(2, '0');
function captionTime(sec) {
  const ms = Math.round(sec * 1000);
  return (
    String(Math.floor(ms / 3600000)).padStart(2, '0') +
    ':' +
    clockText(ms / 1000) +
    '.' +
    String(ms % 1000).padStart(3, '0')
  );
}
const roughcut = {
  render(a) {
    const tape = sessions[a.view],
      kept = usedLines(a);
    let start = 0;
    const lines = tape.lines
      .map((l, i) => {
        const tc = clockText(start);
        start += l.duration;
        const chosen = kept.includes(i);
        return `<button type="button" class="tape-line" data-do="keepLine" data-val="${i}" aria-pressed="${chosen}"><small>${tc}<br>${l.person}</small><span>${l.text}</span><b>${chosen ? 'Keep' : 'Cut'}</b></button>`;
      })
      .join('');
    const length = tape.lines.reduce(
      (s, l, i) => s + (kept.includes(i) ? l.duration : 0),
      0,
    );
    return `<header class="cut-head"><b>Roughcut Radio</b>${tabs(a)}</header><div class="cut-desk"><section class="cut-paper"><small>Spoken tape / Transcript</small><h1>${tape.title}</h1><p>Click a line to cut it or bring it back.</p><div class="cut-lines">${lines}</div></section><section class="cut-deck"><div class="cut-spools" aria-hidden="true"><i></i><i></i></div><p>Edited run time</p><strong class="cut-time">${clockText(length)}</strong><div class="cut-strip" aria-label="Edited sequence">${tape.lines.map((l, i) => `<span style="flex:${l.duration}" class="${kept.includes(i) ? 'in' : 'out'}">${i + 1}</span>`).join('')}</div>${button('audition', 'Play edit', '', 'solid', kept.length ? '' : 'disabled')} ${button('captions', 'Export captions', '', '', kept.length ? '' : 'disabled')}<p class="cut-now" aria-live="polite">${kept.length} of ${tape.lines.length} lines in the edit</p></section></div>`;
  },
  actions: {
    keepLine(a, v) {
      const i = Number(v),
        kept = usedLines(a);
      a.change(
        'kept-' + a.view,
        kept.includes(i)
          ? kept.filter((n) => n !== i)
          : [...kept, i].sort((l, r) => l - r),
        'Edit saved',
      );
    },
    audition(a) {
      if (a.ui.stopPlayback) {
        a.ui.stopPlayback();
        return;
      }
      const queue = sessions[a.view].lines
        .map((l, i) => ({ ...l, i }))
        .filter((l) => usedLines(a).includes(l.i));
      if (!queue.length) return;
      const button = a.root.querySelector('[data-do="audition"]'),
        status = a.root.querySelector('.cut-now');
      const player = new Audio();
      let at = 0,
        stopped = false;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        player.onended = null;
        player.pause();
        button.textContent = 'Play edit';
        status.textContent = queue.length + ' lines in the edit';
        a.root
          .querySelectorAll('.is-playing')
          .forEach((n) => n.classList.remove('is-playing'));
        a.ui.stopPlayback = null;
      };
      a.ui.stopPlayback = stop;
      a.onCleanup(stop);
      function next() {
        if (stopped || at >= queue.length) {
          stop();
          return;
        }
        const l = queue[at++];
        a.root
          .querySelectorAll('.is-playing')
          .forEach((n) => n.classList.remove('is-playing'));
        a.root
          .querySelector(`[data-do="keepLine"][data-val="${l.i}"]`)
          .classList.add('is-playing');
        status.textContent = l.person + ' · ' + l.text;
        button.textContent = 'Stop';
        player.src = media(l.file);
        player.onended = next;
        player.play().catch(() => {
          if (!stopped) {
            stop();
            a.say('Playback unavailable');
          }
        });
      }
      next();
    },
    captions(a) {
      let time = 0;
      const tape = sessions[a.view],
        kept = usedLines(a);
      const cues = tape.lines.flatMap((l, i) => {
        if (!kept.includes(i)) return [];
        const start = time;
        time += l.duration;
        return [
          captionTime(start) +
            ' --> ' +
            captionTime(time) +
            '\n' +
            l.person +
            ': ' +
            l.text,
        ];
      });
      download(
        'roughcut-' + a.view + '.vtt',
        'WEBVTT\n\n' + cues.join('\n\n') + '\n',
        'text/vtt',
      );
      a.say('Captions exported');
    },
  },
};
export default { lotline, supper, roughcut };
