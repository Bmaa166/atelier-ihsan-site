// Écriture arabe d'un prénom. sûr = dans notre liste relue (prenoms.json). Sinon : proposition d'après la prononciation française,
// que le client vérifie et que l'atelier relit avant d'imprimer. ihsanArabe('Jean-Marc', liste) → { ar, sur }
(() => {
  const LET = { 'ł': 'l', 'ø': 'o', 'ı': 'i', 'ß': 'ss', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'æ': 'ae', 'œ': 'oe', 'ə': 'a' }, lettres = (s) => s.toLowerCase().replace(/[łøıßđðþæœə]/g, (c) => LET[c]);
  const cle = (s) => lettres(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
  const V = 'aeiouyéèêëàâîïôöûü';
  const mot = (brut) => {
    let s = brut.toLowerCase().normalize('NFC').replace(/[şš]/g, 'ch').replace(/[łøıßđðþə]/g, (c) => LET[c]).normalize('NFC').replace(/[àâä]/g, 'a').replace(/[îï]/g, 'i').replace(/[ôö]/g, 'o').replace(/[ûüù]/g, 'u').replace(/[èêë]/g, 'é').replace(/ç/g, 's').replace(/œ/g, 'e').replace(/æ/g, 'é').replace(/ñ/g, 'gn').normalize('NFD').replace(/(?!e\u0301)([a-z])[\u0300-\u036f]+/g, '$1').normalize('NFC').replace(/[^a-zé]/g, '');
    if (!s) return '';
    s = s.replace(/(au|n|r|l)[td]s?$/, '$1').replace(/([bcdfghjklmnpqrtvwxz])\1/g, '$1');
    const v = (c) => !!c && V.includes(c), R = [
      [/^(eau|au)/, 'O'], [/^ou/, 'W'], [/^oi/, 'WA'], [/^(sch|ch|sh)/, 'ش'], [/^ph/, 'ف'], [/^th/, 'ت'], [/^kh/, 'خ'], [/^gh/, 'غ'], [/^dj/, 'ج'], [/^gn/, 'ني'], [/^ck/, 'ك'], [/^qu?/, 'ك'], [/^gu(?=[eéiy])/, 'غ'], [/^ge(?=[ao])/, 'ج'], [/^g(?=[eéiy])/, 'ج'], [/^sc?(?=[eéiy])/, 's?'], [/^c(?=[eéiy])/, 'س'], [/^ss/, 'س'],
      [/^ien(?![aeiouyné])/, 'YA'], [/^(ain|ein|aim|in|im|yn|un)(?=$|[bcdfgjklpqrstvxz])/, 'AN'], [/^(an|en|am|em)(?=$|[bcdfgjklpqrstvxz])/, 'AN'], [/^(on|om)(?=$|[bcdfgjklpqrstvxz])/, 'ON'], [/^(ai|ei|ey|ay)(?![aeiouyé])/, 'I'], [/^x/, 'كس'] ];
    const L = { b: 'ب', c: 'ك', d: 'د', f: 'ف', g: 'غ', h: '', j: 'ج', k: 'ك', l: 'ل', m: 'م', n: 'ن', p: 'ب', r: 'ر', t: 'ت', v: 'ف', w: 'و', z: 'ز' };
    let out = '', i = 0;
    const voy = (deb, mil) => { out += out ? mil : deb; };
    while (i < s.length) {
      const reste = s.slice(i), hit = R.find(([r]) => r.test(reste)), av = s[i - 1], c = s[i];
      if (hit) {
        const n = reste.match(hit[0])[0].length, t = hit[1];
        if (t === 'O' || t === 'W') voy('أو', 'و'); else if (t === 'WA') out += 'وا'; else if (t === 'YA') voy('إيان', 'يان'); else if (t === 'AN') voy('أن', 'ان'); else if (t === 'ON') voy('أون', 'ون'); else if (t === 'I') voy('إي', 'ي');
        else if (t === 's?') out += n === 1 && v(av) && v(s[i + 1]) ? 'ز' : 'س'; else out += t;
        i += n; continue;
      }
      if (c === 's') out += v(av) && v(s[i + 1]) ? 'ز' : 'س';
      else if (c === 'a') voy('أ', 'ا'); else if (c === 'o') voy('أو', 'و'); else if (c === 'u') voy('أو', 'و'); else if (c === 'é') voy('إي', 'ي');
      else if (c === 'i' || c === 'y') voy(v(s[i + 1]) ? 'ي' : 'إي', 'ي');
      else if (c === 'h') { if (!out && i === 0) out += v(s[1]) ? 'ه' : ''; else if (v(av) && v(s[i + 1])) out += 'ه'; }
      else if (c === 'e') { if (!out) out += 'إي'; else if (i < s.length - 1 && !v(av) && !(s[i + 1] === 'l' && s[i + 2] === 'e') && i <= 2) out += 'ي'; else if (i === s.length - 2 && !v(av) && 'lrn'.includes(s[i + 1])) out += 'ي'; }
      else out += L[c] || '';
      i++;
    }
    return out.replace(/ي{2,}/g, 'ي').replace(/و{2,}/g, 'و').replace(/ا{2,}/g, 'ا').slice(0, 24);
  };
  window.ihsanArabe = (nom, liste) => {
    const P = liste || {}, n = String(nom || '').trim(), k = cle(n); if (!k) return { ar: '', sur: false };
    const exact = n.toLowerCase().normalize('NFC'); if (Object.hasOwn(P, exact)) return { ar: P[exact], sur: true }; // « Göran » n'est pas « Goran »
    if (Object.hasOwn(P, k)) return { ar: P[k], sur: true };
    const bouts = n.split(/[\s-]+/).filter((x) => cle(x));
    // « Nour El Houda » : l'article se colle au mot suivant quand celui-ci est dans la liste
    for (let i = 1; i < bouts.length - 1; i++) { const s = cle(bouts[i + 1]); if (/^(el|al|ul)$/i.test(bouts[i]) && Object.hasOwn(P, s)) { const r = P[s], reste = [bouts.slice(0, i).join(' '), bouts.slice(i + 2).join(' ')].map((x) => x ? window.ihsanArabe(x, P) : { ar: '', sur: true }); return { ar: [reste[0].ar, (r.startsWith('ال') ? '' : 'ال') + r, reste[1].ar].filter(Boolean).join(' ').slice(0, 30), sur: false }; } }
    if (bouts.length > 1) { const r = bouts.map((b) => window.ihsanArabe(b, P)); return { ar: r.map((x) => x.ar).join(' ').slice(0, 30), sur: r.every((x) => x.sur) }; }
    const m = k.match(/^abd(?:el|ul|oul|al|a)?(.{3,})$/); if (m && Object.hasOwn(P, m[1])) return { ar: 'عبد ' + (P[m[1]].startsWith('ال') ? '' : 'ال') + P[m[1]], sur: false };
    return { ar: mot(n), sur: false };
  };
})();
