(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const norm = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  const clean = (v, n) => (v || '').normalize('NFC').replace(/[<>{}\[\]\\`$]/g, '').replace(/\s{2,}/g, ' ').trim().slice(0, n);
  const j = u => fetch(u).then(r => r.json()).catch(() => ({}));
  const splitNames = n => n.split(/\s*(?:&|,|\bet\b|\band\b|\+)\s*/i).map(x => x.trim()).filter(Boolean).slice(0, 6);
  const hash = new URLSearchParams(location.hash.slice(1));
  const n = clean(hash.get('n'), 40), m = clean(hash.get('m'), 240), d = clean(hash.get('d'), 40);

  if (n) {
    const g = $('[data-gift]'); g.hidden = false;
    document.title = n + ' · un cadeau pour toi';
    Promise.all([j('/assets/prenoms.json?v=2'), j('/assets/sens.json')]).then(([P, S]) => {
      const names = splitNames(n), ars = names.map(x => P[norm(x)] || '');
      const allAr = ars.length && ars.every(Boolean);
      const ar = allAr ? (ars.length === 2 ? ars[0] + ' و ' + ars[1] : ars.join(' ')) : '';
      if (names.length > 1) $('[data-g-kick]').textContent = 'Un cadeau pour vous';
      const elAr = $('[data-g-ar]');
      if (ar) elAr.textContent = ar; else { elAr.textContent = names.join(' & '); elAr.classList.add('latin'); elAr.removeAttribute('dir'); elAr.removeAttribute('lang'); }
      if (ar && ars.length > 2) elAr.classList.add('long'); else if (ar && ars.length === 2) elAr.classList.add('duo');
      $('[data-g-lat]').textContent = ar ? names.join(names.length === 2 ? ' & ' : ' · ').toUpperCase() : '';
      const sens = allAr && ars.length <= 2 ? ars.map(a => S[a] && S[a][0]).filter(Boolean) : [];
      $('[data-g-sens]').textContent = sens.length === ars.length && sens.length ? sens.map(s => '« ' + s + ' »').join(' & ') : '';
      $('[data-g-msg]').textContent = m;
      $('[data-g-from]').textContent = d ? '— ' + d : '';
      const go = () => g.classList.add('on');
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 150));
    });
    return;
  }

  const mk = $('[data-maker]'); mk.hidden = false;
  const f = $('[data-m-form]'), out = $('[data-m-out]'), link = $('[data-m-link]');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const p = new URLSearchParams();
    const nn = clean(f.elements.n.value, 40); if (!nn) return f.elements.n.focus();
    p.set('n', nn);
    const mm = clean(f.elements.m.value, 240); if (mm) p.set('m', mm);
    const dd = clean(f.elements.d.value, 40); if (dd) p.set('d', dd);
    const url = location.origin + '/cadeau/#' + p.toString();
    link.value = url; $('[data-m-open]').href = url; out.hidden = false; link.select();
  });
  $('[data-m-copy]').addEventListener('click', () => {
    const b = $('[data-m-copy]');
    (navigator.clipboard ? navigator.clipboard.writeText(link.value) : Promise.reject()).then(() => { b.textContent = 'Lien copié'; }, () => { link.select(); document.execCommand && document.execCommand('copy'); b.textContent = 'Lien copié'; });
  });
  window.addEventListener('hashchange', () => location.reload());
})();
