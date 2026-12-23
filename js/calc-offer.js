/* ===== Astro7Spells - Ponuda posle izračuna karte =====
 * Ispod nacrtane karte: uvodno tumačenje kod Snežane (poziv, Viber, WhatsApp, forma)
 * i ostavljanje mejla za kratko objašnjenje podznaka (web3forms, stiže u isti inbox kao kontakt forma).
 * Događaji: calc_offer_view, calc_offer_click {method}, podznak_email_lead.
 */
(function () {
  'use strict';
  var PHONE = '+381692510747';
  var W3F_KEY = '77b59151-c5c4-4b22-b4b0-2dc615781d6b';

  function track(name, params) { if (window.a7track) window.a7track(name, params || {}); }
  function $(id) { return document.getElementById(id); }
  function val(id) { var x = $(id); return x ? x.value : ''; }
  function firstWord(id) { var x = $(id); return x ? (x.textContent || '').trim().split(' ')[0] : ''; }

  function birth() {
    var city = $('city');
    var cityTxt = city && city.selectedOptions && city.selectedOptions[0] && city.value ? city.selectedOptions[0].text : '';
    var d = val('birth-day'), m = val('birth-month'), y = val('birth-year');
    var h = val('birth-hour'), mi = val('birth-minute');
    return {
      name: val('name').trim(),
      date: d && m && y ? d + '.' + m + '.' + y + '.' : '',
      time: h !== '' && mi !== '' ? String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') : '',
      city: cityTxt,
      sun: firstWord('res-sun'),
      moon: firstWord('res-moon'),
      asc: firstWord('res-asc')
    };
  }

  function birthLine(b) {
    var parts = [];
    if (b.date) parts.push('datum rođenja ' + b.date);
    if (b.time) parts.push('vreme ' + b.time);
    if (b.city) parts.push('mesto ' + b.city);
    return parts.join(', ');
  }

  function fill() {
    var b = birth();
    var summary = $('offer-summary');
    if (summary && b.sun && b.moon && b.asc) {
      summary.textContent = 'Sunce: ' + b.sun + ' · Mesec: ' + b.moon + ' · Podznak: ' + b.asc;
    }
    var msg = 'Zdravo, želim uvodno tumačenje natalne karte (30 min).';
    var line = birthLine(b);
    if (line) msg += ' Moji podaci: ' + line + '.';
    var wa = $('offer-wa');
    if (wa) wa.href = 'https://wa.me/' + PHONE.replace('+', '') + '?text=' + encodeURIComponent(msg);
    var vb = $('offer-viber');
    if (vb) vb.href = 'viber://chat?number=' + encodeURIComponent(PHONE) + '&draft=' + encodeURIComponent(msg);
    var asc = $('podznak-asc');
    if (asc && b.asc) asc.textContent = '(' + b.asc + ')';
  }

  function init() {
    var results = $('results');
    var offer = $('calc-offer');
    if (!results || !offer) return;

    var shown = false;
    function check() {
      if (results.style.display === 'block') {
        fill();
        if (!shown) { shown = true; track('calc_offer_view'); }
      }
    }
    if ('MutationObserver' in window) {
      new MutationObserver(check).observe(results, { attributes: true, attributeFilter: ['style'] });
    }
    check();

    offer.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-method]');
      if (a) track('calc_offer_click', { method: a.getAttribute('data-method') });
    });

    var form = $('podznak-form');
    if (!form) return;
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var btn = $('podznak-btn');
      var err = $('podznak-error');
      var email = $('podznak-email');
      if (!email || !email.value) return;
      var b = birth();
      var fd = new FormData();
      fd.append('access_key', W3F_KEY);
      fd.append('subject', 'Objašnjenje podznaka: ' + (b.asc || 'nepoznat') + ' (Astro7Spells kalkulator)');
      fd.append('from_name', 'Astro7Spells Kalkulator');
      fd.append('email', email.value);
      fd.append('name', b.name || '(nije uneto)');
      fd.append('podznak', b.asc);
      fd.append('sunce', b.sun);
      fd.append('mesec', b.moon);
      fd.append('podaci_o_rodjenju', birthLine(b));
      fd.append('podsetnik_za_tumacenje', $('podznak-remind') && $('podznak-remind').checked ? 'DA' : 'ne');
      fd.append('botcheck', $('podznak-botcheck') && $('podznak-botcheck').checked ? 'on' : '');
      btn.disabled = true;
      btn.textContent = 'Šaljem...';
      err.style.display = 'none';
      try {
        var r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: fd });
        var data = await r.json();
        if (!data.success) throw new Error(data.message || 'greška');
        form.style.display = 'none';
        $('podznak-ok').style.display = 'block';
        track('podznak_email_lead', { podznak: b.asc });
      } catch (ex) {
        err.style.display = 'block';
        btn.disabled = false;
        btn.textContent = 'Pošalji mi objašnjenje';
      }
    });
  }

  var css = [
    '.offer-box{background:linear-gradient(135deg,rgba(220,38,38,.06),rgba(124,58,237,.06));border:1px solid rgba(220,38,38,.18);border-radius:var(--radius,16px);padding:28px 24px;margin:24px 0;text-align:center}',
    '.offer-box h2{font-size:1.5rem;margin-bottom:10px}',
    '.offer-box .offer-summary{font-weight:600;margin-bottom:6px}',
    '.offer-box p{color:var(--text-muted);margin:0 auto 10px;max-width:560px;line-height:1.6}',
    '.offer-price{display:inline-block;margin:6px 0 16px;padding:6px 14px;border-radius:100px;background:var(--surface,#fff);border:1px solid var(--border);font-weight:600;font-size:.95rem}',
    '.offer-btns{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:560px;margin:0 auto}',
    '.offer-btns a{flex:1 1 150px;display:flex;align-items:center;justify-content:center;gap:6px;min-height:48px;border-radius:100px;font-weight:600;text-decoration:none;color:#fff}',
    '.offer-btns .o-call{background:linear-gradient(135deg,var(--accent-red,#dc2626),#ef4444);flex-basis:100%}',
    '.offer-btns .o-viber{background:#7360f2}',
    '.offer-btns .o-wa{background:#1fa855}',
    '.offer-form-link{display:inline-block;margin-top:14px;color:var(--accent,#7c3aed);font-weight:600}',
    '.podznak-box{background:var(--surface,#fff);border:1px solid var(--border);border-radius:var(--radius,16px);padding:24px;margin:0 0 24px;max-width:none}',
    '.podznak-box h3{font-size:1.15rem;margin-bottom:8px}',
    '.podznak-box p{color:var(--text-muted);line-height:1.6;margin-bottom:12px}',
    '.podznak-row{display:flex;gap:10px;flex-wrap:wrap}',
    '.podznak-row input[type=email]{flex:1 1 220px;min-height:48px;padding:12px 16px;border:1px solid var(--border);border-radius:12px;background:#faf9ff;font-size:16px}',
    '.podznak-row button{flex:0 0 auto;min-height:48px}',
    '.podznak-check{display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:.9rem;color:var(--text-muted);line-height:1.5}',
    '.podznak-check input{margin-top:3px}',
    '.podznak-small{font-size:.8rem!important;margin:10px 0 0!important}',
    '.podznak-small a{color:var(--accent,#7c3aed)}',
    '@media (max-width:480px){.offer-box{padding:24px 16px}.offer-box h2{font-size:1.3rem}.podznak-row button{flex:1 1 100%;justify-content:center}}'
  ].join('\n');
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
