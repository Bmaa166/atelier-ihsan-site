(() => {
  const EN = document.documentElement.lang === 'en', $ = (s) => document.querySelector(s);
  const T = EN ? {
    recue: ['Order received', 'Your payment is confirmed and your order is recorded.'],
    apercu: ['Preview', 'We check the Arabic script by hand and email you the final preview within one working day.', 'The preview has been emailed to you. Please check your spam folder too.'],
    validee: ['Approved by you', 'Nothing is printed until you approve the preview. Just reply to our email.', 'You approved the preview. Thank you.'],
    preparation: ['Print file checked', 'We check your print file and send it to the workshop.'],
    impression: ['Printing and framing', 'Your frame is printed and mounted to order in the partner workshop closest to you: 1 to 2 working days.'],
    gravure: ['Engraving', 'We check the name in Arabic, then the jewel is laser-engraved by our partner workshop in France.'],
    expediee: ['Shipped', 'Your parcel is on its way: 2 to 5 working days.'],
    livree: ['Delivered', 'Delivery in progress. The carrier’s tracking link is just above.', 'Your parcel has arrived. If anything is damaged, reply to our email with a photo: we reprint or refund.'],
    envoye: ['File sent', 'As soon as you approve the preview, we email you the ready-to-print file.', 'Your ready-to-print file has been emailed to you.'],
    done: 'Done', now: 'In progress', next: 'Coming up', on: 'on', order: 'Order', placed: 'placed on', track: 'Track my parcel', with: 'with',
    wait: 'Your order is being recorded. This page refreshes by itself in a few seconds.', nf: 'We cannot find this order. Check the number and the email used when paying, or write to us.',
    bad: 'This link is not valid. Use the link from your confirmation email, or the form below.', ko: 'Tracking is unavailable right now. Please try again in a moment.', upd: 'Last update:',
  } : {
    recue: ['Commande reçue', 'Votre paiement est confirmé et votre commande est enregistrée.'],
    apercu: ['Aperçu', "Nous relisons l'écriture arabe à la main et vous envoyons l'aperçu final par e-mail sous 24 h ouvrées.", "L'aperçu vous a été envoyé par e-mail. Pensez à regarder aussi dans vos spams."],
    validee: ['Validée par vous', "Rien n'est imprimé sans votre accord. Il suffit de répondre à notre e-mail.", "Vous avez validé l'aperçu. Merci."],
    preparation: ["Fichier d'impression vérifié", "Nous contrôlons votre fichier d'impression et l'envoyons à l'atelier."],
    impression: ['Impression et encadrement', "Votre cadre est imprimé et monté à la commande dans l'atelier partenaire le plus proche de chez vous : 1 à 2 jours ouvrés."],
    gravure: ['Gravure', 'Nous relisons le prénom en arabe, puis le bijou est gravé au laser par notre atelier partenaire en France.'],
    expediee: ['Expédiée', 'Votre colis est en route : 2 à 5 jours ouvrés.'],
    livree: ['Livrée', 'Livraison en cours. Le lien de suivi du transporteur est juste au-dessus.', "Votre colis est arrivé. S'il est abîmé, répondez à notre e-mail avec une photo : nous réimprimons ou remboursons."],
    envoye: ['Fichier envoyé', 'Dès votre accord, nous vous envoyons par e-mail le fichier prêt à imprimer.', 'Votre fichier prêt à imprimer vous a été envoyé par e-mail.'],
    done: 'Fait', now: 'En cours', next: 'À venir', on: 'le', order: 'Commande', placed: 'passée le', track: 'Suivre mon colis', with: 'avec',
    wait: "Votre commande est en cours d'enregistrement. Cette page se met à jour toute seule dans quelques secondes.", nf: "Nous ne trouvons pas cette commande. Vérifiez le numéro et l'e-mail utilisé au paiement, ou écrivez-nous.",
    bad: "Ce lien n'est pas valable. Utilisez le lien de votre e-mail de confirmation, ou le formulaire ci-dessous.", ko: "Le suivi est indisponible pour l'instant. Réessayez dans un instant.", upd: 'Dernière mise à jour :',
  };
  const box = $('[data-suivi]'), msg = $('[data-suivi-msg]'), form = $('[data-suivi-form]'); if (!box) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const jour = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString(EN ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const dire = (t) => { msg.textContent = t || ''; msg.hidden = !t; };

  function montrer(f) {
    dire(''); box.replaceChildren(); box.hidden = false; if (form) form.hidden = true;
    box.appendChild(el('p', 'sv-num', `${T.order} ${f.num}`));
    box.appendChild(el('p', 'sv-date', `${T.placed} ${jour(f.cree)}`));
    if (f.articles.length) { const ul = el('ul', 'sv-art'); f.articles.forEach((a) => ul.appendChild(el('li', '', a))); box.appendChild(ul); }
    const ol = el('ol', 'sv-etapes'), fini = f.etape >= f.parcours.length - 1;
    f.parcours.forEach((k, i) => {
      const etat = i <= f.etape ? 'fait' : i === f.etape + 1 ? 'cours' : 'venir', li = el('li', 'sv-' + etat), t = T[k] || [k, ''];
      if (etat === 'cours') li.setAttribute('aria-current', 'step');
      li.appendChild(el('span', 'sv-pt')); const d = el('div');
      d.appendChild(el('b', '', t[0])); d.appendChild(el('span', 'sv-etat', etat === 'fait' ? (f.dates[k] ? `${T.done} ${T.on} ${jour(f.dates[k])}` : T.done) : etat === 'cours' ? T.now : T.next));
      if (etat !== 'venir' || i === f.etape + 2) d.appendChild(el('p', '', etat === 'fait' && t[2] ? t[2] : t[1]));
      if (k === 'expediee' && i <= f.etape && f.suivi.url.startsWith('https://')) { const a = el('a', 'btn sv-btn', T.track + (f.suivi.transporteur ? ` ${T.with} ${f.suivi.transporteur}` : '')); a.href = f.suivi.url; a.rel = 'noopener noreferrer'; a.target = '_blank'; d.appendChild(a); }
      li.appendChild(d); ol.appendChild(li);
    });
    box.appendChild(ol);
    if (f.note) box.appendChild(el('p', 'sv-note', f.note));
    if (f.maj) box.appendChild(el('p', 'sv-maj', `${T.upd} ${jour(f.maj)}`));
    box.classList.toggle('sv-fini', fini);
    try { history.replaceState(null, '', location.pathname + '?c=' + f.jeton); } catch (e) {}
  }

  async function charger(q, essais) {
    let r; try { r = await fetch('/api/suivi?' + q, { headers: { Accept: 'application/json' } }); } catch (e) { return dire(T.ko); }
    if (r.ok) return montrer(await r.json());
    if (r.status === 404 && q.startsWith('s=') && essais > 0) { dire(T.wait); return setTimeout(() => charger(q, essais - 1), 5000); }
    dire(r.status === 404 ? T.nf : r.status === 400 ? T.bad : T.ko); if (form) form.hidden = false;
  }

  const p = new URLSearchParams(location.search), c = p.get('c'), s = p.get('s');
  if (c && /^[a-f0-9]{32}$/.test(c)) charger('c=' + c, 0); else if (s && /^cs_[A-Za-z0-9_]{10,220}$/.test(s)) charger('s=' + encodeURIComponent(s), 8); else if (c || s) dire(T.bad);
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = form.querySelector('button'); b.disabled = true; dire('');
    try {
      const r = await fetch('/api/suivi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ num: form.num.value, email: form.email.value }) });
      if (r.ok) montrer(await r.json()); else dire(r.status === 404 ? T.nf : T.ko);
    } catch (err) { dire(T.ko); }
    b.disabled = false;
  });
})();
