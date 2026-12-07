import { COUNTRY_DISPLAY_NAMES, type CountryKey } from '../../utils/countryMappings';
import type { RegimeType } from '../politicsCurated/types';
import { CASES } from './cases';
import { LINKS } from './links';
import type { CaseCountry, CaseOnlyCountry, CaseStudy, Evidence, Link } from './types';

export * from './types';
export { FACTORS, FACTOR_BY_ID, GROUP_COLORS, GROUP_LABELS, GROUP_ORDER, ECONOMIC_GROUPS } from './factors';
export { LINKS, LINK_BY_ID, LINKS_REVIEWED } from './links';
export { DOMINOES, DOMINO_BY_ID } from './dominoes';
export { CASES, CASE_BY_SLUG, CASES_REVIEWED } from './cases';
export { IMF_PROGRAMMES, SANCTION_EPISODES, FUEL_REFORMS, TRUST_READINGS, TRUST_OECD_AVERAGE, POPULIST_PARTIES } from './events';
export { SRC } from './sources';

export const CURATED_LAST_UPDATED = '2026-12-06';

export const CASE_ONLY_COUNTRIES: Record<CaseOnlyCountry, { name: string; iso3: string }> = {
  SriLanka: { name: 'Sri Lanka', iso3: 'LKA' },
  Tunisia: { name: 'Tunisia', iso3: 'TUN' },
  Kazakhstan: { name: 'Kazakhstan', iso3: 'KAZ' },
};

export function caseCountryName(c: CaseCountry): string {
  return c in CASE_ONLY_COUNTRIES
    ? CASE_ONLY_COUNTRIES[c as CaseOnlyCountry].name
    : COUNTRY_DISPLAY_NAMES[c as CountryKey] ?? c;
}

export const EVIDENCE_LABELS: Record<Evidence, { label: string; hint: string }> = {
  strong: { label: 'Strong', hint: 'Many studies across countries and periods agree' },
  mixed: { label: 'Mixed', hint: 'The link shows up often but depends on context' },
  disputed: { label: 'Disputed', hint: 'Researchers disagree about whether the link is real' },
};

export const EVIDENCE_ORDER: Evidence[] = ['strong', 'mixed', 'disputed'];

export function linksFrom(factorId: string): Link[] {
  return LINKS.filter(l => l.from === factorId);
}

export function linksTo(factorId: string): Link[] {
  return LINKS.filter(l => l.to === factorId);
}

export function linkApplies(link: Link, regime: RegimeType | null): boolean {
  return !regime || link.appliesTo === 'all' || link.appliesTo.includes(regime);
}

export function casesForCountry(key: CountryKey): CaseStudy[] {
  return CASES.filter(c => c.countries.includes(key));
}
