// Cloudflare Pages Function : liste d'attente « produits à l'image de son animal » (test de demande, 12/12/2026).
// Le visiteur laisse son e-mail sur /animaux/ → contact ajouté à la liste Brevo n°7
// « Atelier Ihsan - liste d'attente animaux » + e-mail de confirmation. Rien n'est stocké ici.
// Secret utilisé : BREVO_API_KEY (déjà en place). Liste : BREVO_LIST_ANIMAUX si définie, sinon 7.

const ORIGIN = 'https://atelierihsan.com';
const ORIGINS = [ORIGIN, 'https://www.atelierihsan.com'];
const SHOP = 'contact@atelierihsan.com';
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/;
const ANIMAUX = ['chien', 'chat', 'lapin', 'cheval', 'autre'];
const PRODUITS = ['portrait-cadre', 'affiche', 'pyjama', 'plaid', 'chaussettes', 'mug'];
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function tropDEnvois(request) {
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'inconnue';
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
    const cle = new Request(`${ORIGIN}/__limite/liste-attente/${[...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('')}`);
    const deja = await caches.default.match(cle);
    const n = deja ? parseInt(await deja.text(), 10) || 0 : 0;
    if (n >= 5) return true;
    await caches.default.put(cle, new Response(String(n + 1), { headers: { 'Cache-Control': 'max-age=3600' } }));
    return false;
  } catch (e) { return false; }
}

const brevo = (env, path, method, body) => fetch(`https://api.brevo.com/v3${path}`, {
  method, headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
  body: body ? JSON.stringify(body) : undefined,
});

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  if (origin && !ORIGINS.includes(origin)) return json({ error: 'origine refusée' }, 403);
  if (!env.BREVO_API_KEY) return json({ error: 'service indisponible' }, 503);
  let f;
  try { f = await request.json(); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  if (f.site) return json({ ok: true }); // champ piège pour les robots
  const email = clean(f.email, 254).toLowerCase();
  if (!EMAIL.test(email)) return json({ error: 'e-mail invalide' }, 400);
  if (f.accord !== true) return json({ error: 'accord manquant' }, 400);
  if (await tropDEnvois(request)) return json({ error: 'trop de demandes, réessayez dans une heure' }, 429);
  const prenom = clean(f.prenom, 40);
  const animal = ANIMAUX.includes(f.animal) ? f.animal : 'autre';
  const produits = (Array.isArray(f.produits) ? f.produits : []).filter((p) => PRODUITS.includes(p)).slice(0, 6);
  const list = parseInt(env.BREVO_LIST_ANIMAUX || '7', 10);
  const attributes = { LANGUE: 'fr', ANIMAL: animal, INTERET_ANIMAUX: produits.join(', ') || 'non précisé' };
  if (prenom) attributes.PRENOM = prenom;
  let rc = await brevo(env, '/contacts', 'POST', { email, attributes, listIds: [list], updateEnabled: true });
  if (!rc.ok && rc.status === 400) { // attribut inconnu côté Brevo : on garde au moins l'inscription
    console.log('brevo contact', await rc.text());
    rc = await brevo(env, '/contacts', 'POST', { email, attributes: prenom ? { PRENOM: prenom, LANGUE: 'fr' } : { LANGUE: 'fr' }, listIds: [list], updateEnabled: true });
  }
  if (!rc.ok) { console.log('brevo contact', rc.status, await rc.text()); return json({ error: 'inscription impossible pour le moment' }, 502); }
  const bonjour = prenom ? `Bonjour ${esc(prenom)},` : 'Bonjour,';
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2c2420;line-height:1.6">
<p>${bonjour}</p>
<p>C'est noté : vous êtes sur la liste d'attente des créations à l'image de votre animal.</p>
<p>Dès que la boutique ouvre, vous êtes prévenu(e) en premier, avec le prix de lancement réservé à la liste. Préparez déjà une photo bien nette de sa tête, prise à la lumière du jour : c'est elle qui fera tout le rendu.</p>
<p>Une question, une idée de produit ? Répondez simplement à cet e-mail.</p>
<p>À très vite,<br>Atelier Ihsān</p>
<p style="font-size:12px;color:#8a7f76">Vous recevez cet e-mail parce que vous vous êtes inscrit(e) sur atelierihsan.com/animaux/. Pour vous désinscrire, répondez « stop ».</p></div>`;
  const rm = await brevo(env, '/smtp/email', 'POST', {
    sender: { name: 'Atelier Ihsān', email: SHOP }, replyTo: { email: SHOP, name: 'Atelier Ihsān' },
    to: [{ email, name: prenom || undefined }], subject: "C'est noté : vous êtes sur la liste", htmlContent: html, tags: ['liste-attente-animaux'],
  });
  if (!rm.ok) console.log('brevo mail', rm.status, await rm.text());
  return json({ ok: true });
}

export const onRequest = () => json({ error: 'méthode non autorisée' }, 405);
