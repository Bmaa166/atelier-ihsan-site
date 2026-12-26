// Prix en livres sterling pour les visiteurs du Royaume-Uni sur les pages /en/ (demande de BMA, 24/12/2026).
// Le HTML est écrit en dollars ; ici on remplace chaque prix connu par son prix en livres (montants fixes, pas un taux de change).
// ?currency=GBP force les livres : utilisé par le flux Google du Royaume-Uni (feeds/google-gb.xml), car Google lit le site depuis d'autres pays.
// Mêmes montants que CADRE_GBP et PERSO_GBP dans functions/api/checkout.js et que les tables de app-en.js et atelier.js.
// Les affiches à imprimer (/en/printables/) sont vendues sur Etsy en dollars : laissées telles quelles.
export const LIVRES = { 54: '45', 69: '59', 109: '89', 64: '49', 79: '65', 119: '95', '12.90': '10.90' };
const L = (v) => LIVRES[v] || LIVRES[String(v).replace(/\.00$/, '')] || LIVRES[Number(v).toFixed(2)];

export function enLivres(h) {
  return h
    .replace('<html lang="en"', '<html lang="en" data-cur="GBP"')
    .replace(/\$(\d+(?:\.\d{2})?)(?!\d)/g, (m, v) => (v === '0' ? '£0' : L(v) ? `£${L(v)}` : m))
    .replace(/data-price="([\d.]+)"/g, (m, v) => (L(v) ? `data-price="${Number(L(v))}"` : m))
    .replace(/"(price|lowPrice|highPrice)": ?"([\d.]+)"/g, (m, k, v) => (L(v) ? `"${k}": "${Number(L(v)).toFixed(2)}"` : m))
    .replace(/"(priceCurrency|currency)": ?"USD"/g, '"$1": "GBP"');
}

export async function onRequest({ request, next }) {
  const u = new URL(request.url), choix = (u.searchParams.get('currency') || '').toUpperCase();
  const pays = (request.cf && request.cf.country) || request.headers.get('CF-IPCountry') || '';
  const gbp = choix === 'GBP' || (choix !== 'USD' && pays === 'GB');
  if (!gbp || request.method !== 'GET' ) return next();
  const req = new Request(request); req.headers.delete('If-None-Match'); req.headers.delete('If-Modified-Since');
  const r = await next(req);
  if (r.status !== 200 || !(r.headers.get('Content-Type') || '').includes('text/html')) return r;
  const headers = new Headers(r.headers); headers.delete('ETag'); headers.delete('Last-Modified'); headers.delete('Content-Length'); headers.delete('Content-Encoding');
  headers.set('Cache-Control', 'private, no-store');
  // Affiches Etsy : leurs prix restent en dollars, mais le panier de la boutique reste en livres.
  const h = await r.text(), etsy = u.pathname.startsWith('/en/printables');
  return new Response(etsy ? h.replace('<html lang="en"', '<html lang="en" data-cur="GBP"') : enLivres(h), { status: 200, headers });
}
