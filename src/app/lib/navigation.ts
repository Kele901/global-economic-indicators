// Site navigation. The Navbar renders these groups, and the grouped sections
// with a `hub` also get an index page (/ledgers, /analysis, /explore, /tools)
// so every destination is reachable from a plain link.

export interface NavLink {
  href: string;
  label: string;
  description?: string;
}

export interface NavGroup {
  label: string;
  /** Hub page that lists this group's links. */
  hub?: { href: string; title: string; intro: string };
  children: NavLink[];
}

export const NAV_TOP_LINKS: NavLink[] = [
  { href: '/', label: 'Dashboard' },
  { href: '/compare', label: 'Compare' },
  { href: '/global-heatmap', label: 'Heatmap' },
  { href: '/learn', label: 'Learn' },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Ledgers',
    hub: {
      href: '/ledgers',
      title: 'Ledgers',
      intro:
        'Long-form, chaptered reports on a single theme. Each ledger combines official statistics with written analysis of what the numbers show and where they fall short.',
    },
    children: [
      { href: '/politics-ledger', label: 'Politics Ledger', description: 'Leaders, ruling parties, systems of government, elections and democracy scores for 47 countries.' },
      { href: '/domino-ledger', label: 'Domino Ledger', description: 'How economic shocks and political events cause each other: a cause-and-effect map, step-by-step dominoes and 16 case studies.' },
      { href: '/development', label: 'Development Ledger', description: 'Human development, poverty and living standards from UNDP and World Bank data.' },
      { href: '/inequality', label: 'Inequality Ledger', description: 'Income and wealth distribution, Gini coefficients and top income shares.' },
      { href: '/defense-ledger', label: 'Defence Ledger', description: 'Military spending, arms trade and the trade-off with education budgets.' },
      { href: '/climate-ledger', label: 'Climate Ledger', description: 'CO₂ emissions, the electricity mix and air pollution across major economies.' },
      { href: '/trade-ledger', label: 'Trade Ledger', description: 'Exports, imports, current accounts, tariffs and shipping costs.' },
      { href: '/migration-ledger', label: 'Migration Ledger', description: 'Remittances, migrant stocks, net migration and refugee flows.' },
      { href: '/debt', label: 'Debt Ledger', description: 'Government debt, debt service, budget balances and sovereign ratings.' },
      { href: '/ai-ledger', label: 'AI Ledger', description: 'Frontier compute, model releases, chip capacity, investment, talent and regulation.' },
      { href: '/health-ledger', label: 'Health Ledger', description: 'Health spending, life expectancy, preparedness and the shifting burden of disease.' },
      { href: '/energy-ledger', label: 'Energy Ledger', description: 'Electricity mix, battery storage, LNG flows, nuclear reactors and hydrocarbon reserves.' },
      { href: '/labor-ledger', label: 'Labour Ledger', description: 'Wages, unions, informal work, demographics and youth unemployment.' },
      { href: '/resources', label: 'Resource Atlas', description: 'Oil, gas, metals and farm commodities: prices, super-cycles, reserves and production.' },
    ],
  },
  {
    label: 'Analysis',
    hub: {
      href: '/analysis',
      title: 'Analysis',
      intro:
        'Interactive tools for testing relationships between indicators: policy rates, forecasts, scenarios, correlations and the business cycle.',
    },
    children: [
      { href: '/monetary-policy', label: 'Monetary Policy', description: 'Central bank policy rates, real rates and the stance of monetary policy.' },
      { href: '/outlook', label: 'Forecasts & Outlook', description: 'IMF and consensus projections for growth, inflation and current accounts, with accuracy scoring.' },
      { href: '/simulator', label: 'Scenario Simulator', description: 'Model shocks to interest rates, inflation, exchange rates and GDP.' },
      { href: '/correlation-lab', label: 'Correlation Lab', description: 'Pick two indicators, add a lag, and measure the correlation across countries.' },
      { href: '/trade-network', label: 'Trade Network', description: 'An interactive network of bilateral trade relationships.' },
      { href: '/economic-gravity', label: 'Economic Centre of Gravity', description: "How the world economy's centre of gravity has moved over 2,000 years." },
      { href: '/economic-cycles', label: 'Economic Cycles', description: 'Expansions, recessions, debt super-cycles and financial crises over time.' },
    ],
  },
  {
    label: 'Explore',
    hub: {
      href: '/explore',
      title: 'Explore',
      intro: 'Thematic explorers for currencies, trade, prices, technology and culture.',
    },
    children: [
      { href: '/currency-hierarchy', label: 'Currency Hierarchy', description: 'Currency strength, reserve shares, real exchange rates and safe havens.' },
      { href: '/trading-places', label: 'Trading Places', description: 'Trade flows, bilateral balances and export composition.' },
      { href: '/inflation', label: 'Inflation', description: 'Consumer price inflation, its drivers and the cost of living.' },
      { href: '/technology', label: 'Technology', description: 'R&D spending, patents, high-tech exports, venture capital and innovation rankings.' },
      { href: '/cultural-capital', label: 'Cultural Capital', description: 'Heritage sites, creative industries and cultural trade.' },
    ],
  },
  {
    label: 'Tools',
    hub: {
      href: '/tools',
      title: 'Tools',
      intro: 'Calculators, alerts, reports and embeddable charts built on the same data as the rest of the site.',
    },
    children: [
      { href: '/inflation-calculator', label: 'Inflation Calculator', description: 'See how inflation has changed the value of money over time.' },
      { href: '/development/where-do-you-stand', label: 'Global Income Calculator', description: 'Find where an income ranks in the global distribution.' },
      { href: '/watchlist', label: 'Watchlist', description: 'Pin countries and indicators to follow across visits. Stored in your browser.' },
      { href: '/reports', label: 'Report Builder', description: 'Build a printable report for the countries and indicators you choose.' },
      { href: '/embed-builder', label: 'Embed Builder', description: 'Configure a chart and copy the code to embed it on your own site.' },
      { href: '/embed-gallery', label: 'Embed Gallery', description: 'Ready-made embeddable charts with copy-and-paste code.' },
    ],
  },
  {
    label: 'Info',
    children: [
      { href: '/insights', label: 'Insights' },
      { href: '/guides', label: 'Guides' },
      { href: '/glossary', label: 'Glossary' },
      { href: '/data-sources', label: 'Data Sources' },
      { href: '/changelog', label: 'Changelog' },
      { href: '/about', label: 'About' },
    ],
  },
];

export function getHubGroup(href: string): NavGroup & { hub: NonNullable<NavGroup['hub']> } {
  const group = NAV_GROUPS.find(g => g.hub?.href === href);
  if (!group?.hub) throw new Error(`No navigation hub at ${href}`);
  return group as NavGroup & { hub: NonNullable<NavGroup['hub']> };
}
