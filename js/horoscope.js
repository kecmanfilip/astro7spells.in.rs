import { attachPlaceSearch, resolvePlace } from './place-search.js';
import { signs as zodiacSigns, signsIn, signGlyphs } from './znaci.js';

const planetNames = {
  Sun: 'Sunce', Moon: 'Mesec', Mercury: 'Merkur', Venus: 'Venera',
  Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn',
  Uranus: 'Uran', Neptune: 'Neptun', Pluto: 'Pluton',
  Chiron: 'Hiron', MeanNode: 'Severni čvor', MeanApogee: 'Lilith',
  Fortune: 'Pars Fortunae',
};

const aspectNames = {
  conjunction: 'Konjunkcija',
  opposition: 'Opozicija',
  trine: 'Trigon',
  square: 'Kvadrat',
  sextile: 'Sekstil',
};

const aspectMeaning = {
  conjunction: 'deluju zajedno i pojačavaju se',
  opposition: 'vuku na dve strane i traže ravnotežu',
  trine: 'lako se slažu, prirodan dar',
  square: 'trenje koje tera na promenu',
  sextile: 'prilika, ako je iskoristiš',
};

const houseTopics = ['ti i izgled', 'novac', 'komunikacija, braća i sestre', 'dom i porodica', 'ljubav i deca', 'posao i zdravlje',
  'partner i brak', 'zajednički novac i krize', 'putovanja i učenje', 'karijera', 'prijatelji i planovi', 'ono što krijemo'];

const aspectSymbols = {
  conjunction: '☌',
  opposition: '☍',
  trine: '△',
  square: '□',
  sextile: '⚹',
};

function getZodiac(degree) {
  const idx = Math.floor(degree / 30) % 12;
  const deg = Math.floor(degree % 30);
  const min = Math.floor(((degree % 30) % 1) * 60);
  return `${zodiacSigns[idx]} ${deg}°${min.toString().padStart(2, "0")}'`;
}

function signIndex(degree) {
  return Math.floor(degree / 30) % 12;
}

function getZodiacSign(degree) {
  return zodiacSigns[signIndex(degree)];
}

// Planet ID mapping for Swiss Ephemeris numeric IDs
const PLANET_IDS = {
  Sun: 0, Moon: 1, Mercury: 2, Venus: 3, Mars: 4,
  Jupiter: 5, Saturn: 6, Uranus: 7, Neptune: 8, Pluto: 9,
  Chiron: 15, MeanNode: 10, MeanApogee: 12,
};

const CalculationFlagSpeed = 256;
const HouseSystemPlacidus = 'P';

let sweInstance = null;
let sweReady = false;
let swePromise = null;

async function getSwe() {
  if (sweInstance && sweReady) return sweInstance;
  if (!window.SwissEphemeris) {
    throw new Error('Swiss Ephemeris nije učitan.');
  }
  if (!swePromise) {
    swePromise = (async function () {
      const swe = new window.SwissEphemeris();
      await swe.init();
      // Precizne tabele stižu sa jsDelivr-a. Ako ne stignu, biblioteka računa ugrađenom metodom
      // (razlika je ispod lučnog minuta), samo Hiron izostane.
      try {
        await Promise.race([
          swe.loadStandardEphemeris(),
          new Promise(function (_, no) { window.setTimeout(function () { no(new Error('spora veza')); }, 12000); })
        ]);
      } catch (e) { console.warn('Tabele nisu učitane, računam ugrađenom metodom.', e); }
      sweInstance = swe;
      sweReady = true;
      return swe;
    })();
    swePromise.catch(function () { swePromise = null; });
  }
  return swePromise;
}

// === TIMEZONE CONVERSION ===
function getTimezoneOffsetMinutes(date, timeZone) {
  const utcFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false
  });
  const tzFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false
  });

  const utcParts = {};
  utcFormatter.formatToParts(date).forEach(p => { utcParts[p.type] = p.value; });
  const tzParts = {};
  tzFormatter.formatToParts(date).forEach(p => { tzParts[p.type] = p.value; });

  const utcHours = parseInt(utcParts.hour, 10);
  const utcMinutes = parseInt(utcParts.minute, 10);
  const tzHours = parseInt(tzParts.hour, 10);
  const tzMinutes = parseInt(tzParts.minute, 10);

  let offsetMinutes = (utcHours * 60 + utcMinutes) - (tzHours * 60 + tzMinutes);
  if (offsetMinutes > 12 * 60) offsetMinutes -= 24 * 60;
  if (offsetMinutes < -12 * 60) offsetMinutes += 24 * 60;

  return offsetMinutes;
}

function localToUTC(year, month, day, hour, minute, timeZone) {
  const localDate = new Date(year, month - 1, day, hour, minute);
  const browserOffset = localDate.getTimezoneOffset(); // minutes (UTC - browser)
  const targetOffset = getTimezoneOffsetMinutes(localDate, timeZone);
  const utcTimestamp = localDate.getTime() - browserOffset * 60000 + targetOffset * 60000;
  return new Date(utcTimestamp);
}

// === FORMA ===
const $ = function (id) { return document.getElementById(id); };
const MONTHS = ['januar', 'februar', 'mart', 'april', 'maj', 'jun', 'jul', 'avgust', 'septembar', 'oktobar', 'novembar', 'decembar'];
const pad = function (n) { return String(n).padStart(2, '0'); };

function setError(group, msg) {
  const box = $('err-' + group);
  box.textContent = msg || '';
  box.hidden = !msg;
  box.closest('.field').classList.toggle('has-error', !!msg);
}

function num(id) {
  const v = $(id).value.trim();
  return /^\d+$/.test(v) ? parseInt(v, 10) : NaN;
}

// Vraća podatke ili null, a uz svako pogrešno polje ispiše šta treba popraviti.
async function readForm() {
  const day = num('birth-day'), month = num('birth-month'), year = num('birth-year');
  const noTime = $('no-time').checked;
  const hour = noTime ? 12 : num('birth-hour'), minute = noTime ? 0 : num('birth-minute');
  let bad = null;
  function fail(group, id, msg) { setError(group, msg); if (!bad) bad = id; }
  ['date', 'time', 'place'].forEach(function (g) { setError(g, ''); });

  const thisYear = new Date().getFullYear();
  if (isNaN(day) || isNaN(month) || isNaN(year)) {
    fail('date', isNaN(day) ? 'birth-day' : isNaN(month) ? 'birth-month' : 'birth-year', 'Upiši dan, mesec i godinu rođenja.');
  } else if (year < 1900 || year > thisYear) {
    fail('date', 'birth-year', 'Godina treba da ima četiri cifre, npr. 1990.');
  } else if (day < 1 || day > new Date(year, month, 0).getDate()) {
    fail('date', 'birth-day', 'Taj dan ne postoji u izabranom mesecu.');
  } else if (new Date(year, month - 1, day) > new Date()) {
    fail('date', 'birth-day', 'Datum rođenja je u budućnosti.');
  }
  if (!noTime && (isNaN(hour) || isNaN(minute) || hour > 23 || minute > 59)) {
    fail('time', isNaN(hour) || hour > 23 ? 'birth-hour' : 'birth-minute', 'Upiši sat od 0 do 23 i minute od 0 do 59, ili označi da ne znaš vreme.');
  }
  const place = await resolvePlace($('city'));
  if (!place) fail('place', 'city', $('city').value.trim() ? 'Izaberi mesto iz liste koja se pojavi dok kucaš.' : 'Upiši mesto rođenja.');

  if (bad) { $(bad).focus(); return null; }
  return { day, month, year, hour, minute, noTime, place };
}

function init() {
  const form = $('calc-form');
  if (!form) return;
  attachPlaceSearch($('city'), $('city-list'));

  // Kad neko krene da popunjava, tiho pripremi proračun da rezultat stigne odmah.
  form.addEventListener('focusin', function () { getSwe().catch(function () {}); }, { once: true });

  $('no-time').addEventListener('change', function () {
    $('time-inputs').hidden = this.checked;
    $('no-time-note').hidden = !this.checked;
    setError('time', '');
  });
  $('city').addEventListener('a7place', function () { setError('place', ''); });
  // Čim neko ispravi polje, poruka o grešci nestaje
  form.addEventListener('input', function (e) {
    const box = e.target.closest('.field') && e.target.closest('.field').querySelector('.err');
    if (box && !box.hidden) setError(box.id.replace('err-', ''), '');
  });
  // Na telefonu podigni polje za mesto, da lista ne ostane iza tastature
  $('city').addEventListener('focus', function () {
    if (window.matchMedia('(max-width: 640px)').matches) this.closest('.field').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Posle dve cifre pređi na sledeće polje
  [['birth-day', 'birth-month'], ['birth-hour', 'birth-minute']].forEach(function (p) {
    $(p[0]).addEventListener('input', function () { if (/^\d{2}$/.test(this.value)) $(p[1]).focus(); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    calculateChart();
  });
  $('calc-again').addEventListener('click', function () {
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('birth-day').focus({ preventScroll: true });
  });
}

// === PARS FORTUNAE ===
function calculateFortune(ascendant, sunDeg, moonDeg, sunHouse) {
  // Day chart: Sun in houses 7-12 (above horizon)
  // Night chart: Sun in houses 1-6 (below horizon)
  const isDay = sunHouse >= 7 && sunHouse <= 12;
  let fortuneDeg;
  if (isDay) {
    fortuneDeg = ascendant + moonDeg - sunDeg;
  } else {
    fortuneDeg = ascendant + sunDeg - moonDeg;
  }
  return ((fortuneDeg % 360) + 360) % 360;
}

function getHouseOfDegree(deg, cusps) {
  for (let i = 0; i < 12; i++) {
    const cuspStart = cusps[i];
    const cuspEnd = cusps[(i + 1) % 12];
    if (cuspEnd > cuspStart) {
      if (deg >= cuspStart && deg < cuspEnd) return i + 1;
    } else {
      // Wrap-around (e.g., cusp 12 to cusp 1)
      if (deg >= cuspStart || deg < cuspEnd) return i + 1;
    }
  }
  return 1;
}

async function calculateChart() {
  const btn = $('calc-submit');
  const input = await readForm();
  if (!input) return;
  const { day, month, year, hour, minute, noTime, place } = input;
  const lat = place.lat, lon = place.lon, timeZone = place.tz;
  btn.disabled = true;
  btn.textContent = 'Računam tvoju kartu...';
  setError('calc', '');
  try {
    const swe = await getSwe();

    // Julian Day from birth location's local time converted to UTC
    const utcDate = localToUTC(year, month, day, hour, minute, timeZone);
    const jd = swe.dateToJulianDay(utcDate);

    // Planet positions
    const planetData = {};
    const planetPositions = {};
    for (const [pName, pId] of Object.entries(PLANET_IDS)) {
      let pos;
      try { pos = swe.calculatePosition(jd, pId, CalculationFlagSpeed); } catch (e) { if (pName === 'Chiron') continue; throw e; }
      planetPositions[pName] = pos;
      planetData[pName] = {
        deg: pos.longitude,
        sign: getZodiacSign(pos.longitude),
        retrograde: pos.longitudeSpeed < 0,
      };
    }

    // Houses
    const houseResult = swe.calculateHouses(jd, lat, lon, HouseSystemPlacidus);
    const cusps = houseResult.cusps.slice(1, 13); // cusps[1..12]
    const ascendant = houseResult.ascendant;
    const mc = houseResult.mc;

    // Pars Fortunae
    const sunHouse = getHouseOfDegree(planetData.Sun.deg, cusps);
    const fortuneDeg = calculateFortune(ascendant, planetData.Sun.deg, planetData.Moon.deg, sunHouse);
    planetData.Fortune = {
      deg: fortuneDeg,
      sign: getZodiacSign(fortuneDeg),
      retrograde: false,
    };

    // Aspects
    const aspects = getAspects(planetPositions);

    // Bez vremena rođenja: Mesec tog dana može da promeni znak, pa proveri početak i kraj dana.
    let moonOther = null;
    if (noTime) {
      const at = function (h, m) {
        return signIndex(swe.calculatePosition(swe.dateToJulianDay(localToUTC(year, month, day, h, m, timeZone)), PLANET_IDS.Moon, CalculationFlagSpeed).longitude);
      };
      const first = at(0, 0), last = at(23, 59);
      if (first !== last) moonOther = [first, last];
    }

    renderResults(input, planetData, cusps, ascendant, mc, aspects, moonOther);
  } catch (err) {
    console.error(err);
    setError('calc', 'Izračunavanje nije uspelo. Proveri internet vezu i pokušaj ponovo.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Izračunaj moju kartu';
  }
}

function getAspects(planetPositions) {
  const aspects = [];
  const aspectDefs = [
    { name: 'conjunction', angle: 0, orb: 10 },
    { name: 'sextile', angle: 60, orb: 6 },
    { name: 'square', angle: 90, orb: 8 },
    { name: 'trine', angle: 120, orb: 8 },
    { name: 'opposition', angle: 180, orb: 10 },
  ];

  const keys = Object.keys(planetPositions);
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const p1 = keys[i];
      const p2 = keys[j];
      const deg1 = planetPositions[p1].longitude;
      const deg2 = planetPositions[p2].longitude;
      const diff = Math.abs(deg1 - deg2);
      const minDiff = Math.min(diff, 360 - diff);

      for (const asp of aspectDefs) {
        const orb = Math.abs(minDiff - asp.angle);
        if (orb <= asp.orb) {
          aspects.push({
            planet1: p1,
            planet2: p2,
            type: asp.name,
            angle: asp.angle,
            orb: parseFloat(orb.toFixed(2)),
          });
          break;
        }
      }
    }
  }
  return aspects;
}

function row(name, value) {
  return '<div class="planet-item"><div class="name">' + name + '</div><div class="value">' + value + '</div></div>';
}

function big(i, title, label, note) {
  return '<article class="big3-card"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (i === null ? '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' : '<path d="' + signGlyphs[i] + '"/>') +
    '</svg><h3>' + title + '</h3><p class="big3-label">' + label + '</p>' + (note ? '<small>' + note + '</small>' : '') + '</article>';
}

function renderResults(input, planetData, cusps, ascendant, mc, aspects, moonOther) {
  const noTime = input.noTime;
  const sunI = signIndex(planetData.Sun.deg), moonI = signIndex(planetData.Moon.deg), ascI = signIndex(ascendant);

  $('res-sub').textContent = input.day + '. ' + MONTHS[input.month - 1] + ' ' + input.year + '.' +
    (noTime ? '' : ' u ' + pad(input.hour) + ':' + pad(input.minute)) + ', ' + input.place.name;

  // 1. Tri najvažnija mesta u karti
  let html = big(sunI, 'Sunce u ' + signsIn[sunI], 'tvoj horoskopski znak');
  html += moonOther
    ? big(moonOther[0], 'Mesec u ' + signsIn[moonOther[0]] + ' ili ' + signsIn[moonOther[1]], 'tvoja osećanja', 'Mesec je tog dana prešao iz jednog znaka u drugi, pa nam za tačan znak treba vreme rođenja.')
    : big(moonI, 'Mesec u ' + signsIn[moonI], 'tvoja osećanja');
  html += noTime
    ? big(null, 'Podznak', 'nije izračunat', 'Za podznak nam treba vreme rođenja. Često piše na otpusnoj listi iz porodilišta ili u izvodu iz matične knjige rođenih.')
    : big(ascI, 'Podznak ' + zodiacSigns[ascI], 'kako te drugi vide');
  $('big3').innerHTML = html;

  // 2. Detalji, zatvoreni dok ih neko ne otvori
  const order = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron', 'MeanNode', 'MeanApogee'];
  if (!noTime) order.push('Fortune');
  $('planets-grid').innerHTML = order.filter(function (k) { return planetData[k]; }).map(function (k) {
    const d = planetData[k];
    return row(planetNames[k] || k, getZodiac(d.deg) + (d.retrograde ? ' <abbr title="retrogradno: planeta sa Zemlje deluje kao da ide unazad">℞</abbr>' : ''));
  }).join('');

  $('houses-details').hidden = noTime;
  if (!noTime) {
    $('houses-grid').innerHTML = cusps.map(function (c, i) { return row((i + 1) + '. kuća: ' + houseTopics[i], getZodiac(c)); }).join('') +
      row('MC, vrh karte: poziv i ugled', getZodiac(mc));
  }

  const shown = aspects
    // Mesec za dan pređe oko 13 stepeni, pa bez vremena njegovi aspekti nisu pouzdani.
    .filter(function (a) { return !noTime || (a.planet1 !== 'Moon' && a.planet2 !== 'Moon'); })
    .sort(function (a, b) { return a.orb - b.orb; });
  $('aspects-count').textContent = shown.length;
  $('aspects-grid').innerHTML = shown.map(function (a) {
    const side = function (k) { return (planetNames[k] || k) + ' <span>u ' + signsIn[signIndex(planetData[k].deg)] + '</span>'; };
    return '<div class="aspect-item"><div class="aspect-symbol" aria-hidden="true">' + (aspectSymbols[a.type] || '') + '</div>' +
      '<div class="aspect-info"><div class="aspect-planets">' + side(a.planet1) + ' i ' + side(a.planet2) + '</div>' +
      '<div class="aspect-type">' + (aspectNames[a.type] || a.type) + ': ' + aspectMeaning[a.type] + '</div></div></div>';
  }).join('');

  // AstroChart
  if (typeof renderChartWithAstroChart === 'function') {
    const data = { planets: {}, cusps };
    const acPlanetMap = {
      Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus',
      Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn',
      Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto',
      Chiron: 'Chiron', MeanNode: 'NNode', MeanApogee: 'Lilith',
    };
    for (const [key, pos] of Object.entries(planetData)) {
      const acKey = acPlanetMap[key];
      if (!acKey) continue;
      data.planets[acKey] = pos.retrograde ? [pos.deg, -1] : [pos.deg];
    }
    if (noTime) { data.noTime = true; data.cusps = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]; }
    renderChartWithAstroChart(data, 'chart-visual');
  }

  // Podaci za poruku i za formu na strani Kontakt. Ostaju u ovom browseru.
  window.a7chart = {
    date: input.day + '.' + input.month + '.' + input.year + '.',
    time: noTime ? '' : pad(input.hour) + ':' + pad(input.minute),
    noTime: noTime,
    city: input.place.name,
    sun: zodiacSigns[sunI],
    moon: moonOther ? '' : zodiacSigns[moonI],
    asc: noTime ? '' : zodiacSigns[ascI]
  };
  try { sessionStorage.setItem('a7_birth', JSON.stringify(window.a7chart)); } catch (e) {}

  const results = $('results');
  results.style.display = 'block';
  document.dispatchEvent(new CustomEvent('a7chart'));
  results.focus({ preventScroll: true });
  results.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

init();
