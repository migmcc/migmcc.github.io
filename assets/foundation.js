(() => {
  const nav = document.querySelector('.nav');
  const menu = document.querySelector('.menu');
  function setMenu(expanded) {
    nav.classList.toggle('open', expanded);
    menu.setAttribute('aria-expanded', String(expanded));
    menu.setAttribute('aria-label', expanded ? menu.dataset.close : menu.dataset.open);
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });

  const search = document.querySelector('#project-search');
  if (!search) return;
  const cards = [...document.querySelectorAll('#project-grid article')];
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-results');
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().trim();
  function filter() {
    const query = normalize(search.value);
    let visible = 0;
    for (const card of cards) {
      card.hidden = !normalize(card.dataset.search).includes(query);
      if (!card.hidden) visible++;
    }
    count.textContent = count.dataset.label.replace('{visible}', visible).replace('{total}', cards.length);
    empty.hidden = visible !== 0;
  }
  search.closest('[hidden]').hidden = false;
  search.addEventListener('input', filter);
  filter();
})();
