// Validation de l'aperçu avant de payer. La case ne s'affiche que si l'aperçu montre vraiment ce qui sera imprimé.
// ihsanOkVu(visible) : appelée à chaque changement de la création, elle décoche la case. ihsanOk() : 1 validé, 0 aperçu à envoyer par e-mail, null case à cocher.
(() => {
  const w = document.querySelector('[data-ok]'); if (!w) return;
  const c = w.querySelector('input'), m = w.querySelector('[data-ok-msg]'), dire = (x) => { m.hidden = !x; c.setAttribute('aria-invalid', String(x)); };
  ['input', 'change'].forEach((e) => c.addEventListener(e, (x) => { x.stopPropagation(); dire(false); }));
  window.ihsanOkVu = (v) => { w.hidden = !v; c.checked = false; dire(false); };
  window.ihsanOk = () => { if (w.hidden) return 0; if (c.checked) return 1; dire(true); c.focus(); return null; };
})();
