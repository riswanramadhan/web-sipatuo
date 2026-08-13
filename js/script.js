(() => {
  'use strict';

  const body = document.body;
  const header = document.getElementById('navbar');
  const menuToggle = document.getElementById('menuToggle');
  const menuClose = document.getElementById('menuClose');
  const mobilePanel = document.getElementById('mobilePanel');
  const scrollTopButton = document.getElementById('scrollTop');
  const navLinks = [...document.querySelectorAll('.desktop-nav .nav-link')];
  const mobileLinks = [...document.querySelectorAll('.mobile-nav a, .brand--mobile')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia('(min-width: 961px)');
  let lastFocusedElement = null;
  let scrollTicking = false;

  const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function openMenu() {
    if (!mobilePanel || !menuToggle || mobilePanel.classList.contains('is-open')) return;

    lastFocusedElement = document.activeElement;
    mobilePanel.classList.add('is-open');
    mobilePanel.setAttribute('aria-hidden', 'false');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Tutup menu');
    body.classList.add('menu-open');

    window.setTimeout(() => {
      const firstLink = mobilePanel.querySelector('.mobile-nav a');
      firstLink?.focus({ preventScroll: true });
    }, reduceMotion.matches ? 0 : 180);
  }

  function closeMenu({ restoreFocus = true } = {}) {
    if (!mobilePanel || !menuToggle || !mobilePanel.classList.contains('is-open')) return;

    mobilePanel.classList.remove('is-open');
    mobilePanel.setAttribute('aria-hidden', 'true');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Buka menu');
    body.classList.remove('menu-open');

    if (restoreFocus && lastFocusedElement instanceof HTMLElement) {
      lastFocusedElement.focus({ preventScroll: true });
    }
  }

  function trapMenuFocus(event) {
    if (event.key !== 'Tab' || !mobilePanel?.classList.contains('is-open')) return;

    const focusable = [...mobilePanel.querySelectorAll(focusableSelector)]
      .filter((element) => !element.hasAttribute('disabled') && element.offsetParent !== null);

    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  menuToggle?.addEventListener('click', openMenu);
  menuClose?.addEventListener('click', () => closeMenu());
  mobileLinks.forEach((link) => link.addEventListener('click', () => closeMenu({ restoreFocus: false })));

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
    trapMenuFocus(event);
  });

  desktopQuery.addEventListener('change', (event) => {
    if (event.matches) closeMenu({ restoreFocus: false });
  });

  function updateScrollUI() {
    const scrollY = window.scrollY;
    header?.classList.toggle('scrolled', scrollY > 24);
    scrollTopButton?.classList.toggle('is-visible', scrollY > 650);
    scrollTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateScrollUI);
  }, { passive: true });

  updateScrollUI();

  scrollTopButton?.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: reduceMotion.matches ? 'auto' : 'smooth'
    });
  });

  const observedSections = [...document.querySelectorAll('main section[id]')]
    .filter((section) => navLinks.some((link) => link.hash === `#${section.id}`));

  if ('IntersectionObserver' in window && observedSections.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visibleEntry) return;

      navLinks.forEach((link) => {
        const isActive = link.hash === `#${visibleEntry.target.id}`;
        link.classList.toggle('active', isActive);
        if (isActive) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    }, {
      rootMargin: '-24% 0px -62% 0px',
      threshold: [0, .25, .6]
    });

    observedSections.forEach((section) => sectionObserver.observe(section));
  }

  const revealElements = [...document.querySelectorAll('.section-reveal')];
  const staggerGroups = document.querySelectorAll('.advantage-grid, .product-grid, .testimonial-track');

  staggerGroups.forEach((group) => {
    [...group.children].forEach((child, index) => {
      child.style.transitionDelay = `${Math.min(index * 75, 225)}ms`;
    });
  });

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    revealElements.forEach((element) => element.classList.add('reveal-ready'));

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {
      rootMargin: '0px 0px -8% 0px',
      threshold: .08
    });

    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  }

  const faqItems = [...document.querySelectorAll('.faq-item')];
  const faqAnimations = new WeakMap();

  const setFaqState = (item, expand) => {
    const summary = item.querySelector('summary');
    if (!summary) return;

    const previousState = faqAnimations.get(item);
    const startHeight = item.getBoundingClientRect().height;
    previousState?.animation.cancel();

    if (expand) item.open = true;

    const borderSize = item.offsetHeight - item.clientHeight;
    const endHeight = expand
      ? item.scrollHeight + borderSize
      : summary.offsetHeight + borderSize;

    if (reduceMotion.matches || typeof item.animate !== 'function') {
      item.open = expand;
      item.classList.remove('is-animating', 'is-collapsing');
      item.style.removeProperty('height');
      item.style.removeProperty('overflow');
      faqAnimations.delete(item);
      return;
    }

    item.classList.add('is-animating');
    item.classList.toggle('is-collapsing', !expand);
    item.style.height = `${startHeight}px`;
    item.style.overflow = 'hidden';

    const animation = item.animate(
      [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
      {
        duration: 360,
        easing: 'cubic-bezier(.2, .75, .25, 1)',
        fill: 'both'
      }
    );
    const state = { animation, target: expand };
    faqAnimations.set(item, state);

    animation.addEventListener('finish', () => {
      if (faqAnimations.get(item) !== state) return;
      item.open = expand;
      item.classList.remove('is-animating', 'is-collapsing');
      item.style.removeProperty('height');
      item.style.removeProperty('overflow');
      faqAnimations.delete(item);
      animation.cancel();
    });
  };

  faqItems.forEach((item) => {
    item.querySelector('summary')?.addEventListener('click', (event) => {
      event.preventDefault();
      const runningState = faqAnimations.get(item);
      const expand = runningState ? !runningState.target : !item.open;

      if (expand) {
        faqItems.forEach((otherItem) => {
          if (otherItem === item) return;
          const otherState = faqAnimations.get(otherItem);
          if (otherState?.target ?? otherItem.open) setFaqState(otherItem, false);
        });
      }

      setFaqState(item, expand);
    });
  });

  document.querySelectorAll('img[loading="lazy"]').forEach((image) => {
    image.decoding = 'async';
  });
})();
