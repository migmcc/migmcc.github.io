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

(() => {
  const header = document.querySelector('.header');
  const menuLinks = [...header.querySelectorAll('.nav a')];
  const translation = header.querySelector('.languages a:not(.active)');
  if (!translation) return;

  const sections = menuLinks
    .filter(link => link.hash && link.pathname === location.pathname)
    .map(link => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter(item => item.section);
  const projects = [...document.querySelectorAll('#projects article[id^="showcase-"]')];
  const readingArea = document.querySelector('main') || document.body;
  const transferKey = 'migmcc.language-position.v31';
  const chapterFromHash = () => sections.find(item => item.link.hash === location.hash);
  let requestedChapter = chapterFromHash();
  let active;
  let frame;

  function readingLine() {
    const bottom = header.getBoundingClientRect().bottom;
    return Math.max(bottom + 1, Math.min(bottom + 64, innerHeight * .25));
  }

  function sectionAt(line) {
    if (sections.length && scrollY > 0 &&
        scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
      if (requestedChapter) {
        const area = requestedChapter.section.getBoundingClientRect();
        if (area.top < innerHeight && area.bottom > line) return requestedChapter;
      }
      return sections.at(-1);
    }
    return sections.findLast(item => item.section.getBoundingClientRect().top <= line) || sections[0];
  }

  function anchorAt(line, chapter) {
    const project = chapter?.section.id === 'projects' && projects.find(item => {
      const area = item.getBoundingClientRect();
      return area.top <= line && line <= area.bottom;
    });
    return project || chapter?.section;
  }

  function mark(link, current) {
    for (const item of menuLinks) {
      item.classList.toggle('active', item === link);
      if (item === link) item.setAttribute('aria-current', current);
      else item.removeAttribute('aria-current');
    }
  }

  function update() {
    frame = undefined;
    const line = readingLine();
    const chapter = sectionAt(line);
    if (!chapter) return;
    if (active !== chapter.link) {
      active = chapter.link;
      mark(active, chapter.section.id === 'home' ? 'page' : 'location');
    }
    const anchor = anchorAt(line, chapter);
    const hash = anchor && anchor.id !== 'home' ? '#' + anchor.id : '';
    if (translation.hash !== hash) translation.hash = hash;
  }

  if (sections.length) {
    const schedule = () => { frame ??= requestAnimationFrame(update); };
    const manualScroll = () => { requestedChapter = undefined; schedule(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', () => { requestedChapter = chapterFromHash(); schedule(); });
    window.addEventListener('wheel', manualScroll, { passive: true });
    window.addEventListener('touchmove', manualScroll, { passive: true });
    window.addEventListener('keydown', event => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) {
        manualScroll();
      }
    });
    update();
  } else if (!menuLinks.some(link => link.classList.contains('active'))) {
    const parent = menuLinks.find(link => link.pathname !== '/' && link.pathname !== '/pt/' &&
      location.pathname.startsWith(link.pathname));
    if (parent) mark(parent, 'location');
  }

  const interiorBlocks = sections.length ? [] : [...readingArea.querySelectorAll('header, section, article')];

  function languageReadingLine() {
    const view = visualViewport;
    const top = view?.offsetTop || 0;
    const headerBottom = Math.max(top, header.getBoundingClientRect().bottom);
    return Math.max(headerBottom + 1, Math.min(headerBottom + 64, top + (view?.height || innerHeight) * .25));
  }

  function readingBlock(line) {
    if (sections.length) return anchorAt(line, sectionAt(line));
    return interiorBlocks.findLast(block => {
      if (!block.getClientRects().length) return false;
      const bounds = block.getBoundingClientRect();
      return bounds.top <= line && line <= bounds.bottom;
    });
  }

  translation.addEventListener('click', event => {
    update();
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey) return;
    try {
      if (scrollY <= 1) return;
      const line = languageReadingLine();
      const anchor = readingBlock(line);
      const area = (anchor || readingArea).getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (line - area.top) / Math.max(1, area.height)));
      const destination = new URL(translation.href);
      const token = Date.now().toString(36);
      sessionStorage.setItem(transferKey, JSON.stringify({
        token, target: destination.pathname + destination.search,
        hash: destination.hash, id: anchor?.id, block: interiorBlocks.indexOf(anchor),
        tag: anchor?.localName, fraction,
        keyboard: event.detail === 0,
      }));
      // Avoid native fragment scrolling. The destination repaints at the resolved reading point.
      destination.hash = '';
      destination.searchParams.set('migmcc-pos', token);
      event.preventDefault();
      location.assign(destination.href);
    } catch {
      // The visible chapter link remains usable when session storage is disabled.
    }
  });

  const transfer = window.migmccLanguagePosition;
  if (!transfer) return;
  const { state, reveal } = transfer;
  const matched = (state.id && document.getElementById(state.id)) || interiorBlocks[state.block];
  const anchor = matched && matched.localName === state.tag ? matched : readingArea;
  if (!Number.isFinite(state.fraction)) {
    reveal();
    return;
  }
  function restore() {
    const area = anchor.getBoundingClientRect();
    const top = scrollY + area.top + area.height * state.fraction - languageReadingLine();
    scrollTo({ top, behavior: 'instant' });
  }
  restore();
  // Confirm the position before revealing, after the final layout and hero initialization.
  requestAnimationFrame(() => {
    if (window.migmccLanguagePosition !== transfer) return;
    restore();
    reveal();
    if (state.keyboard) header.querySelector('.languages a.active').focus({ preventScroll: true });
    update();
  });
})();

