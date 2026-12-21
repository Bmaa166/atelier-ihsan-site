/* Image gratuite du prénom en calligraphie arabe : dessinée dans le navigateur, rien n'est envoyé ni enregistré. */
(() => {
  const btn = document.querySelector('[data-img-prenom]'), msg = document.querySelector('[data-img-msg]');
  const ar = document.querySelector('[data-pv-ar]'), lat = document.querySelector('[data-pv-lat]');
  if (!btn || !msg || !ar || !lat) return;
  btn.hidden = false;
  const accueil = msg.textContent, form = document.querySelector('[data-studio]');
  if (form) form.addEventListener('input', () => { msg.textContent = accueil; });
  btn.addEventListener('click', async () => {
    const texte = ar.textContent.trim(), nom = lat.textContent.trim();
    if (!texte || ar.getAttribute('visibility') === 'hidden') {
      msg.textContent = "Ce texte n'est pas encore dans notre liste : l'image n'est pas disponible. Vous pouvez saisir l'écriture arabe dans le champ prévu si vous la connaissez.";
      return;
    }
    btn.disabled = true;
    try {
      const police = getComputedStyle(ar).fontFamily;
      await document.fonts.load(`200px ${police}`, texte);
      const c = document.createElement('canvas'), x = c.getContext('2d');
      c.width = c.height = 1200;
      x.fillStyle = '#F7F2E8'; x.fillRect(0, 0, 1200, 1200);
      x.strokeStyle = '#B08D57'; x.lineWidth = 3; x.strokeRect(50, 50, 1100, 1100);
      x.fillStyle = '#1F4A3C'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = `200px ${police}`;
      let m = x.measureText(texte);
      const l = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const t = 200 * Math.min(900 / l, 480 / h, 2.6);
      x.font = `${t}px ${police}`; m = x.measureText(texte);
      x.fillText(texte, 600 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 540 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      x.direction = 'ltr'; x.font = `${Math.max(26, Math.min(44, 1500 / Math.max(nom.length, 1)))}px Cormorant, Georgia, serif`;
      x.fillText(nom, 600, 960, 1000);
      x.fillStyle = '#6B6457'; x.font = '26px Jost, Arial, sans-serif'; x.fillText('atelierihsan.com', 600, 1105);
      const b = await new Promise((r) => c.toBlob(r, 'image/png'));
      const a = document.createElement('a'), u = URL.createObjectURL(b);
      const slug = nom.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'calligraphie';
      a.href = u; a.download = `${slug}-calligraphie-arabe.png`; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 10000);
      msg.textContent = "Image téléchargée. Pour un tatouage ou une gravure, faites toujours relire l'écriture par une personne qui lit l'arabe.";
    } catch (e) { msg.textContent = "L'image n'a pas pu être créée. Réessayez dans un instant."; }
    btn.disabled = false;
  });
})();
