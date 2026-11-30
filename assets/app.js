(() => {
  // Menu mobile
  const b = document.querySelector('.menu-btn'), n = document.getElementById('nav');
  if (b && n) b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', o); });
  // Promo réelle : disparaît après la date de fin
  document.querySelectorAll('[data-until]').forEach(el => { if (Date.now() > Date.parse(el.dataset.until)) el.remove(); });
  // Apparition douce
  const els = document.querySelectorAll('.card, .trust div, .gift-grid a, .band, .intro, .hero-txt, .hero-img, .info');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => { el.classList.add('rv'); io.observe(el); });
  }
  // Barre d'achat collante (mobile et défilement)
  const sb = document.querySelector('.sticky-buy'), main = document.querySelector('.btn-buy');
  if (sb && main && 'IntersectionObserver' in window) {
    sb.hidden = false;
    new IntersectionObserver(([e]) => sb.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(main);
  }
  // Configurateur des cadres : aperçu, récapitulatif et taille réelle
  const cfg = document.querySelector('[data-config]');
  if (cfg) {
    const main = document.querySelector('[data-main]');
    const names = { blanc: 'blanc', bois: 'bois naturel', noir: 'noir' };
    const hints = { A4: "A4 : idéal posé sur une étagère, ou en duo dans un couloir.", A3: "A3 : le format le plus polyvalent, au-dessus d'une commode, d'un bureau ou d'une tête de lit.", A2: "A2 : un vrai tableau, qui habille seul un mur de salon ou d'entrée." };
    const dims = { A4: [21, 29.7], A3: [29.7, 42], A2: [42, 59.4] };
    const frameCol = { blanc: '#F4F1EC', bois: '#B08D57', noir: '#2A2724' };
    const upd = () => {
      const f = cfg.querySelector('input[name=format]:checked'), c = cfg.querySelector('input[name=cadre]:checked');
      if (!f || !c) return;
      const txt = `${f.value} · cadre ${names[c.value]}`, price = `${f.dataset.price} $`;
      cfg.querySelector('[data-recap]').textContent = txt;
      cfg.querySelector('[data-total]').textContent = price;
      const st = cfg.querySelector('[data-sticky]'); if (st) st.textContent = `${f.value} · ${names[c.value]} · ${price}`;
      cfg.querySelector('[data-hint]').textContent = hints[f.value];
      if (main) { const im = main.querySelector('img'); const b = main.dataset.base + c.value;
        if (!im.src.includes(b + '-')) { im.classList.add('swap'); im.srcset = `${b}-600.webp 600w, ${b}-1200.webp 1200w`; im.src = `${b}-1200.webp`;
          im.alt = im.alt.replace(/cadre (blanc|bois naturel|noir)/, 'cadre ' + names[c.value]); im.onload = () => im.classList.remove('swap'); } }
      // Taille réelle : canapé de 220 cm = 216 unités
      const k = 216 / 220, [w, h] = dims[f.value], fw = w * k + 6, fh = h * k + 6;
      const g = cfg.querySelector('[data-scale-frame] rect');
      if (g) { g.setAttribute('width', fw); g.setAttribute('height', fh); g.setAttribute('x', 160 - fw / 2); g.setAttribute('y', 90 - fh); g.setAttribute('stroke', frameCol[c.value]); }
    };
    cfg.addEventListener('change', upd); upd();
  }
  // Suivi des liens Etsy depuis le site
  document.querySelectorAll('a[data-etsy]').forEach(a => {
    try { const u = new URL(a.href); u.searchParams.set('utm_source', 'atelierihsan.com'); u.searchParams.set('utm_medium', 'site'); a.href = u.toString(); } catch (e) {}
  });
})();
