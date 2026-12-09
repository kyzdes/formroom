(() => {
  const panel = document.querySelector('.name-proof');
  if (!panel) return;
  const choices = [...panel.querySelectorAll('input[name="name"]')];
  const filters = [...panel.querySelectorAll('[data-name-group]')];
  const sample = panel.querySelector('#sample-name');
  const note = panel.querySelector('#name-note');
  const feedback = panel.querySelector('#name-copy-status');
  const copy = panel.querySelector('[data-share-name]');
  const oldNames = new Map([['rakurs', 'Ракурс'], ['pocherk', 'Почерк'], ['proba', 'Проба'], ['kroy', 'Крой']]);
  const key = 'rakurs/menu-name';
  const byId = new Map(choices.map(choice => [choice.value, choice]));
  let selected;

  function display(id) {
    selected = byId.has(id) || oldNames.has(id) ? id : 'eye-jam';
    const choice = byId.get(selected);
    const word = choice?.nextElementSibling.textContent || oldNames.get(selected);
    choices.forEach(input => { input.checked = input === choice; });
    sample.textContent = word;
    sample.lang = choice ? 'en' : 'ru';
    note.textContent = choice?.dataset.note || (word === 'Ракурс' ? 'Рабочее название галереи.' : 'Вариант из предыдущей примерки.');
    document.querySelectorAll('.wordmark').forEach(link => {
      const label = link.querySelector('span');
      label.textContent = word;
      label.lang = sample.lang;
      link.classList.toggle('long-name', word.length > 6);
      link.setAttribute('aria-label', word + ', главная');
    });
    panel.querySelector('.name-address')?.remove();
    feedback.textContent = '';
    copy.textContent = 'Скопировать ссылку';
  }

  function group(value) {
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.nameGroup === value)));
    choices.forEach(choice => {
      choice.parentElement.hidden = value !== 'all' && choice.parentElement.dataset.family !== value;
    });
  }

  let saved;
  try {saved = localStorage.getItem(key);} catch {}
  const requested = new URL(location.href).searchParams.get('name');
  display(requested || saved || 'eye-jam');
  filters.forEach(button => button.addEventListener('click', () => group(button.dataset.nameGroup)));
  for (const choice of choices) choice.addEventListener('change', () => {
    display(choice.value);
    try {localStorage.setItem(key, choice.value);} catch {}
    const address = new URL(location.href);
    address.searchParams.set('name', choice.value);
    history.replaceState(null, '', address);
  });

  copy.addEventListener('click', async () => {
    const address = new URL(location.href);
    address.search = '';
    address.hash = '';
    address.searchParams.set('name', selected);
    try {
      await navigator.clipboard.writeText(address.href);
      copy.textContent = 'Ссылка скопирована';
      feedback.textContent = copy.textContent;
    } catch {
      let field = panel.querySelector('.name-address');
      if (!field) {
        field = document.createElement('input');
        field.className = 'name-address';
        field.readOnly = true;
        field.setAttribute('aria-label','Ссылка на выбранное название');
        copy.after(field);
      }
      field.value = address.href;
      field.focus();
      field.select();
      feedback.textContent = 'Ссылка выделена для копирования';
    }
  });
})();
