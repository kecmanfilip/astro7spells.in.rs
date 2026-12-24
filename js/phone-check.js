/* ===== Astro7Spells - Provera telefona u formama =====
 * Telefon je obavezan (tumačenje je telefonom). Prihvata uobičajene načine pisanja,
 * domaće i strane: 069 251 07 47, 069/251-07-47, +381 69 2510747, 0049 151 23456789.
 * Polje: <input id="phone" required>, poruka greške: <div id="phoneError">.
 */
(function () {
  'use strict';

  function phoneError(value) {
    var v = String(value || '').trim();
    if (!v) return 'Upiši broj telefona. Bez broja ne možemo da te pozovemo.';
    var digits = v.replace(/\D/g, '');
    // 8 do 15 cifara; broj koji počinje jednom nulom (domaći) ima bar 9
    var min = /^0[1-9]/.test(digits) ? 9 : 8;
    if (v.indexOf('@') !== -1 || digits.length < min || digits.length > 15 || /^(\d)\1+$/.test(digits)) {
      return 'Proveri broj telefona, npr. 069 251 07 47. Za strani broj dodaj i pozivni, npr. +49 151 23456789.';
    }
    return '';
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = phoneError; return; }

  var input = document.getElementById('phone');
  var box = document.getElementById('phoneError');
  if (!input || !box) return;

  function show(msg) {
    box.textContent = msg;
    box.style.display = msg ? 'block' : 'none';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  function check() {
    var msg = phoneError(input.value);
    input.setCustomValidity(msg);
    return msg;
  }

  check();
  input.addEventListener('input', function () { if (!check()) show(''); });
  input.addEventListener('change', function () { show(check()); });
  // Pokušaj slanja sa praznim ili neispravnim brojem
  input.addEventListener('invalid', function () { show(check()); });
})();
