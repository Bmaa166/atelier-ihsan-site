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
  // Suivi des liens Etsy depuis le site
  document.querySelectorAll('a[data-etsy]').forEach(a => {
    try { const u = new URL(a.href); u.searchParams.set('utm_source', 'atelierihsan.com'); u.searchParams.set('utm_medium', 'site'); a.href = u.toString(); } catch (e) {}
  });
})();
