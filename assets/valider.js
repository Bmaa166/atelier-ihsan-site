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
  const c = w.querySelector('input'), m = w.querySelector('[data-ok-msg]'), dire = (x) => { m.hidden = !x; c.setAttribute('aria-invalid', String(x)); };
  ['input', 'change'].forEach((e) => c.addEventListener(e, (x) => { x.stopPropagation(); dire(false); }));
  window.ihsanOkVu = (v) => { w.hidden = !v; c.checked = false; dire(false); };
  window.ihsanOk = () => { if (w.hidden) return 0; if (c.checked) return 1; dire(true); c.focus(); return null; };
})();
