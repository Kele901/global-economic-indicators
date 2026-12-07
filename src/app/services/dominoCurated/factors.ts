import type { Factor, FactorGroup } from './types';

export const GROUP_LABELS: Record<FactorGroup, string> = {
  shock: 'Outside shocks',
  economy: 'Economy',
  finance: 'Money and finance',
  society: 'Society',
  politics: 'Politics',
  policy: 'Policy decisions',
};

export const GROUP_ORDER: FactorGroup[] = ['shock', 'economy', 'finance', 'society', 'politics', 'policy'];

export const GROUP_COLORS: Record<FactorGroup, string> = {
  shock: '#64748b',
  economy: '#2563eb',
  finance: '#0891b2',
  society: '#d97706',
  politics: '#dc2626',
  policy: '#7c3aed',
};

export const FACTORS: Factor[] = [
  // Outside shocks
  { id: 'oil-price', label: 'Oil price', group: 'shock', description: 'The world price of crude oil. A rise hurts importers and helps exporters; a collapse does the reverse.' },
  { id: 'food-prices', label: 'Food prices', group: 'shock', description: 'World and local prices of staples such as wheat, rice and cooking oil. Food takes a large share of spending in poorer countries.', measureId: 'food' },
  { id: 'climate-shock', label: 'Drought or harvest failure', group: 'shock', description: 'Droughts, floods and heatwaves that cut harvests, sometimes made worse by policy, as with Sri Lanka\'s 2021 fertiliser ban.' },
  { id: 'pandemic', label: 'Pandemic', group: 'shock', description: 'A disease outbreak that closes borders and workplaces, as COVID-19 did in 2020.' },
  { id: 'global-tightening', label: 'Global interest rates', group: 'shock', description: 'Interest rates in the United States and other large economies. When they rise, money flows out of riskier countries.' },
  { id: 'trade-shock', label: 'Import competition', group: 'shock', description: 'A sudden rise in competing imports, such as Chinese manufacturing after 2001, concentrated in particular towns and industries.' },

  // Economy
  { id: 'inflation', label: 'Inflation', group: 'economy', description: 'The rise in consumer prices over a year.' },
  { id: 'unemployment', label: 'Unemployment', group: 'economy', description: 'The share of people who want work but cannot find it.' },
  { id: 'growth', label: 'Economic growth', group: 'economy', description: 'The change in real output (GDP) over a year.' },
  { id: 'real-wages', label: 'Real wages', group: 'economy', description: 'Pay after inflation: what wages actually buy.', measureId: 'wages' },
  { id: 'misery', label: 'Misery index', group: 'economy', description: 'Inflation plus unemployment, a rough gauge of everyday economic pain.', measureId: 'misery' },
  { id: 'inequality', label: 'Inequality', group: 'economy', description: 'How unevenly income and wealth are shared, often measured by the Gini index.' },
  { id: 'shortages', label: 'Shortages', group: 'economy', description: 'Queues and empty shelves for fuel, medicine or food, usually because a country cannot pay for imports.' },

  // Money and finance
  { id: 'currency', label: 'Currency value', group: 'finance', description: 'The exchange rate against the dollar. A falling currency makes imports dearer.' },
  { id: 'reserves', label: 'Foreign reserves', group: 'finance', description: 'The central bank\'s stock of dollars and other hard currency, used to pay for imports and defend the currency.' },
  { id: 'capital-flight', label: 'Capital flight', group: 'finance', description: 'Investors and savers moving money out of the country, sometimes in a sudden stop.' },
  { id: 'bond-yields', label: 'Government borrowing costs', group: 'finance', description: 'The interest rate the government pays on its bonds, often the 10-year yield.', measureId: 'yields' },
  { id: 'sovereign-default', label: 'Sovereign default', group: 'finance', description: 'The government stops paying its debts or forces creditors to accept less.', measureId: 'defaults' },
  { id: 'banking-crisis', label: 'Banking crisis', group: 'finance', description: 'Bank failures or runs that need a government rescue.' },

  // Society
  { id: 'unrest', label: 'Protests and unrest', group: 'society', description: 'Strikes, mass protests and riots.', measureId: 'unrest' },
  { id: 'trust', label: 'Trust in government', group: 'society', description: 'The share of people who say they trust the national government.', measureId: 'trust' },

  // Politics
  { id: 'incumbent-support', label: 'Support for the government', group: 'politics', description: 'Approval of the governing party or leader, and its vote share at elections.', measureId: 'swing' },
  { id: 'government-falls', label: 'Government falls', group: 'politics', description: 'The government loses an election, resigns or is forced out.' },
  { id: 'populist-vote', label: 'Populist vote', group: 'politics', description: 'Support for parties that cast politics as the people against a corrupt elite.', measureId: 'populist' },
  { id: 'policy-uncertainty', label: 'Policy uncertainty', group: 'politics', description: 'Doubt about future taxes, rules and trade policy, measured by the Economic Policy Uncertainty index.', measureId: 'epu' },
  { id: 'coup', label: 'Coup', group: 'politics', description: 'The military or another part of the state seizes power.', measureId: 'coups' },
  { id: 'conflict', label: 'Armed conflict', group: 'politics', description: 'Civil war or war between states.', measureId: 'conflict' },

  // Policy decisions
  { id: 'rate-hikes', label: 'Interest rate rises', group: 'policy', description: 'The central bank raising its policy rate to slow inflation or defend the currency.' },
  { id: 'cb-independence', label: 'Central bank independence', group: 'policy', description: 'How free the central bank is to set interest rates without political interference.', measureId: 'cbi' },
  { id: 'money-printing', label: 'Printing money to fund the state', group: 'policy', description: 'The central bank financing government spending directly, also called monetising the deficit.' },
  { id: 'austerity', label: 'Austerity', group: 'policy', description: 'Spending cuts and tax rises to shrink a budget deficit.' },
  { id: 'imf-programme', label: 'IMF programme', group: 'policy', description: 'An IMF loan, usually with conditions such as budget cuts or reforms.', measureId: 'imf' },
  { id: 'fuel-subsidy-cut', label: 'Fuel subsidy cut', group: 'policy', description: 'Removing or reducing subsidies that keep fuel prices below market levels.', measureId: 'fuel' },
  { id: 'sanctions', label: 'Sanctions', group: 'policy', description: 'Trade, financial or travel restrictions imposed by other countries.', measureId: 'sanctions' },
  { id: 'capital-controls', label: 'Capital controls', group: 'policy', description: 'Limits on moving money out of the country.' },
  { id: 'election-spending', label: 'Pre-election spending', group: 'policy', description: 'Tax cuts, handouts and wage rises timed before an election.' },
];

export const FACTOR_BY_ID: Record<string, Factor> = Object.fromEntries(FACTORS.map(f => [f.id, f]));

/** Economic side of the map; the rest is social and political. */
export const ECONOMIC_GROUPS: FactorGroup[] = ['shock', 'economy', 'finance'];
