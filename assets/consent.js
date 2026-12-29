/* Atelier Ihsān — consentement cookies + mesure des ventes (pixel Meta) + Microsoft Clarity.
   Rien n'est chargé chez Meta ni chez Microsoft tant que le visiteur n'a pas cliqué « Accepter ».
   Choix gardé 6 mois dans le navigateur ; lien « Cookies » en pied de page pour le changer. */
(() => {
  'use strict';
  if (/^\/(de|nl)\//.test(location.pathname)) return;
  const PIXEL_ID = '1467439614906096';
  const CLARITY_ID = 'zp0fqfluth';
  const KEY = 'ihsanConsent';
  const MAX_AGE = 1000 * 60 * 60 * 24 * 182;
  const EN = (document.documentElement.lang || '').toLowerCase().startsWith('en');
  const SV = document.documentElement.lang === 'sv';
  const CUR = SV ? 'SEK' : EN ? (document.documentElement.dataset.cur || 'USD') : 'EUR';
  const T = SV ? {
    txt: 'Bara om du godkänner det använder vi en mätkaka från Meta (Facebook / Instagram) för att se vilka annonser som leder till beställningar, och Microsoft Clarity för att se var sidorna är svåra att använda. Butiken fungerar likadant om du nekar.',
    yes: 'Godkänn', no: 'Neka', more: 'Integritet', href: '/sv/integritet/'
  } : EN ? {
    txt: 'Only if you agree, we use a Meta (Facebook / Instagram) measurement cookie to see which of our ads lead to orders, and Microsoft Clarity to see where pages are hard to use. Refusing changes nothing on the shop.',
    yes: 'Accept', no: 'Refuse', more: 'Privacy', href: '/en/privacy/'
  } : {
    txt: 'Seulement si vous l’acceptez, nous utilisons un cookie de mesure Meta (Facebook / Instagram) pour savoir quelles publicités mènent à une commande, et Microsoft Clarity pour voir où les pages sont difficiles à utiliser. Refuser ne change rien à la boutique.',
    yes: 'Accepter', no: 'Refuser', more: 'Confidentialité', href: '/confidentialite/'
  };

  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && (v.c === 'yes' || v.c === 'no') && Date.now() - v.t < MAX_AGE) return v.c;
    } catch (e) {}
    return null;
  };
  const save = (c) => { try { localStorage.setItem(KEY, JSON.stringify({ c, t: Date.now() })); } catch (e) {} };

  let loaded = false;
  const queue = [];
  const load = () => {
    if (loaded) return;
    loaded = true;
    /* code officiel du pixel Meta, sans script en ligne (CSP) */
    const n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!window._fbq) window._fbq = n;
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    const s = document.createElement('script');
    s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(s);
    window.fbq('init', PIXEL_ID);
    window.fbq('track', 'PageView');
    queue.splice(0).forEach(a => window.fbq.apply(null, a));
    /* Microsoft Clarity (sans script en ligne) : mesure d'usage, jamais de publicité */
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    const c = document.createElement('script');
    c.async = true; c.src = 'https://www.clarity.ms/tag/' + CLARITY_ID;
    document.head.appendChild(c);
  };
  /* au refus : on retire les cookies Clarity déjà posés */
  const wipe = () => {
    document.cookie.split(';').forEach(ck => {
      const n = ck.split('=')[0].trim();
      if (/^(_clck|_clsk|_fbp)/.test(n)) [location.hostname, '.' + location.hostname].forEach(d => { document.cookie = n + '=; Max-Age=0; path=/; domain=' + d; });
    });
  };
  const track = (ev, params, opts) => {
    const args = ['track', ev, params || {}];
    if (opts) args.push(opts);
    if (read() !== 'yes') return;
    if (loaded) window.fbq.apply(null, args); else queue.push(args);
  };

  /* ---- bandeau ---- */
  let bar = null;
  const close = () => { if (bar) { bar.remove(); bar = null; } };
  const open = () => {
    if (bar) return;
    bar = document.createElement('div');
    bar.className = 'cookie-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Cookies');
    const p = document.createElement('p');
    p.textContent = T.txt + ' ';
    const a = document.createElement('a');
    a.href = T.href; a.textContent = T.more;
    p.appendChild(a);
    const btns = document.createElement('div');
    btns.className = 'cookie-btns';
    const mk = (label, c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cookie-btn'; b.textContent = label;
      b.addEventListener('click', () => {
        save(c); close();
        if (c === 'yes') load();
        else { if (window.clarity) window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' }); wipe(); if (loaded) location.reload(); } /* retrait du consentement : on recharge sans le pixel */
      });
      return b;
    };
    btns.append(mk(T.no, 'no'), mk(T.yes, 'yes'));
    bar.append(p, btns);
    document.body.appendChild(bar);
  };

  /* ---- événements de la boutique ---- */
  const num = (t) => {
    const m = String(t || '').replace(/\s/g, '').replace(',', '.').match(/\d+(\.\d+)?/);
    return m ? parseFloat(m[0]) : 0;
  };
  const cart = () => {
    try { const c = JSON.parse(localStorage.getItem('ihsanCart') || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; }
  };
  const cartValue = (c) => Math.round(c.reduce((s, i) => s + (parseFloat(i.price) || 0) * (parseInt(i.qty, 10) || 1), 0) * 100) / 100;
  const page = location.pathname;
  const productName = () => (document.querySelector('h1') || {}).textContent || document.title;

  const onReady = () => {
    const choice = read();
    if (choice === 'yes') load();
    else if (choice === null) open();

    /* lien « Cookies » ajouté dans le pied de page */
    const foot = document.querySelector('footer');
    if (foot && !foot.querySelector('[data-cookies]')) {
      const l = document.createElement('a');
      l.href = '#'; l.setAttribute('data-cookies', ''); l.className = 'cookie-link';
      l.textContent = SV ? 'Kakinställningar' : EN ? 'Cookie settings' : 'Gérer les cookies';
      l.addEventListener('click', (e) => { e.preventDefault(); open(); });
      const lg = foot.querySelector('.legal') || foot; lg.append(' · ', l);
    }

    /* fiche produit vue */
    if (/^\/(en\/|sv\/)?(cadres|frames|tavlor|skapa-tavla|bracelets|atelier|personnaliser|personalise)\//.test(page) && document.querySelector('[data-add],[data-add-bijou]')) {
      const tot = document.querySelector('[data-total]');
      track('ViewContent', { content_name: productName().trim().slice(0, 80), content_type: 'product', value: num(tot && tot.textContent), currency: CUR });
    }
    /* ajout au panier */
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-add],[data-add-bijou],[data-add-simple]');
      if (b) {
        const box = b.closest('form, section, .config') || document;
        const tot = box.querySelector('[data-total]') || document.querySelector('[data-total]');
        track('AddToCart', { content_name: productName().trim().slice(0, 80), content_type: 'product', value: num(b.dataset.price || (tot && tot.textContent)), currency: CUR });
      }
      const k = e.target.closest && e.target.closest('[data-checkout]');
      if (k) {
        const c = cart(), v = cartValue(c);
        try { sessionStorage.setItem('ihsanLastOrder', JSON.stringify({ v, n: c.length, t: Date.now() })); } catch (err) {}
        track('InitiateCheckout', { value: v, currency: CUR, num_items: c.length });
      }
    }, true);
    /* achat : page de remerciement après paiement Stripe */
    if (page === '/merci/' || page === '/en/thank-you/' || page === '/sv/tack/') {
      let o = null;
      try { o = JSON.parse(sessionStorage.getItem('ihsanLastOrder') || 'null'); } catch (e) {}
      if (o && Date.now() - o.t < 1000 * 60 * 60 * 3) {
        track('Purchase', { value: o.v, currency: CUR, num_items: o.n });
        try { sessionStorage.removeItem('ihsanLastOrder'); } catch (e) {}
      }
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady); else onReady();
})();
