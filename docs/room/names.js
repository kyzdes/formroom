(() => {
  const choices = [...document.querySelectorAll('.name-proof input[name="name"]')];
  const storageKey = 'rakurs/menu-name';
  const note = document.querySelector('#name-note');

  function show(choice) {
    const name = choice.nextElementSibling.textContent;
    choice.checked = true;
    for (const logo of document.querySelectorAll('.wordmark')) {
      logo.querySelector('span').textContent = name;
      logo.setAttribute('aria-label', name + ', главная');
    }
    note.textContent = choice.dataset.note;
  }

  let saved;
  try { saved = localStorage.getItem(storageKey); } catch {}
  const requested = new URL(location.href).searchParams.get('name');
  show(choices.find(choice => choice.value === (requested || saved)) || choices[0]);
  choices.forEach(choice => choice.addEventListener('change', () => {
    show(choice);
    try { localStorage.setItem(storageKey, choice.value); } catch {}
    const url = new URL(location.href);
    url.searchParams.set('name', choice.value);
    history.replaceState(null, '', url);
  }));
})();
