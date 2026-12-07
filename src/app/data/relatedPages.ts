// Curated adjacency map for the RelatedPages chip row. Powers the
// "related content" chips at the bottom of ledger + explore pages.
// Order matters — first-listed = most relevant.

export const RELATED_PAGES: Record<string, { href: string; label: string }[]> = {
  '/domino-ledger': [
    { href: '/politics-ledger',  label: 'Politics Ledger' },
    { href: '/debt',             label: 'Debt Ledger' },
    { href: '/inflation',        label: 'Inflation & Cost of Living' },
    { href: '/correlation-lab',  label: 'Correlation Lab' },
    { href: '/resources',        label: 'Resource Atlas' },
    { href: '/guides/political-economy-cause-and-effect', label: 'How Economics and Politics Cause Each Other' },
  ],
  '/politics-ledger': [
    { href: '/domino-ledger',    label: 'Domino Ledger' },
    { href: '/defense-ledger',   label: 'Defence Ledger' },
    { href: '/development',      label: 'Development Ledger' },
    { href: '/inequality',       label: 'Inequality Ledger' },
    { href: '/cultural-capital', label: 'Cultural Capital' },
  ],
  '/defense-ledger': [
    { href: '/politics-ledger',  label: 'Politics Ledger' },
    { href: '/trade-ledger',     label: 'Trade Ledger' },
    { href: '/ai-ledger',        label: 'AI Ledger' },
    { href: '/energy-ledger',    label: 'Energy Ledger' },
    { href: '/debt',             label: 'Debt Ledger' },
  ],
  '/climate-ledger': [
    { href: '/energy-ledger',    label: 'Energy Ledger' },
    { href: '/health-ledger',    label: 'Health Ledger' },
    { href: '/resources',        label: 'Resource Atlas' },
    { href: '/migration-ledger', label: 'Migration Ledger' },
  ],
  '/trade-ledger': [
    { href: '/trade-network',    label: 'Trade Network' },
    { href: '/economic-gravity', label: 'Economic Centre of Gravity' },
    { href: '/defense-ledger',   label: 'Defence Ledger' },
    { href: '/resources',        label: 'Resource Atlas' },
  ],
  '/migration-ledger': [
    { href: '/labor-ledger',     label: 'Labour Ledger' },
    { href: '/climate-ledger',   label: 'Climate Ledger' },
    { href: '/inequality',       label: 'Inequality Ledger' },
    { href: '/cultural-capital', label: 'Cultural Capital' },
  ],
  '/debt': [
    { href: '/monetary-policy',  label: 'Monetary Policy' },
    { href: '/trade-ledger',     label: 'Trade Ledger' },
    { href: '/simulator',        label: 'Scenario Simulator' },
    { href: '/outlook',          label: 'Forecasts & Outlook' },
    { href: '/domino-ledger',    label: 'Domino Ledger' },
  ],
  '/ai-ledger': [
    { href: '/labor-ledger',     label: 'Labour Ledger' },
    { href: '/technology',       label: 'Technology' },
    { href: '/energy-ledger',    label: 'Energy Ledger' },
    { href: '/defense-ledger',   label: 'Defence Ledger' },
  ],
  '/health-ledger': [
    { href: '/labor-ledger',     label: 'Labour Ledger' },
    { href: '/climate-ledger',   label: 'Climate Ledger' },
    { href: '/inequality',       label: 'Inequality Ledger' },
    { href: '/development',      label: 'Development Ledger' },
  ],
  '/energy-ledger': [
    { href: '/climate-ledger',   label: 'Climate Ledger' },
    { href: '/resources',        label: 'Resource Atlas' },
    { href: '/defense-ledger',   label: 'Defence Ledger' },
    { href: '/trade-ledger',     label: 'Trade Ledger' },
  ],
  '/labor-ledger': [
    { href: '/ai-ledger',        label: 'AI Ledger' },
    { href: '/health-ledger',    label: 'Health Ledger' },
    { href: '/inequality',       label: 'Inequality Ledger' },
    { href: '/migration-ledger', label: 'Migration Ledger' },
  ],
  '/inequality': [
    { href: '/development',      label: 'Development Ledger' },
    { href: '/labor-ledger',     label: 'Labour Ledger' },
    { href: '/health-ledger',    label: 'Health Ledger' },
    { href: '/migration-ledger', label: 'Migration Ledger' },
  ],
  '/development': [
    { href: '/inequality',       label: 'Inequality Ledger' },
    { href: '/health-ledger',    label: 'Health Ledger' },
    { href: '/climate-ledger',   label: 'Climate Ledger' },
    { href: '/labor-ledger',     label: 'Labour Ledger' },
    { href: '/development/where-do-you-stand', label: 'Global Income Calculator' },
  ],
  '/inflation': [
    { href: '/inflation-calculator', label: 'Inflation Calculator' },
    { href: '/monetary-policy',  label: 'Monetary Policy' },
    { href: '/outlook',          label: 'Economic Outlook' },
    { href: '/labor-ledger',     label: 'Labour Ledger' },
    { href: '/domino-ledger',    label: 'Domino Ledger' },
    { href: '/currency-hierarchy', label: 'Currency Hierarchy' },
    { href: '/global-heatmap?metric=inflationRates&view=choropleth', label: 'Global Heatmap' },
  ],
  '/inflation-calculator': [
    { href: '/inflation',        label: 'Inflation & Cost of Living' },
    { href: '/monetary-policy',  label: 'Monetary Policy' },
    { href: '/outlook',          label: 'Economic Outlook' },
  ],
  '/economic-gravity': [
    { href: '/trade-ledger',     label: 'Trade Ledger' },
    { href: '/development',      label: 'Development Ledger' },
    { href: '/inequality',       label: 'Inequality Ledger' },
    { href: '/guides/global-trade-explained', label: 'Global Trade Explained' },
    { href: '/guides/emerging-vs-developed-economies', label: 'Emerging vs Developed Economies' },
  ],
  '/resources': [
    { href: '/energy-ledger',    label: 'Energy Ledger' },
    { href: '/trade-ledger',     label: 'Trade Ledger' },
    { href: '/climate-ledger',   label: 'Climate Ledger' },
    { href: '/currency-hierarchy', label: 'Currency Hierarchy' },
  ],
};
