// Reverse-chronological, human-readable release notes for the site.
// Seeded from the last significant commits on the main branch. Add a
// new entry every meaningful release; the /changelog page renders
// these directly.

export type ChangeTag = 'feature' | 'ledger' | 'perf' | 'a11y' | 'trust' | 'data' | 'fix';

export interface ChangelogEntry {
  date: string;             // ISO date, YYYY-MM-DD
  version?: string;         // optional label (e.g. "v2.6")
  title: string;
  tags: ChangeTag[];
  highlights: string[];
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    date: '2026-12-14',
    version: '3.3',
    title: 'Watchlist, Correlation Lab, Reports, Data Sources and Embed Gallery upgrades',
    tags: ['feature', 'trust', 'a11y', 'fix'],
    highlights: [
      'Watchlist: monthly measures, five starter lists, alerts on the homepage and as browser notifications while the site is open, changes since your last visit, and share links, export and import',
      'Correlation Lab: a plain-English summary, likely ranges and small-sample warnings, a yearly-changes mode, a rolling ten-year view, 6- and 12-metric matrices and links to the Domino Ledger\u2019s graded evidence',
      'Reports: four templates, written highlights and summary statistics for each metric, multi-page PDFs with title and sources pages, and saved reports',
      'Data Sources: live upstream status, a freshness timeline, licences, one-click citations, the pages that use each dataset and coverage by country',
      'Embed Gallery: climate and energy charts, Domino Ledger pressure gauges and policy uncertainty, per-card customisation, responsive embeds that size themselves, and oEmbed support',
      'Fixed five gallery embeds that pointed at the wrong data; older embed links with loose country or metric names now work',
    ],
  },
  {
    date: '2026-12-06',
    version: '3.2',
    title: 'Domino Ledger',
    tags: ['ledger', 'feature', 'data', 'trust'],
    highlights: [
      '/domino-ledger: eight chapters on how economic shocks and political events cause each other, in both directions',
      'A cause-and-effect map of 76 graded links between 36 factors, each with how it works, how long it takes, which regimes it applies to and where it failed to happen, plus a path finder',
      'Ten step-by-step dominoes with forks, circuit breakers, a reverse mode and a guess-the-next-domino quiz',
      'Sixteen case studies from Weimar Germany to Sri Lanka, each with a dated timeline, the data around the event and what the simple story leaves out',
      'New monthly measures: food prices, the IMF social unrest index, economic policy uncertainty, ten-year bond yields, coup attempts and battle deaths',
      'Pressure gauges for every country and a table of elections in the next 18 months; readings are never combined into a risk score',
      'A Domino Ledger card on every country and political profile, and a new guide: How Economics and Politics Cause Each Other',
    ],
  },
  {
    date: '2026-10-30',
    version: '3.1',
    title: 'Insights, editor\u2019s summaries and editorial policy',
    tags: ['feature', 'trust'],
    highlights: [
      'New Insights section with dated analysis pieces, starting with an October 2026 elections roundup and a look at where the world stands on human development',
      'Every ledger and major dashboard now opens with an editor\u2019s summary: what the page shows, why it matters and what changed',
      'Guides show when they were published and last revised',
      'Country profiles open with a written at-a-glance summary of each country\u2019s government and development record',
      'A new editorial policy explains how sources are chosen, how data is labelled and reviewed, and how to report a correction',
      'The Politics Ledger\u2019s latest results now scroll as a ticker that pauses on hover',
    ],
  },
  {
    date: '2026-10-30',
    version: '3.0',
    title: 'Development Ledger',
    tags: ['ledger', 'feature', 'data', 'trust'],
    highlights: [
      'The Development Index page is now the Development Ledger: thirteen chapters on human development across 47 economies, with a guided tour and chapter menu',
      'Official UNDP Human Development Index, inequality-adjusted HDI, gender indices and planet-adjusted HDI replace the homemade score',
      'An animated wealth-and-health bubble chart from 1960, eight paired development stories, and the biggest HDI risers and fallers',
      'Poverty at the new $3.00, $4.20 and $8.30 lines, the prosperity gap, multidimensional poverty, and SDG progress projected to 2030',
      'A development profile for every country with peers, years behind the leader and trend projections',
      'Where does your income stand? A global income calculator built on the World Bank distribution of 8 billion people',
      'Gini over time, income shares by fifth, the Palma ratio and the Great Gatsby curve move to the Inequality Ledger, now eleven chapters',
      'Build-your-own development index with shareable weights, and three new development embed widgets',
    ],
  },
  {
    date: '2026-10-29',
    version: '2.9',
    title: 'Politics Ledger v2',
    tags: ['ledger', 'feature', 'data', 'trust'],
    highlights: [
      'Leaders since 1945 for all 47 countries: a timeline of every head of state and government, with turnover and coup counts',
      'National vote shares over time, with contested elections clearly marked',
      'Checks and balances: eight institutional constraints scored per country, plus a power-concentration ranking',
      'Politics and prosperity: how governance relates to income, growth, inflation, debt, inequality and life expectancy',
      'Who leads: women leaders, ages, routes to power and tenure',
      'Find your political match: a twelve-question quiz that places you among parties and governments worldwide',
      'What changed: a log of leadership changes and elections from the past year, plus per-field freshness banners',
      'Politics embed widgets, two new Learn lessons, and a Wikidata cross-check for every leader',
    ],
  },
  {
    date: '2026-10-29',
    version: '2.8',
    title: 'Politics Ledger',
    tags: ['ledger', 'feature', 'data'],
    highlights: [
      '/politics-ledger: nine chapters on who governs 47 countries and how',
      'Regime world map with layers for system of government and six governance indices',
      'Leadership table, ideological compass, election calendar and governance scorecard with live World Bank WGI',
      'Fifty years of V-Dem democracy readings and thirteen political traditions explained',
      'A political profile for every country: parliament hemicycle, party landscape, history timeline, political culture and founding philosophy',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.7',
    title: 'Community & extras — Wave 7',
    tags: ['feature'],
    highlights: [
      '/changelog page with searchable release history',
      'Cite-this-page dropdown (APA, MLA, Chicago, BibTeX, URL)',
      '/embed-gallery showcasing the six most-embedded charts',
      '/simulator historical presets: Replay 2008, 1973 oil shock, 2020 COVID, 2022 Ukraine shock',
      '/correlation-lab: pick any two metrics, lag by N years, Pearson coefficient + scatter',
      'Anomaly banner on the Dashboard flags 3 most-anomalous readings vs 5-year mean',
      'Defence Ledger guided tour walks readers through all 8 chapters',
      '/learn PDF export button prints every lesson body in a single view',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.6',
    title: 'Accessibility — Wave 6',
    tags: ['a11y'],
    highlights: [
      'Colour-blind palette toggle (default, deuteranopia, protanopia, tritanopia) in the Navbar Info menu',
      'usePalette semantic layer so future chart edits stay palette-agnostic',
      'ChartA11yCaption: screen-reader summary announces top / median / bottom for every headline chart',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.5',
    title: 'Performance — Wave 5',
    tags: ['perf'],
    highlights: [
      'next/image swap for the site logo (AVIF/WebP negotiation, preload)',
      'ISR revalidate = 3600 on all 10 ledger routes for faster cold TTFB',
      'LazyMount + IntersectionObserver defers chapters 7 & 8 of every ledger until scrolled',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.4',
    title: 'Trust rollout — Wave 4',
    tags: ['trust'],
    highlights: [
      'ChartMeta stamps ("Updated X · source: Y") on every ledger hero',
      'DataQualityBadge flags: estimate, curated, frozen, revised',
      'qualityFlags registry populated for WGI governance, SIPRI fallback, IMF WEO',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.3',
    title: 'Personalisation — Wave 3',
    tags: ['feature'],
    highlights: [
      'Save-to-watchlist ★ chip on country profile metrics',
      'Site-wide exploration progress badge (X/24 pages visited)',
      'RouteTracker persists visited routes locally with reset option',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.2',
    title: 'Navigation & discoverability — Wave 2',
    tags: ['feature'],
    highlights: [
      'Cmd/Ctrl-K global command palette indexes pages, countries, metrics',
      'Navbar split into Ledgers vs Analysis dropdowns',
      'Breadcrumbs on every ledger page',
      'RelatedPages chip row for cross-ledger discovery',
    ],
  },
  {
    date: '2026-08-13',
    version: '2.1',
    title: 'Health, Energy & Labour Ledgers — Wave 1',
    tags: ['ledger', 'data'],
    highlights: [
      'Health Ledger: 8 chapters on spend vs outcomes, pandemic readiness, mental health, disease burden',
      'Energy Ledger: electricity mix, storage build-out, LNG flows, nuclear status, capacity factors',
      'Labour Ledger: wages, unions, informal work, demographic cliff, AI displacement, gender gap',
      'CountryBrief cross-ledger card + printable country brief',
      'Cache version bumped to 31 for the fuller country roster',
    ],
  },
  {
    date: '2026-07-30',
    version: '2.0',
    title: 'Learn starter guide',
    tags: ['feature'],
    highlights: [
      'Interactive /learn curriculum: hero, six mini-widgets, quizzes, printable certificate',
      'Homepage LearnBanner promotes the guide for a 13+ audience',
      'Top-level Navbar entry',
    ],
  },
  {
    date: '2026-07-15',
    title: 'AI Ledger + Vercel-build hardening',
    tags: ['ledger', 'fix'],
    highlights: [
      'AI/Technology Ledger with 8 chapters and Stanford AI Index / Epoch AI curated data',
      'Fix Vercel build: correct tariffRate field name in Trade Ledger; exclude vitest config from Next tsconfig',
    ],
  },
  {
    date: '2026-07-01',
    title: 'Debt, Migration, Trade ledgers + testing scaffold',
    tags: ['ledger', 'data'],
    highlights: [
      'Debt Ledger expanded from single drill-down into 8-chapter epic',
      'Migration Ledger with WB remittance/refugee data + UNHCR/DESA snapshots',
      'Trade Ledger with curated tariff/shipping/agreements data',
      'Vitest scaffold + unit tests for shared utils',
      'Server-side proxy caching, chart CSV/JSON download, health probe API',
    ],
  },
];
