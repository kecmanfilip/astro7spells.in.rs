/* ===== Astro7Spells - Kontakt traka i WhatsApp prozorčić =====
 * Telefon (do 768px): stalna traka na dnu ekrana (Pozovi, Viber, WhatsApp).
 * Računar: okruglo WhatsApp dugme dole desno.
 * Na oba: prozorčić sa ponuđenim pitanjima koji se jednom po poseti sam otvori
 * (računar posle 5 sekundi, telefon tek kad se prelista pola strane).
 * Klikove beleži analytics.js (click_phone, click_messenger).
 */
(function () {
  'use strict';
  var PHONE = '+381692510747';
  var MSG = 'Zdravo, zanima me tumačenje natalne karte.';

  // Prozorčić: pozdrav i pitanja. "message" je poruka koja se otvori već napisana u WhatsAppu.
  var AUTO_OPEN_MS = 5000;
  var SEEN_KEY = 'a7_wa_seen';
  var GREETING = 'Zdravo! Zanima te šta kaže tvoja natalna karta? Izaberi pitanje i otvoriće se WhatsApp sa već napisanom porukom.';
  var TOPICS = [
    { label: 'Koji razgovor je za mene?', message: 'Zdravo, Snežana, zanima me tumačenje natalne karte. Koji razgovor je najbolji za mene?' },
    { label: 'Želim da zakažem tumačenje', message: 'Zdravo, Snežana, želim da zakažem tumačenje natalne karte.' },
    { label: 'Zanima me poklon-vaučer', message: 'Zdravo, Snežana, zanima me poklon-vaučer za tumačenje natalne karte.' },
    { label: 'Imam drugo pitanje', message: 'Zdravo, Snežana, imam jedno pitanje.' }
  ];
  var ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

  function waUrl(text) {
    return 'https://wa.me/' + PHONE.replace('+', '') + '?text=' + encodeURIComponent(text);
  }

  var style = document.createElement('style');
  style.textContent = [
    '#a7-contact-bar{display:none}',
    '#a7-wa{position:fixed;right:24px;bottom:calc(24px + var(--a7-lift,0px));z-index:8990;font-family:var(--font,inherit);transition:bottom .2s}',
    '#a7-wa .a7-fab{position:relative;display:flex;align-items:center;justify-content:center;width:60px;height:60px;padding:0;border:0;',
    '  border-radius:50%;background:#25d366;color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(37,211,102,.35),0 2px 8px rgba(0,0,0,.16);transition:transform .2s}',
    '#a7-wa .a7-fab:hover{transform:scale(1.06)}',
    '#a7-wa .a7-fab::before{content:"";position:absolute;inset:0;border-radius:50%;background:#25d366;z-index:-1;opacity:0;animation:a7-pulse 2.4s ease-out 3}',
    '#a7-wa .a7-fab svg{width:32px;height:32px;display:block}',
    '#a7-wa .a7-panel{position:absolute;right:0;bottom:74px;width:320px;max-height:calc(100vh - 120px - var(--a7-lift,0px));overflow-y:auto;',
    '  padding:16px;background:var(--surface,#fff);border:1px solid var(--border,#e5e2ef);border-radius:var(--radius,16px);',
    '  box-shadow:0 18px 48px rgba(76,29,149,.22);color:var(--text,#1e1b2e);text-align:left;transform-origin:bottom right;animation:a7-in .22s ease-out}',
    '#a7-wa .a7-panel[hidden]{display:none}',
    '#a7-wa .a7-head{display:flex;align-items:center;gap:10px;margin:0 36px 12px 0}',
    '#a7-wa .a7-avatar{display:flex;align-items:center;justify-content:center;flex:0 0 auto;width:38px;height:38px;border-radius:50%;background:#25d366;color:#fff}',
    '#a7-wa .a7-avatar svg{width:21px;height:21px}',
    '#a7-wa .a7-name{margin:0;font-size:15px;font-weight:700;line-height:1.25}',
    '#a7-wa .a7-sub{margin:1px 0 0;font-size:12px;line-height:1.3;color:var(--text-muted,#6b6680)}',
    '#a7-wa .a7-x{position:absolute;top:8px;right:8px;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:transparent;',
    '  color:var(--text-muted,#6b6680);font:400 24px/1 var(--font,inherit);cursor:pointer}',
    '#a7-wa .a7-x:hover{background:var(--bg,#f7f5ff);color:var(--text,#1e1b2e)}',
    '#a7-wa .a7-msg{margin:0 0 12px;padding:11px 13px;border-radius:4px 14px 14px 14px;background:var(--bg,#f7f5ff);font-size:14px;line-height:1.5}',
    '#a7-wa .a7-opt{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;margin-top:8px;padding:9px 14px;',
    '  border:1px solid rgba(124,58,237,.28);border-radius:12px;background:var(--surface,#fff);color:var(--text,#1e1b2e);',
    '  font-size:14px;font-weight:600;line-height:1.3;text-decoration:none;transition:border-color .15s,background .15s}',
    '#a7-wa .a7-opt::after{content:"\\2192";color:var(--accent,#7c3aed);font-weight:700}',
    '#a7-wa .a7-opt:hover{border-color:var(--accent,#7c3aed);background:var(--surface-hover,#f8f6ff)}',
    '#a7-wa .a7-fab:focus-visible,#a7-wa .a7-x:focus-visible,#a7-wa .a7-opt:focus-visible{outline:3px solid var(--accent,#7c3aed);outline-offset:2px}',
    '@keyframes a7-pulse{from{transform:scale(1);opacity:.55}to{transform:scale(1.6);opacity:0}}',
    '@keyframes a7-in{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}',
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
    // Na telefonu WhatsApp dugme već stoji u traci, pa okruglog dugmeta nema: samo prozorčić iznad trake.
    '  #a7-wa{left:12px;right:12px;bottom:calc(78px + env(safe-area-inset-bottom))}',
    '  #a7-wa .a7-fab{display:none}',
    '  #a7-wa .a7-panel{position:static;width:auto;max-width:400px;margin-left:auto;max-height:calc(100vh - 160px)}',
    '}',
    '@media (prefers-reduced-motion: reduce){#a7-wa,#a7-wa *,#a7-wa .a7-fab::before{animation:none;transition:none}}'
  ].join('\n');
  document.head.appendChild(style);

  function buildBar() {
    var bar = document.createElement('div');
    bar.setAttribute('role', 'navigation');
    bar.id = 'a7-contact-bar';
    bar.setAttribute('aria-label', 'Brz kontakt sa astrologom');
    bar.innerHTML =
      '<a class="a7-call" href="tel:' + PHONE + '">Pozovi</a>' +
      '<a class="a7-viber" href="viber://chat?number=' + encodeURIComponent(PHONE) + '">Viber</a>' +
      '<a class="a7-wa" href="' + waUrl(MSG) + '" target="_blank" rel="noopener">WhatsApp</a>';
    document.body.appendChild(bar);
  }

  function buildWidget() {
    var root = document.createElement('div');
    root.id = 'a7-wa';
    root.innerHTML =
      '<div class="a7-panel" id="a7-wa-panel" role="dialog" aria-label="WhatsApp poruka za astrologa Snežanu" hidden>' +
        '<button type="button" class="a7-x" aria-label="Zatvori">&times;</button>' +
        '<div class="a7-head"><span class="a7-avatar">' + ICON + '</span>' +
          '<div><p class="a7-name">Astrolog Snežana</p><p class="a7-sub">WhatsApp</p></div></div>' +
        '<p class="a7-msg">' + GREETING + '</p>' +
        TOPICS.map(function (t) {
          return '<a class="a7-opt" href="' + waUrl(t.message) + '" target="_blank" rel="noopener">' + t.label + '</a>';
        }).join('') +
      '</div>' +
      '<button type="button" class="a7-fab" aria-label="Piši nam na WhatsApp" aria-expanded="false" aria-controls="a7-wa-panel">' + ICON + '</button>';
    document.body.appendChild(root);

    var panel = root.querySelector('.a7-panel');
    var fab = root.querySelector('.a7-fab');
    var phone = window.matchMedia('(max-width: 768px)');
    var seen = false;
    try { seen = sessionStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}

    function open(auto) {
      seen = true;
      try { sessionStorage.setItem(SEEN_KEY, '1'); } catch (e) {}
      panel.hidden = false;
      fab.setAttribute('aria-expanded', 'true');
      if (!auto) root.querySelector('.a7-opt').focus({ preventScroll: true });
    }
    function close(returnFocus) {
      if (panel.hidden) return;
      panel.hidden = true;
      fab.setAttribute('aria-expanded', 'false');
      if (returnFocus && !phone.matches) fab.focus({ preventScroll: true });
    }

    fab.addEventListener('click', function () { if (panel.hidden) open(false); else close(true); });
    root.querySelector('.a7-x').addEventListener('click', function () { close(true); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
    document.addEventListener('click', function (e) {
      // Klik na pitanje ili pored prozorčića ga zatvara (izbor kolačića se ne računa).
      if (e.target.closest('#cookie-banner')) return;
      if (!root.contains(e.target) || e.target.closest('.a7-opt')) close(false);
    });

    // Obaveštenje o kolačićima stoji na dnu: na računaru se dugme podigne iznad njega.
    function banner() { return document.getElementById('cookie-banner'); }
    function lift() {
      var b = banner();
      root.style.setProperty('--a7-lift', b && !phone.matches ? Math.ceil(b.getBoundingClientRect().height) + 'px' : '0px');
    }
    new MutationObserver(lift).observe(document.body, { childList: true });
    window.addEventListener('resize', lift);
    lift();

    // Ne iskače preko obaveštenja o kolačićima (telefon), dok neko kuca, ni preko formulara.
    function busy() {
      if (phone.matches && banner()) return true;
      var a = document.activeElement;
      if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return true;
      if (!phone.matches) return false;
      return Array.prototype.some.call(document.forms, function (f) {
        var r = f.getBoundingClientRect();
        return r.height > 0 && r.top < window.innerHeight && r.bottom > 0;
      });
    }
    // Na telefonu prozorčić čeka da čovek prelista pola strane, da ne prekrije glavna dugmad.
    function halfway() {
      var room = document.documentElement.scrollHeight - window.innerHeight;
      return room > 0 && window.scrollY >= room / 2;
    }
    function tryAuto() {
      if (seen) return;
      if (phone.matches && !halfway()) {
        window.addEventListener('scroll', tryAuto, { passive: true, once: true });
        return;
      }
      if (busy()) { window.setTimeout(tryAuto, 1500); return; }
      open(true);
    }
    // Engleska strana ima dugme, ali joj prozorčić na srpskom ne iskače sam.
    if (!seen && document.documentElement.lang.indexOf('sr') === 0) window.setTimeout(tryAuto, AUTO_OPEN_MS);
  }

  function build() {
    if (document.getElementById('a7-contact-bar')) return;
    buildBar();
    buildWidget();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
