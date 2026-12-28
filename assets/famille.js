// Cadres de famille : un cadre 20 × 30 cm par prénom, 3 à 6 cadres, chacun modifiable. Le mur dessiné ici est ce qui sera imprimé.
(() => {
  const root = document.querySelector('[data-famille]'); if (!root) return;
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)], NS = 'http://www.w3.org/2000/svg';
  const E = (n, a = {}, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t != null) e.textContent = t; return e; };
  const PRIX = { 3: 99, 4: 129, 5: 149, 6: 169 };
  // Mêmes mesures que /personnaliser/ et que perso.py --petit (prénom plus grand sur les petits cadres).
  const D = { jardin: [610, 330, 230, 'RuqaaFull', '#1F4A3C', 878, '#1F4A3C', ''], zellige: [640, 318, 236, 'AmiriFull', '#DDC28A', 1022, '#EBD7A6', ''], lanternes: [770, 300, 210, 'RuqaaFull', '#6E3527', 1072, '#6E3527', ''], ivoire: [545, 620, 270, 'RuqaaFull', '#1E2A24', 1022, '#1E2A24', '#6B6457'], emeraude: [545, 620, 270, 'RuqaaFull', '#E9D9B4', 1022, '#E9D9B4', '#B9C7BC'], sable: [585, 430, 250, 'RuqaaFull', '#5A2E22', 1022, '#5A2E22', '#7B6A5C'] };
  const F = { naskh: ['AmiriFull', 400], koufi: ['KufiFull', 600], ruqaa: ['RuqaaFull', 400], nastaliq: ['NastaliqFull', 400], rakkas: ['RakkasFull', 400], marhey: ['MarheyFull', 500] };
  const COUL = { bois: '#b98f5a', blanc: '#fbfaf7', noir: '#1f1c1a' }, NOMC = { bois: 'bois naturel', blanc: 'blanc', noir: 'noir' };
  const M = ['Sofia', 'Karim', 'Emma', 'Louis', 'Nour', 'Gabriel'].map((lat, i) => ({ lat, ar: ['صوفيا', 'كريم', 'إيما', 'لويس', 'نور', 'غابرييل'][i], as: '', style: i % 2 ? 'emeraude' : 'ivoire', cal: '', ec: '' }));
  let n = 4, qui = 0, dispo = 2, cadre = 'bois', noms = {}, sens = {}, charge = 0;
  const svg = $('[data-apercu]'), nom = $('[data-nom]'), arabe = $('[data-arabe]');
  const pret = (m) => /\p{L}/u.test(m.lat) && (m.ec === 'la' || !!m.ar);

  function dessin(m) {
    const d = D[m.style], s = E('svg', { viewBox: '0 -43 1000 1500', width: 1000, height: 1500 }), img = (t) => E('image', { href: `/assets/img/fond-${m.style}-1000.webp`, width: 1000, height: 1414, preserveAspectRatio: 'none', transform: t });
    const bande = (y, y0) => { const b = E('svg', { x: 0, y, width: 1000, height: 45, viewBox: `0 ${y0} 1000 14`, preserveAspectRatio: 'none' }); b.append(img('translate(0,0)')); return b; };
    s.append(bande(-44, 3), bande(1412, 1397), img('translate(0,0)')); // marge unie prolongée en haut et en bas, comme sur le fichier imprimé
    const la = m.ec === 'la', f = m.cal ? F[m.cal] : [d[3], 400];
    if (la ? m.lat : m.ar) {
      const g = E('text', { x: 500, y: d[0], 'text-anchor': 'middle', direction: la ? 'ltr' : 'rtl', fill: d[4], 'font-family': la ? 'Cormorant' : f[0], 'font-weight': la ? 500 : f[1], 'font-size': 100 }, la ? '' : m.ar);
      s.append(g); if (la) window.ihsanGrand(g, m.lat, 'prenom');
      s.ajuste = () => { g.removeAttribute('transform'); g.setAttribute('font-size', 100); let b = g.getBBox(); if (!b.width) return; g.setAttribute('font-size', 100 * Math.min(d[1] / b.width, d[2] / b.height, 4.2)); b = g.getBBox(); g.setAttribute('transform', `translate(${500 - (b.x + b.width / 2)} ${d[0] - (b.y + b.height / 2)})`); };
    }
    if (!m.ec && m.lat) { const L = m.lat.toUpperCase(), q = L.length > 9 ? 9 / L.length : 1; s.append(E('text', { x: 500, y: d[5], 'text-anchor': 'middle', fill: d[6], 'font-family': 'Cormorant', 'font-weight': 500, 'font-size': Math.max(20, 40 * q), 'letter-spacing': Math.max(3, 13 * q) }, L)); }
    if (d[7]) { const v = sens[m.ar] && sens[m.ar][0]; if (v) s.append(E('text', { x: 500, y: 1128, 'text-anchor': 'middle', fill: d[7], 'font-family': 'Cormorant', 'font-style': 'italic', 'font-size': v.length > 44 ? Math.max(24, 40 * 44 / v.length) : 40 }, `« ${v} »`)); s.append(E('text', { x: 500, y: 1322, 'text-anchor': 'middle', fill: d[7], 'font-family': 'Cormorant', 'font-size': 14, 'letter-spacing': 6, opacity: 0.9 }, 'ŒUVRE NUMÉROTÉE · ATELIER IHSĀN')); }
    return s;
  }
  function mur() {
    const cols = dispo === 1 || n === 3 ? n : Math.ceil(n / 2), rows = Math.ceil(n / cols), w = 1090, h = 1590, gap = 170, W = cols * w + (cols - 1) * gap, H = rows * h + (rows - 1) * gap, A = [];
    svg.setAttribute('viewBox', `-60 -60 ${W + 120} ${H + 140}`); svg.replaceChildren();
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), k = r === rows - 1 ? n - r * cols : cols, x = (W - (k * w + (k - 1) * gap)) / 2 + (i % cols) * (w + gap), y = r * (h + gap), g = E('g', { transform: `translate(${x} ${y})`, 'data-i': i, class: 'fa-c' });
      g.append(E('rect', { x: 14, y: 34, width: w - 28, height: h, fill: '#3c2814', opacity: 0.22 }), E('rect', { width: w, height: h, fill: COUL[cadre] }), E('rect', { x: 0.5, y: 0.5, width: w - 1, height: h - 1, fill: 'none', stroke: '#3c281455', 'stroke-width': 3 }));
      const s = dessin(M[i]); s.setAttribute('x', 45); s.setAttribute('y', 45); g.append(s);
      if (i === qui) g.append(E('rect', { x: -26, y: -26, width: w + 52, height: h + 52, fill: 'none', stroke: '#B08A4A', 'stroke-width': 12, rx: 16, class: 'fa-sel' }));
      svg.append(g); if (s.ajuste) A.push(s.ajuste);
    }
    A.forEach((f) => f());
  }
  function rendre() {
    mur(); const t = ++charge;
    Promise.all(M.slice(0, n).map((m) => { const f = m.cal ? F[m.cal] : [D[m.style][3], 400]; return document.fonts.load(`${f[1]} 100px ${f[0]}`, m.ar || 'ا'); }).concat(document.fonts.load('500 40px Cormorant', 'Aé'), document.fonts.load('italic 40px Cormorant', 'Aé'))).then(() => { if (t === charge) { mur(); window.ihsanOkVu && window.ihsanOkVu(M.slice(0, n).every(pret)); } }, () => {});
    $('[data-recap]').textContent = `${n} cadres 20 × 30 cm · ${M.slice(0, n).map((m) => m.lat || '…').join(', ')} · ${NOMC[cadre]}`; $('[data-prix]').textContent = PRIX[n] + ' €';
    $$('[data-tabs] button').forEach((b, i) => { b.hidden = i >= n; b.textContent = `${i + 1}. ${M[i].lat || 'à écrire'}`; b.setAttribute('aria-pressed', String(i === qui)); });
    $$('[data-dispo]').forEach((b) => { b.setAttribute('aria-pressed', String(Number(b.dataset.dispo) === (n === 3 ? 1 : dispo))); b.disabled = n === 3; });
    const m = M[qui]; $('[data-hint]').textContent = m.ec === 'la' ? 'En lettres latines seulement : nous imprimons le texte tel que vous le voyez.' : !m.lat ? '' : !m.ar ? 'Écrivez ce prénom en arabe, ou choisissez « Français seul ».' : m.as === 'p' ? "Écriture proposée d'après la prononciation : vérifiez-la, vous pouvez la corriger. Nous la relisons avant d'imprimer." : m.as === 's' ? "Écriture saisie par vous : nous la relisons avant l'impression." : "Écriture de notre liste de prénoms, relue avant l'impression.";
    $('[data-manque]').hidden = true; window.ihsanOkVu && window.ihsanOkVu(M.slice(0, n).every(pret));
  }
  function ouvrir(i) { qui = i; const m = M[i]; nom.value = m.lat; arabe.value = m.ar; $('[data-qui]').textContent = `du cadre ${i + 1}`; [['dec', m.style], ['cal', m.cal], ['ecrit', m.ec]].forEach(([k, v]) => $$(`[name=${k}]`).forEach((r) => { r.checked = r.value === v; })); rendre(); }

  const tabs = $('[data-tabs]'); M.forEach((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'at-chip'; b.addEventListener('click', () => ouvrir(i)); tabs.append(b); });
  svg.addEventListener('click', (e) => { const g = e.target.closest('.fa-c'); if (g) ouvrir(Number(g.dataset.i)); });
  nom.addEventListener('input', () => { const v = nom.value.replace(/[^\p{L}\p{M} '’-]/gu, '').slice(0, 16); if (v !== nom.value) nom.value = v; const m = M[qui], r = window.ihsanArabe(v.trim(), noms); m.lat = v.trim(); m.ar = r.ar.slice(0, 24); m.as = r.ar && !r.sur ? 'p' : ''; arabe.value = m.ar; rendre(); });
  arabe.addEventListener('input', () => { const v = arabe.value.replace(/[^\u0621-\u0652\u0670\u0671\u067E\u0686\u0698\u06A4\u06A9\u06AF\u06CC ]/g, '').slice(0, 24); if (v !== arabe.value) arabe.value = v; M[qui].ar = v.trim(); M[qui].as = 's'; rendre(); });
  [['dec', 'style'], ['cal', 'cal'], ['ecrit', 'ec']].forEach(([k, c]) => $$(`[name=${k}]`).forEach((r) => r.addEventListener('change', () => { M[qui][c] = r.value; rendre(); })));
  $$('[name=nb]').forEach((r) => r.addEventListener('change', () => { n = Number(r.value); if (qui >= n) ouvrir(0); else rendre(); }));
  $$('[name=cadre]').forEach((r) => r.addEventListener('change', () => { cadre = r.value; rendre(); }));
  $$('[data-dispo]').forEach((b) => b.addEventListener('click', () => { dispo = Number(b.dataset.dispo); rendre(); }));
  $('[data-tous]').addEventListener('click', () => { const { style, cal, ec } = M[qui]; M.forEach((m) => Object.assign(m, { style, cal, ec })); rendre(); });
  $('[data-altern]').addEventListener('click', () => { M.forEach((m, i) => { m.style = i % 2 ? 'emeraude' : 'ivoire'; }); ouvrir(qui); });
  $('[data-ajouter]').addEventListener('click', () => {
    const l = M.slice(0, n), k = l.findIndex((m) => !pret(m)), q = $('[data-manque]');
    if (k >= 0) { ouvrir(k); q.textContent = `Il manque le prénom du cadre ${k + 1}, en français ou en arabe.`; q.hidden = false; nom.focus(); return; }
    if (window.ihsanOk && window.ihsanOk() !== 1) return;
    const it = { sku: 'lot', name: `Cadres de famille, ${n} prénoms`, opts: `${l.map((m) => m.lat).join(', ')} · 20 × 30 cm · ${NOMC[cadre]}`, price: PRIX[n], format: 'L' + n, cadre, img: `a-${l[0].style}-prenom-500`, etsy: '', ok: 1, qty: 1, mb: l.map((m) => ({ lat: m.lat, ar: m.ar, as: m.ec === 'la' ? '' : m.as, style: m.style, cl: m.ec === 'la' ? '' : m.cal, ec: m.ec })) };
    try { const a = JSON.parse(localStorage.getItem('ihsanCart') || '[]'), c = Array.isArray(a) ? a : []; const s = JSON.stringify(it.mb), v = c.find((x) => x.sku === 'lot' && x.cadre === cadre && JSON.stringify(x.mb) === s); if (v) v.qty = Math.min(9, (v.qty || 1) + 1); else if (c.length < 30) c.push(it); localStorage.setItem('ihsanCart', JSON.stringify(c)); } catch (e) {}
    location.href = '/panier/';
  });
  fetch('/assets/prenoms.json?v=3').then((r) => r.json()).then((j) => { noms = j; }, () => {});
  fetch('/assets/sens.json').then((r) => r.json()).then((j) => { sens = j; rendre(); }, () => {});
  ouvrir(0);
})();
