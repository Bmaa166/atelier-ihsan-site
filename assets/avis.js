// Google Avis clients : le module de Google ne se charge, et l'e-mail ne lui est transmis, qu'après un clic du client.
(() => {
  const bloc = document.querySelector('[data-avis]'), btn = bloc && bloc.querySelector('button'), msg = bloc && bloc.querySelector('[data-avis-msg]'); if (!btn) return;
  let s = ''; try { s = sessionStorage.getItem('ihsanMerci') || ''; } catch (e) { }
  if (!/^cs_live_[A-Za-z0-9]{10,200}$/.test(s)) return;
  bloc.hidden = false;
  const rate = () => { msg.textContent = bloc.dataset.rate; msg.hidden = false; btn.disabled = false; };
  btn.addEventListener('click', async () => {
    btn.disabled = true; msg.hidden = true;
    try {
      const r = await fetch('/api/avis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ s }) }); if (!r.ok) return rate();
      const d = await r.json();
      window.___gcfg = { lang: document.documentElement.lang === 'sv' ? 'sv' : document.documentElement.lang === 'en' ? 'en_GB' : 'fr' };
      window.renderOptIn = () => window.gapi.load('surveyoptin', () => {
        window.gapi.surveyoptin.render({ merchant_id: 5922240596, order_id: d.num, email: d.email, delivery_country: d.pays, estimated_delivery_date: d.date, opt_in_style: 'CENTER_DIALOG' });
      });
      const j = document.createElement('script'); j.src = 'https://apis.google.com/js/platform.js?onload=renderOptIn'; j.async = true; j.onerror = rate; document.head.appendChild(j);
    } catch (e) { rate(); }
  });
})();
