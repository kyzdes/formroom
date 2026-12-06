import {
  h,
  media,
  asset,
  photo,
  button,
  bar,
  heading,
  sum,
  timecode,
  download,
  toggle,
  canvasWatch,
} from './core.js';
const films = [
  {
    id: 'salt',
    name: 'Salt Meridian',
    director: 'Mara Venn',
    genre: 'Desert fiction',
    year: 2026,
    length: '86 min',
    desc: 'Two surveyors follow a disappearing road across an inland sea.',
  },
  {
    id: 'platform',
    name: 'Last Platform',
    director: 'Ivo Han',
    genre: 'Night drama',
    year: 2025,
    length: '92 min',
    desc: 'A station photographer waits for the last train during the longest rain of the year.',
  },
  {
    id: 'swim',
    name: 'Blue Interval',
    director: 'Nell Sarto',
    genre: 'Dance film',
    year: 2026,
    length: '71 min',
    desc: 'A swimmer measures a summer in lengths, breaths and changing light.',
  },
  {
    id: 'cello',
    name: 'The Green Room',
    director: 'Lea Maren',
    genre: 'Music film',
    year: 2024,
    length: '79 min',
    desc: 'Backstage, a cellist listens to the audience gathering behind the curtain.',
  },
];
const findFilm = (id) => films.find((f) => f.id === id) || films[0];
const filmTile = (f, action = 'select') =>
  `<button class="film-tile" type="button" data-do="${action}" data-val="${f.id}">${photo(f.id, f.name)}<strong>${f.name}</strong><small>${f.genre} · ${f.length}</small></button>`;
function screenStudy(a, f) {
  a.modal(
    f.name,
    `<video controls playsinline autoplay preload="metadata" poster="${asset(f.id)}" src="${media(f.id + '.mp4')}"></video><p class="meta">${f.director} · Original motion study · 6 sec</p>`,
  );
}
const afterframe = {
  render(a) {
    const f = findFilm(a.ui.film || a.view),
      saved = a.get('watchlist', []);
    return `<div class="film-feature" style="--still:url('${asset(f.id)}')"><header class="film-nav"><b>Afterframe<span>◐</span></b>${button('list', `My list (${saved.length})`)}</header><div class="film-copy"><p>${f.genre} · ${f.year} · ${f.length}</p><h1>${f.name}</h1><p>${f.desc}</p><div class="actions">${button('play', '▶  Play teaser', f.id, 'solid')}${button('save', saved.includes(f.id) ? '✓ Saved to my list' : '+ My list', f.id)}</div></div></div><section class="film-shelf">${heading('In the screening room')}<div class="film-strip">${films
      .filter((other) => other.id !== f.id)
      .map((other) => filmTile(other))
      .join('')}</div></section>`;
  },
  actions: {
    select(a, id) {
      a.ui.film = id;
      a.refresh();
    },
    play(a, id) {
      screenStudy(a, findFilm(id));
    },
    save(a, id) {
      const list = toggle(a.get('watchlist', []), id);
      a.change('watchlist', list, list.includes(id) ? 'Film saved' : 'Film removed');
    },
    list(a) {
      const saved = a.get('watchlist', []);
      a.modal(
        'My list',
        saved.length
          ? `<div class="film-strip small-strip">${saved.map((k) => filmTile(findFilm(k), 'play')).join('')}</div>`
          : '<p class="empty">Save a film using “+ My list”. Your films will appear here.</p>',
      );
    },
  },
};
const books = [
  [
    'Landfall',
    'Alma Rowe',
    'sea',
    'The atlas room',
    [
      'Mara folded the map along the one line that had never been printed. On the quay, the paper turned gold in her hands. Every other street in the town had a name, but the narrow path behind the ferry office belonged to whoever happened to be walking it.',
      'Beyond the harbour a bell rang twice. She put the map away. It was easier to hear the shape of the coast when she stopped trying to draw it.',
    ],
  ],
  [
    'The Night Orchard',
    'Eli Hart',
    'fruit',
    'After the frost',
    [
      'There had been apples on every branch yesterday. Now the orchard glowed with so many small moons that the ladder cast two shadows. Jo stood at its foot and counted what the wind had left.',
      'By morning the grass was striped with the tracks of foxes. Her father came through the gate carrying two blue bowls. They picked in silence until the bowls were full.',
    ],
  ],
  [
    'A Minor Chord',
    'Vera Moss',
    'music',
    'Tuning up',
    [
      'Nobody remembered bringing the piano upstairs. It lived on the landing, beside a window that refused to close. When a bus passed, the strings answered in a thin, accidental chorus.',
      'Lise pressed middle C and listened until the sound disappeared into the stairwell. On the floor below, somebody answered with a single knock.',
    ],
  ],
  [
    'Stone Season',
    'Otis Fell',
    'stone',
    'The south wall',
    [
      'At the end of the garden the wall stopped abruptly, one flat stone turned towards the river. Nell set her lunch on that stone every day and watched the far bank take shape.',
      'One afternoon there was a red sleeve among the reeds. It moved along the water slowly, like a piece of cloth unwinding from its spool.',
    ],
  ],
];
function bookCover(b, i) {
  return `<span class="book-cover book-${i}"><strong>${b[0]}</strong><i aria-hidden="true"></i><small>${b[1]}</small></span>`;
}
const dogear = {
  render(a) {
    const index = a.get('reading', 0),
      b = books[index],
      page = a.get('page' + index, 0);
    return `${bar(a, button('marks', 'Bookmarks'))}<section class="section">${a.view === 'shelf' ? `${heading('On the shelf')}<div class="book-shelf">${books.map((b, i) => `<button data-do="read" data-val="${i}" class="book-pick">${bookCover(b, i)}<span>${b[1]}</span></button>`).join('')}</div>` : `<div class="read-spread"><aside>${bookCover(b, index)}</aside><article><p class="meta">${b[0]} / ${b[1]}</p><h1>${b[3]}</h1><p class="book-text">${b[4][page]}</p><div class="actions">${button('page', page ? 'Previous page' : 'Next page', String(1 - page))}${button('mark', 'Bookmark this page')}</div><small>Page ${page + 1} of 2</small></article></div>`}</section>`;
  },
  actions: {
    read(a, i) {
      a.put('reading', +i);
      a.setView('reader');
    },
    page(a, n) {
      a.change('page' + a.get('reading', 0), +n);
    },
    mark(a) {
      const i = a.get('reading', 0),
        n = a.get('page' + i, 0),
        key = i + '-' + n;
      a.change('marks', [...new Set([...a.get('marks', []), key])], 'Page bookmarked');
    },
    marks(a) {
      a.modal(
        'Bookmarks',
        a
          .get('marks', [])
          .map((k) => {
            const [i, n] = k.split('-');
            return `<div class="line-item">${h(books[i][0])} · p. ${+n + 1}${button('resume', 'Read', k)}</div>`;
          })
          .join('') || '<p class="empty">Bookmark a page in the reading room.</p>',
      );
    },
    resume(a, k) {
      const [i, n] = k.split('-').map(Number);
      a.put('reading', i);
      a.put('page' + i, n);
      a.setView('reader');
    },
  },
};
const sounds = [
  ['reed-wind', 'Wind through reeds', 'Coastal marsh', 'reeds'],
  ['roof-rain', 'Rain on the roof', 'Station shelter', 'shelter-roof'],
  ['night-ferry', 'Night ferry engine', 'Lower deck', 'ferry-deck'],
];
const soundings = {
  render(a) {
    const i = a.ui.track ?? (a.view === 'ferry' ? 2 : 0),
      s = sounds[i];
    return `${bar(a, button('crate', `Sound crate (${a.get('crate', []).length})`))}<section class="listen-deck"><div class="field-photo">${photo(s[3], s[2])}<span>${s[2]}</span></div><div class="listening"><p class="meta">Sound study / Stereo sketch</p><h1>${s[1]}</h1><canvas class="wave canvas" role="img" aria-label="Oscillogram of the sound study"></canvas><audio controls preload="metadata" src="${media(s[0] + '.mp3')}"></audio><div class="actions">${button('keep', a.get('crate', []).includes(i) ? 'Remove from crate' : 'Add to crate', i)}${button('cue', 'Mark playhead', i)}</div><p class="meta">${a.get('cue' + i, null) !== null ? 'Cue at ' + timecode(a.get('cue' + i, 0)) : 'Duration 0:12'}</p></div></section><div class="record-tracks">${sounds.map((s, j) => `<button data-do="track" data-val="${j}" aria-pressed="${i === j}"><small>0${j + 1}</small><b>${s[1]}</b><span>${s[2]}</span></button>`).join('')}</div>`;
  },
  after(a) {
    const i = a.ui.track ?? (a.view === 'ferry' ? 2 : 0);
    canvasWatch(a, '.wave', (c, w, h) => {
      c.fillStyle = '#2e615e';
      for (let x = 0; x < w; x += 3) {
        const amp =
          (0.1 + 0.8 * Math.abs(Math.sin(x * 0.021 + i) * Math.cos(x * 0.047 + 2 * i))) * h * 0.45;
        c.fillRect(x, h / 2 - amp, 1.6, 2 * amp);
      }
    });
  },
  actions: {
    track(a, i) {
      a.ui.track = +i;
      a.refresh();
    },
    keep(a, i) {
      a.change('crate', toggle(a.get('crate', []), +i), 'Crate updated');
    },
    cue(a, i) {
      const n = a.root.querySelector('audio').currentTime;
      a.put('cue' + i, n);
      a.root.querySelector('.listening > .meta:last-child').textContent = 'Cue at ' + timecode(n);
      a.say('Playhead marked');
    },
    crate(a) {
      const s = a.get('crate', []);
      a.modal(
        'Sound crate',
        s
          .map((i) => `<div class="line-item">${sounds[i][1]}${button('load', 'Listen', i)}</div>`)
          .join('') || '<p class="empty">Add a sound from the listening desk.</p>',
      );
    },
    load(a, i) {
      a.close();
      a.ui.track = +i;
      a.refresh();
    },
  },
};
const printRushes = [
  { id: 'ink-roller', name: 'Mixing vermilion' },
  { id: 'registration', name: 'Paper registration' },
  { id: 'press-room', name: 'The night shift' },
  { id: 'drying-line', name: 'Drying line' },
];
const shotTitle = (id) => printRushes.find((shot) => shot.id === id).name;
const defaultCut = [
  { id: 'ink-roller', sec: 3 },
  { id: 'registration', sec: 2 },
  { id: 'drying-line', sec: 4 },
];
function cut(a) {
  return a.get('cut', defaultCut);
}
const framecut = {
  render(a) {
    const shots = cut(a),
      index = Math.min(a.ui.shot ?? 0, shots.length - 1),
      s = shots[index];
    return `${bar(a, button('export', 'Export shot list'))}<section class="edit-suite"><div class="edit-monitor">${s ? photo(s.id, shotTitle(s.id)) : '<p>Add a shot from the rushes.</p>'}<div class="monitor-line"><span>Sequence / Rough cut</span><b>${timecode(sum(shots.map((s) => s.sec)))}</b></div></div><aside class="edit-bin"><h1>${a.view === 'rushes' ? 'Rushes' : 'Assembly'}</h1>${a.view === 'rushes' ? printRushes.map((f) => `<div class="rush">${photo(f.id, f.name)}<b>${f.name}</b>${button('add', 'Add', f.id)}</div>`).join('') : `<p>Choose a shot on the timeline to trim it or change its position.</p>${s ? `<h2>${shotTitle(s.id)}</h2><label class="field">Screen time<select data-field="length">${[1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${n === s.sec ? 'selected' : ''}>${n} sec</option>`).join('')}</select></label><div class="actions">${button('move', '← Earlier', -1, '', index === 0 ? 'disabled' : '')}${button('move', 'Later →', 1, '', index === shots.length - 1 ? 'disabled' : '')}${button('remove', 'Remove shot', index)}</div>` : ''}${button('view', 'Add from rushes', 'rushes')}`}</aside></section><section class="timeline"><h2>Timeline</h2><div>${shots.map((s, i) => `<button data-do="shot" data-val="${i}" aria-pressed="${index === i}">${photo(s.id, shotTitle(s.id))}<span>${i + 1} · ${s.sec}s</span></button>`).join('') || '<p class="empty">Your sequence is empty.</p>'}</div></section>`;
  },
  actions: {
    shot(a, i) {
      a.ui.shot = +i;
      a.refresh();
    },
    move(a, n) {
      const sh = [...cut(a)],
        i = Math.min(a.ui.shot ?? 0, sh.length - 1),
        j = i + +n;
      if (j < 0 || j >= sh.length) return;
      [sh[i], sh[j]] = [sh[j], sh[i]];
      a.ui.shot = j;
      a.change('cut', sh, 'Shot moved');
    },
    add(a, id) {
      if (cut(a).length >= 20) {
        a.say('The timeline holds 20 shots');
        return;
      }
      a.change('cut', [...cut(a), { id, sec: 3 }], 'Shot added to timeline');
    },
    remove(a, v) {
      a.ui.shot = Math.max(0, +v - 1);
      a.change(
        'cut',
        cut(a).filter((_, i) => i !== +v),
        'Shot removed',
      );
    },
    export(a) {
      download(
        'framecut-shot-list.csv',
        'Shot,Title,Seconds\n' +
          cut(a)
            .map((s, i) => [i + 1, shotTitle(s.id), s.sec].join(','))
            .join('\n'),
        'text/csv',
      );
    },
  },
  change: {
    length(a, el) {
      const sh = [...cut(a)],
        i = Math.min(a.ui.shot ?? 0, sh.length - 1);
      sh[i] = { ...sh[i], sec: +el.value };
      a.change('cut', sh, 'Timing saved');
    },
  },
};
const shorts = [
  { id: 'winter-baths', name: 'After Closing', director: 'June Miro' },
  { id: 'green-beacon', name: 'Fresnel', director: 'Anton Sil' },
  { id: 'orange-net', name: 'Under the Net', director: 'Pilar Wells' },
  { id: 'string-bird', name: 'String Theory', director: 'Romy Pike' },
];
const matinee = {
  render(a) {
    const ids =
      a.view === 'late'
        ? ['winter-baths', 'green-beacon', 'string-bird']
        : ['orange-net', 'string-bird', 'green-beacon'];
    const vote = a.get('vote' + a.view, '');
    return `${bar(a)}<div class="festival"><div class="festival-bill"><span class="meta">Audience programme</span><h1>${a.view === 'late' ? 'After dark' : 'In daylight'}</h1><p>Three film studies. One audience vote.</p><figure>${photo(a.view === 'late' ? 'green-beacon' : 'orange-net', a.view === 'late' ? 'The coast light in Fresnel' : 'Orange grove in Under the Net')}</figure></div><section class="festival-list"><h2>On the programme</h2>${ids
      .map((id, i) => {
        const f = shorts.find((film) => film.id === id);
        return `<article><strong class="show-time">${(a.view === 'late' ? 19 : 13) + i}.00</strong><div><h3>${f.name}</h3><p>${f.director}</p><div class="actions">${button('play', 'Preview', id)}${button('vote', vote === id ? '✓ Your vote' : 'Vote', id, vote === id ? 'solid' : '')}</div></div></article>`;
      })
      .join('')}</section></div>`;
  },
  actions: {
    play(a, id) {
      screenStudy(
        a,
        shorts.find((f) => f.id === id),
      );
    },
    vote(a, id) {
      a.change(
        'vote' + a.view,
        id,
        'Audience ballot saved for ' + shorts.find((f) => f.id === id).name,
      );
    },
  },
};
export default { afterframe, dogear, soundings, framecut, matinee };
