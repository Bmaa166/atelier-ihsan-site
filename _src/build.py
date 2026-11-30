import json, os, html, datetime
from data import *

D = "dist"
TODAY = datetime.date.today().isoformat()
VER = "1"
E = html.escape
PAGES = []  # (path, priority)

def prix(p):
    return (f"{p:.2f}".replace(".", ",").replace(",00", "")) + " $"

def img(name, alt, w=1200, h=960, sizes="(max-width: 800px) 100vw, 50vw", eager=False, cls=""):
    small = 500 if name.endswith("-3") and name.startswith("cadre") else 600
    big = 1000 if small == 500 else 1200
    return (f'<img src="/assets/img/{name}-{big}.webp" srcset="/assets/img/{name}-{small}.webp {small}w, /assets/img/{name}-{big}.webp {big}w" '
            f'sizes="{sizes}" width="{w}" height="{h}" alt="{E(alt)}" {"fetchpriority=\"high\"" if eager else "loading=\"lazy\""} decoding="async"{f" class=\"{cls}\"" if cls else ""}>')

ORG = {"@type": "Organization", "@id": SITE + "/#org", "name": "Atelier Ihsān", "url": SITE + "/",
       "logo": SITE + "/assets/img/logo-512.png", "sameAs": [SHOP, "https://www.pinterest.com/atelier_ihsan/"],
       "legalName": "BMA Digital Studio LLC"}

def layout(path, title, desc, body, ld=None, crumbs=None, og=None):
    url = SITE + path
    lds = [ld] if isinstance(ld, dict) else (ld or [])
    if crumbs:
        lds.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + u} for i, (n, u) in enumerate(crumbs)]})
    ldh = "".join(f'<script type="application/ld+json">{json.dumps(x, ensure_ascii=False)}</script>' for x in lds)
    bc = ""
    if crumbs:
        bc = '<nav class="crumbs" aria-label="Fil d\'Ariane"><ol>' + "".join(
            (f'<li><a href="{u}">{E(n)}</a></li>' if i < len(crumbs) - 1 else f'<li aria-current="page">{E(n)}</li>')
            for i, (n, u) in enumerate(crumbs)) + "</ol></nav>"
    og = og or "/assets/img/og.jpg"
    page = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Atelier Ihsān">
<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}{og}"><meta property="og:locale" content="fr_FR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F3D33">
<link rel="icon" href="/favicon.png" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/cormorant.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v={VER}">
{ldh}
</head>
<body>
<a class="skip" href="#contenu">Aller au contenu</a>
<div class="topbar"><span class="promo" data-until="2026-12-02T23:59:00-05:00">−25 % sur toute la boutique jusqu'au 2 décembre · </span>Livraison offerte sur les cadres · Texte arabe relu avec soin</div>
<header class="site">
 <div class="wrap hd">
  <a class="brand" href="/" aria-label="Atelier Ihsān, accueil"><span class="b-lat">Atelier Ihsān</span><span class="b-ar" lang="ar" dir="rtl">إحسان</span></a>
  <button class="menu-btn" aria-expanded="false" aria-controls="nav" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button>
  <nav id="nav" aria-label="Menu principal">
   <a href="/cadres/">Cadres prêts à accrocher</a>
   <a href="/affiches-a-imprimer/">Affiches à imprimer</a>
   <a href="/faq/">Questions fréquentes</a>
   <a href="/a-propos/">L'atelier</a>
  </nav>
 </div>
</header>
<main id="contenu">
{bc}
{body}
</main>
<footer class="site">
 <div class="wrap ft">
  <div><p class="brand-ft">Atelier Ihsān <span lang="ar" dir="rtl">إحسان</span></p>
  <p>Calligraphie arabe et déco islamique aux couleurs douces. Ihsān, c'est faire les choses avec excellence.</p></div>
  <div><p class="ft-t">La boutique</p><a href="/cadres/">Cadres prêts à accrocher</a><a href="/affiches-a-imprimer/">Affiches à imprimer</a><a href="/affiches-a-imprimer/#mots-arabes">Mots arabes</a><a href="/affiches-a-imprimer/#enfants">Enfants et Ramadan</a></div>
  <div><p class="ft-t">Aide</p><a href="/faq/">Questions fréquentes</a><a href="/livraison-et-retours/">Livraison et retours</a><a href="/contact/">Nous écrire</a><a href="/a-propos/">L'atelier</a></div>
  <div><p class="ft-t">Informations</p><a href="/mentions-legales/">Mentions légales</a><a href="/conditions-de-vente/">Conditions de vente</a><a href="/confidentialite/">Confidentialité</a></div>
 </div>
 <p class="wrap legal">© {datetime.date.today().year} Atelier Ihsān, une marque de BMA Digital Studio LLC. Ce site n'utilise aucun cookie publicitaire.</p>
</footer>
<script src="/assets/app.js?v={VER}" defer></script>
</body>
</html>"""
    fp = D + path + ("index.html" if path.endswith("/") else "")
    os.makedirs(os.path.dirname(fp), exist_ok=True)
    open(fp, "w").write(page)

def buy_box(etsy_id, label, note, name="", price=""):
    return (f'<a class="btn btn-buy" href="{ETSY}{etsy_id}" rel="noopener" data-etsy>{E(label)}</a>'
            f'<p class="buy-note"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> {note}</p>'
            f'<div class="sticky-buy" hidden><span><b>{E(name)}</b><small>{price}</small></span><a class="btn" href="{ETSY}{etsy_id}" rel="noopener" data-etsy>Commander</a></div>')

def card(href, image, alt, title, sub, price):
    return (f'<a class="card" href="{href}">{img(image, alt, sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw")}'
            f'<span class="c-t">{E(title)}</span><span class="c-s">{E(sub)}</span><span class="c-p">{price}</span></a>')

def product_ld(path, name, desc, images, price_low, price_high=None, sku=None):
    offer = {"@type": "AggregateOffer", "priceCurrency": "USD", "lowPrice": f"{price_low:.2f}", "highPrice": f"{(price_high or price_low):.2f}",
             "offerCount": 3 if price_high else 1, "availability": "https://schema.org/InStock", "url": SITE + path} if price_high else \
            {"@type": "Offer", "priceCurrency": "USD", "price": f"{price_low:.2f}", "availability": "https://schema.org/InStock", "url": SITE + path,
             "seller": {"@id": SITE + "/#org"}}
    return {"@context": "https://schema.org", "@type": "Product", "name": name, "description": desc, "sku": sku,
            "image": [SITE + f"/assets/img/{i}-1200.jpg" for i in images], "brand": {"@type": "Brand", "name": "Atelier Ihsān"},
            "offers": offer}

# ---------- Pages produit : cadres ----------
for c in CADRES:
    path = f"/cadres/{c['slug']}/"
    ims = [f"cadre-{c['slug']}-1", f"cadre-{c['slug']}-2", f"cadre-{c['slug']}-3"]
    sizes = "".join(f"<tr><th>{a}</th><td>{b}</td><td>{p} $</td></tr>" for a, b, p in FRAME_SIZES)
    others = [x for x in CADRES if x["slug"] != c["slug"]][:3]
    body = f"""
<section class="wrap product">
 <div class="gallery">
  {img(ims[0], f"{c['nom']} en cadre bois, mis en situation au mur", eager=True, sizes="(max-width: 900px) 100vw, 55vw")}
  <div class="thumbs">{img(ims[1], f"{c['nom']} en cadre blanc, bois et noir", sizes="(max-width: 900px) 50vw, 27vw")}{img(ims[2], f"Affiche {c['nom'].replace('Cadre ','')} {c['coloris']}, vue de face", w=1000, h=1414, sizes="(max-width: 900px) 50vw, 27vw")}</div>
 </div>
 <div class="info">
  <p class="eyebrow">Cadre prêt à accrocher · {E(c['coloris'])}</p>
  <h1>{E(c['nom'])} <span class="h-sub">calligraphie arabe</span></h1>
  <p class="ar" lang="ar" dir="rtl">{c['ar']}</p>
  <p class="sens">« {E(c['sens'])} »</p>
  <p class="price">À partir de {FRAME_SIZES[0][2]} $ <span>· livraison offerte</span></p>
  <p class="lead">{E(c['texte'])}</p>
  <table class="sizes"><caption>Formats et prix</caption><thead><tr><th>Format</th><th>Dimensions</th><th>Prix</th></tr></thead><tbody>{sizes}</tbody></table>
  {buy_box(c['etsy'], "Choisir mon format et commander", "Paiement sécurisé sur notre boutique Etsy, prix affiché dans votre devise.", c['nom'], f"dès {FRAME_SIZES[0][2]} $ · livraison offerte")}
  <ul class="feat">{''.join(f'<li>{E(f)}</li>' for f in FRAME_FEATURES)}</ul>
  <details><summary>Idée cadeau</summary><p>Pour {E(c['cadeau'])}. Il se place très bien dans : {E(c['lieux'])}.</p></details>
  <details><summary>Fabrication et livraison</summary><p>Chaque cadre est imprimé et monté à la commande dans l'atelier partenaire le plus proche de chez vous (Europe, Amérique du Nord et ailleurs), pour une livraison plus rapide et moins de transport. Le délai estimé s'affiche au moment de la commande. <a href="/livraison-et-retours/">En savoir plus</a></p></details>
  <details><summary>Le texte arabe</summary><p>{c['ar']} : « {E(c['sens'])} ». Le texte est relu avec soin avant la mise en vente.</p></details>
 </div>
</section>
<section class="wrap more"><h2>Vous aimerez aussi</h2><div class="grid">{''.join(card(f"/cadres/{o['slug']}/", f"cadre-{o['slug']}-1", o['nom'], o['nom'], o['coloris'], f"dès {FRAME_SIZES[0][2]} $") for o in others)}</div></section>"""
    layout(path, c["title"][:60] if len(c["title"]) <= 60 else c["title"], c["desc"], body,
           ld=product_ld(path, c["nom"] + " – calligraphie arabe", c["desc"], ims, FRAME_SIZES[0][2], FRAME_SIZES[-1][2], "CADRE-" + c["slug"].upper()),
           crumbs=[("Accueil", "/"), ("Cadres prêts à accrocher", "/cadres/"), (c["nom"], path)], og=f"/assets/img/{ims[0]}-1200.jpg")
    PAGES.append((path, "0.8"))

def save_line(p):
    real={"lot-de-3":3*6.90,"mots-lot-de-4":4*6.90}.get(p["slug"])
    return f'<p class="saving">Soit {prix(real-p["prix"])} d\'économie par rapport aux affiches achetées séparément ({prix(real)}).</p>' if real else ""

# ---------- Pages produit : PDF ----------
for p in PDFS:
    path = f"/affiches-a-imprimer/{p['slug']}/"
    k = p.get("img", p["slug"])
    ims = [f"pdf-{k}-{i}" for i in (1, 2, 3) if os.path.exists(f"{D}/assets/img/pdf-{k}-{i}-1200.webp")]
    others = [x for x in PDFS if x["slug"] != p["slug"] and x["cat"] == p["cat"]][:3]
    feats = PDF_FEATURES if p["slug"] not in ("prenom", "calendrier-ramadan") else (
        ["Prénom réalisé à la commande, en calligraphie arabe", "Écriture relue avec soin avant l'envoi", "Plusieurs coloris doux au choix", "Fichiers PDF haute définition, à imprimer au format voulu", "Fichier numérique : aucun objet n'est expédié"]
        if p["slug"] == "prenom" else
        ["30 lanternes à colorier et 30 bonnes actions", "4 coloris : sauge, rose, ivoire et émeraude", "Non daté : se réimprime chaque année", "Fichiers PDF haute définition, format A4 et plus", "Fichier numérique : aucun objet n'est expédié"])
    thumbs = "".join(img(i, f"{p['nom']}, aperçu {n+2}", sizes="(max-width: 900px) 50vw, 27vw") for n, i in enumerate(ims[1:3]))
    body = f"""
<section class="wrap product">
 <div class="gallery">
  {img(ims[0], f"{p['nom']}, mis en situation au mur", eager=True, sizes="(max-width: 900px) 100vw, 55vw")}
  <div class="thumbs">{thumbs}</div>
 </div>
 <div class="info">
  <p class="eyebrow">Affiche à imprimer · fichier numérique</p>
  <h1>{E(p['nom'])}</h1>
  <p class="ar" lang="ar" dir="rtl">{p['ar']}</p>
  <p class="sens">« {E(p['sens'])} »</p>
  <p class="price">{prix(p['prix'])} <span>· téléchargement immédiat</span></p>
  <p class="lead">{E(p['texte'])}</p>
  {save_line(p)}{buy_box(p['etsy'], "Acheter et télécharger", "Paiement sécurisé sur notre boutique Etsy, fichiers disponibles tout de suite.", p['nom'], prix(p['prix']))}
  <ul class="feat">{''.join(f'<li>{E(f)}</li>' for f in feats)}</ul>
  <details><summary>Comment imprimer ?</summary><p>Choisissez le coloris et le format, puis imprimez chez vous, en boutique de reprographie ou chez un imprimeur en ligne. Conseil : papier mat épais (200 g/m² ou plus) et impression « taille réelle ».</p></details>
  <details><summary>Vous préférez un cadre prêt à accrocher ?</summary><p>Plusieurs calligraphies existent aussi en <a href="/cadres/">cadre en bois prêt à accrocher</a>, livraison offerte.</p></details>
 </div>
</section>
{f'<section class="wrap more"><h2>Dans la même collection</h2><div class="grid">' + ''.join(card(f"/affiches-a-imprimer/{o['slug']}/", f"pdf-{o.get('img', o['slug'])}-1", o['nom'], o['nom'], o['sens'], prix(o['prix'])) for o in others) + '</div></section>' if others else ''}"""
    layout(path, p["title"], p["desc"], body,
           ld=product_ld(path, p["nom"], p["desc"], ims, p["prix"], sku="PDF-" + p["slug"].upper()),
           crumbs=[("Accueil", "/"), ("Affiches à imprimer", "/affiches-a-imprimer/"), (p["nom"], path)], og=f"/assets/img/{ims[0]}-1200.jpg")
    PAGES.append((path, "0.7"))

# ---------- Listes ----------
def itemlist(name, items):
    return {"@context": "https://schema.org", "@type": "ItemList", "name": name,
            "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": SITE + u} for i, u in enumerate(items)]}

grid = "".join(card(f"/cadres/{c['slug']}/", f"cadre-{c['slug']}-1", c["nom"], c["nom"], f"« {c['sens']} » · {c['coloris']}", f"dès {FRAME_SIZES[0][2]} $") for c in CADRES)
body = f"""
<section class="wrap intro"><p class="eyebrow">Collection</p><h1>Cadres en calligraphie arabe, prêts à accrocher</h1>
<p class="lead">Sept calligraphies arabes imprimées sur papier mat premium et montées dans un cadre en bois blanc, naturel ou noir. Trois formats, de A4 à A2, et la livraison offerte.</p></section>
<section class="wrap"><div class="grid">{grid}</div></section>
<section class="wrap band"><div><h2>Comment c'est fabriqué</h2><p>Chaque cadre est imprimé et monté à la commande dans l'atelier partenaire le plus proche de chez vous : moins de transport, une livraison plus rapide, et aucun stock qui dort.</p></div>
<ul class="feat">{''.join(f'<li>{E(f)}</li>' for f in FRAME_FEATURES)}</ul></section>"""
layout("/cadres/", "Cadres calligraphie arabe prêts à accrocher | Atelier Ihsān",
       "Cadres en calligraphie arabe prêts à accrocher : Bismillah, Alhamdulillah, Salam, Hubb, Sabr, Amal… Bois blanc, naturel ou noir, A4 à A2, livraison offerte.",
       body, ld=itemlist("Cadres prêts à accrocher", [f"/cadres/{c['slug']}/" for c in CADRES]), crumbs=[("Accueil", "/"), ("Cadres prêts à accrocher", "/cadres/")])
PAGES.append(("/cadres/", "0.9"))

def pgrid(cat):
    return "".join(card(f"/affiches-a-imprimer/{p['slug']}/", f"pdf-{p.get('img', p['slug'])}-1", p["nom"], p["nom"], p["sens"], prix(p["prix"])) for p in PDFS if p["cat"] == cat)
body = f"""
<section class="wrap intro"><p class="eyebrow">Fichiers numériques</p><h1>Affiches en calligraphie arabe à imprimer</h1>
<p class="lead">Des affiches à télécharger tout de suite et à imprimer chez vous, au format de votre choix. Chaque affiche existe en quatre coloris doux : sauge, rose sable, ivoire doré et émeraude.</p></section>
<section class="wrap" id="islam"><h2>Formules du quotidien</h2><div class="grid">{pgrid('islam')}</div></section>
<section class="wrap" id="mots-arabes"><h2>Mots arabes</h2><div class="grid">{pgrid('mots')}</div></section>
<section class="wrap" id="enfants"><h2>Enfants et Ramadan</h2><div class="grid">{pgrid('enfants')}</div></section>"""
layout("/affiches-a-imprimer/", "Affiches calligraphie arabe à imprimer (PDF) | Atelier Ihsān",
       "Affiches en calligraphie arabe à imprimer : Bismillah, Alhamdulillah, mots arabes, prénom personnalisé, calendrier du Ramadan. 4 coloris, PDF dès 6,90 $.",
       body, ld=itemlist("Affiches à imprimer", [f"/affiches-a-imprimer/{p['slug']}/" for p in PDFS]), crumbs=[("Accueil", "/"), ("Affiches à imprimer", "/affiches-a-imprimer/")])
PAGES.append(("/affiches-a-imprimer/", "0.9"))

# ---------- Accueil ----------
feat_c = "".join(card(f"/cadres/{c['slug']}/", f"cadre-{c['slug']}-1", c["nom"], c["nom"], c["coloris"], f"dès {FRAME_SIZES[0][2]} $") for c in CADRES[:3])
feat_p = "".join(card(f"/affiches-a-imprimer/{p['slug']}/", f"pdf-{p.get('img', p['slug'])}-1", p["nom"], p["nom"], p["sens"], prix(p["prix"])) for p in [PDFS[3], PDFS[8], PDFS[10]])
body = f"""
<section class="hero"><span class="hero-wm" lang="ar" dir="rtl" aria-hidden="true">إحسان</span><div class="wrap hero-in">
 <div class="hero-txt">
  <p class="eyebrow">Calligraphie arabe · couleurs douces</p>
  <h1>Des mots qui restent, écrits avec soin.</h1>
  <p class="lead">Cadres prêts à accrocher et affiches à imprimer en calligraphie arabe : Bismillah, Alhamdulillah, mots arabes, prénoms. Une déco islamique élégante, pensée pour durer.</p>
  <div class="ctas"><a class="btn" href="/cadres/">Voir les cadres</a><a class="btn btn-ghost" href="/affiches-a-imprimer/">Affiches à imprimer</a></div>
 </div>
 <div class="hero-img">{img("hero", "Trois cadres en calligraphie arabe : Alhamdulillah, Bismillah et Ma sha Allah", w=1600, h=1067, eager=True, sizes="(max-width: 900px) 100vw, 55vw")}</div>
</div></section>
<section class="wrap trust"><div><strong>Texte arabe relu</strong><span>Chaque calligraphie et chaque traduction sont vérifiées avant la mise en vente.</span></div>
<div><strong>Livraison offerte</strong><span>Sur tous les cadres, imprimés près de chez vous.</span></div>
<div><strong>Téléchargement immédiat</strong><span>Les affiches à imprimer arrivent tout de suite, en 4 coloris.</span></div></section>
<section class="wrap"><div class="sec-h"><h2>Cadres prêts à accrocher</h2><a href="/cadres/">Tous les cadres →</a></div><div class="grid">{feat_c}</div></section>
<section class="wrap"><div class="sec-h"><h2>À imprimer chez vous</h2><a href="/affiches-a-imprimer/">Toutes les affiches →</a></div><div class="grid">{feat_p}</div></section>
<section class="wrap gifts"><div class="sec-h"><h2>Un cadeau qui a du sens</h2></div><div class="gift-grid">
<a href="/cadres/ma-sha-allah/"><span class="g-ar" lang="ar" dir="rtl">ما شاء الله</span><b>Une naissance</b><span>Ma sha Allah, prénom en arabe</span></a>
<a href="/cadres/hubb/"><span class="g-ar" lang="ar" dir="rtl">حب</span><b>Un mariage</b><span>Hubb, l'amour en arabe</span></a>
<a href="/cadres/salam/"><span class="g-ar" lang="ar" dir="rtl">سلام</span><b>Une crémaillère</b><span>Salam, la paix sur la maison</span></a>
<a href="/cadres/bismillah/"><span class="g-ar" lang="ar" dir="rtl">بسم الله</span><b>L'Aïd et le Ramadan</b><span>Bismillah, émeraude et or</span></a>
</div></section>
<section class="wrap band"><div><h2>Pourquoi « Ihsān » ?</h2><p>En arabe, <span lang="ar" dir="rtl">إحسان</span> (ihsān) désigne le fait de bien faire, avec excellence et sincérité. C'est la promesse de l'atelier : des calligraphies justes, des couleurs douces et des finitions soignées, pour des mots que l'on garde longtemps sous les yeux.</p><p><a href="/a-propos/">Découvrir l'atelier →</a></p></div>
<div><h2>Une question ?</h2><p>Cadre ou fichier à imprimer, délais, prénom sur mesure : les réponses sont dans notre <a href="/faq/">FAQ</a>. Sinon, <a href="/contact/">écrivez-nous</a>.</p></div></section>"""
layout("/", "Atelier Ihsān | Cadres et affiches en calligraphie arabe",
       "Cadres prêts à accrocher et affiches à imprimer en calligraphie arabe : Bismillah, Alhamdulillah, mots arabes, prénoms. Déco islamique douce, livraison offerte.",
       body, ld=[{"@context": "https://schema.org", **ORG},
                 {"@context": "https://schema.org", "@type": "WebSite", "name": "Atelier Ihsān", "url": SITE + "/", "inLanguage": "fr", "publisher": {"@id": SITE + "/#org"}}])
PAGES.append(("/", "1.0"))

# ---------- Pages simples ----------
def simple(path, title, desc, h1, html_body, prio="0.5", ld=None):
    layout(path, title, desc, f'<article class="wrap prose"><h1>{E(h1)}</h1>{html_body}</article>', ld=ld, crumbs=[("Accueil", "/"), (h1, path)])
    PAGES.append((path, prio))

faq_html = "".join(f"<details open><summary>{E(q)}</summary><p>{E(a)}</p></details>" for q, a in FAQ)
simple("/faq/", "Questions fréquentes | Atelier Ihsān", "Cadre inclus ou non, délais de livraison, impression des PDF, texte arabe vérifié, prénom sur mesure : toutes les réponses d'Atelier Ihsān.",
       "Questions fréquentes", faq_html, "0.6",
       ld={"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]})

simple("/a-propos/", "L'atelier : calligraphie arabe aux couleurs douces | Atelier Ihsān",
       "Atelier Ihsān crée des cadres et des affiches en calligraphie arabe aux couleurs douces, avec un texte relu avec soin. Notre démarche.",
       "L'atelier", """
<p class="lead">Atelier Ihsān est né d'une envie simple : avoir chez soi de beaux mots en arabe, dans une déco douce et moderne, sans se demander si le texte est juste.</p>
<h2>Ce qui nous guide</h2>
<ul><li><strong>Un texte juste.</strong> Chaque calligraphie et chaque traduction sont relues avant d'être mises en vente.</li>
<li><strong>Des couleurs douces.</strong> Sauge, rose sable, ivoire doré et émeraude : des teintes qui s'accordent à la plupart des intérieurs.</li>
<li><strong>Du sens.</strong> Des formules du quotidien et des mots qui comptent : paix, amour, patience, espoir.</li>
<li><strong>Moins de gaspillage.</strong> Les cadres sont fabriqués à la commande, au plus près de chez vous.</li></ul>
<h2>Pourquoi ce nom ?</h2>
<p>En arabe, <span lang="ar" dir="rtl">إحسان</span> (ihsān) désigne le fait de bien faire les choses, avec excellence. C'est ce que nous essayons de faire, affiche après affiche.</p>
<p><a class="btn" href="/cadres/">Voir les cadres</a></p>""")

simple("/livraison-et-retours/", "Livraison et retours | Atelier Ihsān",
       "Livraison offerte sur les cadres, fabriqués à la commande près de chez vous ; affiches à imprimer en téléchargement immédiat. Retours et échanges.",
       "Livraison et retours", """
<h2>Cadres prêts à accrocher</h2>
<p>Chaque cadre est imprimé et monté à la commande dans l'atelier partenaire le plus proche de chez vous, en Europe, en Amérique du Nord et ailleurs, puis expédié. <strong>La livraison est offerte.</strong> Le délai estimé pour votre pays s'affiche au moment de la commande.</p>
<p>Si votre cadre arrive abîmé ou avec un défaut d'impression, envoyez-nous une photo dès réception : il est réimprimé et renvoyé, ou remboursé.</p>
<h2>Affiches à imprimer</h2>
<p>Les fichiers PDF sont disponibles immédiatement après l'achat. Comme ils sont téléchargés tout de suite, ils ne sont ni repris ni échangés. Un souci avec un fichier ? Écrivez-nous, nous trouvons une solution.</p>
<h2>Où passe la commande ?</h2>
<p>Pour l'instant, les commandes et les paiements se font sur <a href="https://www.etsy.com/shop/AtelierIhsan" rel="noopener">notre boutique Etsy</a>, qui applique aussi ses propres conditions de protection des acheteurs.</p>""")

simple("/contact/", "Nous écrire | Atelier Ihsān", "Une question sur un cadre, une affiche, un prénom sur mesure ou une commande ? Écrivez à Atelier Ihsān.",
       "Nous écrire", """
<p class="lead">Une question, un mot ou un prénom sur mesure, un souci avec une commande : écrivez-nous, nous répondons sous 24 h ouvrées en général.</p>
<p><a class="btn" href="https://www.etsy.com/shop/AtelierIhsan#contact-section" rel="noopener">Envoyer un message</a></p>
<p class="muted">Le message passe par la messagerie sécurisée de notre boutique Etsy.</p>
<p>Avant d'écrire, jetez un œil aux <a href="/faq/">questions fréquentes</a> : la réponse s'y trouve peut-être déjà.</p>""", "0.4")

simple("/mentions-legales/", "Mentions légales | Atelier Ihsān", "Mentions légales du site atelierihsan.com : éditeur, hébergeur, propriété intellectuelle.",
       "Mentions légales", """
<h2>Éditeur</h2>
<p>Le site atelierihsan.com est édité par <strong>BMA Digital Studio LLC</strong>, société à responsabilité limitée de l'État du Wyoming (États-Unis), numéro d'enregistrement 2026-002109134, dont le siège est situé 30 N Gould St Ste R, Sheridan, WY 82801, États-Unis. Atelier Ihsān est une marque commerciale de BMA Digital Studio LLC.</p>
<p>Directeur de la publication : le représentant légal de BMA Digital Studio LLC. Contact : via la <a href="/contact/">page de contact</a>.</p>
<h2>Hébergeur</h2>
<p>Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis.</p>
<h2>Propriété intellectuelle</h2>
<p>Les créations, visuels et textes de ce site sont la propriété de BMA Digital Studio LLC. Toute reproduction ou revente sans autorisation est interdite.</p>""", "0.2")

simple("/conditions-de-vente/", "Conditions de vente | Atelier Ihsān", "Conditions de vente d'Atelier Ihsān : commandes, prix, fichiers numériques, cadres fabriqués à la commande, retours.",
       "Conditions de vente", """
<p>Les produits présentés sur ce site sont vendus par BMA Digital Studio LLC sous la marque Atelier Ihsān.</p>
<h2>Commande et paiement</h2>
<p>Les commandes sont actuellement passées et payées sur notre boutique Etsy (etsy.com/shop/AtelierIhsan). Le contrat de vente et le paiement suivent alors les conditions d'Etsy en plus des présentes. Les prix sont indiqués en dollars américains ; Etsy les affiche dans votre devise.</p>
<h2>Fichiers numériques</h2>
<p>Les affiches à imprimer sont des fichiers PDF livrés immédiatement après le paiement, pour un usage personnel. En demandant leur téléchargement immédiat, vous reconnaissez que le droit de rétractation ne s'applique plus une fois le téléchargement commencé. La revente et le partage des fichiers sont interdits.</p>
<h2>Cadres</h2>
<p>Les cadres sont fabriqués à la commande. Un cadre abîmé ou défectueux à la réception est réimprimé ou remboursé, sur simple envoi d'une photo. Votre droit de rétractation légal, s'il s'applique dans votre pays, reste entier.</p>""", "0.2")

simple("/confidentialite/", "Confidentialité | Atelier Ihsān", "Données personnelles et cookies sur atelierihsan.com : aucun cookie publicitaire, mesure d'audience anonyme.",
       "Confidentialité", """
<p>Ce site ne dépose aucun cookie publicitaire et ne vous demande aucune donnée personnelle.</p>
<p>Nous utilisons la mesure d'audience de Cloudflare (Cloudflare Web Analytics), qui fonctionne sans cookie et sans suivi individuel : elle nous indique seulement le nombre de visites et les pages consultées.</p>
<p>Lorsque vous commandez ou nous écrivez via Etsy, vos données sont traitées par Etsy selon sa propre politique de confidentialité, et nous ne recevons que ce qui est nécessaire à votre commande.</p>""", "0.2")

# 404
layout("/404.html".replace(".html", "/"), "Page introuvable | Atelier Ihsān", "Cette page n'existe pas.",
       '<section class="wrap prose"><h1>Page introuvable</h1><p>Cette page n\'existe pas ou a été déplacée.</p><p><a class="btn" href="/">Retour à l\'accueil</a></p></section>')
os.replace(D + "/404/index.html", D + "/404.html"); os.rmdir(D + "/404")

# ---------- Fichiers techniques ----------
open(D + "/sitemap.xml", "w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    "".join(f"<url><loc>{SITE}{p}</loc><lastmod>{TODAY}</lastmod><priority>{pr}</priority></url>\n" for p, pr in PAGES) + "</urlset>\n")
open(D + "/robots.txt", "w").write(f"User-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n")
llms = ["# Atelier Ihsān", "", "> Cadres prêts à accrocher et affiches à imprimer en calligraphie arabe, aux couleurs douces (sauge, rose sable, ivoire doré, émeraude). Texte arabe relu avec soin. Marque de BMA Digital Studio LLC.", "",
        "## Cadres prêts à accrocher (A4 54 $, A3 69 $, A2 109 $, livraison offerte)"] + \
       [f"- [{c['nom']}]({SITE}/cadres/{c['slug']}/): {c['ar']} « {c['sens']} », {c['coloris']}" for c in CADRES] + ["", "## Affiches à imprimer (PDF, 4 coloris)"] + \
       [f"- [{p['nom']}]({SITE}/affiches-a-imprimer/{p['slug']}/): {prix(p['prix'])}, {p['sens']}" for p in PDFS] + ["", "## Aide", f"- [FAQ]({SITE}/faq/)", f"- [Livraison et retours]({SITE}/livraison-et-retours/)", ""]
open(D + "/llms.txt", "w").write("\n".join(llms))
open(D + "/_headers", "w").write("""/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  X-Frame-Options: DENY
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; font-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
/assets/*
  Cache-Control: public, max-age=31536000, immutable
""")
open(D + "/_redirects", "w").write("/index.html / 301\n")
print(len(PAGES), "pages")
