import type { CountryKey } from '../utils/countryMappings';

export type EmbedLedger = 'politics' | 'development' | 'domino';
export type EmbedWidget =
  | 'regime-map' | 'hemicycle' | 'elections'
  | 'bubble' | 'hdi-map' | 'profile-card'
  | 'gauges' | 'epu';

export const EMBED_WIDGETS: Record<EmbedLedger, readonly EmbedWidget[]> = {
  politics: ['regime-map', 'hemicycle', 'elections'],
  development: ['bubble', 'hdi-map', 'profile-card'],
  domino: ['gauges', 'epu'],
};

export const EMBED_WIDGET_TITLES: Record<EmbedWidget, string> = {
  'regime-map': 'Political regimes of the world',
  hemicycle: 'Parliament hemicycle',
  elections: 'Upcoming national elections',
  bubble: 'Wealth and health bubble chart',
  'hdi-map': 'Human development map',
  'profile-card': 'Development profile card',
  gauges: 'Pressure gauges',
  epu: 'Economic Policy Uncertainty',
};

/** Widgets that read ?country= (a country slug). */
export const COUNTRY_WIDGETS: readonly EmbedWidget[] = ['hemicycle', 'profile-card', 'gauges'];

/** Chart periods offered by the gallery customiser, in years; "0" means all years. */
export const EMBED_PERIODS = ['5', '10', '15', '20', '0'] as const;

export interface EmbedRecipe {
  id: string;
  title: string;
  description: string;
  /** Chart recipes: a key from ALL_METRICS and site country keys. */
  metric?: string;
  countries?: CountryKey[];
  period?: string;
  /** Widget recipes. */
  ledger?: EmbedLedger;
  widget?: EmbedWidget;
  /** Country slug for widgets that take one, e.g. "germany". */
  country?: string;
  year?: string;
  theme: 'light' | 'dark';
  width: number;
  height: number;
}

export const EMBED_RECIPES: EmbedRecipe[] = [
  {
    id: 'g7-gdp-growth',
    title: 'G7 GDP growth',
    description: 'Ten-year line chart of real GDP growth across the G7. Solid all-rounder for economics blogs.',
    metric: 'gdpGrowth',
    countries: ['USA', 'UK', 'Japan', 'Germany', 'France', 'Italy', 'Canada'],
    period: '10',
    theme: 'light',
    width: 640,
    height: 400,
  },
  {
    id: 'inflation-emerging',
    title: 'Emerging-market inflation',
    description: 'Inflation in six of the largest emerging economies. Useful for macro newsrooms.',
    metric: 'inflationRates',
    countries: ['Brazil', 'India', 'China', 'Mexico', 'Turkey', 'Indonesia'],
    period: '15',
    theme: 'light',
    width: 640,
    height: 400,
  },
  {
    id: 'unemployment-eu',
    title: 'Euro-area unemployment',
    description: 'Unemployment rate across the four biggest euro-area economies. Ideal for policy briefs.',
    metric: 'unemploymentRates',
    countries: ['Germany', 'France', 'Italy', 'Spain'],
    period: '20',
    theme: 'light',
    width: 640,
    height: 400,
  },
  {
    id: 'interest-superpowers',
    title: 'Major policy rates',
    description: 'Central bank policy rates in the US, UK, Japan and China side by side. Ships in dark mode by default.',
    metric: 'interestRates',
    countries: ['USA', 'UK', 'Japan', 'China'],
    period: '10',
    theme: 'dark',
    width: 640,
    height: 420,
  },
  {
    id: 'debt-heavy-hitters',
    title: 'Debt heavy-hitters',
    description: 'Government debt as a share of GDP for Japan, Italy, the USA, France and Spain. High-contrast dark theme.',
    metric: 'governmentDebt',
    countries: ['Japan', 'Italy', 'USA', 'France', 'Spain'],
    period: '20',
    theme: 'dark',
    width: 640,
    height: 420,
  },
  {
    id: 'current-account',
    title: 'Current account balances',
    description: 'Surpluses and deficits as a share of GDP for China, Germany, Japan, the USA and the UK. Good for trade and FX coverage.',
    metric: 'currentAccount',
    countries: ['China', 'Germany', 'Japan', 'USA', 'UK'],
    period: '15',
    theme: 'light',
    width: 640,
    height: 400,
  },
  {
    id: 'climate-co2-per-person',
    title: 'CO2 per person',
    description: 'Carbon dioxide emissions per person in the largest emitters. A clear starting point for climate coverage.',
    metric: 'co2Emissions',
    countries: ['USA', 'China', 'India', 'Germany', 'UK', 'Japan'],
    period: '20',
    theme: 'light',
    width: 640,
    height: 400,
  },
  {
    id: 'energy-renewables',
    title: 'Renewable energy share',
    description: 'Renewables as a share of final energy use, from hydro-rich Sweden and Brazil to coal-heavy India and China.',
    metric: 'renewableEnergy',
    countries: ['Sweden', 'Brazil', 'Germany', 'USA', 'China', 'India'],
    period: '20',
    theme: 'light',
    width: 640,
    height: 400,
  },
  {
    id: 'energy-coal-power',
    title: 'Electricity from coal',
    description: 'Share of electricity generated from coal. Tracks the energy transition in the biggest coal users. Dark theme.',
    metric: 'elecFromCoal',
    countries: ['SouthAfrica', 'India', 'China', 'Poland', 'USA', 'Germany'],
    period: '20',
    theme: 'dark',
    width: 640,
    height: 420,
  },
  {
    id: 'politics-regime-map',
    title: 'World regime map',
    description: 'Liberal democracies to closed autocracies across 47 countries, from the Politics Ledger.',
    ledger: 'politics',
    widget: 'regime-map',
    theme: 'light',
    width: 720,
    height: 520,
  },
  {
    id: 'politics-hemicycle',
    title: 'Parliament hemicycle',
    description: 'Seat-by-seat view of a national parliament. Change ?country= to any profiled country, e.g. germany or india.',
    ledger: 'politics',
    widget: 'hemicycle',
    country: 'germany',
    theme: 'light',
    width: 640,
    height: 460,
  },
  {
    id: 'politics-elections',
    title: 'Election calendar',
    description: 'Upcoming national elections with dates and offices at stake. Dark theme for newsroom dashboards.',
    ledger: 'politics',
    widget: 'elections',
    theme: 'dark',
    width: 640,
    height: 520,
  },
  {
    id: 'development-bubble',
    title: 'Wealth and health bubble chart',
    description: 'Gapminder-style animation of income against life expectancy since 1960, from the Development Ledger. Set ?year= to open on a given year.',
    ledger: 'development',
    widget: 'bubble',
    year: '1980',
    theme: 'light',
    width: 720,
    height: 560,
  },
  {
    id: 'development-hdi-map',
    title: 'Human development map',
    description: 'UNDP Human Development Index on a world map, switchable to inequality-adjusted HDI, income, life expectancy and poverty.',
    ledger: 'development',
    widget: 'hdi-map',
    theme: 'light',
    width: 720,
    height: 560,
  },
  {
    id: 'development-profile-card',
    title: 'Development profile card',
    description: 'HDI, world rank, life expectancy, schooling and income for one country with a 1990-2023 trend. Change ?country= to any profiled country.',
    ledger: 'development',
    widget: 'profile-card',
    country: 'india',
    theme: 'dark',
    width: 480,
    height: 340,
  },
  {
    id: 'domino-gauges',
    title: 'Pressure gauges',
    description: 'Misery index, unrest, policy uncertainty, food prices and more for one country, from the Domino Ledger. Change ?country= to any country.',
    ledger: 'domino',
    widget: 'gauges',
    country: 'uk',
    theme: 'light',
    width: 720,
    height: 640,
  },
  {
    id: 'domino-epu',
    title: 'Policy uncertainty',
    description: 'Monthly Economic Policy Uncertainty index since 2000 with major political events marked. Readers can toggle countries.',
    ledger: 'domino',
    widget: 'epu',
    theme: 'dark',
    width: 720,
    height: 560,
  },
];

export interface EmbedCustomisation {
  theme?: 'light' | 'dark';
  country?: string;
  period?: string;
}

/** A recipe with the reader's gallery choices applied. */
export function customiseRecipe(r: EmbedRecipe, c: EmbedCustomisation): EmbedRecipe {
  return {
    ...r,
    theme: c.theme ?? r.theme,
    ...(r.widget && COUNTRY_WIDGETS.includes(r.widget) && c.country ? { country: c.country } : {}),
    ...(!r.widget && c.period ? { period: c.period } : {}),
  };
}

/** postMessage type the embed layout sends with its content height. */
export const EMBED_HEIGHT_MESSAGE = 'gei-embed-height';

/** Fixed-size and responsive paste-in code for a recipe served from `origin`. */
export function embedSnippets(origin: string, r: EmbedRecipe): { fixed: string; responsive: string } {
  const src = `${origin}${recipePath(r)}`.replace(/&/g, '&amp;');
  const title = r.title.replace(/"/g, '&quot;');
  const border = r.theme === 'dark' ? '#374151' : '#e5e7eb';
  const fixed = `<iframe src="${src}" title="${title}" width="${r.width}" height="${r.height}" loading="lazy" style="border: 1px solid ${border}; border-radius: 8px;"></iframe>`;
  const responsive = [
    `<iframe src="${src}" title="${title}" data-gei-embed width="100%" height="${r.height}" loading="lazy" style="display: block; width: 100%; max-width: ${r.width}px; border: 1px solid ${border}; border-radius: 8px;"></iframe>`,
    '<script>',
    `window.addEventListener("message", function (e) {`,
    `  if (e.origin !== "${origin}" || !e.data || e.data.type !== "${EMBED_HEIGHT_MESSAGE}") return;`,
    `  var h = Number(e.data.height);`,
    `  if (!(h > 0 && h < 5000)) return;`,
    `  document.querySelectorAll("iframe[data-gei-embed]").forEach(function (f) {`,
    `    if (f.contentWindow === e.source) f.style.height = h + "px";`,
    `  });`,
    `});`,
    '</script>',
  ].join('\n');
  return { fixed, responsive };
}

/** Recipe counts by kind, for the gallery intro. */
export function recipeCounts(recipes: EmbedRecipe[] = EMBED_RECIPES): Record<'chart' | EmbedLedger, number> {
  const out = { chart: 0, politics: 0, development: 0, domino: 0 };
  for (const r of recipes) out[r.widget ? r.ledger ?? 'politics' : 'chart'] += 1;
  return out;
}

/** Path and query for a recipe's embed page, without the origin. */
export function recipePath(r: EmbedRecipe): string {
  if (r.widget) {
    const params = new URLSearchParams({
      ...(r.country ? { country: r.country } : {}),
      ...(r.year ? { year: r.year } : {}),
      theme: r.theme,
    });
    return `/embed/${r.ledger ?? 'politics'}/${r.widget}?${params.toString()}`;
  }
  const params = new URLSearchParams({
    metric: r.metric ?? '',
    countries: (r.countries ?? []).join(','),
    period: r.period ?? '10',
    theme: r.theme,
  });
  return `/embed/chart?${params.toString()}`;
}
