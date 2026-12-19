/* Date de réception estimée : 3 à 7 jours ouvrés (1 à 2 de fabrication + 2 à 5 de livraison), comme écrit sur /livraison-et-retours/.
   Week-ends et jours fériés retirés. Sans JavaScript, la phrase reste juste (« entre 3 et 7 jours ouvrés »). */
(() => {
  const bloc = document.querySelector('[data-arrivee-bloc]'); if (!bloc) return;
  const en = document.documentElement.lang === 'en';
  const feries = ['12-25', '12-26', '01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '2027-03-26', '2027-03-29', '2027-05-06', '2027-05-17'];
  const deux = (n) => String(n).padStart(2, '0');
  const ouvre = (d) => { const mj = deux(d.getMonth() + 1) + '-' + deux(d.getDate()); return d.getDay() % 6 !== 0 && !feries.includes(mj) && !feries.includes(d.getFullYear() + '-' + mj); };
  const apres = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); while (n > 0) { d.setDate(d.getDate() + 1); if (ouvre(d)) n--; } return d; };
  const dire = (d) => new Intl.DateTimeFormat(en ? 'en-GB' : 'fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  const met = (k, t) => { const e = bloc.querySelector('[data-arrivee="' + k + '"]'); if (e) e.textContent = t; };
  met('de', (en ? '' : 'le ') + dire(apres(3))); met('lien', en ? ' and ' : ' et '); met('a', (en ? '' : 'le ') + dire(apres(7)));
  const j = new Date(), mj = deux(j.getMonth() + 1) + '-' + deux(j.getDate());
  if (mj > '12-14' && mj < '12-25') bloc.append(en ? ' Delivery before Christmas is not guaranteed.' : ' Réception avant Noël non garantie.');
})();
