// Cloudflare Pages Function : e-mail de remerciement « du fondateur » après chaque paiement Stripe.
// Stripe → POST /api/stripe-webhook (événement checkout.session.completed).
// 1) vérifie la signature Stripe (STRIPE_WEBHOOK_SECRET) : sans elle, rien n'est fait ;
// 2) ajoute ou met à jour le client dans Brevo (liste FR ou EN) → les relances J+10 … J+365 partent du scénario Brevo ;
// 3) envoie tout de suite l'e-mail de remerciement (Brevo, expéditeur contact@atelierihsan.com).
// Secrets à ajouter par BMA dans Cloudflare Pages (chiffrés) : STRIPE_WEBHOOK_SECRET, BREVO_API_KEY.
// Variables simples (non secrètes) : BREVO_LIST_FR, BREVO_LIST_EN (numéros des listes Brevo).
// Aucune donnée de carte ne passe ici : seulement l'e-mail, le prénom, la langue et le nom des articles.

const ORIGIN = 'https://atelierihsan.com';
const CODE = 'MERCI10'; // code promo Stripe −10 %, limité aux paiements en USD (= boutique Atelier Ihsān)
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

function mail(lang, prenom, articles, perso, cadre, bijou) {
  const en = lang === 'en';
  const hi = prenom ? (en ? `Dear ${esc(prenom)},` : `Bonjour ${esc(prenom)},`) : (en ? 'Hello,' : 'Bonjour,');
  const list = articles.length ? `<ul style="padding-left:18px;margin:8px 0 16px">${articles.map((a) => `<li>${esc(a)}</li>`).join('')}</ul>` : '';
  const next = en
    ? [perso ? 'Your personalised creation: we check the Arabic script by hand and email you the final preview. Nothing is printed until you approve it.' : '', cadre ? 'Your frame is printed and mounted to order in the partner workshop closest to you, then shipped with free delivery. If it arrives damaged, just reply with a photo: we reprint it or refund you.' : ''].filter(Boolean)
    : [bijou ? "Votre bijou : nous relisons le prénom en arabe, puis il est gravé au laser par notre atelier partenaire en France et expédié sous 48 heures ouvrées en point relais Mondial Relay. Vous recevez le suivi par e-mail." : '', perso ? "Votre création personnalisée : nous relisons l'écriture arabe à la main et vous envoyons l'aperçu final par e-mail. Rien n'est imprimé sans votre accord." : '', cadre ? "Votre cadre est imprimé et monté à la commande dans l'atelier partenaire le plus proche de chez vous, puis expédié avec la livraison offerte. S'il arrive abîmé, répondez simplement avec une photo : il est réimprimé ou remboursé." : ''].filter(Boolean);
  const subject = en ? 'Thank you for your order at Atelier Ihsān' : 'Merci pour votre commande chez Atelier Ihsān';
  const body = en
    ? `<p>${hi}</p><p>Thank you for your order. Atelier Ihsān is a small independent workshop, and every order really matters to us. Here is what you ordered:</p>${list}${next.map((p) => `<p>${p}</p>`).join('')}<p>As a thank-you, here is <b>10% off your next order</b> on atelierihsan.com with the code <b style="letter-spacing:1px">${CODE}</b> (enter it on the payment page, under “Add promotion code”).</p><p>A question, a wish for another word or name? Simply reply to this email: I read every message myself.</p><p>With gratitude,<br>The founder of Atelier Ihsān</p>`
    : `<p>${hi}</p><p>Merci pour votre commande. Atelier Ihsān est un petit atelier indépendant, et chaque commande compte vraiment pour nous. Voici ce que vous avez choisi :</p>${list}${next.map((p) => `<p>${p}</p>`).join('')}<p>Pour vous remercier, voici <b>−10 % sur votre prochaine commande</b> sur atelierihsan.com avec le code <b style="letter-spacing:1px">${CODE}</b> (à saisir sur la page de paiement, dans « Ajouter un code promotionnel »).</p><p>Une question, l'envie d'un autre mot ou d'un autre prénom ? Répondez simplement à cet e-mail : je lis chaque message moi-même.</p><p>Avec gratitude,<br>Le fondateur d'Atelier Ihsān</p>`;
  const html = `<!doctype html><html lang="${en ? 'en' : 'fr'}"><body style="margin:0;background:#F7F2E8"><div style="max-width:560px;margin:0 auto;padding:28px 22px;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:1.6;color:#1E2A26"><p style="text-align:center;margin:0 0 6px"><img src="${ORIGIN}/assets/img/logo-paiement.jpg" alt="Atelier Ihsān" width="72" height="72" style="border-radius:50%"></p><p style="text-align:center;margin:0 0 22px;font-size:13px;color:#0F3D33;letter-spacing:2px">ATELIER IHSĀN · إحسان</p>${body}<p style="margin-top:28px;font-size:12px;color:#6B6B6B;text-align:center"><a href="${ORIGIN}${en ? '/en/' : '/'}" style="color:#0F3D33">atelierihsan.com</a> · ${en ? 'Atelier Ihsān is a brand of BMA Digital Studio LLC.' : 'Atelier Ihsān est une marque de BMA Digital Studio LLC.'}</p></div></body></html>`;
  return { subject, html };
}

async function brevo(env, path, method, body) {
  return fetch(`https://api.brevo.com/v3${path}`, { method, headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' }, body: body ? JSON.stringify(body) : undefined });
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text(); if (raw.length > 200000) return json({ error: 'trop long' }, 413);
  if (!(await verify(raw, request.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET))) return json({ error: 'signature invalide' }, 400);
  let ev; try { ev = JSON.parse(raw); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  if (ev.type !== 'checkout.session.completed') return json({ ok: true, ignore: ev.type });
  const s = ev.data && ev.data.object; if (!s || s.mode !== 'payment' || s.payment_status !== 'paid') return json({ ok: true, ignore: 'non payé' });
  // Le compte Stripe est partagé : on ne traite que les commandes de la boutique.
  if (!(s.metadata && (s.metadata.langue === 'fr' || s.metadata.langue === 'en'))) return json({ ok: true, ignore: 'autre boutique' });
  if (!env.BREVO_API_KEY) return json({ error: 'e-mail non configuré' }, 503);
  const lang = s.metadata.langue;
  const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: true, ignore: 'pas d\'e-mail' });
  const full = (s.customer_details && s.customer_details.name) || '';
  const prenom = full.trim().split(/\s+/)[0].replace(/[^\p{L}\p{M}'’-]/gu, '').slice(0, 30);

  // Articles de la commande (nom + description) ; si la lecture échoue, l'e-mail part quand même.
  let articles = [], perso = false, cadre = false, bijou = false;
  try {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(s.id)}/line_items?limit=20&expand[]=data.price.product`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Stripe-Version': '2025-09-30.clover' } });
    if (r.ok) for (const li of (await r.json()).data || []) {
      const prod = li.price && li.price.product; const meta = (prod && prod.metadata) || {};
      if (meta.type === 'perso') perso = true; if (meta.type === 'bijou') bijou = true; if (meta.type === 'cadre' || (meta.type === 'perso' && meta.format !== 'PDF')) cadre = true;
      articles.push(`${li.quantity > 1 ? li.quantity + ' × ' : ''}${li.description || (prod && prod.name) || ''}`.slice(0, 160));
    }
  } catch (e) { console.log('line_items', e.message); }

  // Anti-doublon : Stripe peut renvoyer le même événement ; on garde l'identifiant de la dernière session dans Brevo.
  try { const c = await brevo(env, `/contacts/${encodeURIComponent(email)}`, 'GET'); if (c.ok) { const d = await c.json(); if (d.attributes && d.attributes.DERNIERE_SESSION === s.id) return json({ ok: true, deja: true }); } } catch (e) {}

  const list = parseInt(lang === 'en' ? env.BREVO_LIST_EN : env.BREVO_LIST_FR, 10);
  const { subject, html } = mail(lang, prenom, articles, perso, cadre, bijou);
  const rm = await brevo(env, '/smtp/email', 'POST', { sender: { name: 'Atelier Ihsān', email: 'contact@atelierihsan.com' }, replyTo: { email: 'contact@atelierihsan.com', name: 'Atelier Ihsān' }, to: [{ email, name: prenom || undefined }], subject, htmlContent: html, tags: ['merci', lang] });
  if (!rm.ok) { console.log('brevo mail', rm.status, await rm.text()); return json({ error: 'envoi impossible' }, 502); } // 502 → Stripe réessaie plus tard

  // Après l'envoi seulement : fiche client (déclenche le scénario de relances Brevo) + identifiant anti-doublon.
  const contact = { email, updateEnabled: true, attributes: { PRENOM: prenom, LANGUE: lang, DERNIERE_COMMANDE: new Date().toISOString().slice(0, 10), DERNIERE_SESSION: s.id, ARTICLES: articles.join(' | ').slice(0, 250), PERSO: perso, CLIENT: true } };
  if (list) contact.listIds = [list];
  const rc = await brevo(env, '/contacts', 'POST', contact); if (!rc.ok) console.log('brevo contact', rc.status, await rc.text());
  return json({ ok: true });
}

export const onRequestGet = () => json({ error: 'méthode refusée' }, 405);
