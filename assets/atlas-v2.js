(() => {
  const search = document.querySelector('#atlas-search');
  const category = document.querySelector('#project-category');
  const clear = document.querySelector('#atlas-reset');
  const count = document.querySelector('#atlas-count');
  const results = document.querySelector('#atlas-results');
  const empty = document.querySelector('#atlas-empty');
  const modes = [...document.querySelectorAll('.atlas-view button')];
  const normal = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase().trim();
  const projects = [...results.querySelectorAll('.portfolio-entry')]
    .map(row => ({ row, text: normal(row.dataset.match) }));

  function filter() {
    const terms = normal(search.value).split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const { row, text } of projects) {
      const match = (!category.value || row.dataset.category === category.value)
        && terms.every(term => text.includes(term));
      row.hidden = !match;
      if (match) visible++;
    }
    empty.hidden = visible > 0;
    count.textContent = count.dataset.template
      .replace('{visible}', visible).replace('{total}', projects.length);
  }

  search.addEventListener('input', filter);
  category.addEventListener('change', filter);
  clear.addEventListener('click', () => {
    search.value = '';
    category.value = '';
    filter();
    search.focus();
  });
  for (const button of modes) {
    button.addEventListener('click', () => {
      results.dataset.layout = button.dataset.view;
      for (const mode of modes) mode.setAttribute('aria-pressed', String(mode === button));
    });
  }
  for (const control of [search, category, clear, ...modes]) control.disabled = false;
})();
