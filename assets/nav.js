/* =========================================================
   NAV — behaviour shared by every page
   - Floating logo button: appears once you scroll (the logo "stays")
   - Full-screen menu: opened by the floating button or the menu button,
     with the list of pages below (the bar only has a Home button). On
     computers each page's photo sits in a stack of arches beside the links.
   - Bag count on pages other than the shop (the shop keeps its own)
   ========================================================= */
(function () {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const burger = document.getElementById('burger');
  const barLogo = nav.querySelector('.brand__logo');
  const logoSrc = barLogo ? barLogo.getAttribute('src') : 'images/logo.png';
  const BOOK_URL = 'https://calendly.com/styledbynom/30min';

  // Photo and one-line caption shown beside each menu link (desktop)
  const EXTRAS = {
    home:     ['images/violet-gown.webp', 'Dress like the best version of you.'],
    services: ['images/kimono-beret.webp', 'Style discovery, occasion & heritage styling, wardrobe edits.'],
    lookbook: ['images/red-beaded-dress.webp', 'Looks styled by Nom.'],
    about:    ['images/lace-sleeve-shirt.webp', 'Meet Nom, your stylist in Pretoria.'],
    shop:     ['images/print-top-red-skirt.webp', 'Pieces Nom loves to style.']
  };
  const FALLBACK = EXTRAS.home;

  // ---- Menu links (the bar itself only has Home) ----
  // page: the file this link marks as "you are here"
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const onHome = page === 'index.html';
  const items = [
    { href: 'index.html', label: 'Home', page: 'index.html' },
    { href: onHome ? '#services' : 'index.html#services', label: 'Services', page: 'services.html' },
    { href: 'portfolio.html', label: 'Lookbook', page: 'portfolio.html' },
    { href: onHome ? '#about' : 'index.html#about', label: 'About', page: '' },   // the About section on the home page
    { href: 'shop.html', label: 'Shop', page: 'shop.html' }
  ].map(it => ({ ...it, current: it.page === page }));

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const arrow = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5"/></svg>';

  // ---- Floating logo button ----
  const orb = document.createElement('button');
  orb.type = 'button';
  orb.className = 'nav-orb';
  orb.setAttribute('aria-controls', 'xnav');
  orb.setAttribute('aria-expanded', 'false');
  orb.setAttribute('aria-label', 'Open menu');
  orb.innerHTML = `<img class="nav-orb__logo" src="${esc(logoSrc)}" width="195" height="60" alt="" /><span class="nav-orb__icon" aria-hidden="true"></span><span class="nav-orb__word" aria-hidden="true"><b class="nav-orb__open">Menu</b><b class="nav-orb__close">Close</b></span>`;

  // ---- Full-screen menu ----
  const xnav = document.createElement('div');
  xnav.className = 'xnav';
  xnav.id = 'xnav';
  xnav.setAttribute('role', 'dialog');
  xnav.setAttribute('aria-modal', 'true');
  xnav.setAttribute('aria-label', 'Site menu');
  xnav.inert = true;
  xnav.innerHTML = `
    <div class="xnav__main">
      <nav class="xnav__links" aria-label="Site">
        ${items.map((it, i) => `
        <a class="xnav__link" href="${esc(it.href)}" style="--i:${i}" data-i="${i}"${it.current ? ' aria-current="page"' : ''}>
          <span class="xnav__label">${esc(it.label)}</span>
          <svg class="xnav__arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 1.5 8.5 6 4 10.5"/></svg>
        </a>`).join('')}
      </nav>
      <figure class="xnav__preview" aria-hidden="true">
        <div class="xnav__frame"><div class="xnav__photos">
          ${items.map((it, i) => `<img data-src="${(EXTRAS[it.label.toLowerCase()] || FALLBACK)[0]}" data-i="${i}" data-pos="x" alt="" />`).join('')}
        </div></div>
        <figcaption class="xnav__cap"></figcaption>
      </figure>
    </div>
    <div class="xnav__foot">
      <a class="xnav__cta" href="${BOOK_URL}" target="_blank" rel="noopener">Book a Consult ${arrow}</a>
      <div class="xnav__social">
        <a href="https://www.instagram.com/styledby.nom/" target="_blank" rel="noopener">Instagram</a>
        <a href="https://www.tiktok.com/@styledby_nom" target="_blank" rel="noopener">TikTok</a>
        <span>Pretoria, South Africa</span>
      </div>
    </div>`;

  nav.after(orb, xnav);       // straight after the bar, so the button comes early in the Tab order
  // On computers the menu button reads "Menu" instead of showing three lines (nav.css picks which to show)
  if (burger) burger.insertAdjacentHTML('beforeend', '<b class="nav__burger-word" aria-hidden="true">Menu</b>');

  const links = [...xnav.querySelectorAll('.xnav__link')];
  const photos = [...xnav.querySelectorAll('.xnav__photos img')];
  const cap = xnav.querySelector('.xnav__cap');
  const preview = xnav.querySelector('.xnav__preview');
  const homeIndex = Math.max(0, links.findIndex(a => a.hasAttribute('aria-current')));

  // ---- Which link is showing its photo ----
  // The photos form a stack: the active link's photo in front (pos 0), the next two behind it, the rest hidden.
  let active = -1, capTimer = 0;
  function setActive(i) {
    if (i === active) return;
    active = i;
    links.forEach((a, j) => a.classList.toggle('is-active', j === i));
    photos.forEach((img, j) => {
      const rel = (j - i + photos.length) % photos.length;
      img.dataset.pos = rel < 3 ? String(rel) : 'x';
    });
    const text = (EXTRAS[items[i].label.toLowerCase()] || FALLBACK)[1];
    clearTimeout(capTimer);
    cap.classList.add('is-swapping');
    capTimer = setTimeout(() => {
      const b = document.createElement('b');
      b.textContent = items[i].label;
      cap.replaceChildren(b, document.createTextNode(text));
      cap.classList.remove('is-swapping');
    }, reduceMotion.matches ? 0 : 180);
  }
  links.forEach((a, i) => {
    a.addEventListener('pointerenter', () => { xnav.classList.add('is-pointing'); setActive(i); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { xnav.classList.add('is-pointing'); setActive(i); } });   // keyboard only
  });
  xnav.querySelector('.xnav__links').addEventListener('pointerleave', () => {
    const kb = document.activeElement && document.activeElement.matches('.xnav__link:focus-visible');
    if (kb) { setActive(links.indexOf(document.activeElement)); return; }
    xnav.classList.remove('is-pointing'); setActive(homeIndex);
  });

  // Photo drifts with the mouse
  xnav.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduceMotion.matches) return;
    preview.style.setProperty('--px', ((e.clientX / innerWidth) - 0.5) * 2);
    preview.style.setProperty('--py', ((e.clientY / innerHeight) - 0.5) * 2);
  });

  // ---- Open / close ----
  let opener = null;
  const isOpen = () => root.classList.contains('nav-open');
  function setOpen(open, from) {
    if (open === isOpen()) return;
    if (open) {
      opener = from || orb;
      const r = opener.getBoundingClientRect();          // the circle grows out of the button you pressed
      xnav.style.setProperty('--ox', `${r.left + r.width / 2}px`);
      xnav.style.setProperty('--oy', `${r.top + r.height / 2}px`);
      photos.forEach(img => { if (!img.src) img.src = img.dataset.src; });
      root.style.setProperty('--nav-sbw', `${innerWidth - root.clientWidth}px`);
      active = -1; setActive(homeIndex);
      xnav.classList.remove('is-pointing');
    }
    root.classList.toggle('nav-open', open);
    xnav.classList.toggle('is-open', open);
    xnav.inert = !open;
    [orb, burger].forEach(b => {
      if (!b) return;
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    if (open) {
      setTimeout(() => (links[homeIndex] || links[0]).focus({ preventScroll: true }), reduceMotion.matches ? 0 : 320);
    }
  }
  function close(returnFocus) {
    setOpen(false);
    if (!returnFocus) return;
    const back = opener && opener.offsetParent !== null && getComputedStyle(opener).visibility !== 'hidden' ? opener : orb;
    back.focus({ preventScroll: true });
  }

  orb.addEventListener('click', () => (isOpen() ? close(true) : setOpen(true, orb)));
  if (burger) burger.addEventListener('click', () => setOpen(true, burger));
  // Following a link closes the menu (and lets the page scroll again before a same-page jump)
  xnav.addEventListener('click', e => { if (e.target.closest('a')) close(false); });

  document.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
    if (e.key !== 'Tab') return;
    const f = [orb, ...xnav.querySelectorAll('a[href], button')];   // keep Tab inside the menu
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
  });

  // ---- The logo becomes the floating button once you scroll ----
  const FLOAT_AT = 8;     // px scrolled
  function onScroll() {
    const floating = window.scrollY > FLOAT_AT;
    if (floating !== root.classList.contains('nav-floating')) root.classList.toggle('nav-floating', floating);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---- Bag count (same browser storage as the shop) ----
  if (!document.getElementById('bagBtn')) {
    try {
      const n = (JSON.parse(localStorage.getItem('sbn-bag-v1')) || []).reduce((t, l) => t + (l.qty || 0), 0);
      const c = document.getElementById('bagCount');
      if (c && n) { c.textContent = n; c.classList.add('has-items'); }
    } catch (e) { /* storage blocked: leave the count hidden */ }
  }
})();
