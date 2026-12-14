// Licence and citation details for every provider in the data-source registry.
// Typed as a full Record so adding a provider to DataProvider without a licence
// here is a type error. Licences summarise each provider's published terms;
// readers are pointed to the terms themselves before reuse.

import type { DataProvider, DataSourceEntry, RefreshCadence } from './dataProvenance';
import { SITE_NAME, absoluteUrl } from '../lib/site';

export interface ProviderInfo {
  licence: string;
  licenceUrl: string;
  /** Author as it should appear in a citation, when it differs from the provider label. */
  author?: string;
}

export const PROVIDER_INFO: Record<DataProvider, ProviderInfo> = {
  'World Bank': { licence: 'CC BY 4.0', licenceUrl: 'https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets' },
  FRED: { licence: 'Varies by series (FRED terms)', licenceUrl: 'https://fred.stlouisfed.org/legal/', author: 'Federal Reserve Bank of St. Louis' },
  'BIS via FRED': { licence: 'BIS terms of use', licenceUrl: 'https://www.bis.org/terms_conditions.htm', author: 'Bank for International Settlements' },
  BIS: { licence: 'BIS terms of use', licenceUrl: 'https://www.bis.org/terms_conditions.htm', author: 'Bank for International Settlements' },
  OECD: { licence: 'CC BY 4.0', licenceUrl: 'https://www.oecd.org/en/about/terms-conditions.html' },
  EIA: { licence: 'Public domain (US government)', licenceUrl: 'https://www.eia.gov/about/copyrights_reuse.php', author: 'U.S. Energy Information Administration' },
  Frankfurter: { licence: 'ECB reference rates, reuse with attribution', licenceUrl: 'https://www.ecb.europa.eu/services/disclaimer/html/index.en.html', author: 'European Central Bank (via Frankfurter)' },
  SIPRI: { licence: 'SIPRI terms (attribution required)', licenceUrl: 'https://www.sipri.org/about/terms-and-conditions', author: 'Stockholm International Peace Research Institute' },
  FAS: { licence: 'Reuse with attribution', licenceUrl: 'https://fas.org/initiative/status-world-nuclear-forces/', author: 'Federation of American Scientists' },
  UCDP: { licence: 'CC BY 4.0', licenceUrl: 'https://ucdp.uu.se/downloads/', author: 'Uppsala Conflict Data Program' },
  NATO: { licence: 'NATO public release, reuse with attribution', licenceUrl: 'https://www.nato.int/cps/en/natohq/topics_49198.htm' },
  UN: { licence: 'UNdata terms of use', licenceUrl: 'https://data.un.org/Host.aspx?Content=UNdataUse', author: 'United Nations' },
  UNHCR: { licence: 'CC BY 4.0', licenceUrl: 'https://www.unhcr.org/refugee-statistics/' },
  QS: { licence: 'Proprietary (QS terms)', licenceUrl: 'https://www.topuniversities.com/terms-and-conditions', author: 'QS Quacquarelli Symonds' },
  'Global Energy Monitor': { licence: 'CC BY 4.0', licenceUrl: 'https://globalenergymonitor.org/' },
  UNFCCC: { licence: 'UNFCCC terms of use', licenceUrl: 'https://unfccc.int/this-site/terms-of-use' },
  'OECD DAC / GCF': { licence: 'CC BY 4.0', licenceUrl: 'https://www.oecd.org/en/about/terms-conditions.html', author: 'OECD and Green Climate Fund' },
  'EM-DAT': { licence: 'Free for non-commercial use (CRED terms)', licenceUrl: 'https://www.emdat.be/', author: 'CRED / UCLouvain' },
  Curated: { licence: 'Compiled by this site; cite the original sources', licenceUrl: '/methodology' },
  IMF: { licence: 'IMF copyright and usage terms', licenceUrl: 'https://www.imf.org/en/About/copyright-and-terms', author: 'International Monetary Fund' },
  ITU: { licence: 'ITU terms of use', licenceUrl: 'https://www.itu.int/en/about/Pages/terms-of-use.aspx', author: 'International Telecommunication Union' },
  WIPO: { licence: 'CC BY 4.0', licenceUrl: 'https://www.wipo.int/tools/en/disclaim.html', author: 'World Intellectual Property Organization' },
  Eurostat: { licence: 'CC BY 4.0', licenceUrl: 'https://ec.europa.eu/eurostat/about-us/policies/copyright' },
  UNESCO: { licence: 'CC BY-SA 3.0 IGO', licenceUrl: 'https://www.unesco.org/en/terms-use' },
  UNCTAD: { licence: 'UNCTAD terms of use', licenceUrl: 'https://unctadstat.unctad.org/' },
  UNWTO: { licence: 'UN Tourism terms of use', licenceUrl: 'https://www.unwto.org/', author: 'UN Tourism (UNWTO)' },
  WHO: { licence: 'CC BY-NC-SA 3.0 IGO', licenceUrl: 'https://www.who.int/about/policies/publishing/copyright', author: 'World Health Organization' },
  IHME: { licence: 'Free for non-commercial use (IHME terms)', licenceUrl: 'https://www.healthdata.org/data-tools-practices/data-practices/ihme-free-charge-non-commercial-user-agreement', author: 'Institute for Health Metrics and Evaluation' },
  JHU: { licence: 'CC BY 4.0', licenceUrl: 'https://github.com/CSSEGISandData/COVID-19', author: 'Johns Hopkins University CSSE' },
  BNEF: { licence: 'Proprietary (BloombergNEF)', licenceUrl: 'https://about.bnef.com/', author: 'BloombergNEF' },
  IGU: { licence: 'Reuse with attribution', licenceUrl: 'https://www.igu.org/', author: 'International Gas Union' },
  IAEA: { licence: 'IAEA terms of use', licenceUrl: 'https://www.iaea.org/about/terms-of-use', author: 'International Atomic Energy Agency' },
  ILO: { licence: 'CC BY 4.0', licenceUrl: 'https://ilostat.ilo.org/about/terms-and-conditions/', author: 'International Labour Organization' },
  'V-Dem': { licence: 'CC BY-SA 4.0', licenceUrl: 'https://www.v-dem.net/data/', author: 'V-Dem Institute' },
  'Freedom House': { licence: 'Free for non-commercial use with attribution', licenceUrl: 'https://freedomhouse.org/' },
  EIU: { licence: 'Proprietary (Economist Intelligence Unit)', licenceUrl: 'https://www.eiu.com/', author: 'Economist Intelligence Unit' },
  RSF: { licence: 'Reuse with attribution', licenceUrl: 'https://rsf.org/en/index', author: 'Reporters Without Borders' },
  'Transparency International': { licence: 'CC BY-ND 4.0', licenceUrl: 'https://www.transparency.org/en/cpi' },
  IPU: { licence: 'Reuse with attribution', licenceUrl: 'https://data.ipu.org/', author: 'Inter-Parliamentary Union' },
  Wikidata: { licence: 'CC0 1.0', licenceUrl: 'https://www.wikidata.org/wiki/Wikidata:Licensing' },
  UNDP: { licence: 'CC BY 3.0 IGO', licenceUrl: 'https://hdr.undp.org/terms-use', author: 'United Nations Development Programme' },
  FAO: { licence: 'CC BY 4.0', licenceUrl: 'https://www.fao.org/contact-us/terms/db-terms-of-use/en/', author: 'Food and Agriculture Organization of the United Nations' },
  'Powell & Thyne': { licence: 'Free for research use with citation', licenceUrl: 'https://www.uky.edu/~clthyn2/coup_data/home.htm', author: 'Powell, J. M., & Thyne, C. L.' },
};

/** APA-style dataset citation. Curated snapshots use their publication year; live feeds use the access year. */
export function citeDataset(entry: DataSourceEntry, now: Date = new Date()): string {
  const info = PROVIDER_INFO[entry.provider];
  const author = entry.provider === 'Curated' ? SITE_NAME : info.author ?? entry.provider;
  const year = !entry.live && /^\d{4}/.test(entry.lastUpdated) ? entry.lastUpdated.slice(0, 4) : String(now.getUTCFullYear());
  const accessed = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const url = entry.sourceUrl ?? absoluteUrl('/data-sources');
  return `${author}. (${year}). ${entry.name} [Data set]. Retrieved ${accessed}, from ${url}`;
}

const CADENCE_MONTHS: Partial<Record<RefreshCadence, number>> = { monthly: 1, quarterly: 3, annual: 12 };

/**
 * When a curated snapshot is next due, from its last update and refresh cadence.
 * Returns null for live feeds and for snapshots with no fixed schedule.
 */
export function expectedNextUpdate(entry: DataSourceEntry): Date | null {
  if (entry.live || !/^\d{4}-\d{2}-\d{2}/.test(entry.lastUpdated)) return null;
  const last = new Date(`${entry.lastUpdated.slice(0, 10)}T00:00:00Z`);
  if (entry.refreshCadence === 'daily') return new Date(last.getTime() + 86_400_000);
  const months = CADENCE_MONTHS[entry.refreshCadence];
  if (!months) return null;
  const next = new Date(last);
  next.setUTCMonth(next.getUTCMonth() + months);
  return next;
}

/** Health-check probe names from /api/health, mapped to the providers they cover. */
export const HEALTH_PROBES: Record<string, { label: string; providers: DataProvider[] }> = {
  worldBank: { label: 'World Bank', providers: ['World Bank'] },
  fred: { label: 'FRED', providers: ['FRED', 'BIS via FRED'] },
  frankfurter: { label: 'Frankfurter (ECB rates)', providers: ['Frankfurter'] },
  eia: { label: 'EIA', providers: ['EIA'] },
};
