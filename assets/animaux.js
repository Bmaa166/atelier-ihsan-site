(function () {
  var f = document.getElementById('liste-attente'); if (!f) return;
  var msg = document.getElementById('an-msg'), btn = f.querySelector('button[type=submit]');
  function say(t, ok) { msg.textContent = t; msg.className = 'hint' + (ok ? ' ok' : ' err'); }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = f.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { f.email.setAttribute('aria-invalid', 'true'); say('Vérifiez votre adresse e-mail.'); return; }
    f.email.removeAttribute('aria-invalid');
    if (!f.accord.checked) { say("Cochez la case d'accord pour recevoir l'e-mail d'ouverture."); return; }
    var produits = [].slice.call(f.querySelectorAll('input[name=produits]:checked')).map(function (i) { return i.value; });
    var animal = (f.querySelector('input[name=animal]:checked') || {}).value || 'autre';
    btn.disabled = true; say('Inscription en cours…', true);
    fetch('/api/liste-attente', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, prenom: f.prenom.value, animal: animal, produits: produits, accord: true, site: f.site.value }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok) { f.reset(); say("C'est noté ! Un e-mail de confirmation arrive dans votre boîte.", true);
          try { if (window.fbq) window.fbq('track', 'Lead'); } catch (e) {} }
        else say((x.d && x.d.error) ? 'Oups : ' + x.d.error + '.' : 'Oups, réessayez dans un instant.');
      })
      .catch(function () { say('Connexion impossible, réessayez dans un instant.'); })
      .then(function () { btn.disabled = false; });
  });
})();
