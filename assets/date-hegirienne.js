// Convertit une date civile en date hégirienne (calendrier Umm al-Qura), dans le navigateur. Rien n'est envoyé.
// Table intégrée (R.H. van Gent, université d'Utrecht, 1356-1500 H) : celle des navigateurs (Intl) s'écarte d'un jour avant avril 1999 et après août 2029.
(function () {
  'use strict';
  var i = document.getElementById('dh-date'), o = document.getElementById('dh-res');
  if (!i || !o) return;
  var M = ['Mouharram', 'Safar', 'Rabia al-awwal', 'Rabia ath-thani', 'Joumada al-oula', 'Joumada ath-thania', 'Rajab', 'Chaabane', 'Ramadan', 'Chawwal', 'Dhou al-qi‘da', 'Dhou al-hijja'];
  var A = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var ar = function (n) { return String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); };
  // Un chiffre hexadécimal pour deux mois depuis le 1er Mouharram 1356 (14/03/1937) : durée du mois moins 28 jours, sur deux bits.
  var D0 = Date.UTC(1937, 2, 14) / 864e5, H = '599a5999999aa65969a9965999999a99999999999999999a9998a999999a99999999999999999a999a6999999999666a66659a666666999a5a99996965a99996669a9999996666669999999a65999a69666699999999999a59a9a5999a59999a69999999999a999a6599999a59999a99599a9999699a65999a9966669999999a66666669a6599a666599a999666a665969a9965a69999999a66666669999669a66599a9996669a65969a9965a69a5966a66659a699996699a66599a9996669a6659aa6595aa69656a69996669a65999a66996669a6599a69965a9a65969a6966666999966a66659a69996669a59999a66666669a59969a96599a999666a66599a69966669999999a6696666a65966a69659a9999669a66599a69996669a65999a996666a59996a66665a66999666a665969a9965a6a65969a6665a6699999999a6659a6999666a66596a9996669a65999a66665a69a59699a9659a699996699a6599a6996666a65966a69659a6a59669a66599a669666669a6599a69965a6a65969a6965a66a59999a66659a6999666a66599a699666699a5999a69665a6a59666a66599a9996669a59999a666666669a5966a';
  function calc() {
    var v = /^(\d{4})-(\d\d)-(\d\d)$/.exec(i.value), p = {};
    if (!v) { o.textContent = 'Choisissez une date.'; return; }
    if (+v[1] < 1940 || +v[1] > 2070) { o.textContent = 'Choisissez une date entre 1940 et 2070.'; return; }
    try {
      var n = Date.UTC(+v[1], v[2] - 1, +v[3]) / 864e5 - D0, k = 0, l;
      if (new Date((n + D0) * 864e5).getUTCDate() !== +v[3]) throw 0;
      for (;;) { l = 28 + (parseInt(H[k >> 1], 16) >> (k % 2 ? 0 : 2) & 3); if (n < l) break; n -= l; k++; }
      var j = n + 1, m = k % 12, a = 1356 + (k - m) / 12;
      o.textContent = '';
      var b = document.createElement('b'); b.textContent = j + ' ' + M[m] + ' ' + a; o.appendChild(b);
      o.appendChild(document.createTextNode(' · '));
      var s = document.createElement('span'); s.lang = 'ar'; s.dir = 'rtl'; s.textContent = ar(j) + ' ' + A[m] + ' ' + ar(a); o.appendChild(s);
      var d = function (n) { return (n < 10 ? '0' : '') + n; };
      o.appendChild(document.createTextNode(' · à écrire dans le champ Date : ' + d(j) + '.' + d(m + 1) + '.' + a));
    } catch (e) { o.textContent = 'Cette date ne peut pas être convertie ici : écrivez-nous, nous le ferons.'; }
  }
  i.addEventListener('input', calc); calc();
})();
