// Adapter: konvertuje Swiss Ephemeris podatke u AstroChart format
// AstroChart: https://github.com/Kibo/AstroChart (MIT License)

function renderChartWithAstroChart(data, containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';

  if (typeof astrology === 'undefined') {
    console.warn('AstroChart nije učitan.');
    return;
  }

  // === Global AstroChart styling ===
  astrology.COLOR_BACKGROUND = '#faf9ff';
  astrology.POINTS_COLOR = '#1e1b2e';
  astrology.POINTS_TEXT_SIZE = 10;
  astrology.POINTS_STROKE = 1.2;
  astrology.SIGNS_COLOR = '#1e1b2e';
  astrology.SIGNS_STROKE = 1.5;
  astrology.CIRCLE_COLOR = '#dc2626';
  astrology.CIRCLE_STRONG = 2;
  astrology.LINE_COLOR = '#dc2626';
  astrology.CUSPS_FONT_COLOR = '#dc2626';
  astrology.CUSPS_STROKE = 1;
  astrology.SYMBOL_AXIS_FONT_COLOR = '#dc2626';
  astrology.SYMBOL_AXIS_STROKE = 1.6;

  // Element boje: Vatra=Crveno, Zemlja=Zeleno, Vazduh=Žuto, Voda=Plavo
  astrology.COLOR_ARIES     = '#e74c3c'; // Vatra
  astrology.COLOR_TAURUS    = '#27ae60'; // Zemlja
  astrology.COLOR_GEMINI    = '#f1c40f'; // Vazduh (žuto)
  astrology.COLOR_CANCER    = '#3498db'; // Voda
  astrology.COLOR_LEO       = '#e74c3c'; // Vatra
  astrology.COLOR_VIRGO     = '#27ae60'; // Zemlja
  astrology.COLOR_LIBRA     = '#f1c40f'; // Vazduh (žuto)
  astrology.COLOR_SCORPIO   = '#3498db'; // Voda
  astrology.COLOR_SAGITTARIUS = '#e74c3c'; // Vatra
  astrology.COLOR_CAPRICORN = '#27ae60'; // Zemlja
  astrology.COLOR_AQUARIUS  = '#f1c40f'; // Vazduh (žuto)
  astrology.COLOR_PISCES    = '#3498db'; // Voda

  // Rebuild COLORS_SIGNS array with current values to ensure overrides stick
  astrology.COLORS_SIGNS = [
    astrology.COLOR_ARIES, astrology.COLOR_TAURUS, astrology.COLOR_GEMINI,
    astrology.COLOR_CANCER, astrology.COLOR_LEO, astrology.COLOR_VIRGO,
    astrology.COLOR_LIBRA, astrology.COLOR_SCORPIO, astrology.COLOR_SAGITTARIUS,
    astrology.COLOR_CAPRICORN, astrology.COLOR_AQUARIUS, astrology.COLOR_PISCES
  ];

  // Aspekti: harmonijski = plavo, disharmonijski = crveno
  astrology.ASPECTS = {
    conjunction: { degree: 0,  orbit: 10, color: 'transparent' },
    sextile:     { degree: 60, orbit: 6,  color: '#3498db' },
    square:      { degree: 90, orbit: 8,  color: '#e74c3c' },
    trine:       { degree: 120, orbit: 8, color: '#3498db' },
    opposition:  { degree: 180, orbit: 10, color: '#e74c3c' }
  };

  // === Oznake pored planeta: ceo stepen i ℞ za retrogradne ===
  // Biblioteka upisuje i slova dostojanstva (r, d, e), koja početniku ništa ne znače.
  const originalPosition = astrology.utils.getDescriptionPosition;
  astrology.utils.getDescriptionPosition = function (point, texts) {
    const p = data.planets[point.name];
    const label = p ? [Math.floor(p[0] % 30) + '°'] : [texts[0]];
    if (texts[1] === 'R') label.push('℞');
    return originalPosition.call(this, point, label);
  };

  // === Chart data ===
  const chartData = {
    planets: data.planets || {},
    cusps: data.cusps || [],
  };

  // === Render ===
  const chart = new astrology.Chart(containerId, 520, 520);
  const radix = chart.radix(chartData);
  radix.aspects();

  astrology.utils.getDescriptionPosition = originalPosition;

  // === Post-render custom elements ===
  const svg = container.querySelector('svg');
  if (svg) {
    // Crtež se prilagođava širini ekrana
    svg.setAttribute('viewBox', '0 0 520 520');
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.removeAttribute('style');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Crtež natalne karte');
    if (data.noTime) {
      // Bez vremena rođenja nema kuća ni podznaka, pa se te linije ne crtaju
      svg.querySelectorAll('[id$="-cusps"], [id$="-axis"]').forEach(function (el) { el.remove(); });
    }
    // 1. Zodiac color fallback
    const colorMap = {
      'astrology-sign-0': astrology.COLOR_ARIES,
      'astrology-sign-1': astrology.COLOR_TAURUS,
      'astrology-sign-2': astrology.COLOR_GEMINI,
      'astrology-sign-3': astrology.COLOR_CANCER,
      'astrology-sign-4': astrology.COLOR_LEO,
      'astrology-sign-5': astrology.COLOR_VIRGO,
      'astrology-sign-6': astrology.COLOR_LIBRA,
      'astrology-sign-7': astrology.COLOR_SCORPIO,
      'astrology-sign-8': astrology.COLOR_SAGITTARIUS,
      'astrology-sign-9': astrology.COLOR_CAPRICORN,
      'astrology-sign-10': astrology.COLOR_AQUARIUS,
      'astrology-sign-11': astrology.COLOR_PISCES,
    };
    for (const [id, color] of Object.entries(colorMap)) {
      const el = svg.querySelector(`[id*="${id}"]`);
      if (el) {
        el.setAttribute('fill', color);
        el.style.fill = color;
      }
    }
  }
}
