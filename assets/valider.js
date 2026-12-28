// Validation de l'aperçu avant de payer. La case ne s'affiche que si l'aperçu montre vraiment ce qui sera imprimé.
// ihsanOkVu(visible) : appelée à chaque changement de la création, elle décoche la case. ihsanOk() : 1 validé, 0 aperçu à envoyer par e-mail, null case à cocher.
// ihsanGrand(texte SVG, libellé, modèle) : le texte en lettres latines mis en grand, à la place de la calligraphie arabe (choix « lettres latines seules »).
window.ihsanGrand = (el, label, kind) => {
  const mots = kind === 'famille' ? label.split(/,\s*/) : label.split(/\s+/), L = [];
  if (kind === 'famille') { const n = mots.length > 3 ? 2 : 1; for (let i = 0; i < mots.length; i += n) L.push(mots.slice(i, i + n).join(' · ')); }
  else { const max = Math.max(12, ...mots.map((m) => m.length), Math.ceil(label.length / 3)); mots.forEach((m) => { const d = L.length - 1; if (d >= 0 && (L[d] + ' ' + m).length <= max) L[d] += ' ' + m; else L.push(m); }); }
  el.textContent = ''; el.setAttribute('direction', 'ltr');
  L.forEach((l, i) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); s.setAttribute('x', 500); if (i) s.setAttribute('dy', '1.05em'); s.textContent = l + (i < L.length - 1 ? ' ' : ''); el.appendChild(s); });
};
(() => {
  const w = document.querySelector('[data-ok]'); if (!w) return;
  const $ = (s, r = document) => r.querySelector(s), c = $('input[name=ok]', w), m = $('[data-ok-msg]', w), mini = $('[data-ok-mini]', w), rec = $('[data-ok-recap]', w), svg = $('[data-pv]') || $('[data-apercu]'), cadre = $('[data-frame]');
  const dire = (x) => { m.hidden = !x; w.classList.toggle('ok-ko', x); c.setAttribute('aria-invalid', String(x)); };
  // La vignette est une copie de l'aperçu : elle montre exactement la même chose.
  let t = 0; const copier = () => { clearTimeout(t); t = setTimeout(() => { if (w.hidden || !svg) return; const k = svg.cloneNode(true); k.removeAttribute('data-pv'); k.removeAttribute('data-apercu'); k.removeAttribute('aria-label'); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('*').forEach((e) => [...e.attributes].forEach((a) => a.name.startsWith('data-') && e.removeAttribute(a.name))); mini.replaceChildren(k); mini.className = 'ok-mini ' + (cadre ? [...cadre.classList].filter((x) => x.startsWith('f-')).join(' ') : ''); const r = $('[data-recap]'); if (r) rec.textContent = r.textContent; }, 260); };
  ['input', 'change'].forEach((e) => c.addEventListener(e, (x) => { x.stopPropagation(); dire(false); w.classList.toggle('ok-fait', c.checked); }));
  [mini, $('[data-ok-voir]', w)].forEach((b) => b && b.addEventListener('click', () => svg && svg.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' })));
  window.ihsanOkVu = (v) => { w.hidden = !v; c.checked = false; w.classList.remove('ok-fait'); dire(false); copier(); };
  window.ihsanOk = () => { if (w.hidden) return 0; if (c.checked) return 1; dire(true); c.focus(); w.scrollIntoView({ block: 'center' }); return null; };
  document.fonts && document.fonts.ready.then(copier); copier();
})();
