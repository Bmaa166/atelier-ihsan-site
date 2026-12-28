// Google Avis clients : donne à la page de remerciement ce que demande le module de Google (numéro, e-mail, pays, date estimée).
// Appelée seulement quand le client clique sur « Oui, je donnerai mon avis ». L'identifiant de paiement sert de clé : impossible à deviner.
// Fenêtre courte (48 h après l'achat) : un vieux lien ne permet pas de relire l'e-mail d'un client.
import { numeroDe } from './suivi.js';
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const DELAI = 14 * 86400; // aperçu, fabrication et livraison compris : l'enquête part après l'arrivée du colis
const FENETRE = 48 * 3600;

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'indisponible' }, 503);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'origine refusée' }, 403);
  let b; try { const t = await request.text(); if (t.length > 400) return json({ error: 'trop long' }, 413); b = JSON.parse(t); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  const id = b && typeof b.s === 'string' ? b.s : '';
  if (!/^cs_live_[A-Za-z0-9]{10,200}$/.test(id)) return json({ error: 'introuvable' }, 404);
  const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${id}`, { headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Stripe-Version': '2025-09-30.clover' } });
  if (!r.ok) return json({ error: 'introuvable' }, 404);
  const s = await r.json();
  // Le compte Stripe est partagé avec d'autres marques : seules les commandes de la boutique (retour sur atelierihsan.com) passent.
  let hote = ''; try { hote = new URL(s.success_url).hostname; } catch (e) { }
  const age = Date.now() / 1000 - Number(s.created), email = (s.customer_details && s.customer_details.email) || '';
  const liv = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details, pays = (liv && liv.address && liv.address.country) || '';
  if (!/^(www\.)?atelierihsan\.com$/.test(hote) || s.payment_status !== 'paid' || !(age >= -300 && age < FENETRE) || !email || !/^[A-Z]{2}$/.test(pays)) return json({ error: 'introuvable' }, 404);
  return json({ num: await numeroDe(id), email, pays, date: new Date((Number(s.created) + DELAI) * 1000).toISOString().slice(0, 10) });
}
export const onRequestGet = () => json({ error: 'méthode refusée' }, 405);
