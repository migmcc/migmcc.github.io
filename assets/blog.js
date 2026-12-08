(() => {
  const search = document.querySelector('#journal-search');
  if (!search) return;
  const category = document.querySelector('#journal-category');
  const clear = document.querySelector('#journal-clear');
  const count = document.querySelector('#journal-count');
  const empty = document.querySelector('#journal-empty');
  const normalize = value => value.normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().trim();
  const stories = [...document.querySelectorAll('.journal-story')]
    .map(card => ({ card, text: normalize(card.dataset.match) }));

  function filter() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const { card, text } of stories) {
      const match = (!category.value || card.dataset.category === category.value)
        && terms.every(term => text.includes(term));
      card.hidden = !match;
      if (match) visible++;
    }
    empty.hidden = visible > 0;
    count.textContent = count.dataset.template.replace('{visible}', visible).replace('{total}', stories.length);
  }

  search.addEventListener('input', filter);
  category.addEventListener('change', filter);
  clear.addEventListener('click', () => {
    search.value = '';
    category.value = '';
    filter();
    search.focus();
  });
  for (const input of [search, category, clear]) input.disabled = false;
})();
