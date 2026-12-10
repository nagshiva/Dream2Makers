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
  matchMedia('(min-width:761px)').addEventListener('change', e => { if (e.matches) showNav(false); });

  const form = document.querySelector('#enquiry-form');
  if (!form) return;
  const type = form.elements.namedItem('type');
  const emails = JSON.parse(form.dataset.emails);
  const submit = form.querySelector('[type=submit]');
  const status = form.querySelector('.form-status');
  const recipient = () => (type.value === 'careers' ? emails.careers : emails.business) || emails.general;
  function updateAction() {
    submit.firstChild.textContent = form.dataset.endpoint ? copy.send : recipient() ? copy.email : copy.download;
  }
  function readType() {
    const selected = new URLSearchParams(location.search).get('type');
    type.value = [...type.options].some(option => option.value === selected) ? selected : (type.options[0]?.value || '');
    updateAction();
  }
  readType();
  type.addEventListener('change', updateAction);
  window.addEventListener('popstate',readType);
  document.querySelectorAll('[data-type]').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (location.protocol !== 'file:') history.pushState(null, '', link.href);
    type.value = link.dataset.type;
    updateAction();
    document.querySelector('#enquiry').scrollIntoView();
    form.elements.namedItem('name').focus({preventScroll:true});
  }));
  function downloadDraft(text) {
    const url = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Dream2Makers-enquiry.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity() || submit.disabled) return;
    const fields = new FormData(form);
    const enquiry = type.selectedOptions[0]?.textContent || copy.send;
    const draft = [copy.brand+' - '+enquiry,'','Name: '+fields.get('name'),'Email: '+fields.get('email'),'Organisation: '+(fields.get('organisation') || '-'),'',fields.get('message')].join('\n');
    if (form.dataset.endpoint) {
      submit.disabled = true;
      status.textContent = copy.sending;
      try {
        const response = await fetch(form.dataset.endpoint, {method:'POST',headers:{Accept:'application/json'},body:fields,signal:AbortSignal.timeout(20000)});
        if (!response.ok) throw new Error('Submission failed');
        form.reset();
        readType();
        status.textContent = copy.received;
      } catch {
        status.textContent = copy.failed;
      } finally { submit.disabled = false; }
    } else if (recipient()) {
      location.href = 'mailto:'+recipient()+'?subject='+encodeURIComponent(enquiry)+'&body='+encodeURIComponent(draft);
      status.textContent = copy.emailReady;
    } else {
      downloadDraft(draft);
      status.textContent = copy.draftReady;
    }
  });
})();
