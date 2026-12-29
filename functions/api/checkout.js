// Cloudflare Pages Function : crée une session Stripe Checkout.
// Inactive tant que STRIPE_SECRET_KEY n'est pas ajoutée (chiffrée) dans Cloudflare → le site bascule alors sur Etsy.
// Les prix sont recalculés ici : rien de ce que le navigateur envoie comme prix n'est pris en compte.
// Prix en centimes. Version anglaise : dollars US ; version française : euros (prix ronds, pas une conversion).
const TAILLE = { A4: '20 × 30 cm', A3: '30 × 40 cm', A2: '42 × 59 cm' }; // formats d'imprimeur.fr, affichés sur les pages françaises
const CADRE_USD = { A4: 5400, A3: 6900, A2: 10900 }, PERSO_USD = { PDF: 1290, A4: 6400, A3: 7900, A2: 11900 };
const CADRE_EUR = { A4: 5200, A3: 6900, A2: 10500 }, PERSO_EUR = { PDF: 1290, A4: 5900, A3: 7900, A2: 11500 };
// Royaume-Uni : prix ronds en livres, mêmes montants que functions/en/_middleware.js.
const CADRE_GBP = { A4: 4500, A3: 5900, A2: 8900 }, PERSO_GBP = { PDF: 1090, A4: 4900, A3: 6500, A2: 9500 };
// Suède : couronnes suédoises, livraison Suède, Finlande et Danemark (pas la Norvège : hors UE, douane à l'arrivée).
const CADRE_SEK = { A4: 59900, A3: 79900, A2: 119900 }, PERSO_SEK = { PDF: 14900, A4: 69900, A3: 89900, A2: 129900 }, PAYS_SV = ['SE', 'FI', 'DK'];
const COLL_SV = { jardin: 'Olivträdgården', zellige: 'Kunglig zellige', lanternes: 'Lyktornas natt' }, FIN_SV = { blanc: 'vitt', bois: 'naturträ', noir: 'svart' };
const CALLI_SV = { naskh: 'Klassisk naskh', koufi: 'Modern kufisk', ruqaa: 'Handskriven ruqaa', nastaliq: 'Hängande nastaliq', rakkas: 'Bred penna', marhey: 'Mjuk och rund' }, ECRIT_SV = { deux: 'arabiska och latinska bokstäver', ar: 'bara arabiska', la: 'bara latinska bokstäver' }, KINDS_SV = { prenom: 'Personlig namntavla', couple: 'Personlig partavla', famille: 'Personlig familjetavla', phrase: 'Personlig tavla' };
// Bijoux gravés (atelier partenaire Gingerlily, France) : vendus en euros, livrés en France et en Belgique.
const BIJOU = { col: 5900, bra: 6500 }, BIJOU_NOM = { col: ['Collier', 'Necklace'], bra: ['Bracelet', 'Bracelet'] }, BIJOU_FIN = { or: ['doré', 'gold'], ar: ['argenté', 'silver'] };
const FIN_DISPO = ['or']; // l'argenté s'ajoute ici quand la médaille acier de l'atelier est en stock
const PAYS_BIJOU = ['FR', 'BE'], ARABE = /^[\u0621-\u0652\u0670\u0671\u067E\u0686\u0698\u06A4\u06A9\u06AF\u06CC ]{1,16}$/; // mêmes lettres que l'atelier
const ARABE_LONG = /^[\u0621-\u0652\u0670\u0671\u067E\u0686\u0698\u06A4\u06A9\u06AF\u06CC ]{1,60}$/, ECRIT = { deux: ['arabe et lettres latines', 'Arabic and Latin letters'], ar: ['arabe seul', 'Arabic only'], la: ['lettres latines seules', 'Latin letters only'] };
const CALLI = { naskh: ['Naskh classique', 'Classic Naskh'], koufi: ['Koufique moderne', 'Modern Kufic'], ruqaa: ['Ruqaa manuscrit', 'Handwritten Ruqaa'], nastaliq: ['Nastaliq suspendu', 'Hanging Nastaliq'], rakkas: ['Plume large', 'Broad pen'], marhey: ['Rond et doux', 'Soft and round'] };
const MOTS = ['bismillah', 'alhamdulillah', 'ma-sha-allah', 'salam', 'hubb', 'sabr', 'amal'];
const STYLES = ['jardin', 'zellige', 'lanternes'], PSTYLES = [...STYLES, 'ivoire', 'emeraude', 'sable'], CADRES = ['blanc', 'bois', 'noir'];
const NOMS = { bismillah: 'Bismillah', alhamdulillah: 'Alhamdulillah', 'ma-sha-allah': 'Ma sha Allah', salam: 'Salam', hubb: 'Hubb', sabr: 'Sabr', amal: 'Amal' };
const COLL = { jardin: "Jardin d'olivier", zellige: 'Zellige royal', lanternes: 'Nuit des lanternes', ivoire: 'Signature ivoire', emeraude: 'Signature émeraude', sable: 'Signature sable' }, FIN = { blanc: 'blanc', bois: 'bois naturel', noir: 'noir' };
const COLL_EN = { jardin: 'Olive Garden', zellige: 'Royal Zellige', lanternes: 'Night of Lanterns', ivoire: 'Signature Ivory', emeraude: 'Signature Emerald', sable: 'Signature Sand' }, FIN_EN = { blanc: 'white', bois: 'natural wood', noir: 'black' };
const PAYS = ['FR', 'BE', 'CH', 'LU', 'MC', 'DE', 'NL', 'AT', 'ES', 'PT', 'IT', 'IE', 'DK', 'SE', 'FI', 'NO', 'PL', 'GB', 'CA', 'US'];
const ORIGINS = ['https://atelierihsan.com', 'https://www.atelierihsan.com', 'https://atelier-ihsan.pages.dev'];
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const clean = (v, n) => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{M} '’-]/gu, '').trim().slice(0, n);
const cleanTxt = (v, n) => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{M} '’&,.!?-]/gu, '').replace(/\s{2,}/g, ' ').trim().slice(0, n);
// Atelier guidé : style « nv-XYZ » = décor, harmonie, calligraphie (une lettre chacun).
const NV = /^nv-([a-f])([a-l])([a-f])$/, NV_F = { a: ['Enluminure', 'Illumination', 'enluminure'], b: ['Arche ornée', 'Ornate arch', 'arche'], c: ['Zellige effet relief', 'Zellige relief', 'zellige'], d: ['Médaillon', 'Medallion', 'medaillon'], e: ['Moucharabieh', 'Mashrabiya', 'moucharabieh'], f: ['Papier marbré', 'Marbled paper', 'marbre'] };
const NV_P = { a: ['ivoire & encre', 'ivory & ink'], b: ['vert nuit & or', 'night green & gold'], c: ['sable & terracotta', 'sand & terracotta'], d: ['bleu Majorelle & or', 'Majorelle blue & gold'], e: ['noir & or', 'black & gold'], f: ['rose poudré & bordeaux', 'powder pink & burgundy'], g: ['bordeaux & or', 'burgundy & gold'], h: ['bleu minuit & argent', 'midnight blue & silver'], i: ['terracotta & crème', 'terracotta & cream'], j: ['sauge & ivoire', 'sage & ivory'], k: ['bleu ciel & marine', 'sky blue & navy'], l: ['lilas & prune', 'lilac & plum'] }, NV_C = { a: 'naskh', b: ['koufique', 'kufic'], c: 'ruqaa', d: 'nastaliq', e: ['plume large', 'broad pen'], f: ['rond', 'round'] };
// Dédicace facultative de l'atelier guidé : lettres, chiffres et ponctuation simple, 40 caractères au plus.
const cleanDed = (v) => (typeof v === 'string' ? v : '').replace(/[^\p{L}\p{M}\p{N} '’&,.!?/:-]/gu, '').replace(/\s{2,}/g, ' ').trim().slice(0, 40);
const nvName = (st, en) => { const m = NV.exec(st), c = NV_C[m[3]]; return `${NV_F[m[1]][en ? 1 : 0]} · ${NV_P[m[2]][en ? 1 : 0]} · ${Array.isArray(c) ? c[en ? 1 : 0] : c}`; };
const KINDS = { prenom: ['prénom', 'name'], couple: ['couple', 'couple'], famille: ['famille', 'family'], phrase: ['phrase', 'phrase'] };

export async function onRequestPost({ request, env }) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'paiement direct indisponible' }, 503);
  const origin = request.headers.get('Origin') || '';
  if (!ORIGINS.includes(origin)) return json({ error: 'origine refusée' }, 403);
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return json({ error: 'requête invalide' }, 415);
  const raw = await request.text(); if (raw.length > 20000) return json({ error: 'trop long' }, 413);
  let body; try { body = JSON.parse(raw); } catch (e) { return json({ error: 'requête invalide' }, 400); }
  if (!body || typeof body !== 'object') return json({ error: 'requête invalide' }, 400);
  const sv = body.lang === 'sv', en = body.lang === 'en', gb = en && body.cur === 'gbp', cur = sv ? 'sek' : gb ? 'gbp' : en ? 'usd' : 'eur', CADRE = sv ? CADRE_SEK : gb ? CADRE_GBP : en ? CADRE_USD : CADRE_EUR, PERSO = sv ? PERSO_SEK : gb ? PERSO_GBP : en ? PERSO_USD : PERSO_EUR;
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length > 30) return json({ error: 'panier trop long' }, 400); // même plafond que le panier : jamais d'article retiré en silence
  if (!items.length) return json({ error: 'panier vide' }, 400);
  const p = new URLSearchParams(); let ship = false, bijou = false, i = 0; const L = [];
  for (const it of items) {
    if (!it || typeof it !== 'object') return json({ error: 'article inconnu' }, 400);
    const qty = Math.min(9, Math.max(1, parseInt(it.qty, 10) || 1)); let name, amount, desc = '', meta = {}, img = '';
    const sku = String(it.sku || '');
    if (sku.startsWith('cadre-')) {
      const mot = sku.slice(6);
      if (!MOTS.includes(mot) || !Object.hasOwn(CADRE, String(it.format)) || !STYLES.includes(it.style) || !CADRES.includes(it.cadre)) return json({ error: 'article inconnu' }, 400);
      name = sv ? `${NOMS[mot]}-tavla` : en ? `${NOMS[mot]} frame` : `Cadre ${NOMS[mot]}`; amount = CADRE[it.format]; desc = sv ? `${COLL_SV[it.style]} · ${TAILLE[it.format]} · ram i ${FIN_SV[it.cadre]}` : en ? `${COLL_EN[it.style]} · ${it.format} · ${FIN_EN[it.cadre]} frame` : `${COLL[it.style]} · ${TAILLE[it.format]} · cadre ${FIN[it.cadre]}`; meta = { type: 'cadre', mot, collection: it.style, format: it.format, cadre: it.cadre }; img = `a-${it.style}-${mot}-pay${sv ? '-sv' : en ? '-en' : ''}.jpg`; ship = true;
    } else if (sku === 'perso') {
      const nv = typeof it.style === 'string' && NV.test(it.style); if (!Object.hasOwn(PERSO, String(it.format)) || !(nv || PSTYLES.includes(it.style)) || (sv && !STYLES.includes(it.style))) return json({ error: 'article inconnu' }, 400);
      const kind = Object.hasOwn(KINDS, String(it.kind)) ? it.kind : 'prenom'; const lat = kind === 'prenom' ? clean(it.lat, 24) : cleanTxt(it.lat, kind === 'famille' ? 100 : 60), ar = clean(it.ar, 60); if (!lat || !/\p{L}/u.test(lat)) return json({ error: 'prénom manquant' }, 400);
      const date = kind === 'couple' && typeof it.date === 'string' && /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(it.date.trim()) ? it.date.trim() : '';
      const ec = ECRIT[it.ec] ? it.ec : 'deux', valide = it.ok === 1 && (ec === 'la' || (kind !== 'phrase' && ARABE_LONG.test(ar))); // aperçu vu et validé avant de payer (case de la page de création)
      const fr = it.format === 'PDF' ? (sv ? 'fil som skickas med e-post' : en ? 'file sent by email' : 'fichier envoyé par e-mail') : (CADRES.includes(it.cadre) ? (sv ? `ram i ${FIN_SV[it.cadre]}` : en ? `${FIN_EN[it.cadre]} frame` : `cadre ${FIN[it.cadre]}`) : null); if (!fr) return json({ error: 'article inconnu' }, 400);
      name = sv ? `${KINDS_SV[kind]} ”${lat}”${date ? ' · ' + date : ''}` : en ? `Personalised ${KINDS[kind][1]} creation “${lat}”${date ? ' · ' + date : ''}` : `Création personnalisée ${KINDS[kind][0]} « ${lat} »${date ? ' · ' + date : ''}`; amount = PERSO[it.format]; desc = `${nv ? nvName(it.style, en) : sv ? COLL_SV[it.style] : en ? COLL_EN[it.style] : COLL[it.style]} · ${it.format === 'PDF' ? '' : (en ? it.format : TAILLE[it.format]) + ' · '}${fr} · ${valide ? (sv ? 'exempelbild: vi trycker den förhandsvisning du har godkänt' : en ? 'sample image: we print the preview you approved' : 'image d’exemple : nous imprimons l’aperçu que vous avez validé') : (sv ? 'exempelbild: din egen förhandsvisning skickas före tryck' : en ? 'sample image: your own preview is sent before printing' : 'image d’exemple : votre aperçu est envoyé avant impression')}`;
      meta = { type: 'perso', modele: kind, date, prenom_latin: lat, prenom_arabe: ar || 'à calligraphier', collection: it.style, format: it.format, cadre: it.format === 'PDF' ? '' : it.cadre, apercu: valide ? 'validé avant paiement' : 'à envoyer', ecriture: ECRIT[ec][0], ...(ec !== 'la' && CALLI[it.cl] && !nv ? { calligraphie: CALLI[it.cl][0] } : {}), ...(ec !== 'la' && it.as === 'p' ? { source_arabe: 'PROPOSÉ par l’outil, à relire de près' } : ec !== 'la' && it.as === 's' ? { source_arabe: 'saisi par le client, à relire' } : {}) }; if (meta.calligraphie) desc += ` · ${sv ? CALLI_SV[it.cl] : CALLI[it.cl][en ? 1 : 0]}`; if (ec !== 'deux') desc += ` · ${sv ? ECRIT_SV[ec] : ECRIT[ec][en ? 1 : 0]}`; if (nv) { const ded = cleanDed(it.ded); if (ded) { meta.dedicace = ded; desc += en ? ` · “${ded}”` : ` · « ${ded} »`; } if (it.ns) meta.sens = 'non affiché'; } img = nv ? `n-${NV_F[NV.exec(it.style)[1]][2]}-pay.jpg` : `a-${it.style}-prenom-pay.jpg`; if (it.format !== 'PDF') ship = true;
    } else if (sku === 'bijou-col' || sku === 'bijou-bra') {
      const t = sku.slice(6), fin = it.style, lat = clean(it.lat, 24), ar = typeof it.ar === 'string' ? it.ar.replace(/\s{2,}/g, ' ').trim() : '';
      if (sv || en || !FIN_DISPO.includes(fin) || !lat || !/\p{L}/u.test(lat) || !ARABE.test(ar)) return json({ error: 'article inconnu' }, 400);
      name = `${BIJOU_NOM[t][0]} gravé « ${lat} »`; amount = BIJOU[t]; desc = `Médaille ${BIJOU_FIN[fin][0]}, acier inoxydable · gravure : ${ar} · gravé et expédié depuis la France`;
      meta = { type: 'bijou', bijou: t, finition: fin, prenom_latin: lat, prenom_arabe: ar }; img = `bijou-${fin}-pay.jpg`; ship = true; bijou = true;
    } else return json({ error: 'article inconnu' }, 400);
    L.push({ qty, amount, name, desc, img, meta, cadre: meta.type === 'cadre' || (meta.type === 'perso' && meta.format !== 'PDF') });
  }
  // Offre duo : -10 % sur le cadre le moins cher dès 2 cadres, -15 % dès 3 (non cumulable avec un code promo)
  const nCadres = L.reduce((a, l) => a + (l.cadre ? l.qty : 0), 0), duo = nCadres >= 2;
  if (duo) {
    const k = L.reduce((m, l, j) => l.cadre && (m < 0 || l.amount < L[m].amount) ? j : m, -1), l = L[k], r = nCadres >= 3 ? 15 : 10;
    const remise = { ...l, qty: 1, amount: Math.round(l.amount * (100 - r) / 100), name: `${l.name} (${sv ? `${r} % rabatt` : en ? `${r}% off, frame bundle` : `−${r} %, offre ${r === 15 ? "trio" : "duo"}`})`, meta: { ...l.meta, offre: `-${r}%` } };
    if (l.qty > 1) { l.qty -= 1; L.splice(k + 1, 0, remise); } else L[k] = remise;
  }
  for (const l of L) {
    p.set(`line_items[${i}][quantity]`, l.qty); p.set(`line_items[${i}][price_data][currency]`, cur);
    p.set(`line_items[${i}][price_data][unit_amount]`, l.amount); p.set(`line_items[${i}][price_data][product_data][name]`, l.name);
    p.set(`line_items[${i}][price_data][product_data][description]`, l.desc);
    if (l.img) p.set(`line_items[${i}][price_data][product_data][images][0]`, `${origin}/assets/img/${l.img}`);
    for (const [k, v] of Object.entries(l.meta)) p.set(`line_items[${i}][price_data][product_data][metadata][${k}]`, String(v)); i++;
  }
  p.set('mode', 'payment'); p.set('excluded_payment_method_types[0]', 'klarna'); // choix de BMA (12/12) : pas de paiement fractionné Klarna
   p.set('locale', sv ? 'sv' : en ? 'en-GB' : 'fr'); p.set('metadata[langue]', sv ? 'sv' : en ? 'en' : 'fr'); p.set('customer_creation', 'always'); if (!duo) p.set('allow_promotion_codes', 'true');
  p.set('success_url', `${origin}${sv ? '/sv/tack/' : en ? '/en/thank-you/' : '/merci/'}?s={CHECKOUT_SESSION_ID}`); p.set('cancel_url', `${origin}${sv ? '/sv/varukorg/' : en ? '/en/basket/' : '/panier/'}`);
  // Une création dont l'aperçu n'a pas pu être validé à l'écran (phrase à traduire, prénom à calligraphier) garde l'aperçu par e-mail.
  const aEnvoyer = L.some((l) => l.meta.type === 'perso' && l.meta.apercu === 'à envoyer');
  const mPerso = aEnvoyer ? { fr: 'Création personnalisée : aperçu envoyé par e-mail avant toute impression.', en: 'Personalised creation: preview emailed before anything is printed.', sv: 'Personlig tavla: du får en förhandsvisning med e-post innan något trycks.' } : { fr: 'Création personnalisée : fabriquée telle que vous l’avez validée à l’écran.', en: 'Personalised creation: made exactly as you approved it on screen.', sv: 'Personlig tavla: görs precis så som du godkände den på skärmen.' };
  p.set('custom_text[submit][message]', sv ? `Genom att betala godkänner du våra köpvillkor: ${origin}/sv/kopvillkor/. ${mPerso.sv}` : en ? `By paying, you agree to our terms of sale: ${origin}/en/terms/. ${mPerso.en}` : `En payant, vous acceptez nos conditions de vente : ${origin}/conditions-de-vente/. ${mPerso.fr}`);
  p.set('payment_intent_data[description]', 'Commande Atelier Ihsān');
  p.set('payment_intent_data[statement_descriptor_suffix]', 'IHSAN');
  // Image de marque propre à la boutique (le compte Stripe est partagé avec d'autres marques de la LLC)
  p.set('branding_settings[display_name]', 'Atelier Ihsān'); p.set('branding_settings[background_color]', '#F7F2E8');
  p.set('branding_settings[button_color]', '#0F3D33'); p.set('branding_settings[border_style]', 'rounded'); p.set('branding_settings[font_family]', 'lora');
  p.set('branding_settings[logo][type]', 'url'); p.set('branding_settings[logo][url]', `${origin}/assets/img/logo-paiement.jpg`);
  if (ship) { (sv ? PAYS_SV : bijou ? PAYS_BIJOU : PAYS).forEach((c, n) => p.set(`shipping_address_collection[allowed_countries][${n}]`, c)); p.set('phone_number_collection[enabled]', 'true');
    p.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount'); p.set('shipping_options[0][shipping_rate_data][display_name]', sv ? 'Fri frakt' : en ? 'Free delivery' : 'Livraison offerte');
    p.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', 0); p.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', cur); }
  // Panier laissé : l'accord vient de la case (jamais cochée d'avance) de notre panier ; Stripe donne un lien qui rouvre le même panier (voir stripe-webhook.js).
  // Ne pas remettre la case de Stripe (consent_collection) : réservée aux États-Unis, et refusée (400) sur ce compte à chaque commande.
  // Pas de customer_email : Stripe masque alors l'adresse, et une faute de frappe ferait perdre les e-mails de la commande.
  const rappel = typeof body.relance === 'string' && body.relance.length <= 100 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.relance.trim()) ? body.relance.trim().toLowerCase() : '';
  const RELANCE = rappel ? { 'metadata[relance_email]': rappel, 'metadata[relance]': `oui ${new Date().toISOString().slice(0, 10)}`, 'after_expiration[recovery][enabled]': 'true', 'after_expiration[recovery][allow_promotion_codes]': duo ? 'false' : 'true' } : {};
  for (const [k, v] of Object.entries(RELANCE)) p.set(k, v);
  const creer = () => fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2025-09-30.clover' }, body: p });
  let r = await creer();
  // La relance est un plus : si Stripe refuse une de ces options, le paiement repart sans elle au lieu d'être bloqué.
  if (r.status === 400 && rappel) { console.log('stripe sans relance', (await r.clone().text()).slice(0, 300)); for (const k of Object.keys(RELANCE)) p.delete(k); r = await creer(); }
  if (!r.ok) { let e = {}; try { e = (await r.json()).error || {}; } catch (x) {} console.log('stripe', r.status, e.type, e.code, e.param, e.message); return json({ error: 'paiement indisponible' }, 502); }
  const s = await r.json(); if (typeof s.url !== 'string' || !s.url.startsWith('https://checkout.stripe.com/')) return json({ error: 'paiement indisponible' }, 502);
  return json({ url: s.url });
}

// Toute autre méthode que POST est refusée.
export const onRequestGet = () => json({ error: 'méthode refusée' }, 405);
