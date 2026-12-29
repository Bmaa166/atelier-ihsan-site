/* Date de réception estimée : en français 4 à 8 jours ouvrés (2 à 3 de fabrication + 2 à 5 de livraison), en anglais 4 à 9 (6 à 10 vers le Royaume-Uni), comme écrit sur les pages livraison.
   Week-ends et jours fériés retirés. Sans JavaScript, la phrase reste juste (« entre 4 et 8 jours ouvrés »). */
(() => {
  const bloc = document.querySelector('[data-arrivee-bloc]'); if (!bloc) return;
  const en = document.documentElement.lang === 'en', gb = document.documentElement.dataset.cur === 'GBP', min = gb ? 6 : 4, max = gb ? 10 : en ? 9 : 8;
  const feries = ['12-25', '12-26', '01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '2027-03-26', '2027-03-29', '2027-05-06', '2027-05-17'];
  const deux = (n) => String(n).padStart(2, '0');
  const ouvre = (d) => { const mj = deux(d.getMonth() + 1) + '-' + deux(d.getDate()); return d.getDay() % 6 !== 0 && !feries.includes(mj) && !feries.includes(d.getFullYear() + '-' + mj); };
  const apres = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); while (n > 0) { d.setDate(d.getDate() + 1); if (ouvre(d)) n--; } return d; };
  const dire = (d) => new Intl.DateTimeFormat(en ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  const met = (k, t) => { const e = bloc.querySelector('[data-arrivee="' + k + '"]'); if (e) e.textContent = t; };
  met('de', (en ? '' : 'le ') + dire(apres(min))); met('lien', en ? ' and ' : ' et '); met('a', (en ? '' : 'le ') + dire(apres(max)));
  const j = new Date(), mj = deux(j.getMonth() + 1) + '-' + deux(j.getDate());
  if (mj > '12-14' && mj < '12-25') bloc.append(en ? ' Delivery before Christmas is not guaranteed.' : ' Réception avant Noël non garantie.');
})();
