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
  astrology.COLOR_BACKGROUND = '#ffffff';
  astrology.POINTS_COLOR = '#1f1e42';
  astrology.POINTS_TEXT_SIZE = 10;
  astrology.POINTS_STROKE = 1.2;
  astrology.SIGNS_COLOR = '#1f1e42';
  astrology.SIGNS_STROKE = 1.5;
  astrology.CIRCLE_COLOR = '#2d2963';
  astrology.CIRCLE_STRONG = 2;
  astrology.LINE_COLOR = '#2d2963';
  astrology.CUSPS_FONT_COLOR = '#55536f';
  astrology.CUSPS_STROKE = 1;
  astrology.SYMBOL_AXIS_FONT_COLOR = '#c8324a';
  astrology.SYMBOL_AXIS_STROKE = 1.6;

  // Element boje: Vatra=Crveno, Zemlja=Zeleno, Vazduh=Žuto, Voda=Plavo
  astrology.COLOR_ARIES     = '#f2a08f'; // Vatra
  astrology.COLOR_TAURUS    = '#a9cfae'; // Zemlja
  astrology.COLOR_GEMINI    = '#fbd992'; // Vazduh (žuto)
  astrology.COLOR_CANCER    = '#a3cfe4'; // Voda
  astrology.COLOR_LEO       = '#f2a08f'; // Vatra
  astrology.COLOR_VIRGO     = '#a9cfae'; // Zemlja
  astrology.COLOR_LIBRA     = '#fbd992'; // Vazduh (žuto)
  astrology.COLOR_SCORPIO   = '#a3cfe4'; // Voda
  astrology.COLOR_SAGITTARIUS = '#f2a08f'; // Vatra
  astrology.COLOR_CAPRICORN = '#a9cfae'; // Zemlja
  astrology.COLOR_AQUARIUS  = '#fbd992'; // Vazduh (žuto)
  astrology.COLOR_PISCES    = '#a3cfe4'; // Voda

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
    sextile:     { degree: 60, orbit: 6,  color: '#2f7fa8' },
    square:      { degree: 90, orbit: 8,  color: '#c8324a' },
    trine:       { degree: 120, orbit: 8, color: '#2f7fa8' },
    opposition:  { degree: 180, orbit: 10, color: '#c8324a' }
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
