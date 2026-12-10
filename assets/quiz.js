/* =========================================================
   STYLE QUIZ — shared by every page (styles: assets/quiz.css)
   A floating "Style quiz" button sits bottom right. It opens the quiz
   in a pop-up: three quick questions, one at a time, then the service
   that fits best, with the answers ready to send to Nom on WhatsApp.
   Any link or button with data-quiz-open also opens it.
   ========================================================= */
(function () {
  const WHATSAPP_NUMBER = '27647090955';     // Nom's WhatsApp Business number, 064 709 0955 (international format, no + or spaces)
  const waLink = text => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  const Q = [
    { q: 'What feels hardest right now?', a: [
      ['A full wardrobe, but nothing to wear', 'edit'],
      ['Nothing fits my body or my life', 'disc'],
      ['I have a big event coming up', 'occ'] ] },
    { q: 'Which would help you most?', a: [
      ['Knowing what suits me, so I shop smarter', 'disc'],
      ['New outfits from clothes I already own', 'edit'],
      ['One complete look for a special day', 'occ'] ] },
    { q: 'Where would you like to meet?', a: [
      ['In studio or online', 'disc'],
      ['At my home', 'edit'],
      ['Wherever suits the event', 'occ'] ] },
  ];
  // The three services (their details live on services.html, under these ids)
  const R = {
    disc: { no: '01', name: 'Style <em>Discovery</em>', plain: 'Style Discovery', id: 'style-discovery', why: 'You want to understand what suits you, so every future buy is the right one.',
            img: 'images/kimono-beret.webp', w: 480, h: 534, alt: 'Man in a printed kimono jacket, shirt and tie with a black beret' },
    occ:  { no: '02', name: 'Occasion &amp; <em>Heritage</em> Styling', plain: 'Occasion & Heritage Styling', id: 'occasion-heritage-styling', why: 'You have a moment to dress for, and you want to get it just right.',
            img: 'images/red-beaded-dress.webp', w: 480, h: 720, alt: 'Red traditional dress with a black and white beaded collar' },
    edit: { no: '03', name: 'The Wardrobe <em>Edit</em>', plain: 'The Wardrobe Edit', id: 'the-wardrobe-edit', why: 'The pieces are already there. Nom will help you find the outfits hiding in your wardrobe.',
            img: 'images/terracotta-dress.webp', w: 480, h: 825, alt: 'Woman in a draped terracotta dress with a white headwrap' },
  };

  const icon = d => `<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const NEXT = icon('M1 7h12M8 2l5 5-5 5'), BACK = icon('M13 7H1M6 2 1 7l5 5'), AGAIN = icon('M2.5 7a4.5 4.5 0 1 0 1.4-3.3M2 1.5v3h3'), CLOSE = icon('M2 2l10 10M12 2 2 12');
  const CHEV = '<svg viewBox="0 0 7 12" aria-hidden="true"><path d="M1 1l5 5-5 5"/></svg>';
  const SPARK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0c.5 4.2 3.8 7.5 8 8-4.2.5-7.5 3.8-8 8-.5-4.2-3.8-7.5-8-8 4.2-.5 7.5-3.8 8-8Z"/></svg>';

  // ---- The floating button ----
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'quiz-fab';
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.innerHTML = `<span class="quiz-fab__ico">${SPARK}</span><span>Style quiz</span>`;

  // ---- The pop-up ----
  const dlg = document.createElement('dialog');
  dlg.className = 'quiz-dlg';
  dlg.id = 'styleQuiz';
  dlg.setAttribute('aria-labelledby', 'quizDlgH');
  dlg.innerHTML = `
    <div class="quiz-dlg__panel">
      <header class="quiz-dlg__head">
        <div>
          <p class="quiz-dlg__eyebrow">Style quiz</p>
          <h2 class="quiz-dlg__title" id="quizDlgH">Not sure where <span>to start?</span></h2>
          <p class="quiz-dlg__lede">Three quick questions. You’ll get the service that fits you best, and you can send your answers straight to Nom on WhatsApp.</p>
        </div>
        <button class="quiz-dlg__x" type="button" data-quiz-close aria-label="Close the quiz">${CLOSE}</button>
      </header>
      <div class="quiz-dlg__progress" aria-hidden="true">
        <span class="quiz-dlg__step">Question 1 of 3</span>
        <span class="quiz-dlg__bar"><i></i><i></i><i></i></span>
      </div>
      <div class="quiz" id="quiz"></div>
    </div>`;
  document.body.append(fab, dlg);

  const panel = dlg.querySelector('.quiz-dlg__panel');
  const quiz = dlg.querySelector('.quiz');
  const bars = [...dlg.querySelectorAll('.quiz-dlg__bar i')];
  const say = dlg.querySelector('.quiz-dlg__step');
  let step = 0, picks = [], busy = false, opener = null;   // picks: the card chosen for each question

  const ask = () => {
    const item = Q[step];
    return `<h3 class="quiz-q rise" id="quizQ" tabindex="-1" data-focus><span class="sr-only">Question ${step + 1} of ${Q.length}. </span>${item.q}</h3>
      <div class="quiz-opts" role="group" aria-labelledby="quizQ">${item.a.map((o, i) => `
        <button class="opt rise" type="button" data-i="${i}" style="--i:${i + 1}">
          <span class="opt__key" aria-hidden="true">${'ABC'[i]}</span>
          <span class="opt__text">${o[0]}</span>
          <span class="opt__go">${NEXT}</span>
        </button>`).join('')}
      </div>
      <div class="quiz-foot rise" style="--i:4">
        <button class="quiz-back" type="button" data-back${step ? '' : ' hidden'}>${BACK}Back</button>
        <p class="quiz-hint" aria-hidden="true">Or press <kbd>A</kbd> <kbd>B</kbd> <kbd>C</kbd></p>
      </div>`;
  };

  // The service picked most often wins; a tie goes to the earliest answer
  const match = () => {
    const keys = picks.map((p, k) => Q[k].a[p][1]);
    const count = keys.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
    return R[Object.keys(count).sort((a, b) => count[b] - count[a] || keys.indexOf(a) - keys.indexOf(b))[0]];
  };
  const result = () => {
    const r = match();
    const lines = picks.map((p, k) => `• ${Q[k].q} ${Q[k].a[p][0]}`);
    const msg = `Hi Nom 👋 I took the style quiz on your website and got ${r.plain}.\n\n${lines.join('\n')}\n\nWhen do you have availability?`;
    return `<div class="quiz-result">
        <div class="quiz-result__art rise"><figure class="quiz-result__photo"><img src="${r.img}" width="${r.w}" height="${r.h}" alt="${r.alt}" /></figure></div>
        <div>
          <p class="quiz-result__no rise" style="--i:1">Your match · Service ${r.no} of 03</p>
          <h3 class="quiz-result__name rise" style="--i:2" tabindex="-1" data-focus><span class="sr-only">Your match: </span>${r.name}</h3>
          <p class="quiz-result__why rise" style="--i:3">${r.why}</p>
          <ul class="quiz-recap rise" style="--i:4" aria-label="Your answers">${picks.map((p, k) => `<li>${Q[k].a[p][0]}</li>`).join('')}</ul>
          <div class="quiz-btns rise" style="--i:5">
            <a class="quiz-pill" href="${waLink(msg)}" target="_blank" rel="noopener">Send my answers to Nom</a>
            <a class="quiz-link" href="services.html#${r.id}" data-quiz-leave>See the service ${CHEV}</a>
          </div>
          <button class="quiz-restart rise" style="--i:6" type="button" data-restart>${AGAIN}Start again</button>
        </div>
      </div>`;
  };

  function render(focus) {
    const done = step >= Q.length;
    quiz.innerHTML = done ? result() : ask();
    bars.forEach((b, k) => b.style.setProperty('--fill', k < step ? 1 : k === step ? .3 : 0));
    say.textContent = done ? `${Q.length} of ${Q.length} answered` : `Question ${step + 1} of ${Q.length}`;
    dlg.classList.toggle('is-done', done);
    if (!focus) return;
    panel.scrollTop = 0;
    quiz.querySelector('[data-focus]').focus({ preventScroll: true });
  }
  // The current question lifts away, then the next one rises in
  function go(change) {
    busy = true;
    quiz.classList.add('is-leaving');
    setTimeout(() => {
      change();
      quiz.classList.remove('is-leaving');
      render(true);
      busy = false;
    }, still.matches ? 0 : 300);
  }
  function pick(i) {
    const card = quiz.querySelector(`.opt[data-i="${i}"]`);
    if (busy || !card) return;
    busy = true;
    card.classList.add('is-picked');
    card.parentNode.classList.add('has-pick');
    setTimeout(() => go(() => { picks[step] = i; step++; }), still.matches ? 150 : 520);
  }

  // ---- Open / close ----
  function open(from) {
    if (dlg.open) return;
    opener = from || fab;
    root.style.setProperty('--qz-sbw', `${innerWidth - root.clientWidth}px`);
    root.classList.add('quiz-open');
    dlg.classList.remove('is-closing');
    dlg.showModal();
    render(true);
  }
  // Unlock the page and hand focus back to what opened the quiz
  // (or to the button, if that was in a drawer that has closed since)
  function settle() {
    dlg.classList.remove('is-closing');
    if (!root.classList.contains('quiz-open')) return;
    root.classList.remove('quiz-open');
    const shown = opener && opener.isConnected && opener.getClientRects().length && getComputedStyle(opener).visibility !== 'hidden';
    const back = shown ? opener : opener && fab;
    if (back) back.focus({ preventScroll: true });
  }
  function close(now) {
    if (!dlg.open || dlg.classList.contains('is-closing')) return;
    const done = () => { dlg.close(); settle(); };
    if (now || still.matches) return done();
    dlg.classList.add('is-closing');
    setTimeout(done, 280);
  }
  dlg.addEventListener('close', settle);                 // also when the browser closes it itself (a second Esc)
  dlg.addEventListener('cancel', e => {                  // Esc: slide away
    if (!e.cancelable) return;
    e.preventDefault();
    close();
  });
  dlg.addEventListener('click', e => {
    if (e.target === dlg) return close();                                      // a click on the dimmed page
    if (e.target.closest('[data-quiz-close]')) return close();
    if (e.target.closest('[data-quiz-leave]')) { opener = null; return close(true); }   // going to the service: let the link work
    const card = e.target.closest('.opt');
    if (card) return pick(+card.dataset.i);
    if (busy) return;
    if (e.target.closest('[data-back]') && step) go(() => { step--; picks.length = step; });
    else if (e.target.closest('[data-restart]')) go(() => { step = 0; picks = []; });
  });
  // The light on a card follows the pointer
  quiz.addEventListener('pointermove', e => {
    const card = e.target.closest('.opt');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
  // A, B, C (or 1, 2, 3) answer while the quiz is open
  document.addEventListener('keydown', e => {
    if (!dlg.open || step >= Q.length || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.key.length !== 1) return;
    const i = Math.max('abc'.indexOf(e.key.toLowerCase()), '123'.indexOf(e.key));
    if (i < 0) return;
    e.preventDefault();
    pick(i);
  });

  fab.addEventListener('click', () => open(fab));
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-quiz-open]');
    if (!t) return;
    e.preventDefault();
    open(t);
  });

  render(false);
  // Old links to the quiz (services.html#style-quiz) open it straight away
  if (location.hash === '#style-quiz') open();
})();
