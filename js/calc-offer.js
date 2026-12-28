/* ===== Astro7Spells - Ponuda ispod besplatne karte =====
 * Kad je karta izračunata, dugmad za poziv, Viber i WhatsApp dobiju podatke o rođenju u poruci.
 * Događaji: calc_offer_view, calc_offer_click {method}. */
(function () {
  'use strict';
  var PHONE = '+381692510747';
  function track(name, params) { if (window.a7track) window.a7track(name, params || {}); }
  var offer = document.getElementById('calc-offer');
  if (!offer) return;
  var seen = false;

  document.addEventListener('a7chart', function () {
    var b = window.a7chart || {};
    var parts = ['datum rođenja ' + b.date, b.time ? 'vreme ' + b.time : 'ne znam vreme', 'mesto ' + b.city];
    var msg = 'Zdravo, zanima me razgovor o mojoj natalnoj karti. Moji podaci: ' + parts.join(', ') + '.';
    document.getElementById('offer-wa').href = 'https://wa.me/' + PHONE.replace('+', '') + '?text=' + encodeURIComponent(msg);
    document.getElementById('offer-viber').href = 'viber://chat?number=' + encodeURIComponent(PHONE) + '&draft=' + encodeURIComponent(msg);
    if (!seen) { seen = true; track('calc_offer_view'); }
  });
  offer.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-method]');
    if (a) track('calc_offer_click', { method: a.getAttribute('data-method') });
  });
})();
