/* Pretraga mesta rođenja: kucaš prva slova, biraš iz liste.
 * Lista (js/places.js) se učitava tek kad neko dodirne polje. Radi bez kvačica: "cacak" nađe Čačak.
 * Izabrano mesto stoji u input.a7place = { name, lat, lon, tz }. */
let list = null;

export function fold(s) {
  return String(s).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

async function load() {
  if (list) return list;
  const m = await import('./places.js');
  list = m.rows.split('\n').map(function (r) {
    const p = r.split('|');
    const country = m.countries[p[2]] || '';
    const f = fold(p[0]);
    return { name: p[0], country: country, lat: +p[3], lon: +p[4], tz: m.zones[+p[5]], keys: [f, f.replace(/dj/g, 'd'), p[1] ? fold(p[1]) : ''] };
  });
  return list;
}

function find(q) {
  const f = fold(q);
  if (!f) return [];
  const starts = [], inside = [];
  for (const x of list) {
    if (x.keys.some(function (k) { return k && k.indexOf(f) === 0; })) starts.push(x);
    else if (f.length > 2 && x.keys.some(function (k) { return k && k.indexOf(' ' + f) > 0; })) inside.push(x);
    if (starts.length >= 7) break;
  }
  // Tačan naziv ide prvi ("Bor" pre "Bora")
  starts.sort(function (a, b) { return (b.keys.indexOf(f) >= 0) - (a.keys.indexOf(f) >= 0); });
  return starts.concat(inside).slice(0, 7);
}

export function attachPlaceSearch(input, box) {
  let items = [], active = -1;

  function close() { box.hidden = true; box.innerHTML = ''; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  function choose(x) {
    input.value = x.name + (x.country ? ', ' + x.country : '');
    input.a7place = { name: input.value, lat: x.lat, lon: x.lon, tz: x.tz };
    input.dispatchEvent(new CustomEvent('a7place'));
    close();
  }
  function mark(i) {
    active = i;
    Array.prototype.forEach.call(box.children, function (el, n) {
      el.setAttribute('aria-selected', n === i ? 'true' : 'false');
      if (n === i) { input.setAttribute('aria-activedescendant', el.id); el.scrollIntoView({ block: 'nearest' }); }
    });
  }
  function render() {
    items = find(input.value);
    box.innerHTML = '';
    if (!input.value.trim()) { close(); return; }
    if (!items.length) {
      const p = document.createElement('div');
      p.className = 'place-none';
      p.textContent = 'Nema tog mesta na listi. Upiši najbliži veći grad, razlika u karti je mala.';
      box.appendChild(p);
    }
    items.forEach(function (x, i) {
      const el = document.createElement('div');
      el.className = 'place-opt';
      el.id = 'place-opt-' + i;
      el.setAttribute('role', 'option');
      el.setAttribute('aria-selected', 'false');
      el.textContent = x.name;
      if (x.country) { const s = document.createElement('span'); s.textContent = x.country; el.appendChild(s); }
      el.addEventListener('mousedown', function (e) { e.preventDefault(); });
      el.addEventListener('click', function () { choose(x); });
      box.appendChild(el);
    });
    active = -1;
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  input.addEventListener('focus', function () { load().catch(function () {}); });
  input.addEventListener('input', async function () {
    input.a7place = null;
    try { await load(); render(); } catch (e) { close(); }
  });
  input.addEventListener('keydown', function (e) {
    if (box.hidden || !items.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); mark((active + 1) % items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark((active - 1 + items.length) % items.length); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(items[active < 0 ? 0 : active]); }
    else if (e.key === 'Escape') { close(); }
  });
  input.addEventListener('blur', function () { window.setTimeout(close, 150); });
}

/* Ako je neko upisao mesto, a nije ga izabrao iz liste: uzmi ga samo kad se naziv tačno poklapa. */
export async function resolvePlace(input) {
  if (input.a7place) return input.a7place;
  await load();
  const f = fold(input.value.split(',')[0]);
  const x = f && list.find(function (r) { return r.keys.indexOf(f) >= 0; });
  if (!x) return null;
  input.value = x.name + (x.country ? ', ' + x.country : '');
  input.a7place = { name: input.value, lat: x.lat, lon: x.lon, tz: x.tz };
  return input.a7place;
}
