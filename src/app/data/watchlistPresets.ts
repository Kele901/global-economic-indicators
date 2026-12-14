import type { WatchlistItem } from '../utils/watchlist';

type PresetItem = Omit<WatchlistItem, 'id' | 'addedAt'>;

export interface WatchlistPreset {
  id: string;
  title: string;
  description: string;
  items: PresetItem[];
}

const each = (countries: string[], metric: string, rest: Partial<PresetItem> = {}): PresetItem[] =>
  countries.map(country => ({ country, metric, ...rest }));

export const WATCHLIST_PRESETS: WatchlistPreset[] = [
  {
    id: 'g7-inflation',
    title: 'G7 inflation',
    description: 'Annual inflation in the seven largest advanced economies, flagged when it runs above 3%.',
    items: each(['USA', 'UK', 'Japan', 'Germany', 'France', 'Italy', 'Canada'], 'inflationRates', {
      threshold: { direction: 'above', value: 3 },
    }),
  },
  {
    id: 'em-debt-stress',
    title: 'Emerging-market debt stress',
    description: 'Government debt in large emerging economies, flagged above 70% of GDP.',
    items: each(['Brazil', 'India', 'SouthAfrica', 'Egypt', 'Pakistan', 'Argentina', 'Turkey'], 'governmentDebt', {
      threshold: { direction: 'above', value: 70 },
    }),
  },
  {
    id: 'big-economy-jobs',
    title: 'Jobs in big economies',
    description: 'Unemployment in the largest economies, flagged above 6%.',
    items: each(['USA', 'China', 'Japan', 'Germany', 'India', 'UK', 'France', 'Brazil'], 'unemploymentRates', {
      threshold: { direction: 'above', value: 6 },
    }),
  },
  {
    id: 'energy-importers',
    title: 'Energy importers',
    description: 'Net energy imports as a share of energy use for big importers, flagged above 50%.',
    items: each(['Japan', 'SouthKorea', 'Germany', 'India', 'Turkey', 'Pakistan'], 'netEnergyImports', {
      threshold: { direction: 'above', value: 50 },
    }),
  },
  {
    id: 'market-stress',
    title: 'Market stress (monthly)',
    description: 'Ten-year bond yields flagged above 5% and policy uncertainty above 200. Updated monthly, so alerts can move between visits.',
    items: [
      ...each(['USA', 'UK', 'Italy', 'France', 'Japan'], 'bondYield10y', { source: 'monthly', threshold: { direction: 'above', value: 5 } }),
      ...each(['USA', 'UK', 'Germany'], 'policyUncertainty', { source: 'monthly', threshold: { direction: 'above', value: 200 } }),
    ],
  },
];
