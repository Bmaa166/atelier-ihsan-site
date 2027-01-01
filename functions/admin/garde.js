// Porte de l'espace administrateur : Cloudflare Access (code reçu par e-mail ou compte Google), vérifié ICI une deuxième fois.
// Access ajoute à chaque visite un jeton signé. On contrôle sa signature, son émetteur, son application, sa date et l'adresse e-mail.
// Tant que les trois réglages manquent dans Cloudflare, ou au moindre doute, la page répond « introuvable ». Aucun mot de passe ici.
//   ACCES_EQUIPE : xxx.cloudflareaccess.com · ACCES_AUD : identifiant de l'application Access · ACCES_EMAILS : adresses admises, séparées par des virgules
const dec = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const objet = s => { const o = JSON.parse(new TextDecoder().decode(dec(s))); if (!o || typeof o !== 'object') throw new Error('jeton'); return o; };
let cles = null; // clés publiques d'Access, gardées une heure
async function cle(equipe, kid, lire) {
  const neuf = () => !cles || cles.equipe !== equipe || Date.now() - cles.le > 3600e3;
  const trouver = () => cles.liste.find(k => k.kid === kid && k.kty === 'RSA');
  if (neuf() || (!trouver() && Date.now() - cles.le > 60e3)) { // clé inconnue : relue au plus une fois par minute
    const r = await lire(`https://${equipe}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw new Error('certs'); cles = { equipe, le: Date.now(), liste: (await r.json()).keys || [] };
  }
  const k = trouver(); if (!k) throw new Error('kid');
  return crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
}
// Rend l'adresse e-mail admise, ou null. Jamais d'exception, jamais de détail.
export async function quiEntre(request, env, lire = fetch) {
  try {
    const equipe = String(env.ACCES_EQUIPE || '').trim().toLowerCase(), aud = String(env.ACCES_AUD || '').trim();
    const admis = String(env.ACCES_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
    if (!/^[a-z0-9-]{1,63}\.cloudflareaccess\.com$/.test(equipe) || !/^[a-f0-9]{64}$/.test(aud) || !admis.length) return null;
    const jeton = request.headers.get('cf-access-jwt-assertion') || '', p = jeton.split('.');
    if (p.length !== 3 || jeton.length > 8000) return null;
    const tete = objet(p[0]), x = objet(p[1]), t = Date.now() / 1000;
    if (tete.alg !== 'RS256' || typeof tete.kid !== 'string') return null;
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', await cle(equipe, tete.kid, lire), dec(p[2]), new TextEncoder().encode(`${p[0]}.${p[1]}`))) return null;
    if (x.iss !== `https://${equipe}` || ![].concat(x.aud).includes(aud) || typeof x.exp !== 'number' || x.exp <= t || (x.nbf !== undefined && !(x.nbf <= t + 60)) || (x.iat !== undefined && !(x.iat <= t + 60))) return null;
    const email = String(x.email || '').toLowerCase();
    return admis.includes(email) ? email : null;
  } catch { return null; }
}
export const net = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const surs = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'cross-origin-opener-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin' };
export const introuvable = () => new Response('Introuvable', { status: 404, headers: { ...surs, 'content-type': 'text/plain; charset=utf-8' } });
export const retour = (request, chemin) => new Response(null, { status: 303, headers: { ...surs, location: new URL(chemin, request.url).href } });
const STYLE = 'body{font:16px/1.5 system-ui,sans-serif;max-width:860px;margin:0 auto;padding:18px;color:#0f1b2d;background:#f6f8fa}h1{font-size:1.5rem;margin:.3em 0}h2{font-size:1.15rem;margin:1.6em 0 .6em}.carte{background:#fff;border:1px solid #dde4ec;border-radius:14px;padding:16px;margin:12px 0;overflow-wrap:anywhere}.carte p{margin:.3em 0}.note{color:#566275;font-size:.9rem}.urgent{border-color:#b3261e;border-width:2px}.dit{background:#e8f3ec;border-radius:12px;padding:12px 16px}.dit.non{background:#fde8e6}label{display:block;margin:10px 0 4px;font-weight:600}label.case{display:flex;gap:10px;align-items:center;font-weight:400;min-height:44px}input[type=checkbox]{width:22px;height:22px;flex:none}input:not([type=checkbox]),select,textarea{font:inherit;width:100%;box-sizing:border-box;min-height:44px;padding:8px 12px;border:1px solid #8794a5;border-radius:10px;background:#fff}button{font:inherit;font-weight:700;min-height:48px;padding:10px 20px;border:0;border-radius:12px;background:#0F3D33;color:#fff;margin-top:12px;cursor:pointer}button.gris{background:#fff;color:#0f1b2d;border:1px solid #8794a5}a{color:#0F3D33}.t{overflow-x:auto}table{border-collapse:collapse;width:100%}td,th{text-align:left;padding:8px;border-bottom:1px solid #e5eaf0}:focus-visible{outline:3px solid #f2a516;outline-offset:2px}';
// Page sans aucun script : rien ne peut s'exécuter, même si un texte de client contenait du code.
export function page(titre, corps, email, status = 200) {
  const n = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${net(titre)}</title><style nonce="${n}">${STYLE}</style></head><body><main><h1>${net(titre)}</h1><p class="note">Connecté : ${net(email)} · <a href="/cdn-cgi/access/logout">Se déconnecter</a></p>${corps}</main></body></html>`,
    { status, headers: { ...surs, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': `default-src 'none'; style-src 'nonce-${n}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` } });
}
// Un formulaire n'est accepté que s'il vient de cette page, et court.
export async function formulaire(request) {
  const o = request.headers.get('origin'), s = request.headers.get('sec-fetch-site');
  if (o !== new URL(request.url).origin || (s && s !== 'same-origin')) return null;
  if (!(request.headers.get('content-type') || '').startsWith('application/x-www-form-urlencoded') || Number(request.headers.get('content-length') || 0) > 4000) return null;
  const t = await request.text(); return t.length > 4000 ? null : new URLSearchParams(t);
}
