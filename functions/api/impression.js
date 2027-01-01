// Commander un cadre chez l'imprimeur (imprimeur.fr) depuis la page privée /impression/. Tout est coupé tant que les secrets ne sont pas posés.
// Secrets Cloudflare : IMPRIMEUR_KEY (clé impr_test_… ou impr_live_…) et IMPRESSION_CODE (code d'accès de la page, 20 caractères minimum).
// Rien ne part tout seul : le prix du port s'affiche d'abord, puis le propriétaire clique lui-même sur « Commander ».
import { numeroDe, jetonDe } from './suivi.js';
const API = 'https://imprimeur.fr/api/v1', TTL = 400 * 86400, MAX = 8 * 1024 * 1024;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const FORMATS = { '20x30cm': 9.9, '30x40cm': 13.9, '42x59cm': 23.9 }, FINITIONS = ['wood', 'white', 'black']; // prix HT « dès » du catalogue, relevés le 28/12/2026
const TROP = 10; // jamais de code 502 dans ce fichier : Cloudflare remplace la réponse par sa propre page et le vrai message est perdu

async function egal(a, b) { const e = new TextEncoder(), [x, y] = await Promise.all([a, b].map((t) => crypto.subtle.digest('SHA-256', e.encode(t)))); const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0; for (let i = 0; i < 32; i++) d |= u[i] ^ v[i]; return d === 0; }
async function entree(request, env) {
  if (!env.SUIVI || !env.STRIPE_SECRET_KEY || !/^impr_(live|test)_/.test(env.IMPRIMEUR_KEY || '') || String(env.IMPRESSION_CODE || '').length < 20) return json({ error: 'pas encore activé : il manque une clé dans Cloudflare' }, 503);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'origine refusée' }, 403);
  const k = 'x:' + (request.headers.get('CF-Connecting-IP') || '?'), n = parseInt(await env.SUIVI.get(k), 10) || 0;
  if (n >= TROP) return json({ error: 'trop d’essais, réessayez dans une heure' }, 429);
  if (!(await egal(request.headers.get('X-Code') || '', env.IMPRESSION_CODE))) { await env.SUIVI.put(k, String(n + 1), { expirationTtl: 3600 }); return json({ error: 'code refusé' }, 401); }
  return null;
}
const appel = (env, chemin, method = 'GET', corps, plus = {}) => fetch(API + chemin, { method, signal: AbortSignal.timeout(20000), headers: { Authorization: `Bearer ${env.IMPRIMEUR_KEY}`, 'Content-Type': 'application/json', Accept: 'application/json', ...plus }, body: corps ? JSON.stringify(corps) : undefined });
async function lire(r) { const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {} return { ok: r.ok, statut: r.status, j, dit: (j.error && (j.error.message || j.error.code)) || j.message || `réponse ${r.status}` }; }

// L'adresse est relue dans Stripe à partir du numéro IH-… : elle n'est ni recopiée à la main, ni enregistrée chez nous.
async function commandeDe(env, num) {
  let apres = '';
  for (let p = 0; p < 5; p++) {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions?limit=100&status=complete${apres}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Stripe-Version': '2025-09-30.clover' } });
    if (!r.ok) throw new Error('Stripe ne répond pas (' + r.status + ')');
    const d = await r.json();
    for (const s of d.data || []) if ((await numeroDe(s.id)) === num) return s;
    if (!d.has_more || !d.data.length) return null; apres = '&starting_after=' + encodeURIComponent(d.data[d.data.length - 1].id);
  }
  return null;
}
function adresseDe(s) {
  const c = s.customer_details || {}, e = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {}, a = e.address || {};
  const nom = String(e.name || c.name || '').trim().split(/\s+/), tel = String(c.phone || '').trim();
  const o = { first_name: nom[0] || '', last_name: nom.slice(1).join(' ') || nom[0] || '', street: [a.line1, a.line2].filter(Boolean).join(', '), postal_code: a.postal_code || '', city: a.city || '', country: a.country || '', phone: tel };
  const vide = Object.entries(o).filter(([, v]) => !v).map(([k]) => k);
  return { o, vide };
}

export async function onRequestPost({ request, env }) {
  const non = await entree(request, env); if (non) return non;
  const type = request.headers.get('Content-Type') || '', reel = env.IMPRIMEUR_KEY.startsWith('impr_live_');
  if (type.startsWith('image/jpeg')) { // dépôt du fichier d'impression : adresse impossible à deviner, effacé tout seul après 30 jours
    const f = await request.arrayBuffer(), v = new Uint8Array(f);
    if (f.byteLength >= MAX) return json({ error: 'fichier trop lourd : 8 Mo maximum' }, 413);
    if (f.byteLength < 100000 || v[0] !== 0xff || v[1] !== 0xd8) return json({ error: 'ce n’est pas une image JPEG d’impression' }, 415);
    const id = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    await env.SUIVI.put('p:' + id, f, { expirationTtl: 30 * 86400 }); return json({ ok: true, fichier: id });
  }
  let b; try { const t = await request.text(); if (t.length > 1000) return json({ error: 'trop long' }, 413); b = JSON.parse(t); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  const num = String((b && b.num) || '').toUpperCase().trim(); if (!/^IH-[A-Z2-9]{6}$/.test(num)) return json({ error: 'numéro de commande invalide' }, 400);
  const cle = `i:${reel ? 'live' : 'test'}:${num}`; let deja = null; try { deja = JSON.parse(await env.SUIVI.get(cle)); } catch (e) {}
  try {
    if (b.action === 'etat') {
      if (!deja || !deja.id) return json({ error: 'aucune commande passée pour ce numéro' }, 404);
      const r = await lire(await appel(env, '/orders/' + encodeURIComponent(deja.id))); if (!r.ok) return json({ error: 'imprimeur : ' + r.dit }, 424);
      return json({ ok: true, reel, id: deja.id, statut: r.j.status, montants: r.j.amounts || null, transporteur: (r.j.shipping && r.j.shipping.carrier) || '', numero: (r.j.shipping && r.j.shipping.tracking_number) || '' });
    }
    if (b.action !== 'devis' && b.action !== 'commande') return json({ error: 'action inconnue' }, 400);
    if (!Object.hasOwn(FORMATS, b.format) || !FINITIONS.includes(b.finition)) return json({ error: 'format ou couleur invalide' }, 400);
    if (deja) return json({ error: `déjà commandé pour ce numéro (${deja.id || 'réponse perdue : vérifier chez l’imprimeur'})` }, 409);
    const s = await commandeDe(env, num); if (!s) return json({ error: 'commande introuvable dans Stripe' }, 404);
    if (s.payment_status !== 'paid') return json({ error: 'commande non payée' }, 409);
    const { o: address, vide } = adresseDe(s); if (vide.length) return json({ error: 'coordonnées incomplètes : ' + vide.join(', ') }, 409);
    const jeton = await jetonDe(s.id); let fiche = null; try { fiche = JSON.parse(await env.SUIVI.get('c:' + jeton)); } catch (e) {}
    const valide = !!fiche && (fiche.genre !== 'perso' || fiche.etape >= 2); // création personnalisée : il faut l'accord du client
    const item = { product_id: 'frame', format_code: b.format, finition_code: b.finition, quantity: 1 };
    if (b.action === 'devis') {
      const r = await lire(await appel(env, '/shipping/rates', 'POST', { items: [item], shipping: { address } })); if (!r.ok) return json({ error: 'imprimeur : ' + r.dit }, 424);
      return json({ ok: true, reel, valide, ville: address.city, pays: address.country, cadre: FORMATS[b.format], ports: (r.j.rates || []).map((x) => ({ transporteur: x.carrier, prix: Number(x.shipping), delai: String(x.delivery_days || '') })) });
    }
    if (!valide) return json({ error: 'le client n’a pas encore validé son aperçu' }, 409);
    if (b.confirme !== true || !['colissimo', 'chronopost'].includes(b.transporteur)) return json({ error: 'confirmation manquante' }, 400);
    if (!/^[a-f0-9]{32}$/.test(b.fichier || '') || !(await env.SUIVI.get('p:' + b.fichier, 'stream'))) return json({ error: 'fichier d’impression manquant' }, 400);
    await env.SUIVI.put(cle, JSON.stringify({ id: '', le: new Date().toISOString() }), { expirationTtl: TTL }); // posé AVANT l'envoi : jamais deux commandes
    const r = await lire(await appel(env, '/orders', 'POST', { external_id: num, items: [{ ...item, file_urls: [`${new URL(request.url).origin}/api/impression?f=${b.fichier}`] }], shipping: { carrier: b.transporteur, address } }, { 'Idempotency-Id': `${num}-${reel ? 'live' : 'test'}-${b.fichier}` }));
    if (!r.ok) { if (r.statut >= 400 && r.statut < 500 && r.statut !== 409) await env.SUIVI.delete(cle); return json({ error: 'imprimeur : ' + r.dit }, 424); }
    await env.SUIVI.put(cle, JSON.stringify({ id: String(r.j.id || ''), le: new Date().toISOString() }), { expirationTtl: TTL });
    const pas = fiche.parcours.indexOf('impression');
    if (reel && pas > fiche.etape) { const t = new Date().toISOString(); fiche.etape = pas; fiche.dates = { ...fiche.dates, impression: t }; fiche.maj = t; await env.SUIVI.put('c:' + jeton, JSON.stringify(fiche), { expirationTtl: TTL }); }
    return json({ ok: true, reel, id: r.j.id, statut: r.j.status });
  } catch (e) { console.log('impression', e.message); return json({ error: 'panne : ' + e.message }, 500); }
}

// GET /api/impression?f=<jeton> : l'imprimeur vient y chercher le fichier.
// Il fait d'abord un HEAD pour vérifier le lien (vu le 29/12/2026) : sans réponse à HEAD, il refuse la commande.
export async function onRequestGet({ request, env }) {
  const f = new URL(request.url).searchParams.get('f') || ''; if (!env.SUIVI || !/^[a-f0-9]{32}$/.test(f)) return json({ error: 'introuvable' }, 404);
  const v = await env.SUIVI.get('p:' + f, 'arrayBuffer'); if (!v) return json({ error: 'introuvable' }, 404);
  return new Response(v, { headers: { 'Content-Type': 'image/jpeg', 'Content-Length': String(v.byteLength), 'Content-Disposition': 'attachment; filename="impression.jpg"', 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } });
}
export const onRequestHead = onRequestGet;
