// Page privée /impression/ : prix d'abord, commande ensuite, au clic du propriétaire.
(() => {
  const f = document.querySelector('[data-imp]'), dv = document.querySelector('[data-devis]'), msg = document.querySelector('[data-msg]'); if (!f) return;
  const eur = (n) => n.toFixed(2).replace('.', ',') + ' €', E = f.elements, q = new URLSearchParams(location.search);
  if (/^IH-[A-Z2-9]{6}$/.test(q.get('n') || '')) E.num.value = q.get('n');
  const dire = (t) => { msg.textContent = t; };
  const api = async (corps, type = 'application/json') => { const r = await fetch('/api/impression', { method: 'POST', headers: { 'Content-Type': type, 'X-Code': E.code.value }, body: type === 'application/json' ? JSON.stringify(corps) : corps }); const j = await r.json().catch(() => ({ error: 'réponse illisible' })); if (!r.ok) throw new Error(j.error || r.status); return j; };
  const base = () => ({ num: E.num.value.trim().toUpperCase(), format: E.format.value, finition: E.finition.value });
  const vide = () => { dv.hidden = true; dv.replaceChildren(); }; f.addEventListener('input', vide);
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); vide(); dire('Calcul du prix…');
    try {
      const b = base(), d = await api({ action: 'devis', ...b }); dire('');
      const p = document.createElement('p'); p.textContent = `${d.reel ? '' : 'ESSAI, rien ne sera imprimé ni facturé. '}Livraison : ${d.ville} (${d.pays}). ${d.valide ? 'Le client a validé.' : 'Le client n’a PAS encore validé : commande bloquée.'}`; dv.append(p);
      d.ports.forEach((x) => {
        const ht = d.cadre + x.prix, k = document.createElement('button'); k.type = 'button'; k.className = 'btn'; k.disabled = !d.valide;
        k.textContent = `2. Commander, ${x.transporteur} (${x.delai}) : environ ${eur(ht)} HT, ${eur(ht * 1.2)} avec TVA`;
        k.addEventListener('click', async () => {
          const im = E.fichier.files[0]; if (!im) { dire('Choisissez d’abord le fichier d’impression.'); return; }
          const cm = b.format.split('x').map(parseFloat), t = await createImageBitmap(im).catch(() => null);
          if (!t || Math.min(t.width / cm[0], t.height / cm[1]) * 2.54 < 200) { dire('Fichier refusé : image illisible ou trop petite pour ce format (version réduite ?).'); return; }
          dv.querySelectorAll('button').forEach((z) => { z.disabled = true; }); dire('Envoi du fichier…');
          try { const u = await api(im, 'image/jpeg'); dire('Commande en cours…'); const r = await api({ action: 'commande', ...b, transporteur: x.transporteur, fichier: u.fichier, confirme: true }); dire(`${r.reel ? 'Commande passée' : 'Essai réussi'} : n° ${r.id}, état « ${r.statut} ».`); } catch (e) { dire('Non commandé : ' + e.message); }
        });
        const l = document.createElement('p'); l.append(k); dv.append(l);
      });
      if (!d.ports.length) dire('L’imprimeur ne propose aucun transporteur pour cette adresse.'); dv.hidden = false;
    } catch (e) { dire(e.message); }
  });
  document.querySelector('[data-etat]').addEventListener('click', async () => { try { const r = await api({ action: 'etat', num: base().num }); dire(`N° ${r.id} : ${r.statut}${r.numero ? ', colis ' + r.numero + ' (' + r.transporteur + ')' : ''}${r.montants ? ', montants ' + JSON.stringify(r.montants) : ''}`); } catch (e) { dire(e.message); } });
})();
