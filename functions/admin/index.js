// Espace administrateur de l'Atelier (/admin) : suivre les commandes et faire avancer la page que voit le client.
// Les fiches ne contiennent ni nom, ni e-mail, ni adresse : ces informations restent dans Stripe. Rien n'est encaissé, commandé ni envoyé d'ici.
import { quiEntre, introuvable, page, retour, formulaire, net } from './garde.js';
const TTL = 400 * 86400, MAX = 400, TITRE = 'Commandes de l’Atelier';
const NOMS = { recue: 'Commande reçue', apercu: 'Aperçu envoyé au client', validee: 'Aperçu validé par le client', preparation: 'En préparation', gravure: 'En gravure', impression: 'En impression', expediee: 'Expédiée', livree: 'Livrée', envoye: 'Fichier envoyé' };
const DITS = { ok: 'Enregistré : la page de suivi du client est à jour.', accord: 'Rien n’a changé : cochez l’accord écrit du client avant de passer à l’étape suivante.', change: 'Rien n’a changé : cette commande a été modifiée entre-temps. Relisez-la.', lien: 'Rien n’a changé : le lien du transporteur doit commencer par https://.', non: 'Rien n’a changé : demande non reconnue.' };
const jour = (t) => { const d = new Date(t); return Number.isNaN(+d) ? '?' : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'Europe/Paris' }).format(d); };
const lireFiche = (brut) => { try { const f = JSON.parse(brut); return f && Array.isArray(f.parcours) && f.parcours.length && f.parcours.every((x) => Object.hasOwn(NOMS, x)) && Number.isInteger(f.etape) && f.etape >= 0 && f.etape < f.parcours.length ? f : null; } catch (e) { return null; } };
const accordRequis = (f, vers) => { const v = f.parcours.indexOf('validee'); return v >= 0 && f.etape < v && vers >= v; };

function carte(c, f) {
  const fini = f.etape === f.parcours.length - 1, v = f.parcours.indexOf('validee'), s = f.suivi || {};
  return `<div class="carte"><p><strong>${net(f.num)}</strong> · ${jour(f.cree)} · ${f.langue === 'en' ? 'anglais' : 'français'}</p><p>${(f.articles || []).map(net).join('<br>')}</p><p class="note">${fini ? 'Terminée' : 'Étape actuelle'} : ${net(NOMS[f.parcours[f.etape]])}, depuis le ${jour((f.dates || {})[f.parcours[f.etape]] || f.maj)} · <a href="/suivi/?c=${c}" rel="noreferrer">page du client</a></p>
<details><summary>Modifier</summary><form method="post" action="/admin"><input type="hidden" name="c" value="${c}"><input type="hidden" name="maj" value="${net(f.maj)}">
<label for="e-${c}">Étape</label><select id="e-${c}" name="etape">${f.parcours.map((x, i) => `<option value="${i}"${i === f.etape ? ' selected' : ''}>${i + 1}. ${net(NOMS[x])}</option>`).join('')}</select>
${v >= 0 && f.etape < v ? '<label class="case"><input type="checkbox" name="accord" value="1"> Le client a donné son accord écrit sur l’aperçu</label>' : ''}
<label for="t-${c}">Transporteur</label><input id="t-${c}" name="transporteur" maxlength="40" value="${net(s.transporteur)}"><label for="u-${c}">Lien de suivi du colis</label><input id="u-${c}" name="url" type="url" maxlength="300" placeholder="https://" value="${net(s.url)}">
<label for="n-${c}">Mot affiché au client (facultatif)</label><textarea id="n-${c}" name="note" maxlength="300" rows="2">${net(f.note)}</textarea><button>Enregistrer</button></form></details></div>`;
}
export async function onRequestGet({ request, env }) {
  const email = await quiEntre(request, env); if (!email) return introuvable();
  if (!env.SUIVI) return page(TITRE, '<p class="dit non">Espace de suivi non relié.</p>', email, 503);
  try {
    const L = await env.SUIVI.list({ prefix: 'c:', limit: MAX }), F = [];
    for (let i = 0; i < L.keys.length; i += 50) F.push(...await Promise.all(L.keys.slice(i, i + 50).map(async (k) => [k.name.slice(2), lireFiche(await env.SUIVI.get(k.name))])));
    const bonnes = F.filter(([c, f]) => f && /^[a-f0-9]{32}$/.test(c)).sort((a, b) => String(b[1].cree).localeCompare(String(a[1].cree))), cours = bonnes.filter(([, f]) => f.etape < f.parcours.length - 1), finies = bonnes.filter(([, f]) => f.etape === f.parcours.length - 1);
    const q = new URL(request.url).searchParams.get('dit') || '', dit = Object.hasOwn(DITS, q) ? DITS[q] : '';
    return page(TITRE, `${dit ? `<p class="dit${q === 'ok' ? '' : ' non'}" role="status">${dit}</p>` : ''}
<p class="carte"><a href="/impression/">Commander un cadre chez l’imprimeur</a> · <a href="https://dashboard.stripe.com/payments" rel="noreferrer">Clients, adresses et remboursements (Stripe)</a></p>
${L.list_complete ? '' : `<p class="dit non">Plus de ${MAX} commandes : toutes ne sont pas affichées.</p>`}${F.length > bonnes.length ? `<p class="dit non">${F.length - bonnes.length} fiche(s) illisible(s), non affichée(s).</p>` : ''}
<h2>En cours (${cours.length})</h2>${cours.map(([c, f]) => carte(c, f)).join('') || '<p class="carte">Aucune commande en cours.</p>'}
<h2>Terminées (${finies.length})</h2>${finies.map(([c, f]) => carte(c, f)).join('') || '<p class="carte">Aucune.</p>'}`, email);
  } catch (e) { return page(TITRE, '<p class="dit non">Le suivi ne répond pas. Réessayez dans quelques minutes.</p>', email, 503); }
}
export async function onRequestPost({ request, env }) {
  const email = await quiEntre(request, env); if (!email || !env.SUIVI) return introuvable();
  const dire = (d) => retour(request, '/admin?dit=' + d), f = await formulaire(request); if (!f) return dire('non');
  const c = f.get('c') || '', vers = /^\d$/.test(f.get('etape') || '') ? Number(f.get('etape')) : -1; if (!/^[a-f0-9]{32}$/.test(c)) return dire('non');
  const propre = (k, max) => (f.get(k) || '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, max), url = propre('url', 301);
  if (url && !/^https:\/\/[^\s"'<>]{4,290}$/.test(url)) return dire('lien');
  try {
    const x = lireFiche(await env.SUIVI.get('c:' + c)); if (!x || vers < 0 || vers >= x.parcours.length) return dire('non');
    if (x.maj !== f.get('maj')) return dire('change');
    if (accordRequis(x, vers) && f.get('accord') !== '1') return dire('accord');
    const t = new Date().toISOString(), dates = {};
    x.parcours.forEach((p, i) => { if (i <= vers) { const d = (x.dates || {})[p] || (i === vers ? t : ''); if (d) dates[p] = d; } }); // étapes sautées : sans date inventée ; retour en arrière : dates suivantes retirées
    await env.SUIVI.put('c:' + c, JSON.stringify({ ...x, etape: vers, dates, maj: t, suivi: { url, transporteur: propre('transporteur', 40) }, note: propre('note', 300) }), { expirationTtl: TTL });
    return dire('ok');
  } catch (e) { return dire('non'); }
}
