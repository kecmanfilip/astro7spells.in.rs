/* ===== Astro7Spells - Odakle je stigao upit =====
 * Uz upit sa forme šalje i izvor posete: Google oglas, Google pretraga, drugi sajt ili direktno.
 *
 * Na uređaju posetioca se ništa ne čuva (nema kolačića ni sessionStorage). Izvor se od strane do
 * strane prenosi samo kroz adresu linka (?izvor=google/cpc), i to tek kad se link klikne.
 * Broj klika (gclid i slično) se ne prenosi i ne šalje, gleda se samo da li postoji.
 *
 * Redosled: ?izvor= sa prethodne strane, utm_source, oznaka Google oglasa, sajt sa kog je došao. */
(function () {
  'use strict';

  function clean(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9._ -]/g, '').trim().slice(0, 60);
  }

  function fromReferrer() {
    var host = '';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    if (!host || host === location.hostname.replace(/^www\./, '')) return null;
    var search = host.match(/(^|\.)(google|bing|duckduckgo|yahoo|ecosia|yandex)\.[a-z.]+$/);
    if (search && !/^(mail|docs|accounts)\./.test(host)) return [search[2], 'organic', ''];
    if (/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(host)) return [clean(host), 'ai', ''];
    return [clean(host), 'referral', ''];
  }

  function detect() {
    var q = new URLSearchParams(location.search);
    var carried = q.get('izvor');
    if (carried) {
      var p = carried.split('/').map(clean);
      if (p[0] && p[1]) return [p[0], p[1], p[2] || ''];
    }
    if (clean(q.get('utm_source'))) {
      return [clean(q.get('utm_source')), clean(q.get('utm_medium')) || 'nepoznato', clean(q.get('utm_campaign'))];
    }
    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid') || q.get('gad_source')) {
      return ['google', 'cpc', clean(q.get('gad_campaignid'))];
    }
    return fromReferrer();
  }

  var src = detect();

  function label(s) {
    if (!s) return 'Direktno ili nepoznato';
    if (s[0] === 'google' && s[1] === 'cpc') return 'Google oglas';
    if (s[1] === 'organic') return s[0].charAt(0).toUpperCase() + s[0].slice(1) + ' pretraga';
    if (s[1] === 'ai') return 'AI asistent (' + s[0] + ')';
    return s[0];
  }

  // Forme ovo zovu pred slanje i dodaju polja u mejl sa upitom.
  window.a7izvor = function (data) {
    data.set('odakle_je_dosao', label(src));
    if (src) {
      data.set('utm_source', src[0]);
      data.set('utm_medium', src[1]);
      if (src[2]) data.set('utm_campaign', src[2]);
    }
    return data;
  };

  if (!src) return;

  // Kad se klikne link ka drugoj strani sajta, izvor ide sa njim.
  function carry(ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#') return;
    var u;
    try { u = new URL(a.href, location.href); } catch (e) { return; }
    if (u.origin !== location.origin || u.searchParams.has('izvor')) return;
    if (u.pathname === location.pathname && u.hash) return;
    u.searchParams.set('izvor', src.filter(Boolean).join('/'));
    a.href = u.href;
  }
  ['click', 'auxclick', 'contextmenu'].forEach(function (t) { document.addEventListener(t, carry, true); });
})();
