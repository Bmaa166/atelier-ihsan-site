// Page de remerciement : lien vers le suivi. L'identifiant de paiement quitte l'adresse avant le chargement des outils de mesure
// (Meta, Clarity), qui la reçoivent : il ouvre la page de suivi du client. Ce fichier doit rester avant consent.js.
(() => {
  const ok = v => /^cs_[A-Za-z0-9_]{10,220}$/.test(v || ''); let s = new URLSearchParams(location.search).get('s');
  try { if (ok(s)) sessionStorage.setItem('ihsanMerci', s); else s = sessionStorage.getItem('ihsanMerci'); } catch (e) { }
  if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  const a = document.querySelector('[data-lien-suivi]'); if (a && ok(s)) { a.href = a.getAttribute('href') + '?s=' + encodeURIComponent(s); a.parentNode.hidden = false; }
})();
