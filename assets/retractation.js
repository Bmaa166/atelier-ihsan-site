// Parcours de rétractation en 2 étapes : 1) déclaration, 2) « Confirmer la rétractation » → POST /api/retractation.
(function () {
  var form = document.getElementById('retract-form');
  if (!form) return;
  var en = document.documentElement.lang === 'en';
  var sv = document.documentElement.lang === 'sv';
  var step1 = document.getElementById('retract-step1');
  var step2 = document.getElementById('retract-step2');
  var done = document.getElementById('retract-done');
  var recap = document.getElementById('retract-recap');
  var err = document.getElementById('retract-err');
  var btnBack = document.getElementById('retract-back');
  var btnConfirm = document.getElementById('retract-confirm');
  var when = document.getElementById('retract-when');
  var f = function (n) { return form.elements[n]; };
  var labels = sv
    ? { nom: 'Namn', email: 'E-post för beställningen', commande: 'Ordernummer', date: 'Beställnings- eller leveransdatum', articles: 'Varor', none: 'ej angivet', all: 'hela beställningen' }
    : en
    ? { nom: 'Name', email: 'Order email', commande: 'Order reference', date: 'Order date', articles: 'Items concerned', none: 'not given', all: 'the whole order' }
    : { nom: 'Nom et prénom', email: 'E-mail de la commande', commande: 'Référence de la commande', date: 'Date de la commande', articles: 'Articles concernés', none: 'non indiquée', all: 'toute la commande' };

  function show(el, on) { el.hidden = !on; }
  function setErr(msg) { err.textContent = msg || ''; show(err, !!msg); }

  form.addEventListener('submit', function (e) {
    e.preventDefault(); setErr('');
    ['nom', 'email'].forEach(function (n) { f(n).removeAttribute('aria-invalid'); });
    if (f('nom').value.trim().length < 2) { f('nom').setAttribute('aria-invalid', 'true'); f('nom').focus(); return setErr(sv ? 'Skriv ditt namn.' : en ? 'Please enter your name.' : 'Indiquez votre nom et prénom.'); }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f('email').value.trim())) { f('email').setAttribute('aria-invalid', 'true'); f('email').focus(); return setErr(sv ? 'Skriv en giltig e-postadress.' : en ? 'Please enter a valid email address.' : 'Indiquez une adresse e-mail valide.'); }
    recap.textContent = '';
    ['nom', 'email', 'commande', 'date', 'articles'].forEach(function (n) {
      var v = f(n).value.trim() || (n === 'articles' ? labels.all : labels.none);
      var dt = document.createElement('dt'); dt.textContent = labels[n];
      var dd = document.createElement('dd'); dd.textContent = v;
      recap.appendChild(dt); recap.appendChild(dd);
    });
    show(step1, false); show(step2, true); btnConfirm.focus();
  });

  btnBack.addEventListener('click', function () { setErr(''); show(step2, false); show(step1, true); f('nom').focus(); });

  btnConfirm.addEventListener('click', function () {
    setErr(''); btnConfirm.disabled = true;
    var body = { lang: sv ? 'sv' : en ? 'en' : 'fr', confirme: true, site: f('site').value };
    ['nom', 'email', 'commande', 'date', 'articles'].forEach(function (n) { body[n] = f(n).value.trim(); });
    fetch('/api/retractation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (!x.ok || !x.d.ok) { btnConfirm.disabled = false; return setErr(x.d.error || (sv ? 'Det gick inte att skicka: skriv till contact@atelierihsan.com.' : en ? 'Sending failed: please write to contact@atelierihsan.com.' : 'Échec de l\'envoi : écrivez à contact@atelierihsan.com.')); }
        when.textContent = x.d.envoye || '';
        show(step2, false); show(done, true); done.focus();
      })
      .catch(function () { btnConfirm.disabled = false; setErr(sv ? 'Anslutningsproblem: försök igen eller skriv till contact@atelierihsan.com.' : en ? 'Connection problem: please try again, or write to contact@atelierihsan.com.' : 'Problème de connexion : réessayez, ou écrivez à contact@atelierihsan.com.'); });
  });
})();
