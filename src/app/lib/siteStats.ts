import { COUNTRY_KEYS } from '../utils/countryMappings';
import { ALL_DASHBOARD_METRICS, METRIC_GROUPS } from '../data/dashboardMetrics';

// The headline numbers quoted in titles, descriptions and copy. Every figure is
// derived from the data registries so the copy cannot drift from what the
// site actually shows.

export const COUNTRY_COUNT = COUNTRY_KEYS.length;
export const INDICATOR_COUNT = ALL_DASHBOARD_METRICS.length;
export const TOPIC_COUNT = METRIC_GROUPS.length;
export const FIRST_DATA_YEAR = 1960;

/** Sources behind the daily data snapshot. */
export const CORE_SOURCES = ['World Bank', 'IMF', 'BIS', 'OECD', 'FRED'] as const;
/** Additional publishers behind curated tables on ledger pages. */
export const CURATED_SOURCES = ['WIPO', 'ITU', 'Eurostat', 'UN agencies'] as const;

export const CORE_SOURCE_LIST = 'the World Bank, IMF, BIS, OECD and FRED';

export const SITE_SUMMARY = `${INDICATOR_COUNT} economic indicators for ${COUNTRY_COUNT} economies, from ${CORE_SOURCE_LIST}`;
