// V0.8 monogram, orbit and parallax. Fragment links retain native navigation.
(() => {
  const stage = document.querySelector('.hero-stage');
  if (!stage) return;
  const root = document.documentElement;
  const hero = stage.querySelector('.hero');
  const logo = hero.querySelector('.hero-logo');
  const letters = [...logo.querySelectorAll('[data-flight]')];
  const motion = hero.querySelector('.motion');
  const orbits = hero.querySelector('.orbits');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = hero.querySelector('.stars');
  const context = canvas.getContext('2d');
  const OUT_DURATION = 1600;
  const IN_DURATION = 1400;
  const TOP_EPSILON = 1;
  let paused = reduced.matches;
  let scrollFrame = 0;
  let animationFrame = 0;
  let progress = 0;
  let state = 'assembled';
  let animating = false;
  let lastScrollY = window.scrollY;
  let touchStartY = null;

  const atTop = () => window.scrollY <= TOP_EPSILON;

  function resetLetters() {
    for (const letter of letters) {
      letter.removeAttribute('transform');
      letter.style.opacity = '1';
    }
  }

  function drawLogo(value) {
    if (paused || reduced.matches) {
      resetLetters();
      return;
    }
    const position = Math.max(0, Math.min(1, value));
    const eased = position * position * (3 - 2 * position);
    const matrix = logo.getScreenCTM();
    if (!matrix || matrix.a <= 0 || matrix.d <= 0) return;
    const scene = hero.getBoundingClientRect();
    const margin = 85;
    for (const letter of letters) {
      const { x, y, width, height } = letter.getBBox();
      const left = matrix.e + matrix.a * x;
      const right = matrix.e + matrix.a * (x + width);
      const top = matrix.f + matrix.d * y;
      const bottom = matrix.f + matrix.d * (y + height);
      let dx = 0;
      let dy = 0;
      switch (letter.dataset.flight) {
        case 'up': dy = (scene.top - bottom - margin) / matrix.d; break;
        case 'right': dx = (scene.right - left + margin) / matrix.a; break;
        case 'left': dx = (scene.left - right - margin) / matrix.a; break;
        case 'down': dy = (scene.bottom - top + margin) / matrix.d; break;
      }
      if (position === 0) letter.removeAttribute('transform');
      else letter.setAttribute('transform', `translate(${(dx * eased).toFixed(3)} ${(dy * eased).toFixed(3)})`);
      letter.style.opacity = position >= .999 ? '0' : '1';
    }
  }

  function settleLogo(target) {
    cancelAnimationFrame(animationFrame);
    progress = target;
    state = target === 1 ? 'disassembled' : 'assembled';
    animating = false;
    root.classList.remove('logo-transition-lock');
    lastScrollY = window.scrollY;
    drawLogo(progress);
  }

  function animateLogo(target) {
    if (paused || reduced.matches || animating) return;
    animating = true;
    state = target === 1 ? 'animatingOut' : 'animatingIn';
    root.classList.add('logo-transition-lock');
    window.scrollTo({ top: 0, behavior: 'instant' });
    const start = performance.now();
    const from = progress;
    const duration = target === 1 ? OUT_DURATION : IN_DURATION;
    function step(now) {
      const elapsed = Math.max(0, Math.min(1, (now - start) / duration));
      if (elapsed === 1) {
        settleLogo(target);
        return;
      }
      progress = from + (target - from) * elapsed;
      drawLogo(progress);
      animationFrame = requestAnimationFrame(step);
    }
    animationFrame = requestAnimationFrame(step);
  }

  function downIntent() {
    if (!atTop() || state !== 'assembled') return false;
    animateLogo(1);
    return true;
  }

  function upIntent() {
    if (!atTop() || state !== 'disassembled') return false;
    animateLogo(0);
    return true;
  }

  function updateScroll() {
    scrollFrame = 0;
    const y = window.scrollY;
    if (!paused && !reduced.matches && !animating) {
      if (state === 'assembled' && lastScrollY <= TOP_EPSILON && y > TOP_EPSILON) {
        animateLogo(1);
        lastScrollY = 0;
        return;
      }
      if (state === 'disassembled' && y < lastScrollY && y <= TOP_EPSILON) animateLogo(0);
    }
    lastScrollY = window.scrollY;
  }

  function labelMotion() {
    motion.setAttribute('aria-pressed', String(paused));
    motion.querySelector('span').textContent = paused ? motion.dataset.resume : motion.dataset.pause;
    motion.querySelector('path').setAttribute('d', paused ? 'M5 3l8 5-8 5Z' : 'M5 3v10M11 3v10');
    hero.classList.toggle('paused', paused);
    if (paused) orbits.pauseAnimations();
    else orbits.unpauseAnimations();
    if (paused) {
      settleLogo(0);
      for (const variable of ['--mx', '--my', '--travel']) hero.style.setProperty(variable, '0px');
      hero.style.setProperty('--heroFade', '1');
    }
  }

  function stars() {
    if (!context) return;
    const area = hero.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(area.width * scale);
    canvas.height = Math.round(area.height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.clearRect(0, 0, area.width, area.height);
    let seed = 5614;
    function random() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const count = Math.min(800, Math.round(area.width * area.height / 1850));
    for (let i = 0; i < count; i++) {
      const x = random() * area.width;
      const y = random() * area.height;
      let radius = .25 + random() * 1.08;
      context.globalAlpha = .12 + random() * .68;
      context.fillStyle = i % 6 === 0 ? '#62c6ff' : '#dcecff';
      context.shadowBlur = 0;
      if (i % 57 === 0) {
        context.shadowBlur = 8;
        context.shadowColor = '#65d8ff';
        radius *= 1.6;
      }
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.shadowBlur = 0;
  }

  function releaseForFragment(hash) {
    const destination = document.getElementById(hash.slice(1));
    if (!destination || paused || reduced.matches) return;
    if (destination === stage) {
      if (state === 'animatingOut') settleLogo(1);
      if (atTop() && state === 'disassembled') animateLogo(0);
      return;
    }
    if (animating || state === 'assembled') settleLogo(1);
  }

  // Release the wheel/touch lock before the browser follows an explicit fragment.
  // The native action preserves the URL, focus, back/forward and modifier keys.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.target) return;
    releaseForFragment(link.getAttribute('href'));
    // Let the fragment settle before a rapid Back can interrupt a smooth scroll.
    root.classList.add('fragment-navigation');
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('fragment-navigation')));
  });
  window.addEventListener('hashchange', () => releaseForFragment(location.hash));
  window.addEventListener('scroll', () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  }, { passive: true });

  window.addEventListener('wheel', event => {
    if (paused || reduced.matches || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (animating || (event.deltaY > 0 && downIntent()) || (event.deltaY < 0 && upIntent())) event.preventDefault();
  }, { passive: false });
  window.addEventListener('touchstart', event => {
    touchStartY = event.touches.length === 1 ? event.touches[0].clientY : null;
  }, { passive: true });
  window.addEventListener('touchmove', event => {
    if (paused || reduced.matches || event.touches.length !== 1) return;
    if (animating) {
      if (event.cancelable) event.preventDefault();
      return;
    }
    if (touchStartY === null) return;
    const delta = touchStartY - event.touches[0].clientY;
    if (((delta > 10 && downIntent()) || (delta < -10 && upIntent())) && event.cancelable) event.preventDefault();
  }, { passive: false });
  for (const name of ['touchend', 'touchcancel']) {
    window.addEventListener(name, () => { touchStartY = null; }, { passive: true });
  }
  window.addEventListener('keydown', event => {
    if (paused || reduced.matches || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest?.('input,textarea,select,button,[contenteditable=true]')) return;
    const down = ['ArrowDown', 'PageDown', ' '].includes(event.key) && !event.shiftKey;
    const up = ['ArrowUp', 'PageUp', 'Home'].includes(event.key) || (event.key === ' ' && event.shiftKey);
    if ((animating && (down || up || event.key === 'End')) || (down && downIntent()) || (up && upIntent())) event.preventDefault();
  });
  hero.addEventListener('pointermove', event => {
    if (paused || reduced.matches || event.pointerType === 'touch') return;
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', `${((event.clientX - bounds.left) / bounds.width - .5) * 18}px`);
    hero.style.setProperty('--my', `${((event.clientY - bounds.top) / bounds.height - .5) * 13}px`);
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--mx', '0px');
    hero.style.setProperty('--my', '0px');
  });
  motion.addEventListener('click', () => {
    paused = !paused;
    labelMotion();
    updateScroll();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    labelMotion();
    updateScroll();
  });
  window.addEventListener('resize', () => {
    stars();
    updateScroll();
    drawLogo(progress);
  });
  stars();
  labelMotion();
  if (!paused && !reduced.matches && (!atTop() || (location.hash && location.hash !== '#home'))) settleLogo(1);
  else drawLogo(progress);
  updateScroll();
})();
