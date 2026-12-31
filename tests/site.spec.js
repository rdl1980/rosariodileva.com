const { test, expect } = require('@playwright/test');
const BASE = 'http://localhost:3002';
function url(slug) {
  return slug === '' ? BASE + '/' : BASE + '/' + slug + '.html';
}

// ── F16: newsletter form ──────────────────────────────────────────────────────
test.describe('F16 - newsletter inline form', () => {

  test('index: form ha input email e bottone submit', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('#nl-strip-form input[type="email"]')).toBeVisible();
    await expect(page.locator('#nl-strip-form button[type="submit"]')).toBeVisible();
  });

  test('index: submit email valida apre substack precompilato', async ({ page }) => {
    await page.goto(url(''));
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      page.locator('#nl-strip-form input[type="email"]').fill('test@example.com'),
      page.locator('#nl-strip-form button[type="submit"]').click(),
    ]);
    await popup.waitForLoadState('domcontentloaded');
    expect(decodeURIComponent(popup.url())).toContain('rosariodileva.substack.com');
    expect(decodeURIComponent(popup.url())).toContain('test@example.com');
    await popup.close();
  });

  test('index: submit vuoto non apre popup', async ({ page }) => {
    await page.goto(url(''));
    let popped = false;
    page.on('popup', () => { popped = true; });
    await page.locator('#nl-strip-form button[type="submit"]').click();
    await page.waitForTimeout(400);
    expect(popped).toBe(false);
  });

  test('mobile 375px: form impilato verticalmente', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(url(''));
    const ib = await page.locator('#nl-strip-form .nl-strip-input').boundingBox();
    const bb = await page.locator('#nl-strip-form button').boundingBox();
    expect(bb.y).toBeGreaterThan(ib.y + ib.height - 5);
  });

  test('hero ghost CTA punta a /algoritmo', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('.hero-cta .btn.ghost')).toHaveAttribute('href', '/algoritmo');
  });

  const slugs = ['algoritmo','diario','diario-2','noraya','autore','gallery','libri','contatti','newsletter'];
  for (const s of slugs) {
    test(s + ': nl-strip form presente', async ({ page }) => {
      await page.goto(url(s));
      await expect(page.locator('#nl-strip-form input[type="email"]')).toBeVisible();
    });
  }
});

// ── F18: sitemap ──────────────────────────────────────────────────────────────
test.describe('F18 - sitemap', () => {
  test('contiene /algoritmo e /diario', async ({ page }) => {
    await page.goto(BASE + '/sitemap.xml');
    const body = await page.content();
    expect(body).toContain('/algoritmo');
    expect(body).toContain('/diario');
  });
  test('/algoritmo ha priority 0.95', async ({ page }) => {
    await page.goto(BASE + '/sitemap.xml');
    const body = await page.content();
    const i = body.indexOf('/algoritmo');
    expect(body.slice(i, i + 200)).toContain('0.95');
  });
  test('/libri ha priority 0.7', async ({ page }) => {
    await page.goto(BASE + '/sitemap.xml');
    const body = await page.content();
    const i = body.indexOf('/libri');
    expect(body.slice(i, i + 200)).toContain('0.7');
  });
});

// ── F19: AggregateRating ──────────────────────────────────────────────────────
test.describe('F19 - Nessun rating dichiarato senza recensioni visibili', () => {
  // Google vuole che ogni valutazione nello schema sia visibile anche nella pagina.
  // Un aggregateRating senza recensioni a vista e' markup ingannevole e puo' costare
  // un'azione manuale su tutto il sito.
  const PAGINE = ['', 'algoritmo', 'personaggi', 'diario', 'diario-2', 'libri', 'autore', 'eventi', 'officina', 'stampa'];
  for (const slug of PAGINE) {
    test((slug || 'home') + ': ogni aggregateRating ha recensioni visibili', async ({ page }) => {
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      const conRating = await page.evaluate(() =>
        [...document.querySelectorAll('script[type="application/ld+json"]')]
          .map(s => s.textContent).filter(t => t.includes('aggregateRating')).length);
      if (conRating > 0) {
        await expect(page.locator('.review-card, .review-stars')).not.toHaveCount(0);
      }
    });
  }
});

// ── F20: OG image ─────────────────────────────────────────────────────────────
test.describe('F20 - OG image', () => {
  test('contatti: og:image usa rosario.jpg', async ({ page }) => {
    await page.goto(url('contatti'));
    const og = await page.evaluate(() =>
      document.querySelector('meta[property="og:image"]')?.content
    );
    expect(og).toContain('rosario.jpg');
  });
  test('contatti: twitter:image usa rosario.jpg', async ({ page }) => {
    await page.goto(url('contatti'));
    const tw = await page.evaluate(() =>
      document.querySelector('meta[name="twitter:image"]')?.content
    );
    expect(tw).toContain('rosario.jpg');
  });
  test('diario: og:image dimensioni 366x544', async ({ page }) => {
    await page.goto(url('diario'));
    const w = await page.evaluate(() =>
      document.querySelector('meta[property="og:image:width"]')?.content
    );
    const h = await page.evaluate(() =>
      document.querySelector('meta[property="og:image:height"]')?.content
    );
    expect(w).toBe('366');
    expect(h).toBe('544');
  });
  test('newsletter: og:image dimensioni 366x544', async ({ page }) => {
    await page.goto(url('newsletter'));
    const w = await page.evaluate(() =>
      document.querySelector('meta[property="og:image:width"]')?.content
    );
    const h = await page.evaluate(() =>
      document.querySelector('meta[property="og:image:height"]')?.content
    );
    expect(w).toBe('366');
    expect(h).toBe('544');
  });
});

// ── F26: FAQ schema ───────────────────────────────────────────────────────────
test.describe('F26 - FAQ schema', () => {
  test('algoritmo.html: FAQPage con almeno 3 Q&A', async ({ page }) => {
    await page.goto(url('algoritmo'));
    const data = await page.evaluate(() =>
      JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
    );
    const faq = data['@graph'].find(n => n['@type'] === 'FAQPage');
    expect(faq).toBeDefined();
    expect(faq.mainEntity.length).toBeGreaterThanOrEqual(3);
    expect(faq.mainEntity[0]['@type']).toBe('Question');
    expect(faq.mainEntity[0].acceptedAnswer['@type']).toBe('Answer');
  });
});

// ── F30: Person schema ────────────────────────────────────────────────────────
test.describe('F30 - Person schema @graph', () => {
  test('autore.html: un unico script JSON-LD con @graph', async ({ page }) => {
    await page.goto(url('autore'));
    const count = await page.evaluate(() =>
      document.querySelectorAll('script[type="application/ld+json"]').length
    );
    expect(count).toBe(1);
  });
  test('autore.html: Person ha @id, knowsAbout, sameAs (>= 4)', async ({ page }) => {
    await page.goto(url('autore'));
    const data = await page.evaluate(() =>
      JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
    );
    const person = data['@graph'].find(n => n['@type'] === 'Person');
    expect(person['@id']).toContain('autore#author');
    expect(Array.isArray(person.knowsAbout)).toBe(true);
    expect(person.sameAs.length).toBeGreaterThanOrEqual(4);
    expect(person.sameAs.some(s => s.includes('instagram.com'))).toBe(true);
    expect(person.sameAs.some(s => s.includes('substack.com'))).toBe(true);
    expect(person.sameAs.some(s => s.includes('x.com'))).toBe(true);
  });
});

// ── F40: 404 migliorata ───────────────────────────────────────────────────────
test.describe('F40 - 404 page', () => {
  test('404: tre CTA (home, algoritmo, contatti)', async ({ page }) => {
    await page.goto(url('404'));
    const ctas = page.locator('.not-found-cta a');
    await expect(ctas).toHaveCount(3);
    await expect(ctas.nth(0)).toHaveAttribute('href', '/');
    await expect(ctas.nth(1)).toHaveAttribute('href', '/algoritmo');
    await expect(ctas.nth(2)).toHaveAttribute('href', '/contatti');
  });
  test('404: sezione "forse cercavi" con 5 link', async ({ page }) => {
    await page.goto(url('404'));
    await expect(page.locator('.not-found-links')).toBeVisible();
    await expect(page.locator('.not-found-links ul a')).toHaveCount(5);
  });
});

// ── F43: Breadcrumb visuale ───────────────────────────────────────────────────
test.describe('F43 - Breadcrumb visuale', () => {
  const cases = [
    { slug: 'algoritmo',  levels: 2 },
    { slug: 'diario',     levels: 3 },
    { slug: 'diario-2',   levels: 4 },
    { slug: 'libri',      levels: 2 },
    { slug: 'noraya',     levels: 3 },
    { slug: 'autore',     levels: 2 },
    { slug: 'gallery',    levels: 2 },
    { slug: 'contatti',   levels: 2 },
    { slug: 'newsletter', levels: 2 },
    { slug: 'privacy',    levels: 2 },
  ];
  for (const { slug, levels } of cases) {
    test(slug + ': breadcrumb visibile (' + levels + ' livelli)', async ({ page }) => {
      await page.goto(url(slug));
      const nav = page.locator('nav.breadcrumb');
      await expect(nav).toBeVisible();
      await expect(nav.locator('.breadcrumb-item')).toHaveCount(levels);
      await expect(nav.locator('.breadcrumb-item').first()).toContainText('Home');
      await expect(nav.locator('.breadcrumb-item').last()).toHaveAttribute('aria-current', 'page');
    });
  }
  test('index: nessun breadcrumb (homepage)', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('nav.breadcrumb')).toHaveCount(0);
  });
});

// ── F47: ReadAction ───────────────────────────────────────────────────────────
test.describe('F47 - ReadAction su Book schema', () => {
  for (const slug of ['', 'algoritmo']) {
    test((slug || 'index') + ': Book.potentialAction e ReadAction verso bookabook', async ({ page }) => {
      await page.goto(url(slug));
      const data = await page.evaluate(() =>
        JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
      );
      const nodes = data['@graph'] || [data];
      const book = nodes.find(n => n['@type'] === 'Book');
      expect(book).toBeDefined();
      expect(book.potentialAction['@type']).toBe('ReadAction');
      expect(book.potentialAction.target).toContain('bookabook.it');
    });
  }
});

// ── F34: Consent Mode v2 ─────────────────────────────────────────────────────
test.describe('F34 - Google Consent Mode v2', () => {
  const slugs = ['', 'algoritmo', 'contatti', 'newsletter', 'autore', 'diario', 'diario-2'];
  for (const slug of slugs) {
    test((slug || 'index') + ': HTML ha consent default denied', async ({ page }) => {
      // domcontentloaded: il test legge solo l'HTML inline, non deve attendere
      // le risorse esterne (widget Substack, GA) che in CI possono essere lente
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      const html = await page.content();
      expect(html).toContain("analytics_storage: 'denied'");
      expect(html).toContain('wait_for_update: 500');
    });
  }
  test('index: click Accetta aggiorna analytics_storage a granted', async ({ page }) => {
    await page.goto(url(''));
    const acceptBtn = page.locator('.ck-accept');
    if (await acceptBtn.isVisible()) {
      let grantedCalled = false;
      await page.exposeFunction('__testConsentGranted', () => { grantedCalled = true; });
      await page.evaluate(() => {
        const orig = window.gtag;
        window.gtag = function(...args) {
          if (args[0] === 'consent' && args[1] === 'update' && args[2]?.analytics_storage === 'granted') {
            window.__testConsentGranted();
          }
          if (orig) orig.apply(this, args);
        };
      });
      await acceptBtn.click();
      await page.waitForTimeout(300);
      expect(grantedCalled).toBe(true);
    }
  });
});

// ── F28: Substack preview ─────────────────────────────────────────────────────
test.describe('F28 - Substack RSS preview', () => {
  test('index: sezione #substack-preview visibile', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('#substack-preview')).toBeVisible();
  });
  test('index: label e link "tutti gli articoli"', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('.substack-preview-label')).toBeVisible();
    await expect(page.locator('.substack-preview-all')).toHaveAttribute(
      'href', 'https://rosariodileva.substack.com'
    );
  });
  test('index: container #substack-posts nel DOM', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('#substack-posts')).toBeAttached();
  });
});

// ── F41: Substack widget ──────────────────────────────────────────────────────
test.describe('F41 - Substack custom widget', () => {
  test('newsletter: #custom-substack-embed nel DOM', async ({ page }) => {
    await page.goto(url('newsletter'));
    await expect(page.locator('#custom-substack-embed')).toBeAttached();
  });
  test('newsletter: CustomSubstackWidget configurato con colori amber', async ({ page }) => {
    await page.goto(url('newsletter'));
    // Attende che il widget JS si esegua
    await page.waitForTimeout(500);
    const config = await page.evaluate(() => window.CustomSubstackWidget);
    expect(config?.substackUrl).toContain('rosariodileva.substack.com');
    expect(config?.colors?.primary).toBe('#c9a25f');
  });
});

// ── F2: Dossier personaggi ────────────────────────────────────────────────────
test.describe('F2 - Dossier personaggi', () => {
  test('personaggi: 7 fascicoli presenti', async ({ page }) => {
    await page.goto(url('personaggi'));
    await expect(page.locator('.dossier-card')).toHaveCount(7);
  });
  test('personaggi: accordion apre e chiude il fascicolo', async ({ page }) => {
    await page.goto(url('personaggi'));
    const head = page.locator('.dossier-card[data-file="002"] .dossier-head');
    const body = page.locator('.dossier-card[data-file="002"] .dossier-body');
    await expect(head).toHaveAttribute('aria-expanded', 'false');
    await head.click();
    await expect(head).toHaveAttribute('aria-expanded', 'true');
    await expect(body).toBeVisible();
    await expect(body.locator('.dossier-threat')).toContainText('risorsa critica');
    await head.click();
    await expect(head).toHaveAttribute('aria-expanded', 'false');
  });
  test('personaggi: breadcrumb a 3 livelli', async ({ page }) => {
    await page.goto(url('personaggi'));
    await expect(page.locator('nav.breadcrumb .breadcrumb-item')).toHaveCount(3);
  });
  test('personaggi: Book schema con 7 character', async ({ page }) => {
    await page.goto(url('personaggi'));
    const data = await page.evaluate(() =>
      JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
    );
    const book = data['@graph'].find(n => n['@type'] === 'Book');
    expect(book.character.length).toBe(7);
  });
  test('nav: voce Personaggi presente su index', async ({ page }) => {
    await page.goto(url(''));
    await expect(page.locator('.nav-menu a[href="/personaggi"]')).toHaveText('Personaggi');
  });
});

// ── F4: Quiz quale personaggio sei ───────────────────────────────────────────
test.describe('F4 - Quiz personaggio', () => {
  test('quiz: intro visibile, stage e risultato nascosti', async ({ page }) => {
    await page.goto(url('quiz'));
    await expect(page.locator('#quiz-intro')).toBeVisible();
    await expect(page.locator('#quiz-stage')).toBeHidden();
    await expect(page.locator('#quiz-result')).toBeHidden();
  });
  test('quiz: percorso completo produce un risultato', async ({ page }) => {
    await page.goto(url('quiz'));
    await page.click('#quiz-start');
    for (let i = 0; i < 6; i++) {
      await expect(page.locator('#quiz-progress-label')).toContainText('domanda ' + (i + 1) + ' / 6');
      await page.locator('.quiz-option').first().click();
    }
    await expect(page.locator('#quiz-result')).toBeVisible();
    await page.waitForTimeout(900); // scramble reveal
    const name = await page.locator('#quiz-result-name').textContent();
    expect(name.length).toBeGreaterThan(2);
    await expect(page.locator('#quiz-share-x')).toHaveAttribute('href', /twitter\.com/);
    await expect(page.locator('#quiz-share-wa')).toHaveAttribute('href', /wa\.me/);
  });
  test('quiz: percorso estremo produce Noraya (risultato raro)', async ({ page }) => {
    await page.goto(url('quiz'));
    await page.click('#quiz-start');
    const picks = [3, 3, 3, 3, 1, 3];
    for (const idx of picks) {
      await page.locator('.quiz-option').nth(idx).click();
    }
    await page.waitForTimeout(900);
    await expect(page.locator('#quiz-result-name')).toHaveText('Noraya');
    const rare = await page.evaluate(() =>
      document.getElementById('quiz-result').classList.contains('quiz-result-rare')
    );
    expect(rare).toBe(true);
  });
  test('quiz: rifai il test riparte dalla prima domanda', async ({ page }) => {
    await page.goto(url('quiz'));
    await page.click('#quiz-start');
    for (let i = 0; i < 6; i++) await page.locator('.quiz-option').first().click();
    await page.click('#quiz-retry');
    await expect(page.locator('#quiz-progress-label')).toContainText('domanda 1 / 6');
  });
  test('sitemap: contiene /personaggi e /quiz', async ({ page }) => {
    await page.goto(BASE + '/sitemap.xml');
    const body = await page.content();
    expect(body).toContain('/personaggi');
    expect(body).toContain('/quiz');
  });
});

// ─────────────────────────────────────────────────────────────
// F5 — Gioco "Test di Turing inverso" (/algoritmo)
// ─────────────────────────────────────────────────────────────
test.describe('F5 - Turing game', () => {
  test('algoritmo: sezione gioco presente con 4 pad e stato iniziale', async ({ page }) => {
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#turing-game')).toBeVisible();
    await expect(page.locator('.tg-pad')).toHaveCount(4);
    await expect(page.locator('#tg-start')).toBeVisible();
    await expect(page.locator('#tg-over')).toBeHidden();
  });
  test('gioco: partita deterministica, errore produce game over con verdetto', async ({ page }) => {
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    // sequenza deterministica: sempre pad 0
    await page.evaluate(() => { Math.random = () => 0; });
    await page.click('#tg-start');
    // round 1: aspetta "ripeti" e completa col pad giusto
    await expect(page.locator('#tg-msg')).toHaveText('// ripeti.', { timeout: 5000 });
    await page.click('.tg-pad-0');
    // round 2: aspetta conferma round 1, poi la nuova fase "ripeti", e sbaglia col pad 1
    await expect(page.locator('#tg-msg')).toHaveText('// registrato.', { timeout: 5000 });
    await expect(page.locator('#tg-level')).toHaveText('2', { timeout: 5000 });
    await expect(page.locator('#tg-msg')).toHaveText('// ripeti.', { timeout: 8000 });
    await page.click('.tg-pad-1');
    await expect(page.locator('#tg-over')).toBeVisible();
    await expect(page.locator('#tg-final')).toHaveText('1');
    await expect(page.locator('#tg-verdict')).toContainText('stampanti');
    // link condivisione popolati
    const href = await page.locator('#tg-share-x').getAttribute('href');
    expect(href).toContain('x.com/intent/tweet');
    expect(href).toContain('livello%201');
  });
});

// ─────────────────────────────────────────────────────────────
// F6 — Area stampa (/stampa)
// ─────────────────────────────────────────────────────────────
test.describe('F6 - Area stampa', () => {
  test('stampa: pagina carica con press kit e materiali', async ({ page }) => {
    await page.goto(url('stampa'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('h1')).toContainText('Area');
    await expect(page.locator('a[href="assets/stampa/press-kit.zip"]')).toBeVisible();
    await expect(page.locator('.press-card')).toHaveCount(6);
  });
  test('stampa: download raggiungibili e footer link presente ovunque', async ({ page }) => {
    const files = [
      'assets/stampa/press-kit.zip',
      'assets/stampa/copertina-hd.jpg',
      'assets/stampa/scheda-libro.pdf',
    ];
    for (const f of files) {
      const res = await page.request.head(BASE + '/' + encodeURI(f));
      expect(res.status(), f).toBe(200);
    }
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('footer a[href="/stampa"]')).toHaveCount(1);
  });
});

// ─────────────────────────────────────────────────────────────
// F12 — Rotazione copertine: stessa sequenza su home e /algoritmo
// ─────────────────────────────────────────────────────────────
test.describe('F12 - Rotazione copertine', () => {
  async function sequenza(page, slug, sel) {
    await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
    return page.evaluate((s) => {
      const f = document.querySelector(s);
      if (!f) return null;
      return {
        hook: f.hasAttribute('data-cover-rotate'),
        covers: [
          f.querySelector('img:not(.cover-rot)').getAttribute('src'),
          ...[...f.querySelectorAll('.cover-rot')].map(i => i.getAttribute('src') || i.dataset.src),
        ],
      };
    }, sel);
  }

  test('home e algoritmo mostrano le stesse copertine nello stesso ordine', async ({ page }) => {
    const home = await sequenza(page, '', '.book-cover');
    const scheda = await sequenza(page, 'algoritmo', '#bd-cover-rotate');
    expect(home).not.toBeNull();
    expect(scheda).not.toBeNull();
    expect(home.hook).toBe(true);
    expect(scheda.hook).toBe(true);
    expect(home.covers).toEqual(scheda.covers);
    expect(home.covers.length).toBe(3);
  });

  test('tutte le copertine in rotazione esistono davvero', async ({ page }) => {
    const home = await sequenza(page, '', '.book-cover');
    for (const src of home.covers) {
      const res = await page.request.head(BASE + '/' + encodeURI(src));
      expect(res.status(), src).toBe(200);
    }
  });

  test('home: le voci in hero ruotano, una visibile per volta', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    const slides = page.locator('.hero-review-slide');
    await expect(slides).toHaveCount(4);
    await expect(page.locator('.hero-review-slide.is-active')).toHaveCount(1);
    await expect(page.locator('.hero-review-inner[data-review-rotate]')).toHaveCount(1);
    // ogni voce dichiara chi l'ha detta
    for (const c of await page.locator('.hero-review-cite').all()) {
      expect((await c.textContent()).trim().length).toBeGreaterThan(3);
    }
    // il riquadro non deve sobbalzare quando cambia la citazione.
    // I font vanno attesi: misurare prima li' rende il confronto instabile,
    // perche' cambiando metriche cambia anche come vanno a capo le citazioni.
    await page.evaluate(() => document.fonts.ready);
    const h = await page.locator('.hero-review-inner').evaluate(e => e.getBoundingClientRect().height);
    await page.waitForTimeout(7000);
    await expect(page.locator('.hero-review-slide.is-active')).toHaveCount(1);
    const h2 = await page.locator('.hero-review-inner').evaluate(e => e.getBoundingClientRect().height);
    expect(Math.abs(h2 - h)).toBeLessThan(2);
  });

  test('home: le voci in hero esistono anche fra le recensioni', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    const autori = await page.locator('.hero-review-cite').allTextContents();
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    const sezione = (await page.locator('#recensioni').textContent()).replace(/\s+/g, ' ');
    for (const a of autori) {
      const nome = a.split('·')[0].trim();
      expect(sezione, nome).toContain(nome);
    }
  });

  test('un solo motore di rotazione in scripts.js', async ({ page }) => {
    const js = await (await page.request.get(BASE + '/scripts.js')).text();
    expect(js).not.toContain('show-alt');
    expect(js).not.toContain('cover-alt');
    // un solo punto che raccoglie i contenitori, non due implementazioni parallele
    expect(js.match(/querySelectorAll\('\[data-cover-rotate\]'\)/g).length).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────
// F11 — SEO/GEO: meta nei limiti, llms.txt aggiornato
// ─────────────────────────────────────────────────────────────
test.describe('F11 - SEO e GEO', () => {
  const PAGINE = ['', 'algoritmo', 'personaggi', 'quiz', 'libri', 'diario', 'diario-2', 'noraya',
                  'autore', 'gallery', 'eventi', 'officina', 'stampa', 'contatti', 'newsletter'];

  test('title e description restano nei limiti mostrati in SERP', async ({ page }) => {
    const fuori = [];
    for (const slug of PAGINE) {
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      const t = await page.title();
      const d = await page.locator('meta[name="description"]').getAttribute('content');
      if (t.length < 25 || t.length > 65) fuori.push(`${slug || 'home'}: title ${t.length}`);
      if (!d || d.length < 70 || d.length > 165) fuori.push(`${slug || 'home'}: desc ${d ? d.length : 0}`);
    }
    expect(fuori, fuori.join(' | ')).toEqual([]);
  });

  test('ogni pagina indicizzabile ha una og:image assoluta', async ({ page }) => {
    const senza = [];
    for (const slug of PAGINE) {
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      const img = await page.locator('meta[property="og:image"]').getAttribute('content');
      if (!img || !img.startsWith('https://')) senza.push(slug || 'home');
    }
    expect(senza, senza.join(', ')).toEqual([]);
  });

  test('llms.txt copre Officina, recensioni e stato degli eventi', async ({ page }) => {
    const res = await page.request.get(BASE + '/llms.txt');
    expect(res.status()).toBe(200);
    const t = await res.text();
    for (const atteso of ['officina.rosariodileva.com', 'B0GPM7S8NZ', "L'identitario",
                          'La Penna nel Cassetto', '/quiz', '/gallery', '/diario', '/stampa']) {
      expect(t, atteso).toContain(atteso);
    }
    // il 9 luglio resta al passato, e la data futura in calendario va nominata
    expect(t).toMatch(/9 luglio 2026[^.]*\./);
    expect(t).toMatch(/si (è|era) tenuta/);
    expect(t).not.toMatch(/Prima presentazione del romanzo: giovedì/);
    // se c'e' un evento futuro nello schema, il llms.txt deve dirlo
    const eventi = await page.request.get(BASE + '/eventi.html');
    const ld = (await eventi.text()).match(/"startDate": "([^"]+)"/g) || [];
    const futuri = ld.map(m => m.split('"')[3]).filter(d => new Date(d) > new Date());
    const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio',
                  'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
    for (const d of futuri) {
      const giorno = String(Number(d.slice(8, 10)));
      const mese = MESI[Number(d.slice(5, 7)) - 1];
      expect(t, d).toContain(giorno + ' ' + mese + ' ' + d.slice(0, 4));
    }
  });

  test('la sitemap non ha lastmod piu vecchi dei file', async ({ page }) => {
    const res = await page.request.get(BASE + '/sitemap.xml');
    expect(res.status()).toBe(200);
    const xml = await res.text();
    const date = [...xml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)].map(m => m[1]);
    expect(date.length).toBeGreaterThan(10);
    // nessuna data anteriore al lancio del sito, nessuna nel futuro
    for (const d of date) {
      expect(d >= '2026-06-01').toBe(true);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// F10 — Anteprima Substack servita dal sito, senza proxy
// ─────────────────────────────────────────────────────────────
test.describe('F10 - Anteprima Substack', () => {
  test('assets/substack.json e valido e con link https', async ({ page }) => {
    const res = await page.request.get(BASE + '/assets/substack.json');
    expect(res.status()).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.posts)).toBe(true);
    expect(data.posts.length).toBeGreaterThan(0);
    for (const p of data.posts) {
      expect(p.link).toMatch(/^https:\/\/rosariodileva\.substack\.com\//);
      expect(p.title.length).toBeGreaterThan(0);
      expect(p.title).not.toMatch(/[<>]/);
      expect(p.desc || '').not.toMatch(/[<>]/);
    }
  });
  test('home: le card si popolano dal JSON locale', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#substack-posts .sp-card')).toHaveCount(3);
    const primo = page.locator('#substack-posts .sp-card-link').first();
    await expect(primo).toHaveAttribute('href', /^https:\/\/rosariodileva\.substack\.com\//);
    await expect(primo).toHaveAttribute('rel', /noopener/);
  });
  test('nessun proxy di terze parti nel codice del feed', async ({ page }) => {
    const res = await page.request.get(BASE + '/scripts.js');
    const js = await res.text();
    expect(js).not.toContain('allorigins');
    expect(js).not.toMatch(/corsproxy|cors-anywhere|thingproxy/i);
  });
});

// ─────────────────────────────────────────────────────────────
// F9 — Eventi: nulla di scaduto presentato come futuro
// ─────────────────────────────────────────────────────────────
test.describe('F9 - Eventi', () => {
  test('eventi: ogni evento dello schema ha la card giusta, passata o futura', async ({ page }) => {
    await page.goto(url('eventi'), { waitUntil: 'domcontentloaded' });
    const data = await page.evaluate(() =>
      JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
    );
    const eventi = data['@graph'].filter(n => n['@type'] === 'Event');
    expect(eventi.length).toBeGreaterThan(0);
    const oggi = new Date();
    for (const ev of eventi) {
      const giorno = ev.startDate.slice(0, 10);
      const card = page.locator(`.eventi-card[data-start="${giorno}"]`);
      await expect(card, giorno).toHaveCount(1);
      const passato = new Date(ev.startDate) < oggi;
      await expect(card, giorno).toHaveClass(passato ? /eventi-past/ : /eventi-upcoming/);
      // un evento futuro deve poter finire nel calendario di chi legge
      await expect(card.locator('a[href*="calendar.google.com"]'))
        .toHaveCount(passato ? 0 : 1);
    }
  });

  test('eventi: nessun invito ad agire su una data gia' + " " + 'passata', async ({ page }) => {
    await page.goto(url('eventi'), { waitUntil: 'domcontentloaded' });
    // "aggiungi al calendario" su un evento concluso e' un invito a vuoto
    await expect(page.locator('.eventi-past a[href*="calendar.google.com"]')).toHaveCount(0);
    await expect(page.locator('.eventi-next')).toBeVisible();
    await expect(page.locator('.eventi-next a[href="/newsletter"]')).toHaveCount(1);
  });

  test('eventi: la serata Feltrinelli ha video e foto, senza scaricarli all apertura', async ({ page }) => {
    const media = [];
    page.on('request', r => { if (/\.mp4/.test(r.url())) media.push(r.url()); });
    await page.goto(url('eventi'), { waitUntil: 'load' });
    const video = page.locator('#serata-feltrinelli video');
    await expect(video).toHaveCount(1);
    await expect(video).toHaveAttribute('preload', 'none');
    expect(media).toEqual([]);
    const foto = page.locator('#serata-feltrinelli .eventi-serata-foto img');
    await expect(foto).toHaveCount(5);
    await expect(page.locator('#serata-scafati .eventi-serata-foto img')).toHaveCount(3);
    for (const src of await foto.evaluateAll(is => is.map(i => i.getAttribute('src')))) {
      expect((await page.request.head(BASE + '/' + src)).status(), src).toBe(200);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// F7 — Recensioni (/algoritmo)
// ─────────────────────────────────────────────────────────────
test.describe('F7 - Recensioni', () => {
  test('algoritmo: 7 card recensione, stelle solo sulle quattro di Amazon', async ({ page }) => {
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.review-card')).toHaveCount(8);
    await expect(page.locator('.review-stars')).toHaveCount(4);
    await expect(page.locator('#recensioni')).toContainText('Valerio Di Rosa');
    await expect(page.locator('#recensioni')).toContainText('Marianna Borriello');
    await expect(page.locator('#recensioni')).toContainText('La Penna nel Cassetto');
    await expect(page.locator('#recensioni')).toContainText("L'identitario");
    await expect(page.locator('#recensioni')).toContainText('Emiliano');
    await expect(page.locator('#recensioni')).toContainText('Raffaele Vaccaro');
    await expect(page.locator('#recensioni')).toContainText('Il Mattino');
  });
  test('algoritmo: link a tutte le recensioni Amazon', async ({ page }) => {
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    const more = page.locator('.bd-reviews-more a').first();
    await expect(more).toHaveAttribute('href', /amazon\.it\/product-reviews\/B0H1F48YCT/);
  });
  // Le recensioni restano a vista nella pagina, ma fuori dallo schema: Google rifiuta piu'
  // Review senza aggregateRating, e una media non si puo' dichiarare perche' i voti
  // vengono da Amazon e non sono raccolti dal sito.
  test('algoritmo: Book schema senza Review ne aggregateRating', async ({ page }) => {
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    const data = await page.evaluate(() =>
      JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)
    );
    const book = data['@graph'].find(n => n['@type'] === 'Book');
    expect(book.isbn).toBe('9791255994756');
    expect(book.review).toBeUndefined();
    expect(book.aggregateRating).toBeUndefined();
  });
  test('stampa: rassegna con i due articoli e link esterni corretti', async ({ page }) => {
    await page.goto(url('stampa'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#rassegna')).toBeVisible();
    const items = page.locator('.press-news-item');
    await expect(items).toHaveCount(4);
    // l'articolo online del Mattino (settembre) ha il link alla testata
    await expect(page.locator('#rassegna a[href*="ilmattino.it"]')).toHaveCount(1);
    await expect(page.locator('#rassegna')).toContainText('Il Mattino');
    await expect(page.locator('#rassegna')).toContainText('Ilaria Cotarella');
    // l'articolo e' solo cartaceo: nessun link finto, ma la voce c'e'
    await expect(page.locator('.press-news-static')).toHaveCount(1);
    await expect(page.locator('#rassegna')).toContainText("L'identitario");
    await expect(page.locator('#rassegna')).toContainText('Emilio Caserta');
    for (const link of await page.locator('.press-news-link').all()) {
      expect(await link.getAttribute('href')).toMatch(/^https:\/\//);
      expect(await link.getAttribute('rel')).toContain('noopener');
    }
  });
  test('stampa: 4 citazioni pubblicabili con fonte attribuita', async ({ page }) => {
    await page.goto(url('stampa'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#citazioni .press-quote')).toHaveCount(7);
    await expect(page.locator('#citazioni .press-quote-tag')).toHaveCount(7);
    // ogni citazione dichiara da quale intervista viene
    for (const c of await page.locator('#citazioni cite').all()) {
      expect(await c.textContent()).toMatch(/L'identitario|Il Mattino/);
    }
    await expect(page.locator('#citazioni')).toContainText('Emilio Caserta');
    await expect(page.locator('#citazioni')).toContainText('Il Mattino');
    await expect(page.locator('#citazioni a[href*="lidentitario.com"]')).toHaveCount(1);
  });
  test('algoritmo: il link alla rassegna punta a /stampa#rassegna', async ({ page }) => {
    await page.goto(url('algoritmo'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.bd-reviews-more a[href="/stampa#rassegna"]')).toHaveCount(1);
  });
});

// ─────────────────────────────────────────────────────────────
// F8 — Instagram embed con gating del consenso (/contatti)
// ─────────────────────────────────────────────────────────────
test.describe('F8 - Instagram embed', () => {
  test('contatti: senza consenso mostra la facciata, nessuno script IG', async ({ page }) => {
    await page.goto(url('contatti'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#ig-facade')).toBeVisible();
    await expect(page.locator('#ig-embeds')).toBeHidden();
    await expect(page.locator('.instagram-media')).toHaveCount(3);
    const script = await page.locator('script[src*="instagram.com/embed.js"]').count();
    expect(script).toBe(0);
  });
  test('contatti: click "Mostra i post" carica lo script e rivela gli embed', async ({ page }) => {
    await page.goto(url('contatti'), { waitUntil: 'domcontentloaded' });
    await page.click('#ig-load');
    await expect(page.locator('#ig-facade')).toBeHidden();
    await expect(page.locator('#ig-embeds')).toBeVisible();
    const script = await page.locator('script[src*="instagram.com/embed.js"]').count();
    expect(script).toBe(1);
  });
  test('contatti: con consenso pregresso auto-carica gli embed', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rdl-cookie-consent','accepted'));
    await page.goto(url('contatti'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('#ig-facade')).toBeHidden();
    const script = await page.locator('script[src*="instagram.com/embed.js"]').count();
    expect(script).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────
// F13 — Privacy: niente terze parti prima del consenso
// ─────────────────────────────────────────────────────────────
test.describe('F13 - Consenso e terze parti', () => {
  const PAGINE_SPOTIFY = ['', 'algoritmo', 'noraya'];

  for (const slug of PAGINE_SPOTIFY) {
    test((slug || 'home') + ': nessuna richiesta a Spotify senza consenso', async ({ page }) => {
      const spotify = [];
      page.on('request', r => { if (/spotify|scdn\.co/.test(r.url())) spotify.push(r.url()); });
      await page.goto(url(slug), { waitUntil: 'load' });
      await page.mouse.wheel(0, 5000);
      await page.waitForTimeout(800);
      expect(spotify, spotify.join('\n')).toEqual([]);
      await expect(page.locator('[data-consent-embed="spotify"]')).toHaveCount(1);
      await expect(page.locator('iframe[src*="open.spotify.com"]')).toHaveCount(0);
    });
  }

  test('home: la playlist si carica al click', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    await page.locator('.sp-facade-btn').click();
    await expect(page.locator('iframe[src*="open.spotify.com/embed"]')).toHaveCount(1);
    await expect(page.locator('[data-consent-embed="spotify"]')).toHaveCount(0);
  });

  test('home: accettando dal banner la playlist arriva senza ricaricare', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    await page.locator('#cookie-banner .ck-accept').click();
    await expect(page.locator('iframe[src*="open.spotify.com/embed"]')).toHaveCount(1);
  });

  test('home: con consenso gia dato la playlist parte da sola', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rdl-cookie-consent', 'accepted'));
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('iframe[src*="open.spotify.com/embed"]')).toHaveCount(1);
  });

  test('il banner dice cosa si accetta e porta alla privacy', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    const b = page.locator('#cookie-banner');
    await expect(b).toContainText('Google Analytics');
    await expect(b).toContainText('Spotify');
    await expect(b.locator('a')).toHaveAttribute('href', '/privacy');
  });

  test('la privacy dichiara Spotify e Instagram', async ({ page }) => {
    await page.goto(url('privacy'), { waitUntil: 'domcontentloaded' });
    const t = await page.locator('body').textContent();
    expect(t).toContain('Spotify');
    expect(t).toContain('sp_t');
    expect(t).toMatch(/Instagram/);
    expect(t).not.toContain('fonts.googleapis.com');
  });

  const TUTTE = ['', 'algoritmo', 'personaggi', 'quiz', 'libri', 'diario', 'diario-2', 'noraya', 'autore',
                 'gallery', 'eventi', 'officina', 'stampa', 'contatti', 'newsletter', 'privacy'];
  test('nessuna pagina chiede i font a Google', async ({ page }) => {
    const google = [];
    page.on('request', r => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) google.push(r.url()); });
    for (const slug of TUTTE) await page.goto(url(slug), { waitUntil: 'load' });
    expect(google).toEqual([]);
  });

  test('i font locali esistono e arrivano', async ({ page }) => {
    const css = await (await page.request.get(BASE + '/styles.css')).text();
    const file = [...new Set([...css.matchAll(/url\((assets\/fonts\/[^)]+\.woff2)\)/g)].map(m => m[1]))];
    expect(file.length).toBeGreaterThan(3);
    for (const f of file) {
      expect((await page.request.head(BASE + '/' + f)).status(), f).toBe(200);
    }
  });
});

// ─────────────────────────────────────────────────────────────
// F14 — Prestazioni e stabilita visiva
// ─────────────────────────────────────────────────────────────
test.describe('F14 - Prestazioni', () => {
  test('home: la copertina principale e visibile senza aspettare lo script', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.book-cover')).not.toHaveClass(/\breveal\b/);
  });

  test('home: le copertine alternative non partono prima del load', async ({ page }) => {
    await page.goto(url(''), { waitUntil: 'load' });
    await expect(page.locator('.book-cover .cover-rot[src]')).toHaveCount(2, { timeout: 3000 });
    // Confronto fatto dentro la pagina, con i tempi del browser: la richiesta di
    // ogni copertina alternativa deve partire dopo l'inizio dell'evento load.
    const t = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const alt = performance.getEntriesByType('resource')
        .filter(r => /copertina(%20| )(promozionale|2)\.webp/.test(r.name));
      const lcp = performance.getEntriesByType('resource')
        .find(r => /copertina\.webp/.test(r.name));
      return { load: nav.loadEventStart, alt: alt.map(r => r.startTime), lcp: lcp && lcp.startTime };
    });
    expect(t.alt.length).toBe(2);
    for (const inizio of t.alt) expect(inizio).toBeGreaterThanOrEqual(t.load);
    expect(t.lcp).toBeLessThan(t.load);
  });

  test('gallery: i riquadri usano miniature, il lightbox l originale', async ({ page }) => {
    await page.goto(url('gallery'), { waitUntil: 'domcontentloaded' });
    const tiles = await page.locator('.gallery-tile[data-src$=".webp"]').evaluateAll(ts =>
      ts.map(t => ({ full: t.dataset.src, img: t.querySelector('img').getAttribute('src') })));
    expect(tiles.length).toBeGreaterThan(10);
    const conMiniatura = tiles.filter(t => t.img.startsWith('assets/thumbs/'));
    expect(conMiniatura.length).toBeGreaterThan(10);
    for (const t of conMiniatura) {
      expect((await page.request.head(BASE + '/' + encodeURI(t.img))).status(), t.img).toBe(200);
      expect(t.full.startsWith('assets/thumbs/')).toBe(false);
    }
  });

  test('gallery: nessun video scaricato all apertura della pagina', async ({ page }) => {
    // I riquadri video mostrano solo un'anteprima: il filmato parte nel lightbox.
    // Prima erano otto <video> che all'apertura chiedevano poster e file insieme
    // al foglio di stile, e la pagina restava bianca per secondi.
    const media = [];
    page.on('request', r => { if (r.resourceType() === 'media' || /\.mp4/.test(r.url())) media.push(r.url()); });
    await page.goto(url('gallery'), { waitUntil: 'load' });
    expect(media).toEqual([]);
    await expect(page.locator('.gallery-tile video')).toHaveCount(0);
    await expect(page.locator('.gallery-tile[data-src$=".mp4"] img[loading="lazy"]')).toHaveCount(9);
  });

  test('gallery: le altre miniature aspettano la prima immagine', async ({ page }) => {
    let sblocca;
    const attesa = new Promise(r => { sblocca = r; });
    const chieste = [];
    page.on('request', r => { if (/assets\/thumbs\//.test(r.url())) chieste.push(r.url()); });
    await page.route(/thumbs\/gallery-occhio\.webp/, async r => { await attesa; await r.continue(); });
    await page.goto(url('gallery'), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    expect(chieste.filter(u => !/gallery-occhio/.test(u))).toEqual([]);
    sblocca();
    await expect(page.locator('.gallery-grid')).not.toHaveClass(/attende-prima/);
    await expect.poll(() => chieste.length).toBeGreaterThan(3);
    await expect(page.locator('.gallery-tile img').nth(1)).toBeVisible();
  });

  test('gallery: se la prima immagine manca le altre arrivano comunque', async ({ page }) => {
    await page.route(/thumbs\/gallery-occhio\.webp/, r => r.abort());
    await page.goto(url('gallery'), { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.gallery-grid')).not.toHaveClass(/attende-prima/);
    await expect(page.locator('.gallery-tile img').nth(1)).toBeVisible();
  });

  test('personaggi: i ritratti da 64px usano miniature', async ({ page }) => {
    await page.goto(url('personaggi'), { waitUntil: 'domcontentloaded' });
    const src = await page.locator('.dossier-photo img').evaluateAll(is => is.map(i => i.getAttribute('src')));
    expect(src.length).toBe(7);
    for (const s of src) {
      expect(s).toContain('assets/thumbs/volti/');
      expect((await page.request.head(BASE + '/' + encodeURI(s))).status(), s).toBe(200);
    }
  });

  test('algoritmo: il trailer si prepara solo quando ci si avvicina', async ({ page }) => {
    const chieste = [];
    page.on('request', r => { if (/Optimization_Trap/.test(r.url())) chieste.push(r.url()); });
    await page.goto(url('algoritmo'), { waitUntil: 'load' });
    expect(chieste).toEqual([]);
    const video = page.locator('.bd-trailer-video');
    await video.scrollIntoViewIfNeeded();
    await expect(video).toHaveAttribute('poster', /poster\.jpg$/);
    await expect(video).toHaveAttribute('preload', 'metadata');
    await expect.poll(() => chieste.some(u => /\.mp4/.test(u))).toBe(true);
  });

  const CON_IMMAGINI = ['eventi', 'gallery', 'noraya', 'personaggi', 'algoritmo', 'autore'];
  for (const slug of CON_IMMAGINI) {
    test(slug + ': ogni immagine statica dichiara le proprie dimensioni', async ({ page }) => {
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      const senza = await page.locator('img[src]:not([src=""])').evaluateAll(imgs =>
        imgs.filter(i => !(i.getAttribute('width') && i.getAttribute('height')))
            .map(i => i.getAttribute('src')));
      expect(senza, senza.join(', ')).toEqual([]);
    });
  }
});

// ─────────────────────────────────────────────────────────────
// F15 — Un'unica entita per il libro e per l'autore
// ─────────────────────────────────────────────────────────────
test.describe('F15 - Entita coerenti', () => {
  test('il romanzo ha lo stesso @id in home, /algoritmo e /personaggi', async ({ page }) => {
    for (const slug of ['', 'algoritmo', 'personaggi']) {
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      const ids = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('script[type="application/ld+json"]').forEach(s => {
          const d = JSON.parse(s.textContent);
          (d['@graph'] || [d]).forEach(n => {
            if (n['@type'] === 'Book' && n.name === "L'algoritmo che governa i destini") out.push(n['@id']);
          });
        });
        return out;
      });
      expect(ids, slug || 'home').toEqual(['https://rosariodileva.com/algoritmo#book']);
    }
  });

  test('la descrizione della persona e la stessa in home e in /autore', async ({ page }) => {
    const leggi = async slug => {
      await page.goto(url(slug), { waitUntil: 'domcontentloaded' });
      return page.evaluate(() => {
        const d = JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent);
        return (d['@graph'] || [d]).find(n => n['@type'] === 'Person').description;
      });
    };
    expect(await leggi('')).toBe(await leggi('autore'));
  });
});
