/* ===== Astro7Spells - Kontakt traka (mobilni) =====
 * Stalna traka na dnu ekrana na telefonu: Pozovi, Viber, WhatsApp.
 * Klikove beleži analytics.js (click_phone, click_messenger).
 */
(function () {
  'use strict';
  var PHONE = '+381692510747';
  var MSG = 'Zdravo, zanima me tumačenje natalne karte.';

  var style = document.createElement('style');
  style.textContent = [
    '#a7-contact-bar{display:none}',
    '@media (max-width: 768px){',
    '  #a7-contact-bar{display:flex;position:fixed;left:0;right:0;top:auto;bottom:0;height:auto;z-index:9000;',
    '    gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));',
    '    background:var(--surface,#fff);border-top:1px solid var(--border,#e5e2ef);',
    '    box-shadow:0 -4px 20px rgba(0,0,0,.08);font-family:var(--font,inherit)}',
    '  #a7-contact-bar a{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;',
    '    min-height:46px;border-radius:12px;font-weight:600;font-size:15px;text-decoration:none;color:#fff}',
    '  #a7-contact-bar .a7-call{background:var(--accent-red,#dc2626)}',
    '  #a7-contact-bar .a7-viber{background:#7360f2}',
    '  #a7-contact-bar .a7-wa{background:#1fa855}',
    '  body{padding-bottom:76px}',
    '}'
  ].join('\n');
  document.head.appendChild(style);

  function build() {
    if (document.getElementById('a7-contact-bar')) return;
    var bar = document.createElement('div');
    bar.setAttribute('role', 'navigation');
    bar.id = 'a7-contact-bar';
    bar.setAttribute('aria-label', 'Brz kontakt sa astrologom');
    bar.innerHTML =
      '<a class="a7-call" href="tel:' + PHONE + '">📞 Pozovi</a>' +
      '<a class="a7-viber" href="viber://chat?number=' + encodeURIComponent(PHONE) + '">Viber</a>' +
      '<a class="a7-wa" href="https://wa.me/' + PHONE.replace('+', '') + '?text=' + encodeURIComponent(MSG) + '" target="_blank" rel="noopener">WhatsApp</a>';
    document.body.appendChild(bar);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
