// Suivi de commande pour le client.
// Stockage : espace KV « SUIVI » (lié au projet Pages). Une fiche par commande, SANS nom, e-mail ni adresse du client :
//   c:<jeton>            → la fiche (numéro, date, articles, parcours, étape atteinte, lien du transporteur)
//   n:<empreinte>        → le jeton, retrouvé avec le numéro de commande + l'e-mail (l'e-mail n'est gardé que sous forme d'empreinte)
// Le jeton vient de l'identifiant de paiement Stripe : impossible à deviner. Sans espace KV, tout est ignoré sans erreur.
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const TTL = 400 * 86400;
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans I, L, O, 0, 1 : se dicte sans erreur

export async function jetonDe(sessionId) { return (await sha('ihsan-suivi:' + sessionId)).slice(0, 32); }
export async function numeroDe(sessionId) {
  const h = await sha('ihsan-numero:' + sessionId); let n = 'IH-';
  for (let i = 0; i < 6; i++) n += ALPHA[parseInt(h.slice(i * 4, i * 4 + 4), 16) % ALPHA.length];
  return n;
}
const cleNum = async (num, email) => 'n:' + (await sha(`${String(num).toUpperCase().trim()}|${String(email).toLowerCase().trim()}`)).slice(0, 40);

// Les étapes dépendent de ce qui a été commandé. On prend le parcours le plus long du panier.
export const PARCOURS = {
  perso: ['recue', 'apercu', 'validee', 'impression', 'expediee', 'livree'],
  cadre: ['recue', 'preparation', 'impression', 'expediee', 'livree'],
  bijou: ['recue', 'gravure', 'expediee', 'livree'],
  fichier: ['recue', 'apercu', 'validee', 'envoye'],
  fichierok: ['recue', 'preparation', 'envoye'], // aperçu validé avant le paiement
};
export function genreDe(lignes) {
  let g = '';
  for (const l of lignes) {
    const m = l.meta || {};
    const vu = m.apercu === 'validé avant paiement';
    const x = m.type === 'perso' ? (m.format === 'PDF' ? (vu ? 'fichierok' : 'fichier') : vu ? 'cadre' : 'perso') : m.type === 'bijou' ? 'bijou' : 'cadre';
    if (!g || PARCOURS[x].length > PARCOURS[g].length) g = x;
  }
  return g || 'cadre';
}

// Appelée par le webhook Stripe. Ne remplace jamais une fiche existante : un renvoi de Stripe ne remet pas le suivi à zéro.
export async function creerSuivi(env, s, lignes, email) {
  if (!env || !env.SUIVI) return null;
  const jeton = await jetonDe(s.id), num = await numeroDe(s.id);
  if (!(await env.SUIVI.get('c:' + jeton))) {
    const genre = genreDe(lignes), now = new Date().toISOString();
    const fiche = { v: 1, num, cree: now, maj: now, langue: s.metadata && ['en', 'sv'].includes(s.metadata.langue) ? 'en' : 'fr', genre, parcours: PARCOURS[genre], etape: 0, dates: { recue: now },
      articles: lignes.slice(0, 31).map((l) => String(l.nom || '').slice(0, 160)), suivi: { url: '', transporteur: '' }, note: '' };
    await env.SUIVI.put('c:' + jeton, JSON.stringify(fiche), { expirationTtl: TTL });
  }
  // Clé de recherche par numéro : écrite même si la fiche existe déjà (elle a pu échouer la première fois).
  if (email) { const k = await cleNum(num, email); if (!(await env.SUIVI.get(k))) await env.SUIVI.put(k, jeton, { expirationTtl: TTL }); }
  return { jeton, num };
}

const publique = (f, jeton) => ({ jeton, num: f.num, cree: f.cree, maj: f.maj, langue: f.langue, genre: f.genre, parcours: f.parcours, etape: f.etape, dates: f.dates || {}, articles: f.articles || [],
  suivi: { url: /^https:\/\/[^\s"'<>]{4,300}$/.test((f.suivi && f.suivi.url) || '') ? f.suivi.url : '', transporteur: String((f.suivi && f.suivi.transporteur) || '').slice(0, 40) }, note: String(f.note || '').slice(0, 300) });

async function lire(env, jeton) {
  const brut = await env.SUIVI.get('c:' + jeton); if (!brut) return null;
  try { return publique(JSON.parse(brut), jeton); } catch (e) { return null; }
}

// GET /api/suivi?c=<jeton>  ou  ?s=<identifiant de paiement, juste après l'achat>
export async function onRequestGet({ request, env }) {
  if (!env.SUIVI) return json({ error: 'indisponible' }, 503);
  const u = new URL(request.url), c = u.searchParams.get('c') || '', s = u.searchParams.get('s') || '';
  let jeton = '';
  if (/^[a-f0-9]{32}$/.test(c)) jeton = c; else if (/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(s)) jeton = await jetonDe(s);
  if (!jeton) return json({ error: 'lien invalide' }, 400);
  const f = await lire(env, jeton);
  return f ? json(f) : json({ error: 'introuvable' }, 404);
}

// POST /api/suivi  { num, email } : retrouver sa commande sans le lien.
export async function onRequestPost({ request, env }) {
  if (!env.SUIVI) return json({ error: 'indisponible' }, 503);
  const o = request.headers.get('Origin'); if (o && o !== new URL(request.url).origin) return json({ error: 'origine refusée' }, 403);
  let b; try { const t = await request.text(); if (t.length > 600) return json({ error: 'trop long' }, 413); b = JSON.parse(t); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  const num = typeof b.num === 'string' ? b.num.toUpperCase().replace(/\s/g, '') : '', email = typeof b.email === 'string' ? b.email.trim() : '';
  if (!/^IH-[A-Z2-9]{6}$/.test(num) || !/^[^\s@]{1,80}@[^\s@]{1,120}\.[^\s@]{2,20}$/.test(email)) return json({ error: 'introuvable' }, 404);
  const jeton = await env.SUIVI.get(await cleNum(num, email));
  const f = jeton && /^[a-f0-9]{32}$/.test(jeton) ? await lire(env, jeton) : null;
  return f ? json(f) : json({ error: 'introuvable' }, 404);
}
