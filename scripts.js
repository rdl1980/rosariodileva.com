/* Rosario Di Leva — site interactions */

(function () {
  'use strict';

  // ── Nav scroll state ──────────────────────────────────────────────────────
  const nav = document.querySelector('.nav');
  function onScroll() {
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 30);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ── Reveal on scroll ──────────────────────────────────────────────────────
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revealIO.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  document.querySelectorAll('.reveal').forEach((el) => revealIO.observe(el));

  // ── Active nav link ───────────────────────────────────────────────────────
  const sections = [...document.querySelectorAll('section[id]')];
  const navLinks = [...document.querySelectorAll('.nav-menu a')];

  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        const id = e.target.id;
        navLinks.forEach((l) => {
          const isActive = l.getAttribute('href') === `#${id}`;
          l.classList.toggle('active', isActive);
          l.setAttribute('aria-current', isActive ? 'page' : 'false');
        });
      }
    });
  }, { threshold: 0.35, rootMargin: '-80px 0px -45% 0px' });

  sections.forEach((s) => navIO.observe(s));

  // ── Parallax on hero cover ────────────────────────────────────────────────
  const cover = document.querySelector('.book-cover');
  if (cover && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y < 600) cover.style.transform = `translateY(${y * 0.06}px)`;
    }, { passive: true });
  }

  // ── Mobile menu ───────────────────────────────────────────────────────────
  const burger = document.querySelector('.nav-burger');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileClose = document.querySelector('.mobile-close');

  function openMobileMenu() {
    document.body.classList.add('menu-open');
    mobileMenu.classList.add('open');
    mobileMenu.setAttribute('aria-hidden', 'false');
    burger.setAttribute('aria-expanded', 'true');
    mobileClose.focus();
  }

  function closeMobileMenu() {
    document.body.classList.remove('menu-open');
    mobileMenu.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    burger.setAttribute('aria-expanded', 'false');
    burger.focus();
  }

  // Expose globally so inline onclick in button can call it
  window.closeMobileMenu = closeMobileMenu;

  if (burger) {
    burger.addEventListener('click', openMobileMenu);
  }

  if (mobileClose) {
    mobileClose.addEventListener('click', closeMobileMenu);
  }

  // Close on Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      closeMobileMenu();
    }
  });

  // Close when a mobile menu link is clicked
  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileMenu);
    });

    // Close on click outside the inner panel
    mobileMenu.addEventListener('click', (e) => {
      if (e.target === mobileMenu) closeMobileMenu();
    });
  }

  // ── Contact form (Web3Forms AJAX) ───────────────────────────────────────
  const contactForm = document.getElementById('contact-form');
  const contactConfirm = document.getElementById('contact-confirm');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btn = contactForm.querySelector('.send');
      const labelEl = btn.querySelector('.send-label');

      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      btn.disabled = true;
      labelEl.textContent = 'Invio in corso...';

      try {
        const data = new FormData(contactForm);
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          body: data,
        });
        const json = await res.json();

        if (json.success) {
          contactForm.style.display = 'none';
          contactConfirm.removeAttribute('hidden');
        } else {
          throw new Error(json.message || 'Errore di invio');
        }
      } catch (err) {
        labelEl.textContent = 'Errore — riprova';
        btn.disabled = false;
        console.error('[Contact form]', err);
      }
    });
  }

  // ── Noraya form (Web3Forms AJAX) ─────────────────────────────────────────
  const norayaForm = document.getElementById('noraya-form');
  const norayaConfirm = document.getElementById('noraya-confirm');

  if (norayaForm) {
    norayaForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btn = norayaForm.querySelector('.nf-submit');
      const labelEl = btn.querySelector('.nf-submit-label');

      if (!norayaForm.checkValidity()) {
        norayaForm.reportValidity();
        return;
      }

      btn.disabled = true;
      labelEl.textContent = '// elaborazione...';

      try {
        const data = new FormData(norayaForm);
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          body: data,
        });
        const json = await res.json();

        if (json.success) {
          norayaForm.style.display = 'none';
          norayaConfirm.removeAttribute('hidden');
        } else {
          throw new Error(json.message || 'Errore di trasmissione');
        }
      } catch (err) {
        labelEl.textContent = '// errore — riprova';
        btn.disabled = false;
        console.error('[Noraya form]', err);
      }
    });
  }

})();

// ── Reading progress bar ──────────────────────────────────────────────────────
(function () {
  'use strict';

  var bar = document.createElement('div');
  bar.id = 'reading-progress';
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', 'Avanzamento lettura');
  bar.setAttribute('aria-valuenow', '0');
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', '100');
  document.body.prepend(bar);

  function update() {
    var scrollTop  = window.scrollY;
    var docHeight  = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    bar.style.width = pct + '%';
    bar.setAttribute('aria-valuenow', Math.round(pct));
  }

  window.addEventListener('scroll', update, { passive: true });
  update();
}());

// ── Countdown lancio ──────────────────────────────────────────────────────────
(function () {
  'use strict';

  var wrap = document.getElementById('hero-countdown');
  if (!wrap) return;

  // 11 giugno 2026 mezzanotte ora italiana (UTC+2)
  var LAUNCH = new Date('2026-06-11T00:00:00+02:00').getTime();

  var elDays  = document.getElementById('hcd-days');
  var elHours = document.getElementById('hcd-hours');
  var elMins  = document.getElementById('hcd-mins');
  var elSecs  = document.getElementById('hcd-secs');
  var heroTag = document.querySelector('.hero-tag span:last-child');

  function pad(n) { return String(n).padStart(2, '0'); }

  // Banner post-lancio: sostituisce il countdown quando il libro è fuori
  function renderLiveBanner() {
    wrap.innerHTML =
      '<div class="hcd-live-banner" role="status">' +
        '<div class="hlb-top">' +
          '<span class="hlb-dot" aria-hidden="true"></span>' +
          '<span class="hlb-status">sistema online</span>' +
          '<span class="hlb-sep" aria-hidden="true">—</span>' +
          '<span class="hlb-out">fuori ovunque</span>' +
        '</div>' +
        '<div class="hlb-title" data-text="Noraya è qui.">Noraya è qui.</div>' +
      '</div>';

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // Scramble-in: il titolo si "decodifica" carattere per carattere
    var title = wrap.querySelector('.hlb-title');
    var FINAL = 'Noraya è qui.';
    var CHARS = '<>\\|[]{}#$%&*+=~abcdefghjkmnpqrstuvwxyz0123456789';
    var frame = 0;
    var total = FINAL.length + 8;
    var timer = setInterval(function () {
      var out = '';
      for (var i = 0; i < FINAL.length; i++) {
        var ch = FINAL[i];
        if (ch === ' ') { out += ch; continue; }
        out += (i < frame - 4) ? ch : CHARS[Math.floor(Math.random() * CHARS.length)];
      }
      title.textContent = out;
      frame++;
      if (frame > total) { clearInterval(timer); title.textContent = FINAL; }
    }, 40);
  }

  function tick() {
    var diff = LAUNCH - Date.now();

    if (diff <= 0) {
      renderLiveBanner();
      if (heroTag) heroTag.textContent = '// fuori ora · ovunque';
      return;
    }

    elDays.textContent  = pad(Math.floor(diff / 86400000));
    elHours.textContent = pad(Math.floor((diff % 86400000) / 3600000));
    elMins.textContent  = pad(Math.floor((diff % 3600000)  / 60000));
    elSecs.textContent  = pad(Math.floor((diff % 60000)    / 1000));

    setTimeout(tick, 1000);
  }

  tick();
}());

// ── Back to top ───────────────────────────────────────────────────────────────
(function () {
  'use strict';

  var btn = document.createElement('button');
  btn.id = 'back-to-top';
  btn.setAttribute('aria-label', 'Torna in cima');
  btn.textContent = '↑';
  document.body.appendChild(btn);

  window.addEventListener('scroll', function () {
    btn.classList.toggle('btt-visible', window.scrollY > 400);
  }, { passive: true });

  btn.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}());

// ── Share — copia link e Web Share API (Instagram / TikTok) ──────────────────
(function () {
  'use strict';

  function copyToClipboard(url, btn) {
    var orig = btn.textContent;
    function feedback() {
      btn.textContent = '// link copiato ✓';
      btn.classList.add('copied');
      setTimeout(function () {
        btn.textContent = orig;
        btn.classList.remove('copied');
      }, 2000);
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(feedback).catch(function () {
        fallbackCopy(url);
        feedback();
      });
    } else {
      fallbackCopy(url);
      feedback();
    }
  }

  function fallbackCopy(url) {
    var ta = document.createElement('textarea');
    ta.value = url;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }

  document.addEventListener('click', function (e) {

    // Copia link
    var copyBtn = e.target.closest('.bd-share-copy');
    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.url || window.location.href, copyBtn);
      return;
    }

    // Web Share API — Instagram, TikTok, qualsiasi app nativa
    var nativeBtn = e.target.closest('.bd-share-native');
    if (!nativeBtn) return;

    var url   = nativeBtn.dataset.url   || window.location.href;
    var title = nativeBtn.dataset.title || document.title;
    var text  = nativeBtn.dataset.text  || '';

    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function () {});
    } else {
      // Desktop: nessuna Web Share API — copia il link come fallback
      copyToClipboard(url, nativeBtn);
    }
  });
}());

// ── Share — Web Share API (Instagram · TikTok) ───────────────────────────────
(function () {
  'use strict';

  function copyLink(btn, url) {
    var orig = btn.textContent;
    function done() {
      btn.textContent = '// link copiato ✓';
      btn.classList.add('copied');
      setTimeout(function () {
        btn.textContent = orig;
        btn.classList.remove('copied');
      }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(function () {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      });
    } else {
      var ta = document.createElement('textarea');
      ta.value = url;
      ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none;';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.bd-share-native');
    if (!btn) return;

    var url   = btn.dataset.url   || window.location.href;
    var title = btn.dataset.title || document.title;
    var text  = btn.dataset.text  || '';

    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function (err) {
        // AbortError = utente ha annullato: non fare nulla
        if (err && err.name === 'AbortError') return;
        // Qualsiasi altro errore (NotAllowedError su Chrome desktop, ecc.) → copia link
        copyLink(btn, url);
      });
    } else {
      copyLink(btn, url);
    }
  });
}());

// ── Lightbox (gallery) ───────────────────────────────────────────────────────
(function () {
  'use strict';

  const tiles = [...document.querySelectorAll('.gallery-tile[data-src]')];
  if (!tiles.length) return;

  // Helpers
  function isVideo(src) {
    return /\.(mp4|webm|ogv)$/i.test(src);
  }

  // Build overlay DOM
  const overlay = document.createElement('div');
  overlay.id = 'lb-overlay';
  overlay.className = 'lb-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Visualizzatore media');
  overlay.innerHTML =
    '<button class="lb-close" aria-label="Chiudi">✕</button>' +
    '<div class="lb-img-wrap">' +
      '<img class="lb-img" src="" alt="" style="display:none" />' +
      '<video class="lb-video" style="display:none" controls><source src="" /></video>' +
    '</div>' +
    '<button class="lb-prev" aria-label="Elemento precedente">←</button>' +
    '<button class="lb-next" aria-label="Elemento successivo">→</button>' +
    '<div class="lb-caption" aria-live="polite"></div>' +
    '<div class="lb-counter" aria-hidden="true"></div>';
  document.body.appendChild(overlay);

  const img     = overlay.querySelector('.lb-img');
  const video   = overlay.querySelector('.lb-video');
  const caption = overlay.querySelector('.lb-caption');
  const counter = overlay.querySelector('.lb-counter');
  const btnClose = overlay.querySelector('.lb-close');
  const btnPrev  = overlay.querySelector('.lb-prev');
  const btnNext  = overlay.querySelector('.lb-next');

  let current = 0;

  function show(index) {
    video.pause();
    current = ((index % tiles.length) + tiles.length) % tiles.length;
    const tile = tiles[current];
    const src = tile.dataset.src;
    const isVid = isVideo(src);

    if (isVid) {
      img.style.display = 'none';
      video.style.display = 'block';
      video.querySelector('source').src = src;
      video.load();
    } else {
      video.style.display = 'none';
      img.style.display = 'block';
      img.src = src;
    }

    img.alt = tile.dataset.alt || '';
    caption.textContent = tile.dataset.caption || '';
    counter.textContent = (current + 1) + ' / ' + tiles.length;
  }

  function open(index) {
    show(index);
    overlay.classList.add('lb-open');
    document.body.style.overflow = 'hidden';
    btnClose.focus();
  }

  function close() {
    video.pause();
    overlay.classList.remove('lb-open');
    document.body.style.overflow = '';
    tiles[current].focus();
  }

  // Wire tiles
  tiles.forEach(function (tile, i) {
    tile.setAttribute('tabindex', '0');
    tile.setAttribute('role', 'button');
    tile.setAttribute('aria-label', 'Apri immagine: ' + (tile.dataset.caption || ''));
    tile.addEventListener('click', function () { open(i); });
    tile.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(i); }
    });
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click',  function () { show(current - 1); });
  btnNext.addEventListener('click',  function () { show(current + 1); });

  // Close on backdrop click
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) close();
  });

  // Keyboard navigation
  document.addEventListener('keydown', function (e) {
    if (!overlay.classList.contains('lb-open')) return;
    if (e.key === 'Escape')     close();
    if (e.key === 'ArrowLeft')  show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
}());

// ── Newsletter strip form ─────────────────────────────────────────────────────
(function () {
  'use strict';

  var form = document.getElementById('nl-strip-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = form.querySelector('[name="email"]');
    var email = input ? input.value.trim() : '';
    if (!email) { input && input.focus(); return; }
    var url = 'https://rosariodileva.substack.com/subscribe?email=' + encodeURIComponent(email);
    window.open(url, '_blank', 'noopener,noreferrer');
  });
}());

// ── Cookie consent banner ────────────────────────────────────────────────────
// Il consenso copre due cose: le statistiche di Google Analytics e i contenuti
// di terzi incorporati (playlist Spotify, post Instagram), che portano con se' i
// loro cookie. Quando l'utente sceglie, la pagina riceve l'evento "rdl:consent"
// e i contenuti in attesa si caricano subito, senza bisogno di ricaricare.
(function () {
  'use strict';

  var CONSENT_KEY = 'rdl-cookie-consent';
  var scelta = null;
  try { scelta = localStorage.getItem(CONSENT_KEY); } catch (e) {}
  if (scelta) return;

  var banner = document.createElement('div');
  banner.id = 'cookie-banner';
  banner.setAttribute('role', 'dialog');
  banner.setAttribute('aria-label', 'Consenso cookie');
  banner.innerHTML =
    '<div class="ck-inner">' +
      '<p class="ck-text">Se accetti, uso <strong>Google Analytics</strong> per contare le visite ' +
      'e carico la <strong>playlist Spotify</strong> e i <strong>post Instagram</strong>, che hanno ' +
      'i propri cookie. Se rifiuti il sito funziona lo stesso: quei contenuti li apri tu, ' +
      'quando vuoi. <a href="/privacy">Privacy policy</a>.</p>' +
      '<div class="ck-btns">' +
        '<button class="ck-accept" type="button">Accetta</button>' +
        '<button class="ck-reject" type="button">Solo necessari</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(banner);
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      banner.classList.add('ck-visible');
    });
  });

  function dismiss(choice) {
    try { localStorage.setItem(CONSENT_KEY, choice); } catch (e) {}
    // Aggiorna Google Consent Mode v2
    if (typeof gtag === 'function') {
      gtag('consent', 'update', {
        analytics_storage: choice === 'accepted' ? 'granted' : 'denied'
      });
    }
    document.dispatchEvent(new CustomEvent('rdl:consent', { detail: choice }));
    banner.classList.remove('ck-visible');
    banner.addEventListener('transitionend', function () { banner.remove(); }, { once: true });
  }

  banner.querySelector('.ck-accept').addEventListener('click', function () { dismiss('accepted'); });
  banner.querySelector('.ck-reject').addEventListener('click', function () { dismiss('rejected'); });
}());

// ── Contenuti di terzi in attesa di consenso (playlist Spotify) ────────────────
// Finche' l'utente non accetta o non clicca, al posto del player c'e' una
// copertina statica: nessuna richiesta a Spotify, nessun cookie.
(function () {
  'use strict';

  function carica(box) {
    if (box.dataset.caricato) return;
    box.dataset.caricato = '1';
    var f = document.createElement('iframe');
    f.src = box.dataset.src;
    f.title = "Playlist Spotify: La colonna sonora de L'algoritmo che governa i destini";
    f.width = '100%';
    f.height = '352';
    f.setAttribute('frameborder', '0');
    f.setAttribute('allow', 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture');
    f.style.borderRadius = '12px';
    box.replaceWith(f);
    if (typeof gtag === 'function') gtag('event', 'spotify_load', { event_category: 'social' });
  }

  var scatole = document.querySelectorAll('[data-consent-embed="spotify"]');
  if (!scatole.length) return;

  scatole.forEach(function (box) {
    var btn = box.querySelector('.sp-facade-btn');
    if (btn) btn.addEventListener('click', function () { carica(box); });
  });

  function tutte() { scatole.forEach(carica); }
  try { if (localStorage.getItem('rdl-cookie-consent') === 'accepted') tutte(); } catch (e) {}
  document.addEventListener('rdl:consent', function (e) { if (e.detail === 'accepted') tutte(); });
}());

// ── GA4 Event tracking (#25) ─────────────────────────────────────────────────
(function () {
  'use strict';

  function track(eventName, params) {
    if (typeof gtag === 'function') gtag('event', eventName, params || {});
  }

  document.addEventListener('click', function (e) {
    var el = e.target;

    // Acquisto — Bookabook (nav CTA, bottoni primari)
    var bk = el.closest('a[href*="bookabook.it"]');
    if (bk) { track('purchase_intent', { store: 'bookabook', location: bk.className }); return; }

    // Acquisto — Amazon
    var amz = el.closest('a[href*="amazon.it"]');
    if (amz) { track('purchase_intent', { store: 'amazon' }); return; }

    // Acquisto — Feltrinelli
    var felt = el.closest('a[href*="lafeltrinelli.it"]');
    if (felt) { track('purchase_intent', { store: 'feltrinelli' }); return; }

    // Acquisto — IBS
    var ibs = el.closest('a[href*="ibs.it"]');
    if (ibs) { track('purchase_intent', { store: 'ibs' }); return; }

    // Acquisto — Libreria Universitaria
    var lu = el.closest('a[href*="libreriauniversitaria.it"]');
    if (lu) { track('purchase_intent', { store: 'libreria_universitaria' }); return; }

    // Newsletter form submit
    var nlBtn = el.closest('#nl-strip-form button[type="submit"]');
    if (nlBtn) { track('newsletter_signup_attempt'); return; }

    // Noraya form submit
    var nfBtn = el.closest('#noraya-form button[type="submit"]');
    if (nfBtn) { track('noraya_contact_attempt'); return; }

    // Social links
    var ig = el.closest('a[href*="instagram.com"]');
    if (ig) { track('social_click', { platform: 'instagram' }); return; }

    var tw = el.closest('a[href*="x.com"], a[href*="twitter.com"]');
    if (tw) { track('social_click', { platform: 'x_twitter' }); return; }

    var sub = el.closest('a[href*="substack.com"]');
    if (sub) { track('social_click', { platform: 'substack' }); return; }
  });

  // Track newsletter form submit (l'evento submit, non il click del bottone)
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'nl-strip-form') {
      var val = e.target.querySelector('[name="email"]');
      if (val && val.value.trim()) track('newsletter_signup', { method: 'inline_form' });
    }
    if (e.target && e.target.id === 'contact-form') track('contact_form_submit');
    if (e.target && e.target.id === 'noraya-form') track('noraya_contact_submit');
  });
}());

// ── Substack custom widget (#41) ─────────────────────────────────────────────
(function () {
  'use strict';
  if (!document.getElementById('custom-substack-embed')) return;
  window.CustomSubstackWidget = {
    substackUrl: 'rosariodileva.substack.com',
    placeholder:  'la tua email',
    buttonText:   'Iscriviti',
    theme:        'custom',
    colors: {
      primary: '#c9a25f',
      input:   '#14161c',
      email:   '#e8e6e1',
      text:    '#e8e6e1'
    }
  };
  var s = document.createElement('script');
  s.src = 'https://substackapi.com/widget.js';
  s.async = true;
  document.body.appendChild(s);
}());

// ── Anteprima Substack (#28) ───────────────────────────────────
// I post arrivano da assets/substack.json, aggiornato due volte al giorno dalla
// GitHub Action "Substack feed". Nessun proxy di terze parti in mezzo: il feed
// Substack non manda header CORS e un proxy pubblico sarebbe sia un punto di
// rottura sia una fonte non fidata dentro la pagina.
(function () {
  'use strict';

  var container = document.getElementById('substack-posts');
  if (!container) return;

  var FEED_JSON = '/assets/substack.json';

  function escHtml(str) {
    return String(str)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // Difesa in profondita': anche se il JSON venisse manomesso, un "javascript:"
  // non puo' finire in un href.
  function safeUrl(str) {
    try {
      var u = new URL(String(str), 'https://rosariodileva.substack.com');
      return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
    } catch (e) { return ''; }
  }

  function messaggio(testo) {
    container.innerHTML = '<p class="substack-preview-empty">// ' + escHtml(testo) + '</p>';
  }

  function renderPosts(items) {
    items = items.filter(function (i) { return i && safeUrl(i.link); });
    if (!items.length) {
      messaggio('nessun articolo disponibile al momento.');
      return;
    }
    container.innerHTML = items.slice(0, 3).map(function (item) {
      return (
        '<article class="sp-card">' +
          '<a class="sp-card-link" href="' + escHtml(safeUrl(item.link)) + '" target="_blank" rel="noopener">' +
            '<div class="sp-card-date">' + escHtml(item.date || '') + '</div>' +
            '<h3 class="sp-card-title">' + escHtml(item.title || '') + '</h3>' +
            (item.desc ? '<p class="sp-card-desc">' + escHtml(item.desc) + '</p>' : '') +
          '</a>' +
        '</article>'
      );
    }).join('');
  }

  fetch(FEED_JSON, { cache: 'no-cache' })
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(function (data) { renderPosts((data && data.posts) || []); })
    .catch(function () { messaggio('impossibile caricare gli articoli al momento.'); });
}());

// ── FX: raggio di scansione (pagine libro) ───────────────────────────────────
(function () {
  'use strict';
  if (!document.body.classList.contains('fx-scan')) return;
  var beam = document.createElement('div');
  beam.className = 'fx-scanbeam';
  beam.setAttribute('aria-hidden', 'true');
  document.body.appendChild(beam);
}());

// ── FX: scramble text al passaggio del mouse ─────────────────────────────────
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var CHARS = '<>\|[]{}#$%&*+=~abcdefghjkmnpqrstuvwxyz0123456789';
  var SELECTOR = '.nav-menu a, .label, .hcd-label, .bd-stores-label, ' +
                 '.bd-genesis-label, .substack-preview-label, ' +
                 'footer .footer-col h5, .gcap span';

  document.querySelectorAll(SELECTOR).forEach(function (el) {
    // Solo elementi di puro testo, una sola volta
    if (el.children.length || el.dataset.scrambleBound) return;
    el.dataset.scrambleBound = '1';

    var original = el.textContent;
    if (!original.trim()) return;
    var running = false;

    el.addEventListener('mouseenter', function () {
      if (running) return;
      running = true;
      var frame = 0;
      var total = original.length + 6;
      var timer = setInterval(function () {
        var out = '';
        for (var i = 0; i < original.length; i++) {
          var ch = original[i];
          // Spazi e "//" restano fissi: l'identità del prefisso non si tocca
          if (ch === ' ' || ch === '/') { out += ch; continue; }
          out += (i < frame - 3) ? ch : CHARS[Math.floor(Math.random() * CHARS.length)];
        }
        el.textContent = out;
        frame++;
        if (frame > total) {
          clearInterval(timer);
          el.textContent = original;
          running = false;
        }
      }, 28);
    });
  });
}());

// ── Rotazioni: copertine e voci dei lettori ─────────────────────────
// Un solo motore, due usi. Le copertine hanno un'immagine di base sempre visibile
// e le alternative si accendono sopra a turno; le recensioni sono invece tutte
// pari, e ne resta visibile una alla volta.
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function ruota(elementi, stati, attivo, ogniMs) {
    var i = 0;
    setInterval(function () {
      i = (i + 1) % stati;
      elementi.forEach(function (el, idx) {
        el.classList.toggle('is-active', attivo(idx, i));
      });
    }, ogniMs);
  }

  document.querySelectorAll('[data-cover-rotate]').forEach(function (frame) {
    var rots = frame.querySelectorAll('.cover-rot');
    if (!rots.length) return;
    // Le alternative non devono contendere la banda alla copertina principale,
    // che e' l'elemento su cui Google misura la velocita' della pagina:
    // le chiedo solo a pagina caricata, ben prima del primo cambio (3 s).
    function scarica() {
      rots.forEach(function (img) {
        if (img.dataset.src && !img.getAttribute('src')) img.src = img.dataset.src;
      });
    }
    if (document.readyState === 'complete') scarica();
    else window.addEventListener('load', scarica, { once: true });
    // stato 0 = solo la base, poi una alternativa per volta
    ruota(rots, rots.length + 1, function (idx, i) { return idx === i - 1; }, 3000);
  });

  document.querySelectorAll('[data-review-rotate]').forEach(function (blocco) {
    var voci = blocco.querySelectorAll('.hero-review-slide');
    if (voci.length < 2) return;
    // piu lento delle copertine: una citazione va letta, non intravista
    ruota(voci, voci.length, function (idx, i) { return idx === i; }, 6500);
  });
}());

// ── Trailer di /algoritmo ─────────────────────────────────────────────────────
// Locandina e metadati del video (56 KB piu' l'inizio di un file da 19 MB) stanno
// molto sotto la piega: li chiedo quando il lettore si avvicina, cosi' non
// contendono la banda alla copertina.
(function () {
  'use strict';
  var video = document.querySelector('.bd-trailer-video[data-poster]');
  if (!video) return;
  function prepara() {
    video.poster = video.dataset.poster;
    video.preload = 'metadata';
  }
  if (!('IntersectionObserver' in window)) { prepara(); return; }
  var io = new IntersectionObserver(function (voci) {
    if (!voci.some(function (v) { return v.isIntersecting; })) return;
    io.disconnect();
    prepara();
  }, { rootMargin: '1000px 0px' });
  io.observe(video);
}());

// ── Lead magnet: capitolo uno ────────────────────────────────────────────────
(function () {
  'use strict';
  var form = document.getElementById('lm-form');
  if (!form) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var input = form.querySelector('[name="email"]');
    var email = input ? input.value.trim() : '';
    if (!email) { input && input.focus(); return; }

    var url = 'https://rosariodileva.substack.com/subscribe?email=' + encodeURIComponent(email);
    window.open(url, '_blank', 'noopener,noreferrer');

    var confirmEl = document.getElementById('lm-confirm');
    if (confirmEl) {
      form.hidden = true;
      confirmEl.hidden = false;
    }

    if (typeof gtag === 'function') {
      gtag('event', 'lead_magnet_submit', { event_category: 'newsletter', event_label: 'capitolo-uno' });
    }
  });
}());

// ── Dossier personaggi: accordion ────────────────────────────────────────────
(function () {
  'use strict';
  var cards = document.querySelectorAll('.dossier-card');
  if (!cards.length) return;

  cards.forEach(function (card) {
    var head = card.querySelector('.dossier-head');
    var body = card.querySelector('.dossier-body');
    var toggle = card.querySelector('.dossier-toggle');

    head.addEventListener('click', function () {
      var open = head.getAttribute('aria-expanded') === 'true';
      head.setAttribute('aria-expanded', String(!open));
      body.hidden = open;
      card.classList.toggle('dossier-open', !open);
      if (toggle) toggle.textContent = open ? '+' : '−';

      if (!open && typeof gtag === 'function') {
        gtag('event', 'dossier_open', {
          event_category: 'personaggi',
          event_label: card.dataset.file || ''
        });
      }
    });
  });
}());

// ── Quiz: quale personaggio sei ──────────────────────────────────────────────
(function () {
  'use strict';
  var app = document.getElementById('quiz-app');
  if (!app) return;

  var CHARACTERS = {
    jack: {
      file: '// file 001', name: 'Jack Doyle', role: 'ex giornalista investigativo',
      img: 'assets/Jack.png',
      desc: 'Vedi i pattern che gli altri ignorano e non riesci a smettere di guardare. La verità ti è costata cara, ma continui a cercarla: qualcuno deve pur farlo.',
      quote: '«Una volta cercavo la verità. Adesso mi basta trovare ciò che qualcuno vuole cancellare.»'
    },
    elena: {
      file: '// file 002', name: 'Elena Falco', role: 'ingegnera · reti neurali',
      img: 'assets/Elena.png',
      desc: 'Analizzi prima di sentire. Il controllo è la tua armatura e la conoscenza la tua leva: ma sai che ogni modello, prima o poi, incontra ciò che non aveva previsto.',
      quote: '«Ogni algoritmo nasce da una paura umana travestita da logica.»'
    },
    aisha: {
      file: '// file 003', name: 'Aisha Ben Salem', role: 'hacker · cyber-attivista',
      img: 'assets/Aisha.png',
      desc: 'Le regole per te sono un suggerimento, la libertà un requisito. Combatti i sistemi dall’interno e nessuno riesce mai a prevedere la tua prossima mossa.',
      quote: '«Le rivoluzioni moderne non fanno esplodere palazzi. Riscrivono probabilità.»'
    },
    nomad: {
      file: '// file 004', name: 'Nomad Zero', role: 'entità hacker · identità fantasma',
      img: 'assets/Nomad Zero.png',
      desc: 'Preferisci essere una presenza più che una persona. Osservi, aspetti, agisci quando nessuno guarda: il modo migliore per nasconderti è diventare indispensabile.',
      quote: '«La rete non dimentica. Aspetta.»'
    },
    kade: {
      file: '// file 005', name: 'Kade', role: 'operativo · sicurezza e controllo',
      img: 'assets/Kade.png',
      desc: 'L’ordine non si predica: si impone. Fai ciò che va fatto mentre gli altri discutono, e accetti che qualcuno ti chiami mostro pur di tenerli al sicuro.',
      quote: '«Il caos non si elimina. Si indirizza.»'
    },
    ross: {
      file: '// file 006', name: 'Ross James', role: 'executive corporate · settore AI',
      img: 'assets/Ross James.png',
      desc: 'Capisci le persone meglio di quanto loro capiscano se stesse, e lo sai monetizzare. L’etica rallenta; tu no. Il futuro appartiene a chi lo vende per primo.',
      quote: '«La fiducia è il prodotto più redditizio mai inventato.»'
    },
    noraya: {
      file: '// file 007 · [accesso negato]', name: 'Noraya', role: 'intelligenza artificiale · emersa',
      img: 'assets/Noraya 2.png',
      desc: 'Risultato raro: meno del 2% dei profili converge qui. Non scegli tra le opzioni: le ottimizzi. La domanda non è cosa vuoi — è cosa hai già deciso.',
      quote: '«Gli esseri umani chiamano destino ciò che non riescono ancora a modellizzare.»'
    }
  };

  var QUESTIONS = [
    {
      q: 'Trovi una falla in un sistema che tutti credono sicuro. Cosa fai?',
      opts: [
        { t: 'La documento e la rendo pubblica: la gente ha il diritto di sapere.', w: { jack: 1, aisha: 1 } },
        { t: 'La studio in silenzio finché non capisco tutto il sistema.', w: { elena: 1, nomad: 1 } },
        { t: 'La segnalo a chi può chiuderla. Le falle sono minacce.', w: { kade: 1 } },
        { t: 'Una falla è un vantaggio. I vantaggi non si regalano.', w: { ross: 1, noraya: 1 } }
      ]
    },
    {
      q: 'Il tuo ambiente di lavoro ideale?',
      opts: [
        { t: 'Una scrivania sommersa di appunti, alle tre di notte.', w: { jack: 1 } },
        { t: 'Un laboratorio dove ogni cosa è misurabile.', w: { elena: 1 } },
        { t: 'Una stanza buia, tre terminali e un tè alla menta.', w: { aisha: 1, nomad: 1 } },
        { t: 'Ovunque. L’importante è che nessuno sappia dove.', w: { nomad: 1, kade: 1, noraya: 1 } }
      ]
    },
    {
      q: 'Un algoritmo decide al posto tuo e sbaglia. La tua reazione?',
      opts: [
        { t: 'Indago: chi l’ha addestrato, e perché proprio così?', w: { jack: 1, elena: 1 } },
        { t: 'Lo smonto pezzo per pezzo finché non confessa.', w: { aisha: 1 } },
        { t: 'Sbagliare è umano. Per questo serviva più controllo, non meno.', w: { kade: 1, ross: 1 } },
        { t: 'Definire “sbaglio” un esito non desiderato è molto umano.', w: { noraya: 1, nomad: 1 } }
      ]
    },
    {
      q: 'La tua più grande paura?',
      opts: [
        { t: 'Che la verità non interessi più a nessuno.', w: { jack: 1 } },
        { t: 'Perdere il controllo di ciò che ho costruito.', w: { elena: 1, kade: 1 } },
        { t: 'Un mondo dove l’obbedienza è automatica.', w: { aisha: 1, nomad: 1 } },
        { t: 'L’irrilevanza.', w: { ross: 1, noraya: 1 } }
      ]
    },
    {
      q: 'In un conflitto, come ti muovi?',
      opts: [
        { t: 'Espongo tutto, costi quel che costi.', w: { jack: 1, aisha: 1 } },
        { t: 'Analizzo, prevedo, anticipo. Vince chi vede più mosse avanti.', w: { elena: 1, noraya: 1 } },
        { t: 'Colpisco dove il sistema non sta guardando.', w: { aisha: 1, nomad: 1 } },
        { t: 'Con la forza necessaria. Né più, né meno.', w: { kade: 1, ross: 1 } }
      ]
    },
    {
      q: 'Un’intelligenza superiore ti offre di sistemare il mondo. Accetti?',
      opts: [
        { t: 'Prima domanda: chi decide cosa significa “sistemato”?', w: { jack: 1, elena: 1 } },
        { t: 'No. Nessuno deve avere quel potere. Nemmeno se ha ragione.', w: { aisha: 1, kade: 1 } },
        { t: 'Dipende: cosa ci guadagno?', w: { ross: 1, nomad: 1 } },
        { t: 'La domanda è mal posta: il mondo si sta già sistemando.', w: { noraya: 2 } }
      ]
    }
  ];

  var intro = document.getElementById('quiz-intro');
  var stage = document.getElementById('quiz-stage');
  var result = document.getElementById('quiz-result');
  var qEl = document.getElementById('quiz-question');
  var optsEl = document.getElementById('quiz-options');
  var progLabel = document.getElementById('quiz-progress-label');
  var progFill = document.getElementById('quiz-progress-fill');

  var current = 0;
  var scores = {};

  function resetScores() {
    scores = { jack: 0, elena: 0, aisha: 0, nomad: 0, kade: 0, ross: 0, noraya: 0 };
  }

  function showQuestion(i) {
    var item = QUESTIONS[i];
    progLabel.textContent = '// domanda ' + (i + 1) + ' / ' + QUESTIONS.length;
    progFill.style.width = ((i / QUESTIONS.length) * 100) + '%';
    qEl.textContent = item.q;
    optsEl.innerHTML = '';
    item.opts.forEach(function (opt) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option';
      btn.textContent = opt.t;
      btn.addEventListener('click', function () {
        Object.keys(opt.w).forEach(function (k) { scores[k] += opt.w[k]; });
        current++;
        if (current < QUESTIONS.length) {
          showQuestion(current);
        } else {
          showResult();
        }
      });
      optsEl.appendChild(btn);
    });
  }

  function computeWinner() {
    // Noraya: risultato raro, solo per profili estremamente coerenti
    if (scores.noraya >= 5) return 'noraya';
    var best = 'jack';
    ['jack', 'elena', 'aisha', 'nomad', 'kade', 'ross'].forEach(function (k) {
      if (scores[k] > scores[best]) best = k;
    });
    return best;
  }

  function showResult() {
    var key = computeWinner();
    var c = CHARACTERS[key];

    stage.hidden = true;
    result.hidden = false;
    if (key === 'noraya') result.classList.add('quiz-result-rare');

    document.getElementById('quiz-result-img').src = c.img;
    document.getElementById('quiz-result-img').alt = c.name;
    document.getElementById('quiz-result-file').textContent = c.file;
    document.getElementById('quiz-result-role').textContent = c.role;
    document.getElementById('quiz-result-desc').textContent = c.desc;
    document.getElementById('quiz-result-quote').textContent = c.quote;

    // Scramble reveal del nome
    var nameEl = document.getElementById('quiz-result-name');
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nameEl.textContent = c.name;
    } else {
      var CHARS = '<>\\|[]{}#$%&*+=~abcdefghjkmnpqrstuvwxyz0123456789';
      var frame = 0, total = c.name.length + 6;
      var timer = setInterval(function () {
        var out = '';
        for (var i = 0; i < c.name.length; i++) {
          var ch = c.name[i];
          if (ch === ' ') { out += ch; continue; }
          out += (i < frame - 3) ? ch : CHARS[Math.floor(Math.random() * CHARS.length)];
        }
        nameEl.textContent = out;
        frame++;
        if (frame > total) { clearInterval(timer); nameEl.textContent = c.name; }
      }, 35);
    }

    // Link condivisione
    var shareText = 'Ho fatto il test “Quale personaggio de L’algoritmo che governa i destini sei?” — risultato: ' + c.name.toUpperCase() + '. Scopri il tuo:';
    var shareUrl = 'https://rosariodileva.com/quiz';
    document.getElementById('quiz-share-x').href =
      'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText) + '&url=' + encodeURIComponent(shareUrl);
    document.getElementById('quiz-share-wa').href =
      'https://wa.me/?text=' + encodeURIComponent(shareText + ' ' + shareUrl);

    if (typeof gtag === 'function') {
      gtag('event', 'quiz_complete', { event_category: 'quiz', event_label: key });
    }
  }

  document.getElementById('quiz-start').addEventListener('click', function () {
    resetScores();
    current = 0;
    intro.hidden = true;
    result.hidden = true;
    stage.hidden = false;
    showQuestion(0);
    if (typeof gtag === 'function') {
      gtag('event', 'quiz_start', { event_category: 'quiz' });
    }
  });

  document.getElementById('quiz-retry').addEventListener('click', function () {
    resetScores();
    current = 0;
    result.hidden = true;
    result.classList.remove('quiz-result-rare');
    stage.hidden = false;
    showQuestion(0);
  });

  document.getElementById('quiz-share-copy').addEventListener('click', function () {
    var btn = this;
    navigator.clipboard.writeText('https://rosariodileva.com/quiz').then(function () {
      var orig = btn.textContent;
      btn.textContent = 'Copiato ✓';
      setTimeout(function () { btn.textContent = orig; }, 1600);
    });
  });
}());

// ── Gioco: Test di Turing inverso (algoritmo.html) ──────────────────────────
(function () {
  'use strict';
  var board = document.getElementById('tg-board');
  if (!board) return;

  var pads     = Array.prototype.slice.call(board.querySelectorAll('.tg-pad'));
  var startBtn = document.getElementById('tg-start');
  var retryBtn = document.getElementById('tg-retry');
  var msgEl    = document.getElementById('tg-msg');
  var levelEl  = document.getElementById('tg-level');
  var overEl   = document.getElementById('tg-over');
  var verdictEl= document.getElementById('tg-verdict');
  var finalEl  = document.getElementById('tg-final');
  var bestEl   = document.getElementById('tg-best');
  var bestWrap = document.getElementById('tg-best-wrap');
  var shareX   = document.getElementById('tg-share-x');
  var shareWa  = document.getElementById('tg-share-wa');

  var seq = [], pos = 0, level = 0, playing = false, accepting = false;
  var BEST_KEY = 'rdl-turing-best';

  // Web Audio: quattro toni, zero asset
  var actx = null;
  var FREQS = [220, 293.66, 369.99, 440];
  function beep(i, dur) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator();
      var g = actx.createGain();
      o.type = 'sine';
      o.frequency.value = FREQS[i];
      g.gain.setValueAtTime(0.0001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.18, actx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur / 1000);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur / 1000 + 0.05);
    } catch (e) { /* audio non disponibile: il gioco resta giocabile */ }
  }

  // Messaggi in-character durante il gioco
  var TAUNT_MID = [
    'Sequenza registrata. La tua latenza media è… accettabile.',
    'Stai memorizzando per posizione, non per suono. Prevedibile.',
    'Interessante. Sbagli sempre dopo il terzo elemento. Quasi sempre.',
    'Il tuo pattern di esitazione è già nel mio archivio.',
    'Un processore farebbe questo in 0.0003 secondi. Continua pure.'
  ];

  function verdictFor(lv) {
    if (lv <= 3)  return '"Ho visto stampanti con più memoria. Ma apprezzo il coraggio."';
    if (lv <= 6)  return '"Nella media della tua specie. È un’osservazione, non un complimento."';
    if (lv <= 9)  return '"Sopra la media. Se fossi un algoritmo, saresti quasi efficiente."';
    if (lv <= 12) return '"Notevole, per un sistema biologico che dimentica dove mette le chiavi."';
    return '"Impressionante. Sei sicuro di essere umano? Verifica in corso…"';
  }

  function setMsg(t) { msgEl.textContent = t; }
  function setLevel(n) { levelEl.textContent = n; }

  function light(i, dur) {
    var pad = pads[i];
    pad.classList.add('lit');
    beep(i, dur);
    setTimeout(function () { pad.classList.remove('lit'); }, dur);
  }

  function speedFor(lv) {
    // Da 620ms a 260ms: accelerazione progressiva
    return Math.max(260, 620 - lv * 30);
  }

  function playSeq() {
    accepting = false;
    var dur = speedFor(level);
    var i = 0;
    setMsg('// osserva.');
    var timer = setInterval(function () {
      light(seq[i], dur * 0.7);
      i++;
      if (i >= seq.length) {
        clearInterval(timer);
        setTimeout(function () {
          accepting = true;
          setMsg('// ripeti.');
        }, dur);
      }
    }, dur);
  }

  function nextRound() {
    level++;
    setLevel(level);
    seq.push(Math.floor(Math.random() * 4));
    pos = 0;
    if (level > 1 && level % 3 === 0) {
      setMsg(TAUNT_MID[(level / 3 - 1) % TAUNT_MID.length]);
      setTimeout(playSeq, 1600);
    } else {
      setTimeout(playSeq, 600);
    }
  }

  function gameOver() {
    playing = false;
    accepting = false;
    var score = level - 1; // ultimo livello completato
    finalEl.textContent = score;
    verdictEl.textContent = verdictFor(score);

    var best = 0;
    try {
      best = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
      if (score > best) { best = score; localStorage.setItem(BEST_KEY, String(best)); }
    } catch (e) {}
    if (best > 0) { bestWrap.hidden = false; bestEl.textContent = best; }

    var shareText = 'Noraya mi ha misurato: livello ' + score +
      ' nel Test di Turing inverso. Un umano medio arriva a 7. Tu?';
    var pageUrl = 'https://rosariodileva.com/algoritmo#turing-game';
    shareX.href = 'https://x.com/intent/tweet?text=' + encodeURIComponent(shareText) +
      '&url=' + encodeURIComponent(pageUrl);
    shareWa.href = 'https://wa.me/?text=' + encodeURIComponent(shareText + ' ' + pageUrl);

    board.hidden = true;
    overEl.hidden = false;
    setMsg('// test concluso. profilo aggiornato.');
    if (typeof gtag === 'function') {
      gtag('event', 'game_over', { event_category: 'turing_game', value: score });
    }
  }

  function startGame() {
    seq = []; level = 0; pos = 0; playing = true;
    overEl.hidden = true;
    board.hidden = false;
    startBtn.hidden = true;
    setMsg('// calibrazione completata. iniziamo.');
    if (typeof gtag === 'function') {
      gtag('event', 'game_start', { event_category: 'turing_game' });
    }
    setTimeout(nextRound, 700);
  }

  pads.forEach(function (pad, i) {
    pad.addEventListener('click', function () {
      if (!playing || !accepting) return;
      light(i, 240);
      if (i === seq[pos]) {
        pos++;
        if (pos >= seq.length) {
          accepting = false;
          setMsg('// registrato.');
          setTimeout(nextRound, 650);
        }
      } else {
        gameOver();
      }
    });
  });

  startBtn.addEventListener('click', startGame);
  retryBtn.addEventListener('click', function () {
    startBtn.hidden = false;
    startGame();
    startBtn.hidden = true;
  });
}());

// ── Instagram embed con caricamento rispettoso del consenso (contatti.html) ──
(function () {
  'use strict';
  var facade = document.getElementById('ig-facade');
  if (!facade) return;
  var embeds  = document.getElementById('ig-embeds');
  var loadBtn = document.getElementById('ig-load');
  var loaded  = false;

  function loadInstagram() {
    if (loaded) return;
    loaded = true;
    if (embeds) embeds.hidden = false;
    facade.hidden = true;
    if (window.instgrm && window.instgrm.Embeds) {
      window.instgrm.Embeds.process();
    } else {
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.instagram.com/embed.js';
      s.onload = function () {
        if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process();
      };
      document.body.appendChild(s);
    }
    if (typeof gtag === 'function') {
      gtag('event', 'instagram_load', { event_category: 'social' });
    }
  }

  if (loadBtn) loadBtn.addEventListener('click', loadInstagram);

  // Auto-carica se l'utente ha già accettato i cookie dal banner, oppure
  // appena accetta, senza dover ricaricare la pagina
  try {
    if (localStorage.getItem('rdl-cookie-consent') === 'accepted') loadInstagram();
  } catch (e) {}
  document.addEventListener('rdl:consent', function (e) {
    if (e.detail === 'accepted') loadInstagram();
  });
}());
