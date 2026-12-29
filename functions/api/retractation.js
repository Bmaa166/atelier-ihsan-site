// Cloudflare Pages Function : fonctionnalité de rétractation en ligne (art. L. 221-21 et D. 221-5 du Code de la consommation,
// directive (UE) 2023/2673, en vigueur depuis le 19/06/2026).
// Le client remplit /retractation/ (ou /en/withdrawal/), confirme sa déclaration, puis :
// 1) un accusé de réception est envoyé SANS DÉLAI sur support durable (e-mail) au client : contenu de la déclaration + date et heure ;
// 2) une copie part à contact@atelierihsan.com pour traiter le remboursement.
// Aucun motif n'est demandé (L. 221-18). Aucune donnée n'est stockée ici : la trace est l'e-mail (Brevo garde aussi le journal d'envoi).
// Secret utilisé : BREVO_API_KEY (déjà en place pour les e-mails de remerciement).

const ORIGIN = 'https://atelierihsan.com';
const SHOP = 'contact@atelierihsan.com';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const ORIGINS = [ORIGIN, 'https://www.atelierihsan.com'];
const LIEN = /https?:|www\.|\b[a-z0-9-]+\.(?:com|fr|net|org|io|ru|xyz|top|link|ly|me|co|info|biz|app|site|online)\b/i;
const LIMITE_HEURE = 3;

// Limite « au mieux » par adresse IP, gardée une heure dans le cache Cloudflare du centre de données.
async function tropDEnvois(request) {
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'inconnue';
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
    const cle = new Request(`${ORIGIN}/__limite/retractation/${[...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')}`);
    const deja = await caches.default.match(cle);
    const n = deja ? parseInt(await deja.text(), 10) || 0 : 0;
    if (n >= LIMITE_HEURE) return true;
    await caches.default.put(cle, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
    return false;
  } catch (e) { return false; } // le cache ne doit jamais bloquer une vraie rétractation
}

function stamp(d, lang) {
  const paris = new Intl.DateTimeFormat(lang === 'sv' ? 'sv-SE' : lang === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'full', timeStyle: 'medium' }).format(d);
  return `${paris} (${lang === 'sv' ? 'svensk tid' : lang === 'en' ? 'Paris time' : 'heure de Paris'}) · ${d.toISOString()}`;
}

function ack(lang, f, when) {
  const sv = lang === 'sv';
  const en = lang === 'en';
  const rows = [
    [sv ? 'Namn' : en ? 'Name' : 'Nom et prénom', f.nom],
    [sv ? 'E-post för beställningen' : en ? 'Order email' : 'E-mail de la commande', f.email],
    [sv ? 'Ordernummer' : en ? 'Order reference' : 'Référence de la commande', f.commande || (sv ? 'ej angivet' : en ? 'not given' : 'non indiquée')],
    [sv ? 'Beställnings- eller leveransdatum' : en ? 'Order date' : 'Date de la commande', f.date || (sv ? 'ej angivet' : en ? 'not given' : 'non indiquée')],
    [sv ? 'Varor' : en ? 'Items concerned' : 'Articles concernés', f.articles || (sv ? 'hela beställningen' : en ? 'the whole order' : 'toute la commande')],
    [sv ? 'Skickat' : en ? 'Sent on' : 'Envoyée le', when],
  ];
  const table = `<table style="border-collapse:collapse;margin:12px 0 18px;font-size:15px">${rows.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#6B6B6B;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}</table>`;
  const subject = sv ? 'Bekräftelse på att du har ångrat ditt köp – Atelier Ihsān' : en ? 'Acknowledgement of your withdrawal – Atelier Ihsān' : 'Accusé de réception de votre rétractation – Atelier Ihsān';
  const body = sv
    ? `<p>Hej!</p><p>Vi har tagit emot ditt meddelande om ångrat köp. Det här mejlet är din mottagningsbekräftelse.</p><p><b>Ditt meddelande:</b> Jag meddelar härmed att jag frånträder mitt köpeavtal för varorna nedan.</p>${table}<p><b>Så går det till nu</b></p><ul style="padding-left:18px"><li>Skicka tillbaka varan eller varorna inom 14 dagar från i dag. Vi svarar med returadressen. Du betalar returfrakten.</li><li>Vi betalar tillbaka allt du har betalat, även leveranskostnaden, inom 14 dagar från i dag, med samma betalningssätt som vid köpet. Vi får vänta tills vi har fått varan eller ett bevis på att du har skickat den, beroende på vad som sker först.</li><li>Personliga tavlor där förhandsvisningen är godkänd och tillverkningen har börjat, och digitala filer som redan har levererats, omfattas inte av ångerrätten.</li></ul><p>Har du en fråga? Svara på det här mejlet.</p><p>Atelier Ihsān</p>`
    : en
    ? `<p>Hello,</p><p>We have received your withdrawal statement. This email is your acknowledgement of receipt.</p><p><b>Your statement:</b> I hereby give notice that I withdraw from my contract of sale for the goods listed below.</p>${table}<p><b>What happens next</b></p><ul style="padding-left:18px"><li>Please send the item(s) back within 14 days of today. We will reply with the return address. Return costs are paid by you.</li><li>We will refund all payments received, including delivery costs, within 14 days of today, using the payment method you used for the order. We may wait until we have received the item(s), or proof that you have sent them, whichever comes first.</li><li>Personalised creations whose preview has been approved, and digital files already downloaded, are not covered by the right of withdrawal.</li></ul><p>A question? Simply reply to this email.</p><p>Atelier Ihsān</p>`
    : `<p>Bonjour,</p><p>Nous avons bien reçu votre déclaration de rétractation. Cet e-mail en est l'accusé de réception.</p><p><b>Votre déclaration :</b> je vous notifie par la présente ma rétractation du contrat portant sur la vente des biens ci-dessous.</p>${table}<p><b>La suite</b></p><ul style="padding-left:18px"><li>Merci de nous renvoyer le ou les articles dans les 14 jours à compter d'aujourd'hui. Nous vous répondons avec l'adresse de retour. Les frais de renvoi sont à votre charge.</li><li>Nous vous remboursons la totalité des sommes versées, frais de livraison compris, dans les 14 jours à compter d'aujourd'hui, par le moyen de paiement utilisé pour la commande. Nous pouvons attendre d'avoir reçu le ou les articles, ou la preuve de leur expédition, selon ce qui arrive en premier.</li><li>Les créations personnalisées dont l'aperçu a été validé et les fichiers numériques déjà téléchargés ne sont pas concernés par le droit de rétractation.</li></ul><p>Une question ? Répondez simplement à cet e-mail.</p><p>Atelier Ihsān</p>`;
  const html = `<!doctype html><html lang="${sv ? 'sv' : en ? 'en' : 'fr'}"><body style="margin:0;background:#F7F2E8"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.6;color:#1E2A26"><p style="text-align:center;margin:0 0 22px;font-size:13px;color:#0F3D33;letter-spacing:2px">ATELIER IHSĀN · إحسان</p>${body}<p style="margin-top:28px;font-size:12px;color:#6B6B6B;text-align:center"><a href="${ORIGIN}${sv ? '/sv/' : en ? '/en/' : '/'}" style="color:#0F3D33">atelierihsan.com</a></p></div></body></html>`;
  return { subject, html, table };
}

async function send(env, msg) {
  return fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(msg) });
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text(); if (raw.length > 5000) return json({ error: 'trop long' }, 413);
  // Origine obligatoire : un navigateur l'envoie toujours sur ce POST ; une requête sans Origin vient d'un script.
  const origin = request.headers.get('Origin'); if (!ORIGINS.includes(origin)) return json({ error: 'origine refusée' }, 403);
  let b; try { b = JSON.parse(raw); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  if (b.site) return json({ ok: true }); // champ piège anti-robot, invisible pour les humains
  const lang = ['en', 'sv'].includes(b.lang) ? b.lang : 'fr';
  const f = { nom: clean(b.nom, 120), email: clean(b.email, 254).toLowerCase(), commande: clean(b.commande, 120), date: clean(b.date, 40), articles: clean(b.articles, 500) };
  if (f.nom.length < 2) return json({ error: lang === 'sv' ? 'Skriv ditt namn.' : lang === 'en' ? 'Please enter your name.' : 'Indiquez votre nom et prénom.', champ: 'nom' }, 400);
  if (!EMAIL.test(f.email)) return json({ error: lang === 'sv' ? 'Skriv en giltig e-postadress.' : lang === 'en' ? 'Please enter a valid email address.' : 'Indiquez une adresse e-mail valide.', champ: 'email' }, 400);
  if (b.confirme !== true) return json({ error: lang === 'sv' ? 'Bekräfta att du ångrar köpet.' : lang === 'en' ? 'Please confirm your withdrawal.' : 'Confirmez votre rétractation.' }, 400);
  if (!env.BREVO_API_KEY) return json({ error: lang === 'sv' ? 'Det går inte att skicka just nu: skriv till contact@atelierihsan.com.' : lang === 'en' ? 'Sending is temporarily unavailable: please write to contact@atelierihsan.com.' : 'Envoi momentanément indisponible : écrivez à contact@atelierihsan.com.' }, 503);
  // Anti-abus : ce formulaire envoie un e-mail à l'adresse saisie. Pas de lien dans les champs libres
  // (sinon le site pourrait servir à envoyer des messages piégés en son nom), et 3 envois par heure et par adresse IP.
  if ([f.nom, f.commande, f.date, f.articles].some((v) => LIEN.test(v))) return json({ error: lang === 'sv' ? 'Länkar är inte tillåtna i formuläret.' : lang === 'en' ? 'Links are not accepted in this form.' : 'Les liens ne sont pas acceptés dans ce formulaire.' }, 400);
  if (await tropDEnvois(request)) return json({ error: lang === 'sv' ? 'För många försök: försök igen senare eller skriv till contact@atelierihsan.com.' : lang === 'en' ? 'Too many requests: please try again later or write to contact@atelierihsan.com.' : 'Trop de demandes : réessayez plus tard ou écrivez à contact@atelierihsan.com.' }, 429);

  const now = new Date();
  const when = stamp(now, lang);
  const { subject, html, table } = ack(lang, f, when);
  const r1 = await send(env, { sender: { name: 'Atelier Ihsān', email: SHOP }, replyTo: { email: SHOP, name: 'Atelier Ihsān' }, to: [{ email: f.email, name: f.nom }], subject, htmlContent: html, tags: ['retractation', lang] });
  if (!r1.ok) { console.log('brevo ack', r1.status, await r1.text()); return json({ error: lang === 'sv' ? 'Meddelandet kunde inte skickas: försök igen eller skriv till contact@atelierihsan.com.' : lang === 'en' ? 'Your statement could not be sent: please try again or write to contact@atelierihsan.com.' : "Votre déclaration n'a pas pu être envoyée : réessayez ou écrivez à contact@atelierihsan.com." }, 502); }
  const r2 = await send(env, { sender: { name: 'Atelier Ihsān – site', email: SHOP }, replyTo: { email: f.email, name: f.nom }, to: [{ email: SHOP }], subject: `[Rétractation] ${f.nom} – ${f.commande || f.email}`, htmlContent: `<p>Rétractation reçue en ligne (${lang.toUpperCase()}). Accusé envoyé au client. À rembourser sous 14 jours (Stripe), retenue possible jusqu'à réception du retour ou preuve d'envoi.</p>${table}`, tags: ['retractation-copie'] });
  if (!r2.ok) console.log('brevo copie', r2.status, await r2.text());
  return json({ ok: true, envoye: when });
}

export const onRequestGet = () => json({ error: 'méthode refusée' }, 405);
