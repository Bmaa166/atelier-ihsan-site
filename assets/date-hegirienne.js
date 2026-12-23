// Convertit une date civile en date hégirienne (calendrier Umm al-Qura), dans le navigateur. Rien n'est envoyé.
(function () {
  'use strict';
  var i = document.getElementById('dh-date'), o = document.getElementById('dh-res');
  if (!i || !o) return;
  var M = ['Mouharram', 'Safar', 'Rabia al-awwal', 'Rabia ath-thani', 'Joumada al-oula', 'Joumada ath-thania', 'Rajab', 'Chaabane', 'Ramadan', 'Chawwal', 'Dhou al-qi‘da', 'Dhou al-hijja'];
  var A = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var ar = function (n) { return String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[+c]; }); };
  function calc() {
    var v = /^(\d{4})-(\d\d)-(\d\d)$/.exec(i.value), p = {};
    if (!v) { o.textContent = 'Choisissez une date.'; return; }
    if (+v[1] < 1940 || +v[1] > 2070) { o.textContent = 'Choisissez une date entre 1940 et 2070.'; return; }
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
      if (f.resolvedOptions().calendar !== 'islamic-umalqura') throw 0;
      f.formatToParts(new Date(Date.UTC(+v[1], v[2] - 1, +v[3], 12))).forEach(function (x) { p[x.type] = x.value; });
      var j = +p.day, m = +p.month - 1, a = +(p.year || p.relatedYear);
      if (!M[m] || !a) throw 0;
      o.textContent = '';
      var b = document.createElement('b'); b.textContent = j + ' ' + M[m] + ' ' + a; o.appendChild(b);
      o.appendChild(document.createTextNode(' · '));
      var s = document.createElement('span'); s.lang = 'ar'; s.dir = 'rtl'; s.textContent = ar(j) + ' ' + A[m] + ' ' + ar(a); o.appendChild(s);
      var d = function (n) { return (n < 10 ? '0' : '') + n; };
      o.appendChild(document.createTextNode(' · à écrire dans le champ Date : ' + d(j) + '.' + d(m + 1) + '.' + a));
    } catch (e) { o.textContent = 'Votre navigateur ne sait pas faire cette conversion : écrivez-nous, nous la ferons.'; }
  }
  i.addEventListener('input', calc); calc();
})();
