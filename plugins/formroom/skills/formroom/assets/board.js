(() => {
  const board = JSON.parse(document.getElementById('board-data').textContent);
  const ru = board.lang === 'ru',
    t = (a, b) => (ru ? a : b);
  const $ = (id) => document.getElementById(id);
  const key = 'formroom/board/' + board.project + '/' + board.version + '/' + board.fingerprint;
  const blank = { direction: null, notes: [], drafts: {}, status: 'review', views: {}, device: 'desktop' };
  let state = { ...blank },
    inspected = null;
  try {
    const loaded = JSON.parse(localStorage.getItem(key));
    if (loaded) state = { ...blank, ...loaded };
  } catch {}
  const directions = board.directions,
    nodes = new Map();
  const labels = {
    general: t('В целом', 'Overall'),
    layout: t('Композиция', 'Composition'),
    type: t('Типографика', 'Type'),
    imagery: t('Изображения', 'Imagery'),
    interaction: t('Взаимодействие', 'Interaction'),
  };
  const element = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  };
  function button(txt, cls, handler) {
    const b = element('button', cls, txt);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }
  const changed = () => {
    state.status = 'review';
    $('notice').textContent = '';
    persist();
    decision();
  };
  const lookup = (id) => directions.find((d) => d.id === id);
  function initCopy() {
    const texts = {
      version: t('Версия ', 'Version ') + board.version,
      'board-label': t('Мудборд проекта', 'Project moodboard'),
      'board-title': board.brief.summary,
      'brief-toggle': t('Прочитать бриф', 'Read the brief'),
      'request-label': t('Запрос клиента', 'Client request'),
      request: board.request,
      'compare-label': [
        t('Одно направление', 'One direction'),
        t('Два направления', 'Two directions'),
        t('Три направления', 'Three directions'),
      ][directions.length - 1],
      'inspect-label': t('Разбор направления', 'Direction details'),
      'close-inspect': t('Свернуть', 'Collapse'),
      'decision-label': t('Решение по версии ', 'Decision for version ') + board.version,
      'decision-title': directions.length === 1
        ? t('Готово к сборке?', 'Ready to build?')
        : t('В какую сторону идём?', 'Which direction shall we take?'),
      revise: t('Передать правки', 'Request changes'),
      approve: t('Утвердить дизайн', 'Approve design'),
      'decision-hint': t(
        'Скачайте файл решения и верните его агенту. После утверждения он сможет собрать полный сайт.',
        'Send the downloaded response file to your agent. Approval unlocks the final build.',
      ),
      'local-note': t(
        'Выбор и заметки сохраняются в этом браузере.',
        'Choices and notes are saved in this browser.',
      ),
    };
    Object.entries(texts).forEach(([k, v]) => ($(k).textContent = v));
    const dl = element('dl');
    if (board.brief.surface) {
      const surface = board.brief.surface === 'product' ? t('Рабочий сервис', 'Product workspace') : t('Лендинг', 'Landing page');
      dl.append(element('dt', '', t('Формат', 'Format')), element('dd', '', surface));
    }
    for (const [field, label] of [
      ['audience', t('Посетитель', 'Audience')],
      ['action', t('Главное действие', 'Primary action')],
      ['style', t('Визуальный характер', 'Visual character')],
      ['facts', t('Факты', 'Facts')],
      ['references', t('Референсы', 'References')],
      ['assumptions', t('Предположения', 'Assumptions')],
    ]) {
      const v = board.brief[field];
      if (!v || !v.length) continue;
      dl.append(element('dt', '', label), element('dd', '', Array.isArray(v) ? v.join(' · ') : v));
    }
    for (const [key, label] of [
      ['entry', t('С чего начинается работа', 'Starting state')],
      ['result', t('Результат действия', 'Result')],
      ['return', t('При возвращении', 'On return')],
    ]) {
      const value = board.brief.flow?.[key];
      if (value) dl.append(element('dt', '', label), element('dd', '', value));
    }
    $('brief-content').append(dl);
    document.querySelectorAll('[data-device]').forEach((b) => {
      b.textContent = b.dataset.device === 'desktop' ? t('Компьютер', 'Desktop') : t('Телефон', 'Phone');
      b.onclick = () => {
        state.device = b.dataset.device;
        persist();
        repaint();
      };
    });
  }
  function current(d) {
    return Math.min(Math.max(0, Number(state.views[d.id]) || 0), d.views.length - 1);
  }
  function showView(d, image, switcher, large = false) {
    const at = current(d);
    image.replaceChildren();
    switcher.replaceChildren();
    switcher.className = 'state-switch';
    const isPhone = state.device === 'mobile';
    const holder = large ? element('div', 'render') : button('', 'render', () => inspect(d.id));
    if (!large) holder.setAttribute('aria-label', t('Рассмотреть ', 'Inspect ') + d.name);
    if (isPhone) holder.classList.add('phone');
    const img = element('img');
    img.src = d.views[at][state.device];
    img.alt = d.name + ' / ' + d.views[at].label;
    holder.append(img);
    image.append(holder);
    d.views.forEach((v, i) => {
      const b = button(v.label, '', () => {
        state.views[d.id] = i;
        persist();
        repaint();
        const root = large ? $('large-states') : nodes.get(d.id).switcher;
        root.children[i]?.focus({ preventScroll: true });
      });
      b.setAttribute('aria-pressed', String(at === i));
      switcher.append(b);
    });
  }
  function commitDraft(id) {
    const draft = state.drafts[id];
    if (!draft?.text?.trim()) return false;
    state.notes.push({ direction: id, target: draft.target || 'general', text: draft.text.trim() });
    delete state.drafts[id];
    const ui = nodes.get(id);
    if (ui) ui.input.value = '';
    return true;
  }
  function showNotes(d) {
    const ui = nodes.get(d.id);
    ui.list.replaceChildren();
    for (const note of state.notes.filter((n) => n.direction === d.id)) {
      const li = element('li', '', labels[note.target] + ' · ' + note.text + ' ');
      li.append(
        button(t('Удалить', 'Remove'), '', () => {
          state.notes = state.notes.filter((n) => n !== note);
          changed();
          showNotes(d);
        }),
      );
      ui.list.append(li);
    }
    ui.summary.textContent =
      t('Комментарии', 'Comments') + (ui.list.children.length ? ' (' + ui.list.children.length + ')' : '');
  }
  function card(d) {
    const route = element('article', 'route'),
      view = element('div', 'view'),
      image = element('div'),
      switcher = element('div'),
      meta = element('div'),
      actions = element('div', 'route-actions');
    const choose = button(t('Выбрать', 'Choose'), 'select', () => {
      state.direction = d.id;
      changed();
      repaint();
    });
    const colors = element('div', 'swatches');
    d.palette.forEach((c) => {
      const chip = element('span');
      chip.style.background = c.hex;
      chip.title = c.name + ' ' + c.hex;
      colors.append(chip);
    });
    meta.append(element('h3', '', d.name), element('p', 'thesis', d.thesis), colors);
    actions.append(
      choose,
      button(t('Рассмотреть', 'Inspect'), 'plain', () => inspect(d.id)),
    );
    const notes = element('details', 'notes'),
      summary = element('summary'),
      list = element('ul', 'note-list'),
      form = element('form', 'note-form');
    const field = element('label', '', t('К чему относится', 'About')),
      target = element('select');
    Object.entries(labels).forEach(([k, v]) => {
      const o = element('option', '', v);
      o.value = k;
      target.append(o);
    });
    field.append(target);
    const second = element('label', '', t('Что сохранить или поменять', 'What should stay or change')),
      input = element('textarea');
    input.rows = 2;
    input.maxLength = 1500;
    second.append(input);
    target.value = state.drafts[d.id]?.target || 'general';
    input.value = state.drafts[d.id]?.text || '';
    const edit = () => {
      state.drafts[d.id] = { text: input.value, target: target.value };
      changed();
    };
    input.oninput = edit;
    target.onchange = edit;
    const add = element('button', 'secondary', t('Добавить комментарий', 'Add comment'));
    add.type = 'submit';
    form.onsubmit = (e) => {
      e.preventDefault();
      if (commitDraft(d.id)) {
        changed();
        showNotes(d);
      } else input.focus();
    };
    form.append(field, second, add);
    notes.append(summary, list, form);
    view.append(image, switcher);
    route.append(view, meta, actions, notes);
    nodes.set(d.id, { route, image, switcher, choose, input, list, summary });
    showNotes(d);
    return route;
  }
  function repaint() {
    document
      .querySelectorAll('[data-device]')
      .forEach((b) => b.setAttribute('aria-pressed', String(state.device === b.dataset.device)));
    for (const d of directions) {
      const ui = nodes.get(d.id),
        on = state.direction === d.id;
      ui.route.classList.toggle('chosen', on);
      ui.choose.setAttribute('aria-pressed', String(on));
      ui.choose.textContent = on ? t('Выбрано', 'Selected') : t('Выбрать', 'Choose');
      showView(d, ui.image, ui.switcher);
    }
    if (inspected) showView(lookup(inspected), $('large-image'), $('large-states'), true);
    decision();
  }
  function prototypeDocument(markup) {
    const document = new DOMParser().parseFromString(markup, 'text/html');
    const base = document.createElement('base');
    // A relative fragment in srcdoc otherwise resolves against the parent moodboard.
    base.setAttribute('href', 'about:srcdoc');
    document.head.prepend(base);
    return '<!doctype html>\n' + document.documentElement.outerHTML;
  }
  function inspect(id) {
    inspected = id;
    const d = lookup(id),
      spec = $('spec');
    spec.replaceChildren();
    $('inspect').hidden = false;
    $('inspect-title').textContent = d.name;
    const axes = [
      ['opening', t('Первый экран', 'Opening')],
      ['type', t('Типографика', 'Typography')],
      ['imagery', t('Изображения', 'Imagery')],
      ['navigation', t('Навигация', 'Navigation')],
      ['interaction', t('Действие', 'Interaction')],
      ['rhythm', t('Ритм страницы', 'Page rhythm')],
    ];
    for (const [k, title] of axes) {
      const row = element('div', 'spec-row');
      row.append(
        element('strong', '', title),
        document.createTextNode(d.axes[k] + (k === 'type' ? ' · ' + d.display + ' / ' + d.body : '')),
      );
      spec.append(row);
    }
    const colors = element('div', 'spec-colors');
    d.palette.forEach((c) => {
      const group = element('span', '', c.name + ' ' + c.hex),
        sw = element('i');
      sw.style.background = c.hex;
      group.prepend(sw);
      colors.append(group);
    });
    spec.append(colors);
    if (d.demoDoc) {
      const open = button(t('Запустить демо', 'Run prototype'), 'secondary', () => {
        const f = element('iframe', 'demo-frame');
        f.setAttribute('sandbox', 'allow-scripts allow-forms');
        f.title = d.name;
        f.srcdoc = prototypeDocument(d.demoDoc);
        open.replaceWith(f);
      });
      spec.append(open);
    }
    if (d.demoUrl) {
      const a = element('a', 'plain', t('Открыть живое демо', 'Open live prototype'));
      a.href = d.demoUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      spec.append(a);
    }
    const prompt = element('details', 'notes');
    prompt.append(
      element('summary', '', t('Промпты направления', 'Direction prompts')),
      element('p', 'spec-row', d.buildPrompt),
      element('p', 'spec-row', d.artPrompt),
    );
    spec.append(prompt);
    showView(d, $('large-image'), $('large-states'), true);
    $('inspect').scrollIntoView({ block: 'start' });
  }
  function decision() {
    $('choice').textContent = state.direction
      ? t('Ваш выбор — ', 'Your choice — ') + lookup(state.direction).name
      : t('Направление ещё не выбрано.', 'Choose a direction when you are ready.');
    $('approve').disabled = !state.direction;
    $('revise').disabled = !state.notes.length && !Object.values(state.drafts).some((d) => d.text?.trim());
  }
  function exportDecision(status) {
    for (const d of directions) {
      commitDraft(d.id);
      showNotes(d);
    }
    if (status === 'approved' && !state.direction) return;
    if (status === 'changes' && !state.notes.length) return;
    const doc = {
      project: board.project,
      version: board.version,
      fingerprint: board.fingerprint,
      status,
      direction: state.direction,
      notes: state.notes,
    };
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' }),
      url = URL.createObjectURL(blob),
      link = element('a');
    link.href = url;
    link.download = 'formroom-v' + board.version + '-' + status + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    state.status = status;
    persist();
    decision();
    message();
  }
  function message() {
    if (state.status === 'review') return;
    $('notice').textContent =
      state.status === 'approved'
        ? t(
            'Дизайн утверждён. Передайте скачанный JSON агенту.',
            'Design approved. Give the downloaded JSON to your agent.',
          )
        : t(
            'Правки собраны. Передайте скачанный JSON агенту для следующей версии.',
            'Revisions recorded. Give the downloaded JSON to your agent for the next version.',
          );
  }
  const confirm = element('dialog', 'confirm-box');
  const heading = element('h2'),
    explain = element('p');
  heading.id = 'confirmation-title';
  confirm.setAttribute('aria-labelledby', heading.id);
  const row = element('div', 'decision-buttons');
  row.append(
    button(t('Вернуться', 'Go back'), 'secondary', () => confirm.close()),
    button(t('Утвердить и скачать', 'Approve and download'), 'solid', () => {
      confirm.close();
      exportDecision('approved');
    }),
  );
  confirm.append(heading, explain, row);
  document.body.append(confirm);
  $('approve').onclick = () => {
    heading.textContent = lookup(state.direction).name;
    explain.textContent =
      t('Утвердить это направление в версии ', 'Approve this direction in version ') +
      board.version +
      t(' для сборки полного сайта?', ' for the final website?');
    confirm.showModal();
  };
  $('revise').onclick = () => exportDecision('changes');
  $('close-inspect').onclick = () => {
    const last = inspected;
    inspected = null;
    $('inspect').hidden = true;
    nodes.get(last)?.choose.focus();
  };
  initCopy();
  $('routes').setAttribute('data-count', directions.length);
  $('routes').style.setProperty('--route-count', directions.length);
  directions.forEach((d) => $('routes').append(card(d)));
  repaint();
  message();
})();
