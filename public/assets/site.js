(() => {
  document.documentElement.classList.add('js');
  const copy=JSON.parse(document.querySelector('#site-interface').textContent);

  // Direct file previews use explicit filenames. Hosted pages use directory routes.
  if (location.protocol === 'https:' || location.protocol === 'http:') {
    for (const link of document.querySelectorAll('a[href]')) {
      if (!link.getAttribute('href').includes('index.html')) continue;
      const url = new URL(link.href);
      if (url.origin === location.origin && url.pathname.endsWith('/index.html')) {
        url.pathname = url.pathname.replace(/index\.html$/, '');
        link.href = url.href;
      }
    }
  }
  const intro = document.querySelector('#intro');
  if (intro && typeof intro.showModal === 'function' && !location.hash) {
    let seen = true;
    try {
      seen = sessionStorage.getItem('d2m-intro-seen') === '1';
      sessionStorage.setItem('d2m-intro-seen', '1');
    } catch { /* Use the static homepage if storage is unavailable. */ }
    if (!seen && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const done = () => { if (intro.open) intro.close(); };
      intro.querySelector('button').addEventListener('click', done, {once:true});
      intro.showModal();
      const video=intro.querySelector('video[data-src]');
      if (video) {
        const fallback=setTimeout(done,4500);
        video.addEventListener('playing',()=>{clearTimeout(fallback);intro.classList.add('playing-video');},{once:true});
        video.addEventListener('ended',done,{once:true});
        video.addEventListener('error',done,{once:true});
        intro.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();clearTimeout(fallback);},{once:true});
        video.src=video.dataset.src;
        video.play().catch(done);
        setTimeout(done,120000);
      } else {
        window.setTimeout(() => { intro.classList.add('leaving'); window.setTimeout(done,350); },2950);
      }
      window.addEventListener('pagehide',done,{once:true});
    }
  }

  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#navigation');
  function showNav(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? copy.menuClose : copy.menuOpen);
    nav.classList.toggle('is-open', open);
  }
  toggle.addEventListener('click', () => showNav(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      showNav(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', e => {
    if (nav.classList.contains('is-open') && !e.target.closest('.header')) showNav(false);
  });
  matchMedia('(min-width:821px)').addEventListener('change', e => { if (e.matches) showNav(false); });

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;

  // Damped smooth wheel scrolling (controlled speed, zero runaway momentum).
  if (!reducedMotion && finePointer) {
    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let rafId = 0;
    let lastTs = 0;
    let active = false;
    const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const clampY = v => Math.min(maxScroll(), Math.max(0, v));
    const canScrollInner = (el, dy) => {
      let cur = el;
      while (cur && cur !== document.body && cur !== document.documentElement) {
        if (cur.tagName === 'TEXTAREA' || cur.tagName === 'SELECT' || cur.tagName === 'DIALOG') return true;
        const style = getComputedStyle(cur);
        const oy = style.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 2) {
          const atTop = cur.scrollTop <= 0;
          const atBottom = cur.scrollTop + cur.clientHeight >= cur.scrollHeight - 1;
          if ((dy < 0 && !atTop) || (dy > 0 && !atBottom)) return true;
        }
        cur = cur.parentElement;
      }
      return false;
    };
    const tick = (ts) => {
      const dt = lastTs ? Math.min(48, ts - lastTs) : 16.667;
      lastTs = ts;
      const alpha = 1 - Math.pow(1 - 0.085, dt / 16.667);
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.4) {
        currentY = targetY;
        window.scrollTo(0, currentY);
        rafId = 0;
        active = false;
        lastTs = 0;
        return;
      }
      currentY += diff * alpha;
      window.scrollTo(0, currentY);
      rafId = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!rafId) {
        lastTs = 0;
        active = true;
        rafId = requestAnimationFrame(tick);
      }
    };
    window.addEventListener('wheel', e => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if (intro && intro.open) return;
      if (canScrollInner(e.target, e.deltaY)) return;
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= window.innerHeight * 0.8;
      // Gentle, controlled step per wheel tick
      const scaled = Math.max(-105, Math.min(105, delta * 0.58));
      e.preventDefault();
      if (!active) {
        currentY = window.scrollY;
        targetY = currentY;
      }
      targetY = clampY(targetY + scaled);
      kick();
    }, { passive: false });
    window.addEventListener('scroll', () => {
      if (!active) {
        currentY = window.scrollY;
        targetY = currentY;
      }
    }, { passive: true });
    window.addEventListener('resize', () => {
      targetY = clampY(targetY);
      currentY = clampY(currentY);
    }, { passive: true });
    window.addEventListener('keydown', e => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        active = false;
        currentY = window.scrollY;
        targetY = currentY;
      }
    }, { passive: true });
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const hash = a.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.getElementById(hash.slice(1));
      if (!dest) return;
      e.preventDefault();
      currentY = window.scrollY;
      targetY = clampY(dest.getBoundingClientRect().top + window.scrollY - 24);
      kick();
      if (location.protocol !== 'file:') history.pushState(null, '', hash);
    });
  }

  // Smooth scroll-triggered reveal animations across all devices & viewport sizes
  const revealTargets = Array.from(document.querySelectorAll([
    '.home-hero .hero-copy',
    '.home-hero .hero-art',
    '.inner-split > *',
    '.section-head',
    '.editorial-split > *',
    '.division-card',
    '.project-card',
    '.principle',
    '.domain',
    '.statement',
    '.step-list li',
    '.job-card',
    '.research-card',
    '.info-panel',
    '.enquiry-category',
    '.enquiry-panel',
    '.callout-wrap > *',
    '.gallery figure',
    '.article section',
    '.footer-brand-col',
    '.footer-col'
  ].join(','))).filter(el => !el.closest('#intro'));

  if (!reducedMotion && revealTargets.length) {
    const groups = new Map();
    revealTargets.forEach(el => {
      el.classList.add('reveal');
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      groups.set(parent, idx + 1);
      if (idx > 0) el.style.transitionDelay = Math.min(idx * 65, 260) + 'ms';
    });

    const revealEl = (el, obs) => {
      if (el.classList.contains('is-visible')) return;
      el.classList.add('is-visible');
      if (obs) obs.unobserve(el);
    };

    const observer = 'IntersectionObserver' in window
      ? new IntersectionObserver((entries, obs) => {
          for (const entry of entries) {
            if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
              revealEl(entry.target, obs);
            }
          }
        }, { threshold: 0.01, rootMargin: '0px 0px -12px 0px' })
      : null;

    const revealVisible = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      for (const el of revealTargets) {
        if (el.classList.contains('is-visible')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.96 && rect.bottom >= -40) revealEl(el, observer);
      }
    };

    if (observer) revealTargets.forEach(el => observer.observe(el));
    revealVisible();

    let scrollCheckTick = false;
    const scheduleCheck = () => {
      if (scrollCheckTick) return;
      scrollCheckTick = true;
      requestAnimationFrame(() => {
        scrollCheckTick = false;
        revealVisible();
      });
    };
    window.addEventListener('scroll', scheduleCheck, { passive: true });
    window.addEventListener('resize', scheduleCheck, { passive: true });
    window.addEventListener('load', scheduleCheck, { once: true });
    window.setTimeout(revealVisible, 450);
    if (intro) intro.addEventListener('close', () => requestAnimationFrame(revealVisible), { once: true });
  }

  const appForm = document.querySelector('#application-form');
  if (appForm) {
    const appSubmit = appForm.querySelector('[type=submit]');
    const appStatus = appForm.querySelector('.form-status');
    appForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!appForm.reportValidity() || appSubmit.disabled) return;
      appSubmit.disabled = true;
      appStatus.textContent = 'Submitting your application...';
      const fields = new FormData(appForm);
      const payload = {
        jobSlug: appForm.dataset.jobSlug || '',
        name: String(fields.get('name') || '').trim(),
        email: String(fields.get('email') || '').trim(),
        phone: String(fields.get('phone') || '').trim(),
        portfolioUrl: String(fields.get('portfolioUrl') || '').trim(),
        message: String(fields.get('message') || '').trim()
      };
      try {
        const res = await fetch('/api/applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not submit application.');
        appForm.reset();
        appStatus.textContent = 'Thank you. Your application has been received.';
      } catch (err) {
        appStatus.textContent = err.message || 'We could not submit your application. Please try again.';
      } finally {
        appSubmit.disabled = false;
      }
    });
  }

  const form = document.querySelector('#enquiry-form');
  if (!form) return;
  const type = form.elements.namedItem('type');
  const submit = form.querySelector('[type=submit]');
  const status = form.querySelector('.form-status');
  function readType() {
    const selected = new URLSearchParams(location.search).get('type');
    type.value = [...type.options].some(option => option.value === selected) ? selected : (type.options[0]?.value || '');
  }
  readType();
  window.addEventListener('popstate', readType);
  document.querySelectorAll('[data-type]').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.protocol !== 'file:') history.pushState(null, '', link.href);
    type.value = link.dataset.type;
    document.querySelector('#enquiry').scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    form.elements.namedItem('name').focus({ preventScroll: true });
  }));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity() || submit.disabled) return;
    const fields = new FormData(form);
    const endpoint = form.dataset.endpoint || '/api/enquiries';
    const isBuiltin = form.dataset.builtin === '1' || endpoint === '/api/enquiries';
    submit.disabled = true;
    status.textContent = copy.sending || 'Sending your enquiry...';
    try {
      let response;
      if (isBuiltin) {
        const payload = {
          name: String(fields.get('name') || '').trim(),
          email: String(fields.get('email') || '').trim(),
          organisation: String(fields.get('organisation') || '').trim(),
          type: String(fields.get('type') || '').trim(),
          message: String(fields.get('message') || '').trim()
        };
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000)
        });
      } else {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { Accept: 'application/json' },
          body: fields,
          signal: AbortSignal.timeout(20000)
        });
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || copy.failed || 'Submission failed');
      form.reset();
      readType();
      status.textContent = copy.received || 'Your enquiry was received. Thank you for getting in touch.';
    } catch (err) {
      status.textContent = err?.message || copy.failed || 'We could not confirm delivery. Please try again.';
    } finally {
      submit.disabled = false;
    }
  });
})();
