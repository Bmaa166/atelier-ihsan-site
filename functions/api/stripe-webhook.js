// Cloudflare Pages Function : e-mail de remerciement « du fondateur » après chaque paiement Stripe.
// Stripe → POST /api/stripe-webhook (événement checkout.session.completed).
// 1) vérifie la signature Stripe (STRIPE_WEBHOOK_SECRET) : sans elle, rien n'est fait ;
// 2) ajoute ou met à jour le client dans Brevo (liste FR ou EN) → les relances J+10 … J+365 partent du scénario Brevo ;
// 3) envoie tout de suite l'e-mail de remerciement (Brevo, expéditeur contact@atelierihsan.com).
// 4) prévient l'atelier : e-mail détaillé à contact@atelierihsan.com + SMS (Brevo, crédits déjà achetés), avec la liste de ce
//    qu'il reste à faire. Part aussi si le mail client échoue ou si le paiement est en attente. Un échec ici ne gêne jamais le client.
//    Le SMS et Telegram partent d'abord : si l'un échoue, la raison est écrite dans l'e-mail d'alerte.
// 5) panier laissé (événement checkout.session.expired, à cocher dans Stripe) : UN seul e-mail, seulement si le client a donné son
//    accord sur la page de paiement, avec le lien Stripe qui rouvre son panier. Jamais plus d'un par personne et par 30 jours.
// Facultatif : TELEGRAM_BOT_TOKEN et TELEGRAM_CHAT_ID (secrets, message Telegram sans donnée client), ALERTE_TEL (autre numéro pour le SMS, « non » pour le couper), ALERTE_EMAIL (adresse en plus).
// Secrets à ajouter par BMA dans Cloudflare Pages (chiffrés) : STRIPE_WEBHOOK_SECRET, BREVO_API_KEY.
// Variables simples (non secrètes) : BREVO_LIST_FR, BREVO_LIST_EN (numéros des listes Brevo).
// Aucune donnée de carte ne passe ici : seulement l'e-mail, le prénom, la langue et le nom des articles.

import { creerSuivi } from './suivi.js';

const ORIGIN = 'https://atelierihsan.com';
const CODE = 'MERCI10'; // code promo Stripe −10 %, valable dans toutes les devises (Stripe, depuis le 24/12/2026)
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function sameText(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

async function verify(raw, header, secret) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(',').map((kv) => kv.split('=')).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v.trim()]));
  const t = parseInt(parts.t, 10); if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const v1s = header.split(',').filter((kv) => kv.trim().startsWith('v1=')).map((kv) => kv.trim().slice(3));
  const expected = await hmacHex(secret, `${t}.${raw}`);
  return v1s.some((v) => sameText(v, expected));
}

// Prénom pour « Bonjour … » : jamais le nom d'une société (carte professionnelle), ni une civilité, ni une initiale.
const SOCIETE = /(^|[\s.,])(llc|ltd|limited|inc|corp|gmbh|sarl|sas|sasu|eurl|srl|plc|studio|company|agency|agence|association|soci[eé]t[eé]|entreprise|boutique|holding|group|groupe)([\s.,]|$)/i;
export function prenomDe(nom) {
  const full = String(nom || '').trim(); if (!full || SOCIETE.test(full)) return '';
  const mots = full.split(/\s+/).filter((m) => !/^(m|mr|mrs|ms|miss|mme|mlle|dr|monsieur|madame|mademoiselle)\.?$/i.test(m));
  const p = (mots[0] || '').replace(/[^\p{L}\p{M}'’-]/gu, '').slice(0, 30); if ([...p].length < 2) return '';
  return p === p.toUpperCase() ? p.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : p;
}

// Boutique suédoise : la page de suivi reste en anglais, l'e-mail le dit.
function mailSv(prenom, articles, perso, cadre, fichier, suivi, valide) {
  const next = [
    valide ? `Din personliga tavla: vi läser igenom den arabiska texten för hand och ${fichier ? 'förbereder' : 'trycker'} den sedan precis så som du godkände den på skärmen. Är vi det minsta osäkra hör vi av oss först. Ser du ett fel? Svara på det här mejlet direkt: vi kan rätta det tills ${fichier ? 'filen har skickats' : 'tryckningen börjar'}.` : '',
    perso ? `Din personliga tavla: vi kontrollerar den arabiska texten för hand och mejlar dig förhandsvisningen inom en arbetsdag. ${fichier ? 'När du har godkänt den får du filen med e-post, klar att skriva ut.' : 'Ingenting trycks innan du har godkänt den.'}` : '',
    cadre ? 'Din tavla trycks och ramas in på beställning hos vår partnerverkstad i Frankrike (2–3 arbetsdagar) och skickas sedan med fri frakt (2–5 arbetsdagar). Om den kommer fram skadad, svara med ett foto: vi trycker en ny eller betalar tillbaka.' : '',
  ].filter(Boolean);
  const bloc = suivi ? `<p style="margin:20px 0;padding:14px 16px;background:#fff;border:1px solid #E3D8C4">Ordernummer: <b style="letter-spacing:1px">${esc(suivi.num)}</b><br><a href="${ORIGIN}/en/track/?c=${suivi.jeton}" style="color:#0F3D33;font-weight:bold">Följ min beställning steg för steg (på engelska)</a></p>` : '';
  const list = articles.length ? `<ul style="padding-left:18px;margin:8px 0 16px">${articles.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
  const body = `<p>${prenom ? `Hej ${esc(prenom)}!` : 'Hej!'}</p><p>Tack för din beställning. Atelier Ihsān är en liten oberoende ateljé, och varje beställning betyder mycket för oss. Det här har du beställt:</p>${list}${next.map((p) => `<p>${p}</p>`).join('')}${bloc}<p>Som tack får du <b>10 % rabatt på din nästa beställning</b> på atelierihsan.com med koden <b style="letter-spacing:1px">${CODE}</b> (skriv in den på betalsidan).</p><p>Har du en fråga, eller vill du ha ett annat ord eller namn? Svara på det här mejlet, på svenska eller engelska.</p><p>Varma hälsningar,<br>Atelier Ihsān</p>`;
  return { subject: 'Tack för din beställning hos Atelier Ihsān', html: gabaritSv(body) };
}
const gabaritSv = (body) => `<!doctype html><html lang="sv"><body style="margin:0;background:#F7F2E8"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.6;color:#1E2A26"><p style="text-align:center;margin:0 0 22px;font-size:13px;color:#0F3D33;letter-spacing:2px">ATELIER IHSĀN · إحسان</p>${body}<p style="margin-top:28px;font-size:12px;color:#6B6B6B;text-align:center"><a href="${ORIGIN}/sv/" style="color:#0F3D33">atelierihsan.com</a></p></div></body></html>`;

function mail(lang, prenom, articles, perso, cadre, bijou, fichier, suivi, valide) {
  if (lang === 'sv') return mailSv(prenom, articles, perso, cadre, fichier, suivi, valide);
  const en = lang === 'en';
  // Lien de suivi : seulement si la fiche de suivi a bien été créée.
  const lienSuivi = suivi ? `${ORIGIN}${en ? '/en/track/' : '/suivi/'}?c=${suivi.jeton}` : '';
  const blocSuivi = suivi ? `<p style="margin:20px 0;padding:14px 16px;background:#fff;border:1px solid #E3D8C4">${en ? 'Order number' : 'Numéro de commande'} : <b style="letter-spacing:1px">${esc(suivi.num)}</b><br><a href="${lienSuivi}" style="color:#0F3D33;font-weight:bold">${en ? 'Track my order, step by step' : 'Suivre ma commande, étape par étape'}</a></p>` : '';
  const hi = prenom ? (en ? `Dear ${esc(prenom)},` : `Bonjour ${esc(prenom)},`) : (en ? 'Hello,' : 'Bonjour,');
  const list = articles.length ? `<ul style="padding-left:18px;margin:8px 0 16px">${articles.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
  const next = en
    ? [valide ? `Your personalised creation: we proofread the Arabic script by hand, then ${fichier ? 'prepare it' : 'print it'} exactly as you approved it on screen. If we notice anything at all, we write to you first. Spotted a mistake? Reply to this email straight away: we can still correct it until ${fichier ? 'the file is sent' : 'printing starts'}.` : '', perso ? `Your personalised creation: we check the Arabic script by hand and email you the final preview within one working day. ${fichier ? 'Once you approve it, we email you the file, ready to print.' : 'Nothing is printed until you approve it.'}` : '', cadre ? 'Your frame is printed and mounted to order in the partner workshop closest to you, then shipped with free delivery. If it arrives damaged, just reply with a photo: we reprint it or refund you.' : ''].filter(Boolean)
    : [bijou ? "Votre bijou : nous relisons le prénom en arabe, puis il est gravé au laser par notre atelier partenaire en France et expédié sous 48 heures ouvrées en point relais Mondial Relay. Vous recevez le suivi par e-mail." : '', valide ? `Votre création personnalisée : nous relisons l'écriture arabe à la main, puis nous ${fichier ? 'la préparons' : "l'imprimons"} telle que vous l'avez validée à l'écran. Au moindre doute, nous vous écrivons d'abord. Une erreur vous saute aux yeux ? Répondez tout de suite à cet e-mail : nous pouvons corriger tant que ${fichier ? "le fichier n'est pas envoyé" : "l'impression n'est pas lancée"}.` : '', perso ? `Votre création personnalisée : nous relisons l'écriture arabe à la main et vous envoyons l'aperçu final par e-mail sous 24 h ouvrées. ${fichier ? 'Dès votre accord, vous recevez par e-mail le fichier prêt à imprimer.' : "Rien n'est imprimé sans votre accord."}` : '', cadre ? "Votre cadre est imprimé et monté à la commande par notre atelier partenaire, en France, puis expédié avec la livraison offerte. S'il arrive abîmé, répondez simplement avec une photo : il est réimprimé ou remboursé." : ''].filter(Boolean);
  const subject = en ? 'Thank you for your order at Atelier Ihsān' : 'Merci pour votre commande chez Atelier Ihsān';
  const body = en
    ? `<p>${hi}</p><p>Thank you for your order. Atelier Ihsān is a small independent workshop, and every order really matters to us. Here is what you ordered:</p>${list}${next.map((p) => `<p>${p}</p>`).join('')}${blocSuivi}<p>As a thank-you, here is <b>10% off your next order</b> on atelierihsan.com with the code <b style="letter-spacing:1px">${CODE}</b> (enter it on the payment page, under “Add promotion code”).</p><p>A question, a wish for another word or name? Simply reply to this email: I read every message myself.</p><p>With gratitude,<br>The founder of Atelier Ihsān</p>`
    : `<p>${hi}</p><p>Merci pour votre commande. Atelier Ihsān est un petit atelier indépendant, et chaque commande compte vraiment pour nous. Voici ce que vous avez choisi :</p>${list}${next.map((p) => `<p>${p}</p>`).join('')}${blocSuivi}<p>Pour vous remercier, voici <b>−10 % sur votre prochaine commande</b> sur atelierihsan.com avec le code <b style="letter-spacing:1px">${CODE}</b> (à saisir sur la page de paiement, dans « Ajouter un code promotionnel »).</p><p>Une question, l'envie d'un autre mot ou d'un autre prénom ? Répondez simplement à cet e-mail : je lis chaque message moi-même.</p><p>Avec gratitude,<br>Le fondateur d'Atelier Ihsān</p>`;
  const html = `<!doctype html><html lang="${en ? 'en' : 'fr'}"><body style="margin:0;background:#F7F2E8"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.6;color:#1E2A26"><p style="text-align:center;margin:0 0 6px"><img src="${ORIGIN}/assets/img/logo-paiement.jpg" alt="Atelier Ihsān" width="72" height="72" style="border-radius:50%"></p><p style="text-align:center;margin:0 0 22px;font-size:13px;color:#0F3D33;letter-spacing:2px">ATELIER IHSĀN · إحسان</p>${body}<p style="margin-top:28px;font-size:12px;color:#6B6B6B;text-align:center"><a href="${ORIGIN}${en ? '/en/' : '/'}" style="color:#0F3D33">atelierihsan.com</a></p></div></body></html>`;
  return { subject, html };
}

async function brevo(env, path, method, body) {
  return fetch(`https://api.brevo.com/v3${path}`, { method, headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
}

// Comme brevo(), mais une coupure du réseau donne une réponse en échec au lieu d'arrêter tout le traitement.
const envoyer = (...a) => brevo(...a).catch((e) => { console.log('brevo', e.message); return new Response(String(e.message), { status: 599 }); });

// ---------- Alerte à l'atelier ----------
const SHOP = 'contact@atelierihsan.com';
const TEL = '33784914032'; // numéro WhatsApp déjà public sur /contact/
const CHAMPS = { modele: 'Modèle', prenom_latin: 'Texte', prenom_arabe: 'Arabe', source_arabe: 'Origine de l’arabe', ecriture: 'Écriture', calligraphie: 'Calligraphie', date: 'Date', apercu: 'Aperçu', dedicace: 'Dédicace', sens: 'Sens du prénom', mot: 'Mot', collection: 'Style', format: 'Format', cadre: 'Cadre', bijou: 'Bijou', finition: 'Finition', offre: 'Remise' };
const prix = (n, cur) => { const c = String(cur || '').toUpperCase(); return `${((n || 0) / 100).toFixed(2).replace('.', ',')} ${{ EUR: '€', GBP: '£', SEK: 'kr' }[c] || c}`; };
const gsm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();

function taches(lignes) {
  const t = [], a = (f) => lignes.some(f);
  const perso = a((l) => l.meta.type === 'perso' && l.meta.apercu !== 'validé avant paiement'), valide = a((l) => l.meta.type === 'perso' && l.meta.apercu === 'validé avant paiement');
  if (valide) t.push("Aperçu DÉJÀ validé par le client avant de payer : relire le texte et l'arabe, puis lancer la fabrication sans renvoyer d'aperçu. Un doute sur l'arabe : lui écrire avant d'imprimer.");
  if (perso) t.push("Relire le texte et l'arabe, puis envoyer l'aperçu au client (message A1). Rien n'est imprimé sans son accord écrit.");
  if (a((l) => l.meta.type === 'perso' && l.meta.format === 'PDF')) t.push(perso ? 'Fichier PDF : après son accord, envoyer le fichier par e-mail.' : 'Fichier PDF : envoyer le fichier par e-mail.');
  if (a((l) => l.meta.type === 'cadre' || (l.meta.type === 'perso' && l.meta.format !== 'PDF'))) t.push(`Cadre : commander sur atelierihsan.com/impression/ (imprimeur.fr ; hors Europe, comparer avec Gelato)${perso ? " (pour une création personnalisée, seulement après l'accord du client)" : ''}. L'adresse est relue dans Stripe.`);
  if (a((l) => l.meta.type === 'bijou')) t.push("Bijou : relire le prénom en arabe, commander chez Gingerlily, demander le point relais au client. Délai annoncé : expédié sous 48 h ouvrées.");
  if (!t.length) t.push('Articles non lus chez Stripe : ouvrir le paiement pour voir la commande.');
  if (a((l) => l.meta.type === 'cadre' || l.meta.type === 'bijou' || (l.meta.type === 'perso' && l.meta.format !== 'PDF'))) t.push('Envoyer le suivi au client dès l\'expédition.');
  return t;
}

// Mêmes mots que sur les images -sv de la boutique.
const SENS_SV = { bismillah: 'I Allahs, den Nåderikes, den Barmhärtiges namn', alhamdulillah: 'All lovprisning tillkommer Allah', 'ma-sha-allah': 'Vad Allah har velat, välsignad är Allah', salam: 'fred', hubb: 'kärlek', sabr: 'tålamod', amal: 'hopp' };
async function alerte(env, s, lignes, etat, suivi) {
  const c = s.customer_details || {}, liv = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {}, ad = liv.address || c.address || {};
  const refuse = etat === 'refuse', attente = etat === 'attente' || refuse, total = prix(s.amount_total, s.currency);
  const adresse = [liv.name || c.name, ad.line1, ad.line2, [ad.postal_code, ad.city].filter(Boolean).join(' '), ad.state, ad.country].filter(Boolean);
  const pi = typeof s.payment_intent === 'string' ? s.payment_intent : '';
  const lien = pi ? `https://dashboard.stripe.com/payments/${encodeURIComponent(pi)}` : 'https://dashboard.stripe.com/payments';
  const art = lignes.map((l) => `<li><b>${esc(l.nom)}</b>${Object.keys(CHAMPS).filter((k) => l.meta[k]).map((k) => `<br>${CHAMPS[k]} : ${esc(l.meta[k])}`).join('')}</li>`).join('');
  const titre = refuse ? 'Paiement refusé, commande annulée' : attente ? 'Commande en attente de paiement' : 'Nouvelle commande payée';
  const html = `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1E2A26;max-width:600px"><h2 style="margin:0 0 6px">${titre} : ${esc(total)}</h2>`
    + (refuse ? '<p><b>Ne rien fabriquer</b> : le paiement en attente a finalement échoué.</p>' : attente ? '<p><b>Ne rien fabriquer</b> : le paiement n\'est pas encore confirmé par Stripe.</p>' : '')
    + (etat === 'mail-echoue' ? '<p style="color:#B00020"><b>Le mail de remerciement au client n\'est pas parti.</b> Stripe réessaie tout seul ; s\'il n\'arrive pas dans l\'heure, écrire au client.</p>' : '')
    + `<ul>${art || '<li>Articles non lus, voir Stripe</li>'}</ul><p><b>Client</b><br>${esc(c.name)}<br>${esc(c.email || s.customer_email)}<br>${esc(c.phone)}<br>Langue : ${esc(s.metadata.langue)}</p>`
    + `<p><b>Livraison</b><br>${adresse.map(esc).join('<br>')}</p>`
    + (s.metadata.langue === 'sv' ? `<p><b>Client de la boutique suédoise</b> : lui écrire en suédois ou en anglais. Sous le mot, le petit texte imprimé doit être en suédois : ${Object.entries(SENS_SV).filter(([k]) => lignes.some((l) => l.meta.mot === k)).map(([k, v]) => `${k} = « ${v} »`).join(', ') || 'sans objet ici'}.</p>` : '')
    + (attente ? '' : `<p><b>À faire</b></p><ol>${taches(lignes).map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`)
    + (suivi ? `<p><b>Suivi client</b> : commande ${esc(suivi.num)}, <a href="${ORIGIN}/suivi/?c=${suivi.jeton}">page que voit le client</a>. Elle n'avance pas toute seule : à chaque étape (aperçu envoyé, validé, en impression, expédié), le dire à Claude pour qu'il la mette à jour.</p>` : '')
    + `<p><a href="${lien}">Ouvrir le paiement dans Stripe</a></p><p style="font-size:12px;color:#6B6B6B">Répondre à ce mail écrit directement au client. Référence : ${esc(s.id)}</p></div>`;
  const texte = `${refuse ? 'paiement REFUSE, commande annulee' : attente ? 'commande EN ATTENTE de paiement' : 'COMMANDE PAYEE'} ${total.replace('€', 'EUR').replace('£', 'GBP')}. ${lignes.length ? lignes.length + ' article(s). ' : ''}Detail et marche a suivre dans le mail.`;
  const envois = [], tel = String(env.ALERTE_TEL || TEL).replace(/\D/g, '');
  if (tel.length >= 10) envois.push(['SMS', brevo(env, '/transactionalSMS/sms', 'POST', { sender: 'Ihsan', recipient: tel, content: gsm(`Atelier Ihsan : ${texte}`).slice(0, 155), type: 'transactional', unicodeEnabled: false })]);
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) envois.push(['Telegram', fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(5000), body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: `🛒 Atelier Ihsān : ${attente ? 'commande en attente de paiement' : 'commande payée'}, ${total}${lignes.length ? ', ' + lignes.length + ' article(s)' : ''}.\nDétail et marche à suivre dans l'e-mail.`.slice(0, 1500), disable_web_page_preview: true }) })]);
  const r = await Promise.allSettled(envois.map((e) => e[1])), pannes = [];
  for (const [n, x] of r.entries()) if (x.status !== 'fulfilled' || !x.value.ok) { const m = x.status === 'fulfilled' ? `${x.value.status} ${(await x.value.text().catch(() => '')).slice(0, 200)}` : 'pas de réponse'; pannes.push(`${envois[n][0]} : ${m}`); console.log('alerte', envois[n][0], m); }
  const note = pannes.length ? `<p style="font-size:13px;color:#B00020">Alerte sur téléphone non partie. ${pannes.map(esc).join(' · ')}</p>` : '';
  const client = c.email || s.customer_email;
  const to = [{ email: SHOP }]; if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.ALERTE_EMAIL || '')) to.push({ email: env.ALERTE_EMAIL });
  const m = await envoyer(env, '/smtp/email', 'POST', { sender: { name: 'COMMANDE Atelier Ihsān', email: SHOP }, ...(client ? { replyTo: { email: client } } : {}), to, subject: `${refuse ? '[REFUSÉ]' : attente ? '[EN ATTENTE]' : '[COMMANDE]'} Atelier Ihsān : ${total}${lignes.length ? ' · ' + lignes[0].nom : ''}`.slice(0, 180), htmlContent: html + note, tags: ['alerte-commande'] });
  if (!m.ok) console.log('alerte mail', m.status, (await m.text()).slice(0, 200));
  return m.ok || (envois.length > 0 && pannes.length < envois.length); // au moins un canal a prévenu l'atelier
}

// Stripe réessaie pendant 3 jours en cas d'échec : une seule alerte et un seul mail client par commande.
// Mémoire : espace KV « SUIVI » (durable), et mémoire du centre de données en secours.
const cleMemo = (id, quoi) => new Request(`${ORIGIN}/__alerte/${encodeURIComponent(id)}/${quoi}`);
async function dejaFait(env, id, quoi) {
  try { if (env.SUIVI && (await env.SUIVI.get(`f:${id}:${quoi}`))) return true; } catch (e) {}
  try { if (await caches.default.match(cleMemo(id, quoi))) return true; } catch (e) {}
  return false;
}
async function noter(env, id, quoi) {
  try { if (env.SUIVI) await env.SUIVI.put(`f:${id}:${quoi}`, '1', { expirationTtl: 7 * 86400 }); } catch (e) {}
  try { await caches.default.put(cleMemo(id, quoi), new Response('1', { headers: { 'Cache-Control': 'max-age=259200' } })); } catch (e) {}
}
async function oublier(env, id, quoi) {
  try { if (env.SUIVI) await env.SUIVI.delete(`f:${id}:${quoi}`); } catch (e) {}
  try { await caches.default.delete(cleMemo(id, quoi)); } catch (e) {}
}
// Vrai si l'atelier a été prévenu (maintenant ou avant). Notée seulement après un envoi réussi : sinon Stripe fera réessayer.
async function prevenir(env, s, lignes, etat, suivi) {
  if (await dejaFait(env, s.id, etat)) return true;
  try { if (await alerte(env, s, lignes, etat, suivi)) { await noter(env, s.id, etat); return true; } } catch (e) { console.log('alerte', e.message); }
  return false;
}

// ---------- Panier laissé ----------
function mailPanier(lang, prenom, lien) {
  if (lang === 'sv') return { subject: 'Din varukorg hos Atelier Ihsān finns kvar', html: gabaritSv(`<p>${prenom ? `Hej ${esc(prenom)}!` : 'Hej!'}</p><p>Du påbörjade en beställning men slutförde den inte. Vi har sparat din varukorg precis som den var, och ingenting har dragits från ditt kort.</p><p style="text-align:center;margin:26px 0"><a href="${esc(lien)}" style="background:#0F3D33;color:#fff;text-decoration:none;padding:13px 26px;border-radius:6px;display:inline-block">Öppna min varukorg</a></p><p>Är du osäker på ett namn, en storlek eller leveranstiden? Svara på det här mejlet, så svarar vi innan du bestämmer dig. För personliga tavlor godkänner du alltid förhandsvisningen före tryck.</p><p><a href="${ORIGIN}/sv/leverans-och-retur/" style="color:#0F3D33">Leverans och retur</a> · <a href="${ORIGIN}/sv/kontakt/" style="color:#0F3D33">Kontakt</a></p><p>Atelier Ihsān</p><p style="margin-top:28px;font-size:12px;color:#6B6B6B">Det här är den enda påminnelsen vi skickar om den här varukorgen. Länken fungerar i 30 dagar. Vill du inte få fler sådana mejl, svara ”stop”.</p>`) };
  const en = lang === 'en';
  const hi = prenom ? (en ? `Dear ${esc(prenom)},` : `Bonjour ${esc(prenom)},`) : (en ? 'Hello,' : 'Bonjour,');
  const pages = en ? [`${ORIGIN}/en/delivery-returns/`, `${ORIGIN}/en/contact/`] : [`${ORIGIN}/livraison-et-retours/`, `${ORIGIN}/contact/`];
  const subject = en ? 'Your Atelier Ihsān basket is still here' : 'Votre panier Atelier Ihsān est toujours là';
  const texte = en
    ? ['You started an order and did not finish it. We kept your basket as it was: nothing has been charged.', 'Hesitating over a name, a size or a delivery time? Reply to this email and we will answer before you decide anything. For personalised creations, you always approve the preview before anything is printed.', 'Reopen my basket', `Delivery and returns`, 'This is the only reminder we will send about this basket. The link works for 30 days. To stop receiving emails like this one, reply “stop”.']
    : ["Vous avez commencé une commande sans la terminer. Nous avons gardé votre panier tel quel : rien n'a été débité.", "Une hésitation sur un prénom, un format ou un délai ? Répondez à cet e-mail, nous vous répondons avant que vous décidiez quoi que ce soit. Pour une création personnalisée, vous validez toujours l'aperçu avant l'impression.", 'Rouvrir mon panier', 'Livraison et retours', 'C\'est le seul rappel que nous enverrons pour ce panier. Le lien reste valable 30 jours. Pour ne plus recevoir ce type d\'e-mail, répondez « stop ».'];
  const html = `<!doctype html><html lang="${en ? 'en' : 'fr'}"><body style="margin:0;background:#F7F2E8"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.6;color:#1E2A26"><p style="text-align:center;margin:0 0 22px;font-size:13px;color:#0F3D33;letter-spacing:2px">ATELIER IHSĀN · إحسان</p><p>${hi}</p><p>${texte[0]}</p><p style="text-align:center;margin:26px 0"><a href="${esc(lien)}" style="background:#0F3D33;color:#fff;text-decoration:none;padding:13px 26px;border-radius:6px;display:inline-block">${texte[2]}</a></p><p>${texte[1]}</p><p><a href="${pages[0]}" style="color:#0F3D33">${texte[3]}</a> · <a href="${pages[1]}" style="color:#0F3D33">Contact</a></p><p>${en ? 'Atelier Ihsān' : "L'atelier Ihsān"}</p><p style="margin-top:28px;font-size:12px;color:#6B6B6B">${texte[4]}</p></div></body></html>`;
  return { subject, html };
}

async function panierLaisse(env, s) {
  const c = s.customer_details || {}, email = String(c.email || s.customer_email || (s.metadata && s.metadata.relance_email) || '').trim().toLowerCase();
  const rec = (s.after_expiration && s.after_expiration.recovery) || {}, lien = String(rec.url || '');
  // Sans accord explicite du client, aucun e-mail : case cochée dans notre panier, ou case de Stripe (États-Unis seulement).
  const accord = String((s.metadata && s.metadata.relance) || '').startsWith('oui') || (s.consent && s.consent.promotions === 'opt_in');
  if (!accord) return json({ ok: true, ignore: 'pas d\'accord' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^https:\/\/(buy|checkout)\.stripe\.com\//.test(lien)) return json({ ok: true, ignore: 'pas de lien' });
  if (!env.BREVO_API_KEY) return json({ error: 'e-mail non configuré' }, 503);
  // Fiche Brevo : personne désinscrite, déjà relancée depuis moins de 30 jours, ou qui vient de commander → rien.
  const auj = new Date().toISOString().slice(0, 10), jours = (d) => (Date.parse(auj) - Date.parse(String(d).slice(0, 10))) / 86400000;
  const r = await brevo(env, `/contacts/${encodeURIComponent(email)}`, 'GET');
  if (!r.ok && r.status !== 404) return json({ error: 'fiche illisible' }, 502); // dans le doute on n'écrit pas : Stripe réessaie
  const fiche = r.ok ? await r.json() : null, a = (fiche && fiche.attributes) || {};
  if (fiche && fiche.emailBlacklisted) return json({ ok: true, ignore: 'désinscrit' });
  if (a.RELANCE_PANIER && jours(a.RELANCE_PANIER) < 30) return json({ ok: true, ignore: 'déjà relancé' });
  if (a.DERNIERE_COMMANDE && jours(a.DERNIERE_COMMANDE) <= 2) return json({ ok: true, ignore: 'a commandé' });
  const lang = s.metadata.langue, prenom = prenomDe(c.name);
  // Mémoire d'abord, envoi ensuite : si la note échoue (attribut absent de Brevo), rien ne part, donc jamais deux relances.
  const n = await brevo(env, '/contacts', 'POST', { email, updateEnabled: true, attributes: { RELANCE_PANIER: auj, LANGUE: lang, ...(prenom ? { PRENOM: prenom } : {}) } });
  const relu = n.ok ? await brevo(env, `/contacts/${encodeURIComponent(email)}`, 'GET') : null;
  const note = relu && relu.ok ? ((await relu.json()).attributes || {}).RELANCE_PANIER : '';
  if (!note) { console.log('panier : attribut RELANCE_PANIER absent de Brevo, relance non envoyée'); return json({ ok: true, ignore: 'attribut Brevo absent' }); }
  const { subject, html } = mailPanier(lang, prenom, lien);
  const m = await brevo(env, '/smtp/email', 'POST', { sender: { name: 'Atelier Ihsān', email: SHOP }, replyTo: { email: SHOP, name: 'Atelier Ihsān' }, to: [{ email, name: prenom || undefined }], subject, htmlContent: html, tags: ['panier', lang] });
  if (!m.ok) console.log('panier mail', m.status, (await m.text()).slice(0, 200));
  return json({ ok: true, relance: m.ok });
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text(); if (raw.length > 200000) return json({ error: 'trop long' }, 413);
  if (!(await verify(raw, request.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET))) return json({ error: 'signature invalide' }, 400);
  let ev; try { ev = JSON.parse(raw); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  if (!['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed', 'checkout.session.expired'].includes(ev.type)) return json({ ok: true, ignore: ev.type });
  const s = ev.data && ev.data.object; if (!s || s.mode !== 'payment') return json({ ok: true, ignore: 'non payé' });
  // Le compte Stripe est partagé : on ne traite que les commandes de la boutique.
  if (!(s.metadata && (s.metadata.langue === 'fr' || ['en', 'sv'].includes(s.metadata.langue)))) return json({ ok: true, ignore: 'autre boutique' });
  if (ev.type === 'checkout.session.expired') return panierLaisse(env, s);
  if (!env.BREVO_API_KEY) return json({ error: 'e-mail non configuré' }, 503);
  if (ev.type === 'checkout.session.async_payment_failed') return (await prevenir(env, s, [], 'refuse')) ? json({ ok: true, refuse: true }) : json({ error: 'alerte non partie' }, 502);
  if (s.payment_status === 'unpaid') return (await prevenir(env, s, [], 'attente')) ? json({ ok: true, attente: true }) : json({ error: 'alerte non partie' }, 502);
  const lang = s.metadata.langue;
  const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
  const full = (s.customer_details && s.customer_details.name) || '';
  const prenom = prenomDe(full);

  // Articles de la commande (nom + description), lus en deux essais. S'ils restent illisibles, l'atelier est prévenu et Stripe
  // renverra l'événement : sans eux, le mail et le suivi du client seraient faux pour de bon.
  let lu = false; const age = Date.now() / 1000 - (ev.created || 0);
  let articles = [], lignes = [], perso = false, cadre = false, bijou = false, fichier = false, persoCadre = false, valide = false;
  for (let essai = 0; essai < 2 && !lu; essai++) try {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(s.id)}/line_items?limit=100&expand[]=data.price.product`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Stripe-Version': '2025-09-30.clover' } });
    if (r.ok) { const liste = (await r.json()).data || []; lu = true; for (const li of liste) {
      const prod = li.price && li.price.product; const meta = (prod && prod.metadata) || {};
      if (meta.type === 'perso') { if (meta.apercu === 'validé avant paiement') valide = true; else perso = true; if (meta.format === 'PDF') fichier = true; else persoCadre = true; } if (meta.type === 'bijou') bijou = true; if (meta.type === 'cadre' || (meta.type === 'perso' && meta.format !== 'PDF')) cadre = true;
      lignes.push({ nom: `${li.quantity > 1 ? li.quantity + ' × ' : ''}${li.description || (prod && prod.name) || 'Article'}`.slice(0, 160), meta });
      articles.push(`${li.quantity > 1 ? li.quantity + ' × ' : ''}${li.description || (prod && prod.name) || ''}`.slice(0, 160));
    } }
  } catch (e) { console.log('line_items', e.message); }
  if (!lu && age < 86400) { await prevenir(env, s, [], 'illisible'); return json({ error: 'articles illisibles' }, 502); }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return (await prevenir(env, s, lignes, 'mail-echoue')) ? json({ ok: true, ignore: 'pas d\'e-mail' }) : json({ error: 'alerte non partie' }, 502);

  // Fiche de suivi pour le client (sans nom ni adresse). Si elle échoue, la commande continue sans lien de suivi.
  let suivi = null; for (let essai = 0; essai < 2 && !suivi && env.SUIVI; essai++) try { suivi = await creerSuivi(env, s, lignes, email); } catch (e) { console.log('suivi', e.message); }

  // L'atelier d'abord : aucune panne du côté client ne peut plus lui cacher une commande.
  const prevenu = await prevenir(env, s, lignes, 'payee', suivi);
  if (env.SUIVI && !suivi && age < 7200) return json({ error: 'suivi non créé' }, 502); // 2 h de nouveaux essais avant un mail sans lien de suivi

  // Anti-doublon du mail client : mémoire du site, puis dernière session notée dans la fiche Brevo.
  let merci = await dejaFait(env, s.id, 'merci');
  if (!merci) { const c = await envoyer(env, `/contacts/${encodeURIComponent(email)}`, 'GET'); try { const d = c.ok ? await c.json() : {}; merci = !!(d.attributes && d.attributes.DERNIERE_SESSION === s.id); } catch (e) {} }
  if (merci) return prevenu ? json({ ok: true, deja: true }) : json({ error: 'alerte non partie' }, 502);
  await noter(env, s.id, 'merci'); // réservé avant l'envoi : deux livraisons en même temps ne donnent qu'un mail

  // Suède : pas de liste, donc pas de relances (celles de Brevo n'existent qu'en français et en anglais), tant que BREVO_LIST_SV n'est pas créée.
  const list = parseInt(lang === 'sv' ? env.BREVO_LIST_SV : lang === 'en' ? env.BREVO_LIST_EN : env.BREVO_LIST_FR, 10);
  const { subject, html } = mail(lang, prenom, articles, perso, cadre, bijou, fichier && !persoCadre, suivi, valide);
  const rm = await envoyer(env, '/smtp/email', 'POST', { sender: { name: 'Atelier Ihsān', email: 'contact@atelierihsan.com' }, replyTo: { email: 'contact@atelierihsan.com', name: 'Atelier Ihsān' }, to: [{ email, name: prenom || undefined }], subject, htmlContent: html, tags: ['merci', lang] });
  if (!rm.ok) { console.log('brevo mail', rm.status, await rm.text()); await oublier(env, s.id, 'merci'); await prevenir(env, s, lignes, 'mail-echoue', suivi); return json({ error: 'envoi impossible' }, 502); } // 502 → Stripe réessaie plus tard

  // Après l'envoi seulement : fiche client (déclenche le scénario de relances Brevo) + identifiant anti-doublon.
  const contact = { email, updateEnabled: true, attributes: { PRENOM: prenom, LANGUE: lang, DERNIERE_COMMANDE: new Date().toISOString().slice(0, 10), DERNIERE_SESSION: s.id, ARTICLES: articles.join(' | ').slice(0, 250), PERSO: perso, CLIENT: true } };
  if (list) contact.listIds = [list];
  const rc = await envoyer(env, '/contacts', 'POST', contact); if (!rc.ok) console.log('brevo contact', rc.status, await rc.text());
  return prevenu ? json({ ok: true }) : json({ error: 'alerte non partie' }, 502); // sinon Stripe renverra : l'atelier sera prévenu, sans 2e mail au client
}

export const onRequestGet = () => json({ error: 'méthode refusée' }, 405);
