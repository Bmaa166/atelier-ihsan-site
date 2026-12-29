/* Atelier guidé : aperçu en direct d'une création (calligraphie, décor, harmonie).
   Tout est dessiné en SVG avec des attributs (aucun style en ligne : compatible avec la CSP du site). */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const E = (n, a = {}, kids = []) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); kids.forEach(c => e.appendChild(c)); return e; };
  const W = 1000, H = 1414, METAL = { gold: 1, silver: 1 };

  const PAL = {
    ivoire: { nom: 'Ivoire & encre', bg: '#F4EEE2', pan: '#F8F3EA', orn: '#EFE7D8', ink: '#17140F', acc: '#B08A43', cap: '#3d372e', sub: '#857b6d', dark: 0, conseil: "Le plus intemporel : il s'accorde à tous les murs et à tous les cadres." },
    nuit: { nom: 'Vert nuit & or', bg: '#0C2620', pan: '#0F2E27', orn: '#12352D', ink: 'gold', acc: '#C9A86A', cap: '#E9D9B4', sub: '#C9A86A', dark: 1, conseil: 'Le plus précieux : superbe sur un mur clair, avec un cadre noir ou bois.' },
    sable: { nom: 'Sable & terracotta', bg: '#E9D9C3', pan: '#EFE2CF', orn: '#E3D1B8', ink: '#6B2D1F', acc: '#A8643C', cap: '#5a3324', sub: '#8e6a55', dark: 0, conseil: 'Chaleureux et doux : idéal dans un salon aux tons naturels.' },
    majorelle: { nom: 'Bleu Majorelle & or', bg: '#152C63', pan: '#19346F', orn: '#1C3A7A', ink: 'gold', acc: '#D8B56A', cap: '#EADBB5', sub: '#D8B56A', dark: 1, conseil: 'Le plus audacieux : une pièce forte, à poser sur un mur blanc.' },
    noir: { nom: 'Noir & or', bg: '#121110', pan: '#181614', orn: '#1E1B18', ink: 'gold', acc: '#C9A86A', cap: '#E6D6B0', sub: '#C9A86A', dark: 1, conseil: 'Très graphique : parfait avec un cadre noir dans un intérieur moderne.' },
    rose: { nom: 'Rose poudré & bordeaux', bg: '#EBD3CC', pan: '#F1DDD6', orn: '#E5C8C0', ink: '#5B1F2A', acc: '#A8744A', cap: '#5B1F2A', sub: '#93656a', dark: 0, conseil: "Tendre et lumineux : pensé pour une chambre ou un cadeau de naissance." },
    bordeaux: { nom: 'Bordeaux & or', bg: '#3F111B', pan: '#4A1622', orn: '#541A28', ink: 'gold', acc: '#CDAA68', cap: '#EBD9B2', sub: '#CDAA68', dark: 1, conseil: 'Profond et chaleureux : une pièce de caractère pour un salon ou une entrée.' },
    minuit: { nom: 'Bleu minuit & argent', bg: '#0E1830', pan: '#131F3B', orn: '#182746', ink: 'silver', acc: '#B9C0CC', cap: '#E3E7EE', sub: '#AEB6C4', dark: 1, conseil: "Froid et élégant : l'argent répond aux intérieurs gris, blancs ou bleus." },
    terracotta: { nom: 'Terracotta & crème', bg: '#A64B32', pan: '#B0553B', orn: '#9A432C', ink: '#FBF1E2', acc: '#F0D9B5', cap: '#FBF1E2', sub: '#F3DFC2', dark: 1, conseil: 'Solaire : la couleur des murs de Marrakech, superbe avec un cadre bois.' },
    sauge: { nom: 'Sauge & ivoire', bg: '#C8D1BE', pan: '#D4DBCA', orn: '#BDC8B1', ink: '#2C3D31', acc: '#8A7A4A', cap: '#2C3D31', sub: '#66735F', dark: 0, conseil: 'Apaisant et naturel : il se marie avec le lin, le bois clair et les plantes.' },
    ciel: { nom: 'Bleu ciel & marine', bg: '#D2DFE9', pan: '#DDE7EF', orn: '#C5D5E1', ink: '#1E3859', acc: '#9C8552', cap: '#1E3859', sub: '#5F748A', dark: 0, conseil: "Frais et doux : très demandé pour une chambre d'enfant ou une naissance." },
    lilas: { nom: 'Lilas & prune', bg: '#DBD2E5', pan: '#E5DEED', orn: '#D0C5DC', ink: '#45264D', acc: '#8E6F9C', cap: '#45264D', sub: '#786581', dark: 0, conseil: 'Délicat et original : une touche de couleur sans jamais être criard.' }
  };
  const CAL = {
    naskh: { nom: 'Naskh classique', font: 'AmiriFull', conseil: 'Souple et élégant : le style le plus lisible, celui des beaux livres.' },
    koufi: { nom: 'Koufique moderne', font: 'KufiFull', conseil: 'Géométrique et architectural : le plus contemporain.' },
    ruqaa: { nom: 'Ruqaa manuscrit', font: 'RuqaaFull', conseil: "Vif et spontané, comme tracé à la plume d'un seul geste." },
    nastaliq: { nom: 'Nastaliq suspendu', font: 'NastaliqFull', conseil: 'Les lettres descendent en cascade : le style le plus poétique.' },
    rakkas: { nom: 'Plume large', font: 'RakkasFull', conseil: "Pleins et déliés très marqués : beaucoup de présence, même de loin." },
    marhey: { nom: 'Rond et doux', font: 'MarheyFull', conseil: "Des formes rondes et lisibles : parfait pour une chambre d'enfant." }
  };
  const FOND = {
    enluminure: { nom: 'Enluminure', conseil: 'Une bordure de manuscrit précieux, sculptée en relief.' },
    arche: { nom: 'Arche ornée', conseil: "Une niche taillée dans la pierre : le mot est mis à l'honneur." },
    zellige: { nom: 'Zellige effet relief', conseil: 'Un mur de mosaïque ton sur ton autour du mot.' },
    medaillon: { nom: 'Médaillon', conseil: "Une rosace gravée derrière le mot, comme un sceau d'orfèvre." },
    moucharabieh: { nom: 'Moucharabieh', conseil: 'Un claustra de bois tourné qui encadre le mot.' },
    marbre: { nom: 'Papier marbré', conseil: "Des veines de marbre uniques sous un filet d'or." }
  };
  const EN = document.documentElement.lang === 'en';
  if (EN) {
    const tr = (d, m) => Object.keys(m).forEach(k => { d[k].nom = m[k][0]; d[k].conseil = m[k][1]; });
    tr(PAL, { ivoire: ['Ivory & ink', 'The most timeless: it suits every wall and every frame.'], nuit: ['Night green & gold', 'The most precious: stunning on a light wall, with a black or wood frame.'], sable: ['Sand & terracotta', 'Warm and soft: ideal in a living room with natural tones.'], majorelle: ['Majorelle blue & gold', 'The boldest: a statement piece for a white wall.'], noir: ['Black & gold', 'Very graphic: perfect with a black frame in a modern home.'], rose: ['Powder pink & burgundy', 'Tender and bright: made for a bedroom or a new-baby gift.'], bordeaux: ['Burgundy & gold', 'Deep and warm: a piece with character for a living room or hallway.'], minuit: ['Midnight blue & silver', 'Cool and elegant: silver suits grey, white or blue interiors.'], terracotta: ['Terracotta & cream', 'Sun-warmed: the colour of Marrakech walls, lovely with a wood frame.'], sauge: ['Sage & ivory', 'Calm and natural: it pairs with linen, light wood and plants.'], ciel: ['Sky blue & navy', "Fresh and gentle: a favourite for a child's room or a new baby."], lilas: ['Lilac & plum', 'Delicate and original: a touch of colour that is never loud.'] });
    tr(CAL, { naskh: ['Classic Naskh', 'Flowing and elegant: the most legible style, the script of fine books.'], koufi: ['Modern Kufic', 'Geometric and architectural: the most contemporary.'], ruqaa: ['Handwritten Ruqaa', 'Lively and spontaneous, as if drawn with a pen in one stroke.'], nastaliq: ['Hanging Nastaliq', 'The letters cascade downwards: the most poetic style.'], rakkas: ['Broad pen', 'Strong thick and thin strokes: real presence, even from a distance.'], marhey: ['Soft and round', "Round, legible shapes: perfect for a child's bedroom."] });
    tr(FOND, { enluminure: ['Illumination', 'A precious manuscript border, with a printed relief effect.'], arche: ['Ornate arch', 'A niche cut into stone: the word takes pride of place.'], zellige: ['Zellige relief', 'A tone-on-tone mosaic wall around the word.'], medaillon: ['Medallion', "An engraved rosette behind the word, like a goldsmith's seal."], moucharabieh: ['Mashrabiya', 'A turned-wood lattice framing the word.'], marbre: ['Marbled paper', 'Unique marble veins beneath a gold rule.'] });
  }
  const CODE = { fond: { enluminure: 'a', arche: 'b', zellige: 'c', medaillon: 'd', moucharabieh: 'e', marbre: 'f' }, pal: { ivoire: 'a', nuit: 'b', sable: 'c', majorelle: 'd', noir: 'e', rose: 'f', bordeaux: 'g', minuit: 'h', terracotta: 'i', sauge: 'j', ciel: 'k', lilas: 'l' }, cal: { naskh: 'a', koufi: 'b', ruqaa: 'c', nastaliq: 'd', rakkas: 'e', marhey: 'f' } };

  const pts = a => 'M' + a.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z';
  const star = (cx, cy, R, n = 8, k = 0.765, rot = 0) => { const a = []; for (let i = 0; i < n * 2; i++) { const r = i % 2 ? R * k : R, t = rot + i * Math.PI / n; a.push([cx + r * Math.sin(t), cy - r * Math.cos(t)]); } return pts(a); };
  const rr = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
  const arch = (l, r, top, bot) => { const m = (l + r) / 2, s = top + (r - l) * 0.62; return `M${l} ${bot}V${s}Q${l} ${top + (r - l) * 0.2} ${m} ${top}Q${r} ${top + (r - l) * 0.2} ${r} ${s}V${bot}Z`; };

  function defs(id, p) {
    const L = p.dark ? 0.2 : 0.85, D = p.dark ? 0.6 : 0.26;
    const relief = (name, o, b) => E('filter', { id: id + name, x: '-10%', y: '-10%', width: '120%', height: '120%' }, [
      E('feOffset', { in: 'SourceAlpha', dx: -o, dy: -o, result: 'a' }), E('feGaussianBlur', { in: 'a', stdDeviation: b, result: 'a2' }),
      E('feFlood', { 'flood-color': '#fff', 'flood-opacity': L, result: 'w' }), E('feComposite', { in: 'w', in2: 'a2', operator: 'in', result: 'hi' }),
      E('feOffset', { in: 'SourceAlpha', dx: o * 1.3, dy: o * 1.6, result: 'c' }), E('feGaussianBlur', { in: 'c', stdDeviation: b * 1.4, result: 'c2' }),
      E('feFlood', { 'flood-color': '#000', 'flood-opacity': D, result: 'k' }), E('feComposite', { in: 'k', in2: 'c2', operator: 'in', result: 'lo' }),
      E('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: 3, result: 'bl' }),
      E('feSpecularLighting', { in: 'bl', surfaceScale: 5, specularConstant: p.dark ? 0.1 : 0.32, specularExponent: 22, 'lighting-color': '#fff', result: 'sp' }, [E('feDistantLight', { azimuth: 225, elevation: 48 })]),
      E('feComposite', { in: 'sp', in2: 'SourceAlpha', operator: 'in', result: 'sp2' }),
      E('feMerge', {}, [E('feMergeNode', { in: 'lo' }), E('feMergeNode', { in: 'hi' }), E('feMergeNode', { in: 'SourceGraphic' }), E('feMergeNode', { in: 'sp2' })])
    ]);
    const tile = (name, s, kids) => E('pattern', { id: id + name, width: s, height: s, patternUnits: 'userSpaceOnUse' }, kids);
    return E('defs', {}, [
      E('linearGradient', { id: id + 'gold', x1: 0, y1: 0, x2: 1, y2: 1 }, [['0', '#8a6a2c'], ['.28', '#ecd9a4'], ['.46', '#b08a43'], ['.62', '#f6e7b8'], ['.82', '#9a7733'], ['1', '#e3c987']].map(s => E('stop', { offset: s[0], 'stop-color': s[1] }))),
      E('linearGradient', { id: id + 'silver', x1: 0, y1: 0, x2: 1, y2: 1 }, [['0', '#7d838c'], ['.28', '#f2f4f7'], ['.46', '#a9afb8'], ['.62', '#ffffff'], ['.82', '#8b919a'], ['1', '#d9dde3']].map(s => E('stop', { offset: s[0], 'stop-color': s[1] }))),
      E('radialGradient', { id: id + 'vig', cx: 0.5, cy: 0.44, r: 0.78 }, [E('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': p.dark ? 0.06 : 0.12 }), E('stop', { offset: 0.55, 'stop-color': '#fff', 'stop-opacity': 0 }), E('stop', { offset: 1, 'stop-color': '#000', 'stop-opacity': p.dark ? 0.26 : 0.075 })]),
      relief('r', 3, 1.6), relief('R', 6, 3),
      E('filter', { id: id + 'grain' }, [E('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.9, numOctaves: 2, seed: 3 }), E('feColorMatrix', { values: p.dark ? '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .07 0' : '0 0 0 0 .45 0 0 0 0 .4 0 0 0 0 .34 0 0 0 .1 0' })]),
      E('filter', { id: id + 'marb', x: 0, y: 0, width: '100%', height: '100%' }, [
        E('feTurbulence', { type: 'turbulence', baseFrequency: '0.0022 0.0075', numOctaves: 4, seed: 7, result: 't' }),
        E('feColorMatrix', { in: 't', values: '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 9 0 0 0 -3.1', result: 'm' }),
        E('feComposite', { in: 'SourceGraphic', in2: 'm', operator: 'in' })]),
      E('filter', { id: id + 'vein', x: 0, y: 0, width: '100%', height: '100%' }, [
        E('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.0035 0.011', numOctaves: 5, seed: 23, result: 't' }),
        E('feColorMatrix', { in: 't', values: '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1 0 0 0 0', result: 'a' }),
        E('feComponentTransfer', { in: 'a', result: 'b' }, [E('feFuncA', { type: 'table', tableValues: '0 0 0 0 0 0 0 0 .9 0 0 0 0 0 0 0 0' })]),
        E('feComposite', { in: 'SourceGraphic', in2: 'b', operator: 'in' })]),
      tile('zel', 120, [E('path', { d: star(60, 60, 44), fill: p.orn }), E('path', { d: star(0, 0, 22, 4, 0.42), fill: p.orn }), E('path', { d: star(120, 0, 22, 4, 0.42), fill: p.orn }), E('path', { d: star(0, 120, 22, 4, 0.42), fill: p.orn }), E('path', { d: star(120, 120, 22, 4, 0.42), fill: p.orn })]),
      tile('mou', 88, [E('circle', { cx: 44, cy: 44, r: 40, fill: 'none', stroke: p.orn, 'stroke-width': 9 }), E('circle', { cx: 0, cy: 0, r: 40, fill: 'none', stroke: p.orn, 'stroke-width': 9 }), E('circle', { cx: 88, cy: 0, r: 40, fill: 'none', stroke: p.orn, 'stroke-width': 9 }), E('circle', { cx: 0, cy: 88, r: 40, fill: 'none', stroke: p.orn, 'stroke-width': 9 }), E('circle', { cx: 88, cy: 88, r: 40, fill: 'none', stroke: p.orn, 'stroke-width': 9 }), E('path', { d: star(44, 44, 13), fill: p.acc, opacity: 0.55 })])
    ]);
  }

  function decor(id, f, p) {
    const g = E('g'), u = n => `url(#${id}${n})`, line = (d, w = 2, o = 1) => E('path', { d, fill: 'none', stroke: p.acc, 'stroke-width': w, opacity: o });
    const add = (...k) => k.forEach(x => g.appendChild(x));
    let zone = { cx: 500, cy: 590, w: 600, h: 400 }, cap = 1130, men = 1322;
    if (f === 'enluminure') {
      add(E('path', { d: rr(74, 74, 852, 1266) + rr(176, 176, 648, 1062), 'fill-rule': 'evenodd', fill: u('zel'), filter: u('r') }),
        line(rr(60, 60, 880, 1294), 2.5), line(rr(176, 176, 648, 1062), 2.5), line(rr(190, 190, 620, 1034), 1, 0.7));
      [[125, 125], [875, 125], [125, 1289], [875, 1289]].forEach(c => add(E('path', { d: star(c[0], c[1], 54), fill: p.bg, filter: u('R') }), E('path', { d: star(c[0], c[1], 40), fill: p.acc, opacity: 0.9, filter: u('r') }), E('path', { d: star(c[0], c[1], 17), fill: p.bg })));
      add(E('path', { d: star(500, 1010, 15, 4, 0.45), fill: p.acc })); zone.cy = 570;
    } else if (f === 'arche') {
      add(E('path', { d: rr(60, 60, 880, 1294) + arch(170, 830, 170, 1354), 'fill-rule': 'evenodd', fill: u('zel'), filter: u('r') }));
      [[150, 150, p.orn], [186, 196, p.pan], [222, 244, p.pan]].forEach((a, i) => add(E('path', { d: arch(a[0], 1000 - a[0], a[1], 1354), fill: a[2], filter: u(i ? 'r' : 'R') })));
      add(line(arch(240, 760, 268, 1340), 1.6, 0.8), line(rr(60, 60, 880, 1294), 2.5), E('path', { d: star(500, 330, 20), fill: p.acc, filter: u('r') }));
      zone = { cx: 500, cy: 650, w: 440, h: 330 }; cap = 1090;
    } else if (f === 'zellige') {
      add(E('rect', { x: 60, y: 60, width: 880, height: 1294, fill: u('zel'), filter: u('r') }),
        E('path', { d: rr(200, 250, 600, 1010), fill: p.pan, filter: u('R') }), line(rr(218, 268, 564, 974), 1.6, 0.85), line(rr(60, 60, 880, 1294), 2.5));
      zone = { cx: 500, cy: 620, w: 480, h: 360 }; cap = 1080;
    } else if (f === 'medaillon') {
      const c = [500, 570];
      [[410, 32, 0.5], [350, 24, 0.62], [292, 16, 0.7]].forEach((r, i) => add(E('path', { d: star(c[0], c[1], r[0], r[1], 0.93, i * 0.1), fill: i % 2 ? p.pan : p.orn, filter: u(i ? 'r' : 'R') })));
      add(E('circle', { cx: c[0], cy: c[1], r: 262, fill: p.pan, filter: u('r') }), E('circle', { cx: c[0], cy: c[1], r: 250, fill: 'none', stroke: p.acc, 'stroke-width': 1.6 }), E('circle', { cx: c[0], cy: c[1], r: 424, fill: 'none', stroke: p.acc, 'stroke-width': 1, opacity: 0.6 }), line(rr(60, 60, 880, 1294), 2.5), line(rr(74, 74, 852, 1266), 1, 0.6));
      zone = { cx: 500, cy: 575, w: 400, h: 280 }; cap = 1120;
    } else if (f === 'moucharabieh') {
      add(E('path', { d: rr(60, 60, 880, 1294) + rr(214, 214, 572, 986), 'fill-rule': 'evenodd', fill: u('mou'), filter: u('R') }),
        E('path', { d: rr(214, 214, 572, 986), fill: p.pan, filter: u('r') }), line(rr(232, 232, 536, 950), 1.6, 0.85), line(rr(60, 60, 880, 1294), 3));
      zone = { cx: 500, cy: 590, w: 450, h: 350 }; cap = 1010;
    } else {
      add(E('rect', { x: 60, y: 60, width: 880, height: 1294, fill: p.acc, opacity: p.dark ? 0.26 : 0.2, filter: u('marb') }),
        E('rect', { x: 60, y: 60, width: 880, height: 1294, fill: METAL[p.ink] ? '#fff' : p.ink, opacity: 0.05, filter: u('marb'), transform: 'translate(1000 0) scale(-1 1)' }),
        E('rect', { x: 60, y: 60, width: 880, height: 1294, fill: METAL[p.ink] ? u(p.ink) : p.acc, opacity: 0.8, filter: u('vein') }),
        E('path', { d: rr(60, 60, 880, 1294) + rr(92, 92, 816, 1230), 'fill-rule': 'evenodd', fill: p.acc, filter: u('R') }),
        E('path', { d: rr(250, 1060, 500, 200), fill: p.pan, filter: u('r') }), line(rr(262, 1072, 476, 176), 1.2, 0.8));
      zone = { cx: 500, cy: 560, w: 600, h: 400 }; cap = 1122; men = 1296;
    }
    return { g, zone, cap, men };
  }

  function draw(svg, o, id) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const p = PAL[o.pal], c = CAL[o.cal];
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.appendChild(defs(id, p));
    svg.appendChild(E('rect', { width: W, height: H, fill: p.bg }));
    const d = decor(id, o.fond, p); svg.appendChild(d.g);
    svg.appendChild(E('rect', { width: W, height: H, fill: `url(#${id}vig)`, 'pointer-events': 'none' }));
    const ink = METAL[p.ink] ? `url(#${id}${p.ink})` : p.ink, ar = o.ec !== 'la' && o.ar && o.ar.trim();
    const t = E('text', { x: 500, y: 700, 'text-anchor': 'middle', 'font-size': 300, fill: ink, 'font-family': ar ? c.font : 'Cormorant', direction: ar ? 'rtl' : 'ltr' });
    if (!ar) { t.setAttribute('font-style', 'italic'); t.setAttribute('font-weight', 500); }
    if (ar && o.cal === 'koufi') t.setAttribute('font-weight', 600);
    if (ar && o.cal === 'marhey') t.setAttribute('font-weight', 500);
    t.textContent = ar || o.lat || '…';
    const tg = E('g', METAL[p.ink] ? { filter: `url(#${id}r)` } : {}, [t]); svg.appendChild(tg);
    if (!o.mini) {
      const name = (o.lat || '').toUpperCase(), sens = o.sensOn === false ? '' : (o.sens || ''), ded = (o.ded || '').trim(), both = sens && ded, cap = d.cap - (both ? 22 : 0);
      let y = cap + (both ? 50 : 52);
      if (ar && name && o.ec !== 'ar') svg.appendChild(E('text', { x: 500, y: cap, 'text-anchor': 'middle', 'font-family': 'Cormorant', 'font-size': 36, 'font-weight': 500, 'letter-spacing': 16, fill: p.cap })).textContent = name;
      if (sens) { svg.appendChild(E('text', { x: 500, y, 'text-anchor': 'middle', 'font-family': 'Cormorant', 'font-style': 'italic', 'font-size': 29, fill: p.sub })).textContent = '« ' + sens + ' »'; y += 44; }
      if (ded) svg.appendChild(E('text', { x: 500, y, 'text-anchor': 'middle', 'font-family': 'Cormorant', 'font-weight': 500, 'font-size': ded.length > 34 ? (24 * 34 / ded.length).toFixed(1) : 24, 'letter-spacing': 2, fill: p.cap, opacity: 0.92 })).textContent = ded;
      svg.appendChild(E('text', { x: 500, y: d.men, 'text-anchor': 'middle', 'font-family': 'Cormorant', 'font-size': 14, 'letter-spacing': 6, fill: p.sub, opacity: 0.85 })).textContent = o.num ? (EN ? `ARTWORK NO. ${o.num} · ATELIER IHSĀN` : `ŒUVRE N° ${o.num} · ATELIER IHSĀN`) : EN ? 'NUMBERED ARTWORK · ATELIER IHSĀN' : 'ŒUVRE NUMÉROTÉE · ATELIER IHSĀN';
    }
    svg.appendChild(E('rect', { width: W, height: H, filter: `url(#${id}grain)`, 'pointer-events': 'none' }));
    const fit = () => { try { const b = t.getBBox(); if (!b.width) return; const z = d.zone, s = Math.min(z.w * (ar ? 1 : 0.82) / b.width, z.h / b.height, 1.4); t.setAttribute('transform', `translate(${(z.cx - (b.x + b.width / 2) * s).toFixed(1)} ${(z.cy - (b.y + b.height / 2) * s).toFixed(1)}) scale(${s.toFixed(3)})`); } catch (e) { } };
    fit(); return fit;
  }
  window.IhsanAtelier = { draw, PAL, CAL, FOND, CODE };

  /* ---------- Interface ---------- */
  const root = document.querySelector('[data-atelier]'); if (!root) return;
  const $ = (s, r = root) => r.querySelector(s), $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const MOTS = { hubb: ['حب', 'Hubb', "l'amour", 'love'], salam: ['سلام', 'Salam', 'la paix', 'peace'], sabr: ['صبر', 'Sabr', 'la patience', 'patience'], amal: ['أمل', 'Amal', "l'espoir", 'hope'], nour: ['نور', 'Nour', 'la lumière', 'light'], baraka: ['بركة', 'Baraka', 'la bénédiction', 'blessing'], shukr: ['شكر', 'Shukr', 'la gratitude', 'gratitude'] };
  const GB = document.documentElement.dataset.cur === 'GBP';
  const PRIX = GB ? { PDF: 10.9, A4: 49, A3: 65, A2: 95 } : EN ? { PDF: 12.9, A4: 64, A3: 79, A2: 119 } : { PDF: 12.9, A4: 59, A3: 79, A2: 115 }, FIN = EN ? { blanc: 'white', bois: 'natural wood', noir: 'black' } : { blanc: 'blanc', bois: 'bois naturel', noir: 'noir' };
  const T = EN ? { reco: "Atelier's choice", noteOk: 'Arabic script proofread before printing. What you see here is what we print.', noteProp: 'Arabic suggested from the pronunciation: please check it. You can correct it in step 1; we proofread it before printing.', noteLa: 'Latin letters only: what you see here is what we print.', la: 'Latin letters only', arS: 'Arabic only', noteNew: "This name isn't on our list yet: we will calligraph it for you and email the preview before anything is printed.", crea: 'Creation', file: 'print-at-home file', frame: 'frame', cart: '/en/basket/' } : { reco: "Choix de l'atelier", noteOk: 'Écriture arabe relue avant impression. Nous imprimons ce que vous voyez ici.', noteProp: "Écriture arabe proposée d'après la prononciation : vérifiez-la. Vous pouvez la corriger à l'étape 1 ; nous la relisons avant d'imprimer.", noteLa: 'En lettres latines seulement : nous imprimons ce que vous voyez ici.', la: 'lettres latines seules', arS: 'arabe seul', noteNew: "Ce prénom n'est pas encore dans notre liste : nous le calligraphions pour vous et vous envoyons l'aperçu par e-mail avant toute impression.", crea: 'Création', file: 'fichier à imprimer', frame: 'cadre', cart: '/panier/' };
  const fmtPrix = v => EN ? (GB ? '£' : '$') + (v % 1 ? v.toFixed(2) : v) : String(v % 1 ? v.toFixed(2) : v).replace('.', ',') + ' €';
  const PRESETS = { intemporel: ['naskh', 'enluminure', 'ivoire'], precieux: ['koufi', 'medaillon', 'nuit'], chaleureux: ['ruqaa', 'arche', 'sable'], prestige: ['nastaliq', 'enluminure', 'bordeaux'], douceur: ['marhey', 'arche', 'ciel'], nocturne: ['rakkas', 'medaillon', 'minuit'] };
  const st = { lat: 'Yasmine', ar: 'ياسمين', sens: EN ? 'the jasmine flower' : 'la fleur de jasmin', cal: 'naskh', fond: 'enluminure', pal: 'ivoire', format: 'A3', cadre: 'bois', ded: '', sensOn: true, ec: '', src: '' };
  let prenoms = {}, sens = {}, fits = [];
  const main = $('[data-apercu]'), frame = $('[data-frame]');

  const cards = (key, dict, reco) => { const box = $(`[data-choix="${key}"]`); Object.keys(dict).forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'at-opt'; b.dataset.v = k; b.setAttribute('aria-pressed', 'false'); if (key !== 'cal') { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', 'at-mini'); s.setAttribute('aria-hidden', 'true'); b.appendChild(s); } else { const s = document.createElement('span'); s.className = 'at-cal at-cal-' + k; s.lang = 'ar'; s.dir = 'rtl'; b.appendChild(s); } const n = document.createElement('b'); n.textContent = dict[k].nom; b.appendChild(n); if (k === reco) { const r = document.createElement('em'); r.textContent = T.reco; b.appendChild(r); } b.addEventListener('click', () => { st[key] = k; render(); }); box.appendChild(b); }); };
  cards('cal', CAL, 'naskh'); cards('fond', FOND, 'enluminure'); cards('pal', PAL, 'ivoire');

  function render() {
    fits = [draw(main, st, 'm')];
    $$('[data-choix="fond"] .at-opt').forEach((b, i) => fits.push(draw(b.firstChild, { ...st, fond: b.dataset.v, mini: 1 }, 'f' + i)));
    $$('[data-choix="pal"] .at-opt').forEach((b, i) => fits.push(draw(b.firstChild, { ...st, pal: b.dataset.v, mini: 1 }, 'p' + i)));
    $$('[data-choix="cal"] .at-cal').forEach(s => { s.textContent = st.ar || 'حب'; });
    ['cal', 'fond', 'pal'].forEach(k => { $$(`[data-choix="${k}"] .at-opt`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st[k])); $(`[data-conseil="${k}"]`).textContent = ({ cal: CAL, fond: FOND, pal: PAL })[k][st[k]].conseil; });
    $$('[name=format]').forEach(r => { r.checked = r.value === st.format; }); $$('[name=cadre]').forEach(r => { r.checked = r.value === st.cadre; });
    const pdf = st.format === 'PDF'; $('[data-cadres]').hidden = pdf; frame.className = 'at-frame ' + (pdf ? 'f-none' : 'f-' + st.cadre);
    $('[data-recap]').textContent = `${CAL[st.cal].nom} · ${FOND[st.fond].nom} · ${PAL[st.pal].nom}`;
    $('[data-prix]').textContent = fmtPrix(PRIX[st.format]);
    $('[data-note]').textContent = st.ec === 'la' ? T.noteLa : st.ar && st.src === 'p' ? T.noteProp : st.ar ? T.noteOk : T.noteNew; if (window.ihsanOkVu) window.ihsanOkVu(st.ec === 'la' ? !!st.lat : !!st.ar);
    $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', String(PRESETS[b.dataset.preset].join() === [st.cal, st.fond, st.pal].join())));
    document.fonts && document.fonts.load(`100px ${CAL[st.cal].font}`, st.ar || 'ا').then(() => fits.forEach(f => f()));
  }
  const key = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
  const inp = $('[data-nom]'), dedIn = $('[data-ded]'), sensIn = $('[data-sens]'), arIn = $('[data-arabe]');
  let dedT = 0;
  if (dedIn) dedIn.addEventListener('input', () => { const v = dedIn.value.replace(/[^\p{L}\p{M}\p{N} '’&,.!?/:-]/gu, '').replace(/\s{2,}/g, ' ').slice(0, 40); if (v !== dedIn.value) dedIn.value = v; st.ded = v.trim(); clearTimeout(dedT); dedT = setTimeout(render, 180); });
  if (sensIn) sensIn.addEventListener('change', () => { st.sensOn = sensIn.checked; render(); });
  const setNom = v => { const lat = v.replace(/[^\p{L}\p{M} '’-]/gu, '').slice(0, 24); if (lat !== v) inp.value = lat; st.lat = lat.trim(); const r = window.ihsanArabe ? window.ihsanArabe(st.lat, prenoms) : { ar: prenoms[key(lat)] || '', sur: true }; st.ar = r.ar; st.src = r.ar && !r.sur ? 'p' : ''; if (arIn) arIn.value = st.ar; const s = sens[st.ar]; st.sens = s ? s[EN ? 1 : 0] : ''; $$('[data-mot]').forEach(b => b.setAttribute('aria-pressed', 'false')); render(); };
  inp.addEventListener('input', () => setNom(inp.value));
  if (arIn) arIn.addEventListener('input', () => { const v = arIn.value.replace(/[^\u0621-\u0652\u0670\u0671\u067E\u0686\u0698\u06A4\u06A9\u06AF\u06CC ]/g, '').slice(0, 30); if (v !== arIn.value) arIn.value = v; st.ar = v.trim(); st.src = 's'; const s = sens[st.ar]; st.sens = s ? s[EN ? 1 : 0] : ''; render(); });
  const mots = $('[data-mots]'); Object.keys(MOTS).forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'at-chip'; b.dataset.mot = k; b.textContent = MOTS[k][1]; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', () => { st.ar = MOTS[k][0]; st.src = ''; if (arIn) arIn.value = st.ar; st.lat = MOTS[k][1]; st.sens = MOTS[k][EN ? 3 : 2]; inp.value = ''; $$('[data-mot]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render(); }); mots.appendChild(b); });
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => { [st.cal, st.fond, st.pal] = PRESETS[b.dataset.preset]; render(); }));
  $$('[name=format],[name=cadre]').forEach(r => r.addEventListener('change', () => { st[r.name] = r.value; render(); }));
  $$('[name=ecrit]').forEach(r => r.addEventListener('change', () => { st.ec = r.value; render(); }));
  $('[data-ajouter]').addEventListener('click', () => {
    if (!st.lat || !/\p{L}/u.test(st.lat)) { inp.focus(); return; }
    const ok = window.ihsanOk ? window.ihsanOk() : 0; if (ok === null) return;
    const pdf = st.format === 'PDF', code = 'nv-' + CODE.fond[st.fond] + CODE.pal[st.pal] + CODE.cal[st.cal];
    const it = { sku: 'perso', kind: 'prenom', date: '', name: EN ? `${T.crea} “${st.lat}”` : `${T.crea} « ${st.lat} »`, opts: `${FOND[st.fond].nom} · ${PAL[st.pal].nom} · ${CAL[st.cal].nom} · ${pdf ? T.file : (EN ? st.format : { A4: '20 × 30 cm', A3: '30 × 40 cm', A2: '42 × 59 cm' }[st.format]) + ' · ' + (EN ? FIN[st.cadre] + ' ' + T.frame : T.frame + ' ' + FIN[st.cadre])}${st.ded ? (EN ? ' · “' + st.ded + '”' : ' · « ' + st.ded + ' »') : ''}${st.ec ? ' · ' + (st.ec === 'la' ? T.la : T.arS) : ''}`, price: PRIX[st.format], style: code, format: st.format, cadre: pdf ? '' : st.cadre, lat: st.lat, ar: st.ar, ded: st.ded, ns: st.sensOn ? 0 : 1, ok, ec: st.ec, as: st.ec === 'la' ? '' : st.src, img: 'n-' + st.fond + '-500', etsy: '', qty: 1 };
    try { const a = JSON.parse(localStorage.getItem('ihsanCart') || '[]'), l = Array.isArray(a) ? a : []; const same = l.find(x => x.sku === 'perso' && x.opts === it.opts && x.lat === it.lat && (x.ar || '') === (it.ar || '') && (x.kind || 'prenom') === 'prenom' && (x.ded || '') === it.ded && (x.ns || 0) === it.ns && (x.ok || 0) === it.ok && (x.ec || '') === it.ec); if (same) same.qty = Math.min(9, (same.qty || 1) + 1); else if (l.length < 30) l.push(it); localStorage.setItem('ihsanCart', JSON.stringify(l)); } catch (e) { }
    location.href = T.cart;
  });
  render();
  Promise.all([fetch('/assets/prenoms.json?v=4').then(r => r.json()), fetch('/assets/sens.json').then(r => r.json()), EN ? fetch('/assets/prenoms-en.json?v=4').then(r => r.json()) : {}]).then(([a, b, c]) => { prenoms = { ...a, ...c }; sens = b; }).catch(() => { });
  const q = new URLSearchParams(location.search).get('prenom'); if (q) { inp.value = q; setNom(q); setTimeout(() => setNom(inp.value), 600); }
})();
