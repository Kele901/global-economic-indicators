// Single source of truth for every dataset the site consumes. Powers the
// public /data-sources master page and gives every curated snapshot a
// machine-readable "last updated" stamp that the StalenessBanner component
// can use to warn users when a dataset has aged out of relevance.
//
// When adding a new dataset (WB indicator, FRED series, curated snapshot),
// register it here. The /data-sources page renders directly from this array,
// so anything not listed here is invisible to the transparency layer.

import { CURATED_LAST_UPDATED as DEFENSE_CURATED_LAST_UPDATED } from '../services/defenseCurated';
import { CURATED_LAST_UPDATED as CLIMATE_CURATED_LAST_UPDATED } from '../services/climateCurated';
import { CURATED_LAST_UPDATED as TRADE_CURATED_LAST_UPDATED } from '../services/tradeCurated';
import { CURATED_LAST_UPDATED as MIGRATION_CURATED_LAST_UPDATED } from '../services/migrationCurated';
import { CURATED_LAST_UPDATED as DEBT_CURATED_LAST_UPDATED } from '../services/debtCurated';
import { CURATED_LAST_UPDATED as AI_CURATED_LAST_UPDATED } from '../services/aiCurated';
import { NETWORK_LAST_UPDATED } from '../services/aiPowerNetwork';
import { CURATED_LAST_UPDATED as HEALTH_CURATED_LAST_UPDATED } from '../services/healthCurated';
import { CURATED_LAST_UPDATED as ENERGY_CURATED_LAST_UPDATED } from '../services/energyCurated';
import { CURATED_LAST_UPDATED as LABOR_CURATED_LAST_UPDATED } from '../services/laborCurated';
import { CURATED_LAST_UPDATED as POLITICS_CURATED_LAST_UPDATED } from '../services/politicsCurated';
import { CURATED_LAST_UPDATED as DOMINO_CURATED_LAST_UPDATED } from '../services/dominoCurated';

export type DataCategory =
  | 'macro'
  | 'rates'
  | 'defense'
  | 'resources'
  | 'cultural'
  | 'climate'
  | 'fx'
  | 'housing'
  | 'governance'
  | 'trade'
  | 'mobility'
  | 'technology'
  | 'migration'
  | 'health'
  | 'energy'
  | 'labor';

export type DataProvider =
  | 'World Bank'
  | 'FRED'
  | 'BIS via FRED'
  | 'BIS'
  | 'OECD'
  | 'EIA'
  | 'Frankfurter'
  | 'SIPRI'
  | 'FAS'
  | 'UCDP'
  | 'NATO'
  | 'UN'
  | 'UNHCR'
  | 'QS'
  | 'Global Energy Monitor'
  | 'UNFCCC'
  | 'OECD DAC / GCF'
  | 'EM-DAT'
  | 'Curated'
  | 'IMF'
  | 'ITU'
  | 'WIPO'
  | 'Eurostat'
  | 'UNESCO'
  | 'UNCTAD'
  | 'UNWTO'
  | 'WHO'
  | 'IHME'
  | 'JHU'
  | 'BNEF'
  | 'IGU'
  | 'IAEA'
  | 'ILO'
  | 'V-Dem'
  | 'Freedom House'
  | 'EIU'
  | 'RSF'
  | 'Transparency International'
  | 'IPU'
  | 'Wikidata'
  | 'UNDP'
  | 'FAO'
  | 'Powell & Thyne';

export type RefreshCadence =
  | 'daily'
  | 'monthly'
  | 'quarterly'
  | 'annual'
  | 'irregular'
  | 'ad-hoc';

export type QualityFlag = 'estimate' | 'curated' | 'frozen' | 'revised';

export interface DataSourceEntry {
  id: string;
  name: string;
  category: DataCategory;
  provider: DataProvider;
  seriesIds?: string[];
  refreshCadence: RefreshCadence;
  live: boolean;
  lastUpdated: string; // ISO date for curated, 'live' for live series
  notes?: string;
  sourceUrl?: string;
  qualityFlags?: QualityFlag[];
}

// Convenience string that reads as "live" instead of an ISO date.
const LIVE = 'live' as const;

// The registry, grouped logically by category. Order matters — the
// /data-sources page renders in this exact order.
export const DATA_SOURCES: DataSourceEntry[] = [
  // ── Interest rates & monetary policy ──────────────────────────────────
  {
    id: 'fred-policy-rates',
    name: 'Central bank policy rates',
    category: 'rates',
    provider: 'FRED',
    seriesIds: ['DFF', 'ECBDFR', 'IUDSOIA', 'IRSTCI01JPM156N', 'IUDSOIA'],
    refreshCadence: 'daily',
    live: true,
    lastUpdated: LIVE,
    notes: 'Overnight / policy rates for the major central banks, proxied through /api/fred.',
    sourceUrl: 'https://fred.stlouisfed.org',
  },
  {
    id: 'fred-long-term-rates',
    name: 'Long-term government bond yields',
    category: 'rates',
    provider: 'BIS via FRED',
    seriesIds: ['IRLTLT01*M156N', 'GS10'],
    refreshCadence: 'monthly',
    live: true,
    lastUpdated: LIVE,
    notes: 'BIS-compiled 10Y sovereign yields, republished on FRED.',
    sourceUrl: 'https://fred.stlouisfed.org/tags/series?t=irltlt01',
  },

  // ── Macro fundamentals (World Bank) ───────────────────────────────────
  {
    id: 'wb-gdp-growth',
    name: 'GDP growth (annual %)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['NY.GDP.MKTP.KD.ZG'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    sourceUrl: 'https://data.worldbank.org/indicator/NY.GDP.MKTP.KD.ZG',
  },
  {
    id: 'wb-gdp-pcap-ppp',
    name: 'GDP per capita, PPP (current international $)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['NY.GDP.PCAP.PP.CD'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
  },
  {
    id: 'wb-inflation',
    name: 'Inflation, consumer prices (annual %)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['FP.CPI.TOTL.ZG'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
  },
  {
    id: 'wb-cpi-index',
    name: 'Consumer price index (2010 = 100)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['FP.CPI.TOTL'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Drives the inflation calculator and the lifetime purchasing-power tools on /inflation.',
    sourceUrl: 'https://data.worldbank.org/indicator/FP.CPI.TOTL',
  },
  {
    id: 'wb-inflation-drivers',
    name: 'Broad money growth and GDP deflator (annual %)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['FM.LBL.BMNY.ZG', 'NY.GDP.DEFL.KD.ZG'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Used for the money-growth vs inflation comparison on /inflation.',
    sourceUrl: 'https://data.worldbank.org/indicator/FM.LBL.BMNY.ZG',
  },
  {
    id: 'wb-real-interest',
    name: 'Real interest rate and official exchange rate',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['FR.INR.RINR', 'PA.NUS.FCRF'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Lending rate adjusted by the GDP deflator, and local currency units per US dollar (period average).',
  },
  {
    id: 'imf-weo-inflation',
    name: 'IMF World Economic Outlook inflation projections',
    category: 'macro',
    provider: 'IMF',
    seriesIds: ['PCPIPCH'],
    refreshCadence: 'irregular',
    live: true,
    lastUpdated: LIVE,
    notes: 'Average consumer price inflation, actuals and five-year projections, published each April and October.',
    sourceUrl: 'https://www.imf.org/external/datamapper/PCPIPCH@WEO',
  },
  {
    id: 'fred-oil-food',
    name: 'Brent crude and global food price index',
    category: 'macro',
    provider: 'FRED',
    seriesIds: ['POILBREUSDA', 'PFOODINDEXM'],
    refreshCadence: 'monthly',
    live: true,
    lastUpdated: LIVE,
    notes: 'IMF primary commodity prices republished on FRED. The monthly food index is averaged to calendar years.',
    sourceUrl: 'https://fred.stlouisfed.org/series/PFOODINDEXM',
  },
  {
    id: 'inflation-targets-curated',
    name: 'Central bank inflation targets',
    category: 'rates',
    provider: 'Curated',
    refreshCadence: 'ad-hoc',
    live: false,
    lastUpdated: '2026-10-30',
    notes: 'Point targets, ranges and regime start years compiled from central bank publications. Countries with pegs or no numeric objective are shown without a target.',
    qualityFlags: ['curated'],
  },
  {
    id: 'inflation-episodes-curated',
    name: 'Inflation episodes and hyperinflation case studies',
    category: 'macro',
    provider: 'Curated',
    refreshCadence: 'ad-hoc',
    live: false,
    lastUpdated: '2026-10-30',
    notes: 'Editorial episode timeline plus annual inflation for Zimbabwe, Venezuela, Argentina and Türkiye compiled from IMF WEO and national statistics. Hyperinflation peaks are estimates.',
    qualityFlags: ['curated', 'estimate'],
  },
  {
    id: 'numbeo-city-prices',
    name: 'City prices: London, Paris, Tokyo, New York',
    category: 'macro',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-01-15',
    notes: 'Annual snapshots of crowd-sourced item prices and the Cost of Living Index from Numbeo, 2011-2024, frozen in the app. Numbeo data is used with credit and is not redistributed in bulk.',
    sourceUrl: 'https://www.numbeo.com/cost-of-living/',
    qualityFlags: ['curated', 'frozen'],
  },
  {
    id: 'wb-unemployment',
    name: 'Unemployment, total (% of labour force)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['SL.UEM.TOTL.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
  },
  {
    id: 'wb-labor-market',
    name: 'Labour market: participation and youth unemployment',
    category: 'labor',
    provider: 'World Bank',
    seriesIds: ['SL.TLF.CACT.ZS', 'SL.UEM.1524.ZS', 'SL.TLF.CACT.FE.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Labour force participation, youth (15-24) unemployment and female participation. ILO modelled estimates redistributed by the World Bank, so values are model output rather than direct survey counts. Powers Chapter 1 of /labor-ledger.',
    sourceUrl: 'https://data.worldbank.org/indicator/SL.UEM.1524.ZS',
    qualityFlags: ['estimate'],
  },
  {
    id: 'wb-government-debt',
    name: 'General government gross debt (% of GDP)',
    category: 'macro',
    provider: 'IMF',
    seriesIds: ['GGXWDG_NGDP', 'GC.DOD.TOTL.GD.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'IMF general government gross debt for every country the WEO covers, projections excluded. The World Bank central-government series (GC.DOD.TOTL.GD.ZS) is used only for countries the IMF lacks, never spliced into an IMF country line.',
    sourceUrl: 'https://www.imf.org/external/datamapper/GGXWDG_NGDP@WEO',
  },
  {
    id: 'wb-trade-balance',
    name: 'Trade balance (% of GDP)',
    category: 'trade',
    provider: 'World Bank',
    seriesIds: ['NE.RSB.GNFS.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
  },

  // ── Inequality ────────────────────────────────────────────────────────
  {
    id: 'wb-gini',
    name: 'Gini index',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['SI.POV.GINI'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Household income or consumption Gini from national surveys. Coverage is uneven and survey years differ by country, so the "latest" value can be several years old for some economies. Powers /inequality.',
    sourceUrl: 'https://data.worldbank.org/indicator/SI.POV.GINI',
    qualityFlags: ['estimate'],
  },
  {
    id: 'inequality-curated',
    name: 'Historical inequality series (Piketty / WID)',
    category: 'macro',
    provider: 'Curated',
    refreshCadence: 'irregular',
    live: false,
    lastUpdated: '2025-09-01',
    notes: 'Long-run r-vs-g, capital/income ratios, top income and wealth shares, the elephant curve, inheritance flows and top marginal tax rates, transcribed from Piketty (2014), Piketty & Saez (2003), the World Inequality Database, Milanovic (2016) and Saez & Zucman (2019). Historical figures before 1950 are reconstructions from tax and estate records, not survey data.',
    sourceUrl: 'https://wid.world/',
    qualityFlags: ['estimate', 'curated'],
  },

  // ── Development Ledger ────────────────────────────────────────────────
  {
    id: 'wb-development-suite',
    name: 'Development indicators (health, services, demography, structure)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: [
      'SP.DYN.LE00.IN', 'NY.GDP.PCAP.KD', 'NY.GDP.PCAP.PP.KD', 'SP.POP.TOTL', 'SH.DYN.MORT', 'SH.STA.MMRT',
      'SH.UHC.SRVS.CV.XD', 'SH.XPD.OOPC.CH.ZS', 'EG.ELC.ACCS.ZS', 'SH.H2O.BASW.ZS', 'SH.STA.BASS.ZS',
      'SL.AGR.EMPL.ZS', 'SL.IND.EMPL.ZS', 'SL.SRV.EMPL.ZS', 'SP.URB.TOTL.IN.ZS', 'DT.ODA.ODAT.GN.ZS',
      'BX.KLT.DINV.WD.GD.ZS', 'BX.TRF.PWKR.DT.GD.ZS', 'FX.OWN.TOTL.ZS', 'SP.POP.DPND', 'EN.GHG.CO2.PC.CE.AR5',
    ],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'World Development Indicators behind most Development Ledger charts and the 47 country profiles. Account ownership comes from Global Findex survey waves, so it has gaps between waves.',
    sourceUrl: 'https://databank.worldbank.org/source/world-development-indicators',
  },
  {
    id: 'wb-poverty',
    name: 'Poverty lines, poverty gap, prosperity gap and shared prosperity',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['SI.POV.DDAY', 'SI.POV.LMIC', 'SI.POV.UMIC', 'SI.POV.GAPS', 'SI.SPR.PGAP', 'SI.SPR.PC40.ZG', 'SI.SPR.PCAP.ZG'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Poverty and Inequality Platform estimates at $3.00, $4.20 and $8.30 a day (2021 PPP). Values exist only for household-survey years, which differ by country; charts mark each survey point.',
    sourceUrl: 'https://pip.worldbank.org',
    qualityFlags: ['estimate'],
  },
  {
    id: 'wb-human-capital',
    name: 'Human capital: HCI, learning-adjusted schooling, learning poverty, stunting',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['HD.HCI.OVRL', 'HD.HCI.LAYS', 'HD.HCI.EYRS', 'SE.LPV.PRIM', 'SH.STA.STNT.ZS', 'SE.PRM.CMPT.ZS'],
    refreshCadence: 'irregular',
    live: true,
    lastUpdated: LIVE,
    notes: 'The Human Capital Index (source 63) was last published for 2020. Learning poverty covers low- and middle-income countries only.',
    sourceUrl: 'https://www.worldbank.org/en/publication/human-capital',
  },
  {
    id: 'wb-gender',
    name: 'Gender indicators (labour force, adolescent births, women in parliament)',
    category: 'macro',
    provider: 'World Bank',
    seriesIds: ['SL.TLF.CACT.FE.ZS', 'SL.TLF.CACT.MA.ZS', 'SP.ADO.TFRT', 'SG.GEN.PARL.ZS', 'SP.DYN.LE00.FE.IN', 'SP.DYN.LE00.MA.IN'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    sourceUrl: 'https://genderdata.worldbank.org',
  },
  {
    id: 'undp-hdr',
    name: 'UNDP Human Development Report 2025 (HDI, IHDI, GDI, GII, PHDI)',
    category: 'macro',
    provider: 'UNDP',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2026-10-30',
    notes: 'Generated by scripts/build-hdr.ts from the HDR 2025 composite-indices time series (data year 2023), including HDI trends since 1990 and HDI components. Rerun the script when a new report is published.',
    sourceUrl: 'https://hdr.undp.org/data-center/documentation-and-downloads',
    qualityFlags: ['curated'],
  },
  {
    id: 'development-curated',
    name: 'Social Progress Index, World Happiness Report, MPI, mobility, subnational HDI',
    category: 'macro',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-10-01',
    notes: 'Hand-entered, rounded values from the Social Progress Imperative (2025), World Happiness Report (2025), UNDP/OPHI Global MPI (2024), Corak (2013) intergenerational elasticities and Global Data Lab SHDI. Treat as approximate. Also includes World Bank income groups, HCI and UN WPP population projections generated by scripts/build-development-snapshot.ts.',
    qualityFlags: ['estimate', 'curated'],
  },
  {
    id: 'wid-pip-global-income',
    name: 'Global income distribution (PIP, 2021 PPP)',
    category: 'macro',
    provider: 'World Bank',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2026-10-30',
    notes: 'Share of the world population below 27 daily income lines in 2022, queried from the Poverty and Inequality Platform by scripts/build-development-snapshot.ts. Powers /development/where-do-you-stand. Survey-based incomes understate the very top of the distribution.',
    sourceUrl: 'https://pip.worldbank.org',
    qualityFlags: ['curated'],
  },

  // ── Governance (Worldwide Governance Indicators, WB source=3) ─────────
  {
    id: 'wb-wgi-suite',
    name: 'Worldwide Governance Indicators (6 indices)',
    category: 'governance',
    provider: 'World Bank',
    seriesIds: [
      'GOV_WGI_CC.EST', 'GOV_WGI_GE.EST', 'GOV_WGI_PV.EST',
      'GOV_WGI_RQ.EST', 'GOV_WGI_RL.EST', 'GOV_WGI_VA.EST',
    ],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Control of Corruption, Government Effectiveness, Political Stability, Regulatory Quality, Rule of Law, Voice & Accountability. Fetched via source=3 (dedicated WGI database).',
    sourceUrl: 'https://www.worldbank.org/en/publication/worldwide-governance-indicators',
    qualityFlags: ['estimate'],
  },

  // ── Politics Ledger (curated snapshots) ───────────────────────────────
  {
    id: 'politics-profiles-curated',
    name: 'Political profiles: leaders, parties, parliaments, elections (47 countries)',
    category: 'governance',
    provider: 'Curated',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Heads of state and government, ruling coalitions, lower-house seat counts, last and next national elections, plus history, political culture and philosophy summaries. Verified against parliaments, election commissions and wire reporting. Party ideological placements are editorial estimates.',
    qualityFlags: ['curated'],
  },
  {
    id: 'politics-indices-curated',
    name: 'Democracy, freedom, press-freedom and corruption indices (47 countries)',
    category: 'governance',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Approximate readings from the EIU Democracy Index 2024, Freedom House 2025, V-Dem v15, RSF 2025, Transparency International CPI 2024 and IPU Parline. See the individual entries below.',
    qualityFlags: ['curated', 'estimate'],
  },
  {
    id: 'politics-history-curated',
    name: 'Leaders since 1945 and national vote shares (47 countries)',
    category: 'governance',
    provider: 'Curated',
    refreshCadence: 'irregular',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Every head of state and government since 1945 with route to power, and headline vote shares for recent national elections. Elections widely judged unfree are flagged as contested. Some shares are rounded; seat shares are used where vote totals are unpublished.',
    qualityFlags: ['curated'],
  },
  {
    id: 'politics-checks-curated',
    name: 'Checks and balances scores (47 countries)',
    category: 'governance',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Editorial 0-4 scores on eight institutional constraints (judiciary, legislature, term limits, federalism, central bank, media, elections, removability), informed by V-Dem, Freedom House and constitutional texts. Power concentration is derived from their mean.',
    qualityFlags: ['curated', 'estimate'],
  },

  // ── Domino Ledger ─────────────────────────────────────────────────────
  {
    id: 'domino-ledger-curated',
    name: 'Domino Ledger: cause-and-effect links, dominoes and case studies',
    category: 'governance',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: DOMINO_CURATED_LAST_UPDATED,
    notes: 'Hand-written links between economic and political factors, each with a mechanism, typical lag, evidence rating, the regimes it applies to, counterexamples and published sources; ten step-by-step dominoes; sixteen case studies; IMF programmes, sanctions episodes, fuel subsidy reforms and OECD trust readings. Every link carries a last-reviewed date and is re-reviewed at least every 18 months. Powers /domino-ledger.',
    qualityFlags: ['curated'],
  },
  {
    id: 'domino-snapshot',
    name: 'Domino Ledger monthly measures (food prices, unrest, policy uncertainty, bond yields, coups, battle deaths)',
    category: 'governance',
    provider: 'FRED',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'Built by scripts/build-domino.ts into public/data/snapshots/domino.json and refreshed by the daily data job. Each section keeps its last good copy if a source is unavailable, and the page shows each section\u2019s own date. Combines the entries below.',
  },
  {
    id: 'domino-fao-food',
    name: 'FAO Food Price Index (food, cereals, oils)',
    category: 'resources',
    provider: 'FAO',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'Monthly, 2014-2016 = 100, from the FAO food price indices CSV. Falls back to the IMF food price index via FRED (PFOODINDEXM) if the FAO file is unavailable or stale. Wheat and Brent come from IMF Primary Commodity Prices via FRED.',
    sourceUrl: 'https://www.fao.org/worldfoodsituation/foodpricesindex/en/',
  },
  {
    id: 'domino-imf-rsui',
    name: 'IMF Reported Social Unrest Index',
    category: 'governance',
    provider: 'IMF',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'Monthly press-coverage index of social unrest for each country, with the months the IMF flags as major unrest events (Barrett and others, 2020). Readings are comparable over time within a country, not across countries.',
    sourceUrl: 'https://doi.org/10.5089/9781513550275.001',
  },
  {
    id: 'domino-epu',
    name: 'Economic Policy Uncertainty index (global and 8 countries or regions)',
    category: 'governance',
    provider: 'FRED',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'Baker, Bloom and Davis newspaper-based index, scaled so each country\u2019s long-run average is about 100, via FRED.',
    sourceUrl: 'https://www.policyuncertainty.com/',
  },
  {
    id: 'domino-bond-yields',
    name: 'Ten-year government bond yields (16 countries)',
    category: 'rates',
    provider: 'FRED',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'OECD Main Economic Indicators long-term interest rates (monthly averages), via FRED. Used for bond moves around political events.',
    sourceUrl: 'https://fred.stlouisfed.org/',
  },
  {
    id: 'domino-coups',
    name: 'Coup attempts worldwide since 1950',
    category: 'governance',
    provider: 'Powell & Thyne',
    refreshCadence: 'irregular',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'Successful and failed coup attempts from the Powell and Thyne Global Instances of Coups dataset, matched to the site\u2019s countries where possible.',
    sourceUrl: 'https://www.globalcoups.com/',
  },
  {
    id: 'domino-ucdp-battle-deaths',
    name: 'Battle-related deaths in state-based conflicts (UCDP)',
    category: 'governance',
    provider: 'UCDP',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2026-12-06',
    notes: 'UCDP Battle-Related Deaths Dataset (best estimate), by region and by conflict. Country figures count deaths in conflicts the country is a main party to, wherever the fighting happened.',
    sourceUrl: 'https://ucdp.uu.se/downloads/',
  },
  {
    id: 'wikidata-leaders',
    name: 'Wikidata heads of state and government (cross-check)',
    category: 'governance',
    provider: 'Wikidata',
    seriesIds: ['P35', 'P6'],
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Used only to verify curated leaders: a monthly script compares the curated head of state and government for each country with Wikidata and flags disagreements for manual review.',
    sourceUrl: 'https://query.wikidata.org',
  },
  {
    id: 'vdem-libdem',
    name: 'V-Dem Liberal Democracy Index and Regimes of the World',
    category: 'governance',
    provider: 'V-Dem',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Five-yearly readings 1975-2025 (v15), approximate. Regime classification follows Regimes of the World.',
    sourceUrl: 'https://www.v-dem.net/data/the-v-dem-dataset/',
    qualityFlags: ['curated', 'estimate'],
  },
  {
    id: 'freedom-house-fiw',
    name: 'Freedom House, Freedom in the World',
    category: 'governance',
    provider: 'Freedom House',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Aggregate 0-100 score and Free / Partly Free / Not Free status, 2025 edition.',
    sourceUrl: 'https://freedomhouse.org/report/freedom-world',
    qualityFlags: ['curated'],
  },
  {
    id: 'eiu-democracy-index',
    name: 'EIU Democracy Index',
    category: 'governance',
    provider: 'EIU',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: '0-10 score and regime category, 2024 edition.',
    sourceUrl: 'https://www.eiu.com/n/campaigns/democracy-index-2024/',
    qualityFlags: ['curated'],
  },
  {
    id: 'rsf-press-freedom',
    name: 'RSF World Press Freedom Index',
    category: 'governance',
    provider: 'RSF',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Global rank out of 180, 2025 edition.',
    sourceUrl: 'https://rsf.org/en/index',
    qualityFlags: ['curated'],
  },
  {
    id: 'ti-cpi',
    name: 'Transparency International Corruption Perceptions Index',
    category: 'governance',
    provider: 'Transparency International',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: '0-100 score, 2024 edition.',
    sourceUrl: 'https://www.transparency.org/en/cpi',
    qualityFlags: ['curated'],
  },
  {
    id: 'ipu-women-parliament',
    name: 'IPU Parline: women in national parliaments',
    category: 'governance',
    provider: 'IPU',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: POLITICS_CURATED_LAST_UPDATED,
    notes: 'Share of lower or sole chamber seats held by women.',
    sourceUrl: 'https://data.ipu.org/',
    qualityFlags: ['curated'],
  },

  // ── Housing (BIS via FRED) ────────────────────────────────────────────
  {
    id: 'bis-house-prices',
    name: 'BIS residential property prices (real & nominal)',
    category: 'housing',
    provider: 'BIS via FRED',
    seriesIds: ['Q*R628BIS', 'Q*N628BIS'],
    refreshCadence: 'quarterly',
    live: true,
    lastUpdated: LIVE,
    sourceUrl: 'https://www.bis.org/statistics/pp.htm',
  },

  // ── FX (Frankfurter primary, FRED secondary) ──────────────────────────
  {
    id: 'frankfurter-fx',
    name: 'ECB reference FX rates',
    category: 'fx',
    provider: 'Frankfurter',
    seriesIds: ['EUR/*', 'USD/*'],
    refreshCadence: 'daily',
    live: true,
    lastUpdated: LIVE,
    notes: '27 currency pairs (16 USD-quoted, 11 derived crosses) with 30-day sparklines. Proxied through /api/frankfurter.',
    sourceUrl: 'https://frankfurter.dev',
  },
  {
    id: 'fred-fx',
    name: 'Daily USD FX rates (FRED)',
    category: 'fx',
    provider: 'FRED',
    seriesIds: ['DEXUSEU', 'DEXJPUS', 'DEXUSUK', 'DEXCHUS', 'DEXCAUS', 'DEXUSAL', 'DEXBZUS', 'DEXINUS', 'DEXMXUS', 'DEXSFUS', 'DEXSIUS', 'DEXKOUS', 'DEXHKUS'],
    refreshCadence: 'daily',
    live: true,
    lastUpdated: LIVE,
  },

  // ── Commodities (Resources page) ──────────────────────────────────────
  {
    id: 'fred-commodities',
    name: 'Commodity spot prices',
    category: 'resources',
    provider: 'FRED',
    seriesIds: ['DCOILWTICO', 'DCOILBRENTEU', 'PIORECRUSDM', 'PALUMUSDM', 'PCOPPUSDM', 'PWHEAMTUSDM'],
    refreshCadence: 'daily',
    live: true,
    lastUpdated: LIVE,
    notes: 'Oil (WTI, Brent), iron ore, aluminium, copper, wheat. 30-day sparklines rendered client-side. FRED discontinued the LBMA gold AM-fix series (GOLDAMGBD228NLBM) in 2022 with no licensed dollar replacement, so gold is omitted.',
  },
  {
    id: 'eia-oil-reserves',
    name: 'Crude oil reserves & production',
    category: 'resources',
    provider: 'EIA',
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'US Energy Information Administration international data via /api/eia when EIA_API_KEY is set. Without a key the route reports fallback:true and the client uses a curated 2024 snapshot.',
    sourceUrl: 'https://www.eia.gov/international/data/world',
  },

  // ── Defence Ledger (live) ─────────────────────────────────────────────
  {
    id: 'wb-military-spend',
    name: 'Military expenditure (SIPRI via WB)',
    category: 'defense',
    provider: 'World Bank',
    seriesIds: ['MS.MIL.XPND.CD', 'MS.MIL.XPND.GD.ZS', 'MS.MIL.XPND.ZS', 'MS.MIL.TOTL.P1'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'SIPRI Military Expenditure Database published on the World Bank API. USA slot backfilled from FRED FDEFX (scaled to absolute US$).',
    sourceUrl: 'https://www.sipri.org/databases/milex',
  },
  {
    id: 'wb-arms-trade',
    name: 'Arms exports & imports (SIPRI TIV via WB)',
    category: 'defense',
    provider: 'World Bank',
    seriesIds: ['MS.MIL.XPRT.KD', 'MS.MIL.MPRT.KD'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Trend indicator values in constant 1990 US$.',
  },

  // ── Defence Ledger (curated snapshots) ────────────────────────────────
  {
    id: 'sipri-top-25-arms',
    name: 'SIPRI Top 25 arms companies',
    category: 'defense',
    provider: 'SIPRI',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: DEFENSE_CURATED_LAST_UPDATED,
    notes: 'Ranked by arms-related revenue in the most recent SIPRI Top 100 release.',
    sourceUrl: 'https://www.sipri.org/publications',
  },
  {
    id: 'sipri-military-spend-fallback',
    name: 'SIPRI military spending 2018-2024 (fallback)',
    category: 'defense',
    provider: 'SIPRI',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: DEFENSE_CURATED_LAST_UPDATED,
    notes: 'Curated 2018-2024 spending for 15 major spenders. Used as a fallback layer when the live WB fetch is unavailable; live values always win where present.',
    qualityFlags: ['frozen', 'curated'],
  },
  {
    id: 'nato-defense-expenditure',
    name: 'NATO defence expenditure (32 members)',
    category: 'defense',
    provider: 'NATO',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: DEFENSE_CURATED_LAST_UPDATED,
    notes: 'Estimated 2025 defence spending as % of GDP, from NATO Public Diplomacy Division annual release.',
    sourceUrl: 'https://www.nato.int/cps/en/natohq/topics_49198.htm',
  },
  {
    id: 'fas-nuclear-notebook',
    name: 'Nuclear arsenals (FAS Nuclear Notebook)',
    category: 'defense',
    provider: 'FAS',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: DEFENSE_CURATED_LAST_UPDATED,
    notes: 'Deployed / reserve / retired warhead counts for the nine nuclear-armed states, per the Federation of American Scientists.',
    sourceUrl: 'https://fas.org/initiative/status-world-nuclear-forces/',
  },
  {
    id: 'ucdp-battle-deaths',
    name: 'UCDP battle-related deaths 1989-2024',
    category: 'defense',
    provider: 'UCDP',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: DEFENSE_CURATED_LAST_UPDATED,
    notes: 'Uppsala Conflict Data Program v25.1. Annual deaths grouped by region plus active state-based conflict counts.',
    sourceUrl: 'https://ucdp.uu.se/downloads/',
  },
  {
    id: 'un-peacekeeping-budget',
    name: 'UN peacekeeping budget',
    category: 'defense',
    provider: 'UN',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: DEFENSE_CURATED_LAST_UPDATED,
    notes: 'UN Fifth Committee approved peacekeeping budget and active mission count.',
    sourceUrl: 'https://peacekeeping.un.org/en/how-we-are-funded',
  },

  // ── Cultural Capital ──────────────────────────────────────────────────
  {
    id: 'wb-education',
    name: 'Education indicators (WB)',
    category: 'cultural',
    provider: 'World Bank',
    seriesIds: ['SE.XPD.TOTL.GD.ZS', 'SE.TER.ENRR', 'SE.ADT.LITR.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Public education spending, tertiary enrolment, adult literacy.',
  },
  {
    id: 'qs-world-university',
    name: 'QS World University Rankings 2026',
    category: 'cultural',
    provider: 'QS',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-06-19',
    notes: 'Curated top-100 university list plus per-country top-university mapping.',
    sourceUrl: 'https://www.topuniversities.com/university-rankings/world-university-rankings',
  },
  {
    id: 'wb-ip-trade',
    name: 'IP receipts & payments (WB)',
    category: 'cultural',
    provider: 'World Bank',
    seriesIds: ['BX.GSR.ROYL.CD', 'BM.GSR.ROYL.CD'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
  },

  // ── Climate Ledger (live) ─────────────────────────────────────────────
  {
    id: 'wb-ghg',
    name: 'Greenhouse gas emissions (CO₂, CH₄, N₂O)',
    category: 'climate',
    provider: 'World Bank',
    seriesIds: ['EN.ATM.CO2E.KT', 'EN.ATM.CO2E.PC', 'EN.ATM.METH.KT.CE', 'EN.ATM.NOXE.KT.CE'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Absolute CO₂ (kt), per-capita CO₂ (t), and methane / N₂O expressed as kt CO₂-equivalent.',
    sourceUrl: 'https://data.worldbank.org/topic/climate-change',
  },
  {
    id: 'wb-energy-mix',
    name: 'Electricity generation mix',
    category: 'climate',
    provider: 'World Bank',
    seriesIds: ['EG.ELC.COAL.ZS', 'EG.ELC.RNEW.ZS', 'EG.USE.COMM.FO.ZS', 'EG.FEC.RNEW.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Coal share, renewables share, fossil-fuel share of total energy consumption.',
  },
  {
    id: 'wb-energy-dependence',
    name: 'Net energy imports & electricity access',
    category: 'energy',
    provider: 'World Bank',
    seriesIds: ['EG.IMP.CONS.ZS', 'EG.ELC.ACCS.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Net energy imports as a share of energy use (negative = net exporter) and share of population with electricity access. The import series lags by several years for most countries. Powers Chapter 1 of /energy-ledger.',
    sourceUrl: 'https://data.worldbank.org/indicator/EG.IMP.CONS.ZS',
  },
  {
    id: 'wb-health-spend',
    name: 'Health expenditure & life expectancy',
    category: 'health',
    provider: 'World Bank',
    seriesIds: ['SH.XPD.CHEX.GD.ZS', 'SP.DYN.LE00.IN', 'SH.DYN.MORT', 'SH.MED.PHYS.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Current health expenditure (% of GDP), life expectancy at birth, under-5 mortality and physician density. Expenditure figures originate in the WHO Global Health Expenditure Database and typically lag by two to three years. Powers Chapter 1 of /health-ledger.',
    sourceUrl: 'https://data.worldbank.org/indicator/SH.XPD.CHEX.GD.ZS',
  },
  {
    id: 'wb-land-nature',
    name: 'Land use & protected areas',
    category: 'climate',
    provider: 'World Bank',
    seriesIds: ['AG.LND.FRST.ZS', 'ER.LND.PTLD.ZS'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Forest area (% of land) and terrestrial protected areas (% of land).',
  },
  {
    id: 'wb-air-quality',
    name: 'PM2.5 air pollution exposure',
    category: 'climate',
    provider: 'World Bank',
    seriesIds: ['EN.ATM.PM25.MC.M3'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Mean annual population-weighted exposure to PM2.5, benchmarked against the WHO 5 µg/m³ guideline.',
  },

  // ── Climate Ledger (curated snapshots) ────────────────────────────────
  {
    id: 'unfccc-ndc',
    name: 'NDC 2035 targets (top-20 emitters)',
    category: 'climate',
    provider: 'UNFCCC',
    refreshCadence: 'irregular',
    live: false,
    lastUpdated: CLIMATE_CURATED_LAST_UPDATED,
    notes: 'Nationally Determined Contributions submitted to the UNFCCC NDC Registry. Falls back to 2030 target where a 2035 pledge has not yet been submitted.',
    sourceUrl: 'https://unfccc.int/NDCREG',
  },
  {
    id: 'gem-coal-tracker',
    name: 'Global Coal Plant Tracker',
    category: 'climate',
    provider: 'Global Energy Monitor',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: CLIMATE_CURATED_LAST_UPDATED,
    notes: 'Operating / under-construction / announced / retired GW of coal generation by country.',
    sourceUrl: 'https://globalenergymonitor.org/projects/global-coal-plant-tracker/',
  },
  {
    id: 'oecd-gcf-finance',
    name: 'Climate finance flows (OECD DAC + GCF)',
    category: 'climate',
    provider: 'OECD DAC / GCF',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: CLIMATE_CURATED_LAST_UPDATED,
    notes: 'Cumulative pledged vs disbursed climate finance by donor, plus the annual $100Bn Copenhagen mobilisation series.',
    sourceUrl: 'https://www.oecd.org/climate-change/finance-usd-100-billion-goal/',
  },
  {
    id: 'emdat-disasters',
    name: 'EM-DAT climate-related disasters 1990-2024',
    category: 'climate',
    provider: 'EM-DAT',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: CLIMATE_CURATED_LAST_UPDATED,
    notes: 'Annual counts of floods, storms, droughts, wildfires and extreme-temperature events grouped by continent.',
    sourceUrl: 'https://www.emdat.be/',
  },
  {
    id: 'nasa-gistemp',
    name: 'Global temperature anomaly (NASA GISTEMP v4)',
    category: 'climate',
    provider: 'Curated',
    refreshCadence: 'monthly',
    live: false,
    lastUpdated: CLIMATE_CURATED_LAST_UPDATED,
    notes: 'Land-ocean temperature anomaly vs 1951-1980 base period. Snapshot of the annual mean series.',
    sourceUrl: 'https://data.giss.nasa.gov/gistemp/',
  },

  // ── Passport & mobility ───────────────────────────────────────────────
  {
    id: 'passport-index',
    name: 'Passport visa-free access',
    category: 'mobility',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: '2025-07-01',
    notes: 'Curated visa policy matrix (visa-free / visa-on-arrival / eTA / visa-required) for major passports, plus mobility & advisory scoring. Powers the /cultural-capital passport tab.',
    sourceUrl: 'https://www.henleyglobal.com/passport-index',
  },

  // ── Trade (UN Comtrade live + curated bilateral flows) ────────────────
  {
    id: 'un-comtrade',
    name: 'Bilateral goods trade by partner (UN Comtrade)',
    category: 'trade',
    provider: 'UN',
    refreshCadence: 'monthly',
    live: true,
    lastUpdated: LIVE,
    notes: 'Partner-level goods exports and imports from the UN Comtrade public API, used to compute partner diversity and concentration. Powers the live-data mode of /trading-places. Free-tier rate limits mean coverage can be partial.',
    sourceUrl: 'https://comtradeplus.un.org/',
    qualityFlags: ['estimate'],
  },
  {
    id: 'bilateral-trade-curated',
    name: 'Bilateral trade flow estimates (curated)',
    category: 'trade',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-09-15',
    notes: 'Hand-compiled 2025 bilateral goods flow estimates between major economies, reconciled from national statistics offices and UN Comtrade. These are estimates, not an official series. Powers the /trade-network flow diagram.',
    sourceUrl: 'https://comtradeplus.un.org/',
    qualityFlags: ['estimate', 'curated'],
  },
  {
    id: 'trade-ledger-curated',
    name: 'Trade Ledger curated snapshots',
    category: 'trade',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: TRADE_CURATED_LAST_UPDATED,
    notes: 'WTO Applied Tariffs 2024, PIIE US-China tariff timeline 2018-2025, Baltic Dry + Drewry World Container Index snapshots, RCEP/USMCA/CPTPP/EU/AfCFTA membership matrix, USGS + SEMI supply-chain concentration, UNCTAD maritime chokepoints. Powers /trade-ledger.',
    sourceUrl: 'https://www.wto.org/english/res_e/publications_e/wtp2024_e.htm',
  },

  // ── Migration Ledger ──────────────────────────────────────────────────
  {
    id: 'wb-remittances',
    name: 'Remittances received (World Bank)',
    category: 'migration',
    provider: 'World Bank',
    seriesIds: ['BX.TRF.PWKR.CD.DT'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Personal remittances received (current US$). WB series updated annually; some low-income coverage is sparse.',
    sourceUrl: 'https://data.worldbank.org/indicator/BX.TRF.PWKR.CD.DT',
  },
  {
    id: 'wb-migrant-stock',
    name: 'International migrant stock (World Bank)',
    category: 'migration',
    provider: 'World Bank',
    seriesIds: ['SM.POP.TOTL'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Foreign-born population totals, updated via UN DESA into the WB indicator. Powers the Migration Ledger.',
    sourceUrl: 'https://data.worldbank.org/indicator/SM.POP.TOTL',
  },
  {
    id: 'wb-refugees-origin',
    name: 'Refugees by country of origin (UNHCR)',
    category: 'migration',
    provider: 'UNHCR',
    seriesIds: ['UNHCR population API: refugees, coo_all'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Refugees under UNHCR mandate by country of origin, summed over all asylum countries, from the UNHCR Refugee Data Finder API. The latest year is the mid-year figure. The World Bank archived its copy of this series (SM.POP.REFG.OR).',
    sourceUrl: 'https://www.unhcr.org/refugee-statistics/',
  },
  {
    id: 'migration-ledger-curated',
    name: 'Migration Ledger curated snapshots',
    category: 'migration',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: MIGRATION_CURATED_LAST_UPDATED,
    notes: 'UNHCR mid-2025 refugee stocks by origin, KNOMAD top-25 remittance corridors, UN DESA International Migrant Stock 2024, Eurostat EU asylum applications 2015-2024, OECD talent migration (brain drain/gain), IOM Missing Migrants Project deaths by route 2014-2024. Powers /migration-ledger.',
    sourceUrl: 'https://www.unhcr.org/refugee-statistics/',
  },

  // ── Debt Ledger ───────────────────────────────────────────────────────
  {
    id: 'debt-ledger-curated',
    name: 'Debt Ledger curated snapshots',
    category: 'macro',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: DEBT_CURATED_LAST_UPDATED,
    notes: 'IMF WEO Oct-2024 general-government debt projections 2019-2029, S&P/Moody\u2019s/Fitch sovereign ratings mid-2025, 5Y sovereign CDS Sep-2025, sovereign default database 2000-2024 (Bank of Canada / Reinhart-Rogoff), Fed/ECB/BOJ/PBOC quarter-end balance sheet snapshots 2007-2025, BIS household debt 2024. Powers /debt.',
    sourceUrl: 'https://www.imf.org/en/Publications/WEO/weo-database/2024/October',
    qualityFlags: ['estimate', 'curated'],
  },

  // ── Health Ledger (curated snapshots) ────────────────────────────────
  {
    id: 'health-ledger-curated',
    name: 'Health Ledger curated snapshots',
    category: 'health',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: HEALTH_CURATED_LAST_UPDATED,
    notes: 'WHO Global Health Expenditure Database 2023 spend-outcome pairs, IHME Global Burden of Disease 2023 DALY series, Johns Hopkins Global Health Security Index 2021 + WHO JEE core capacity, Pharma Intelligence top-15 R&D 2024, WHO Mental Health Atlas 2020 prevalence + treatment gap, dual-burden obesity/undernutrition (WHO NCD Atlas 2022). Powers /health-ledger.',
    sourceUrl: 'https://www.who.int/data/gho',
  },

  // ── Energy Ledger (curated snapshots) ────────────────────────────────
  {
    id: 'energy-ledger-curated',
    name: 'Energy Ledger curated snapshots',
    category: 'energy',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: ENERGY_CURATED_LAST_UPDATED,
    notes: 'IEA Electricity 2025 generation mix, BNEF Global Storage Outlook 2024 battery build-out 2015-2030, IGU World LNG Report 2024 top flows, IAEA PRIS Sep-2025 reactor status + policy stance, EIA International Energy Statistics 2024 + BP Statistical Review proven reserves, IEA WEO 2024 capacity factors, IEA Efficiency 2024 intensity. Powers /energy-ledger.',
    sourceUrl: 'https://www.iea.org/reports/electricity-2025',
  },

  // ── Labour Ledger (curated snapshots) ─────────────────────────────────
  {
    id: 'labor-ledger-curated',
    name: 'Labour Ledger curated snapshots',
    category: 'labor',
    provider: 'Curated',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: LABOR_CURATED_LAST_UPDATED,
    notes: 'ILO Global Wage Report 2024-25 median PPP hourly wages + real growth, OECD/ICTWSS union density + bargaining coverage (latest year, mostly 2023-24), ILOSTAT SDG 8.3.1 informal employment (latest survey year), UN DESA World Population Prospects 2024 working-age 2000-2050, OECD Employment Outlook 2024 AI exposure + complementarity, ILO modelled gender-LFP 2025, ILO modelled youth unemployment 2010-2025 by income group (WDI). Powers /labor-ledger.',
    sourceUrl: 'https://ilostat.ilo.org/',
  },

  // ── AI/Technology Ledger ─────────────────────────────────────────────
  {
    id: 'ai-ledger-curated',
    name: 'AI Ledger curated snapshots',
    category: 'technology',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: AI_CURATED_LAST_UPDATED,
    notes: 'Stanford AI Index 2024/25 notable-model counts, Epoch AI frontier model release registry 2018-2025, SEMI + TrendForce foundry capacity Q2-2025, Stanford AI Index + CB Insights AI private-market investment 2018-2024, IEA Electricity 2025 data-centre energy projections, MacroPolo Global AI Talent Tracker, 2023-2025 AI regulation timeline (EU AI Act, US EOs, GAISI, PRC generative-AI rules). Powers /ai-ledger.',
    sourceUrl: 'https://hai.stanford.edu/ai-index',
  },
  {
    id: 'ai-power-network',
    name: 'AI power network (companies and relationships)',
    category: 'technology',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: NETWORK_LAST_UPDATED,
    notes: 'Profiles of ~60 companies across the AI stack and ~180 supply, compute, investment and partnership links. Revenue from latest annual reports and 10-K/20-F filings (non-USD converted at 2025 average rates); listed values are exchange market caps; private values are the latest reported funding round or deal valuation; AI-lab revenue is company or press-reported run-rate. Chokepoint shares are TrendForce, Counterpoint, SEMI and company estimates. Powers the Power Network chapter of /ai-ledger.',
    sourceUrl: 'https://www.sec.gov/edgar',
    qualityFlags: ['curated', 'estimate'],
  },
  {
    id: 'tech-power-network',
    name: 'Tech power network (companies, relationships and commodity flows)',
    category: 'technology',
    provider: 'Curated',
    refreshCadence: 'quarterly',
    live: false,
    lastUpdated: NETWORK_LAST_UPDATED,
    notes: 'The AI power network plus ~80 energy, nuclear, mining, materials, battery, grid, carmaker, auto-tech, internet, software, cybersecurity, telecoms and payments companies (~140 total, 24 categories in 9 sectors) and ~350 links, with physical inputs such as electricity, copper, rare earths, lithium and batteries tagged on supply links. Revenue from latest annual reports (non-USD at 2025 average rates; "(approx.)" where only guidance or press estimates exist); listed values are exchange market caps; private values are the latest funding-round, buyout or deal valuation. Mineral chokepoint shares are IEA and USGS estimates. Powers the Power Network chapter of /technology.',
    sourceUrl: 'https://www.iea.org/reports/global-critical-minerals-outlook-2024',
    qualityFlags: ['curated', 'estimate'],
  },

  // ── FX correlations ───────────────────────────────────────────────────
  {
    id: 'currency-correlations',
    name: 'Currency correlation matrix',
    category: 'fx',
    provider: 'Frankfurter',
    refreshCadence: 'daily',
    live: true,
    lastUpdated: LIVE,
    notes: 'Rolling 90-day return-correlation matrix computed client-side from FRED + Frankfurter daily rates. Derived rather than published, so it moves whenever the underlying rates move.',
    qualityFlags: ['estimate'],
  },

  // ── Cultural: UNESCO / UNCTAD / UNWTO ─────────────────────────────────
  {
    id: 'unesco-heritage',
    name: 'UNESCO World Heritage Sites',
    category: 'cultural',
    provider: 'UNESCO',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-07-30',
    notes: 'Cultural / natural / mixed heritage sites by country, plus UNESCO Creative Cities and creative-goods trade metrics.',
    sourceUrl: 'https://whc.unesco.org/en/list',
  },
  {
    id: 'unctad-creative-goods',
    name: 'UNCTAD creative goods trade',
    category: 'cultural',
    provider: 'UNCTAD',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-07-30',
    notes: 'Creative-industries exports as a share of goods trade, from UNCTAD Creative Economy Outlook.',
    sourceUrl: 'https://unctad.org/topic/trade-analysis/creative-economy-programme',
  },
  {
    id: 'unwto-tourism',
    name: 'UNWTO international tourist arrivals',
    category: 'cultural',
    provider: 'UNWTO',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-07-30',
    notes: 'International tourism receipts and arrivals, from UN Tourism Barometer.',
    sourceUrl: 'https://www.unwto.org/tourism-statistics',
  },

  // ── ITU (digital access) ──────────────────────────────────────────────
  {
    id: 'itu-digital-access',
    name: 'Internet users & mobile subscriptions',
    category: 'technology',
    provider: 'ITU',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-02-01',
    notes: 'Individuals using the internet (% of population) and mobile-cellular subscriptions per 100 inhabitants, covering 2018-2024. The ITU DataHub publishes no open REST API, so /api/itu serves a transcribed snapshot of their published tables rather than fetching live.',
    sourceUrl: 'https://datahub.itu.int/',
    qualityFlags: ['curated', 'frozen'],
  },

  // ── WIPO (patents & innovation) ───────────────────────────────────────
  {
    id: 'wipo-patents',
    name: 'Patent filings (WIPO)',
    category: 'technology',
    provider: 'WIPO',
    refreshCadence: 'annual',
    live: false,
    lastUpdated: '2025-02-01',
    notes: 'Resident and non-resident patent applications by country, covering 2018-2023. WIPO IP Statistics is published as bulk downloads with no open REST API, so /api/wipo serves a transcribed snapshot rather than fetching live.',
    sourceUrl: 'https://www.wipo.int/ipstats/en/',
    qualityFlags: ['curated', 'frozen'],
  },

  {
    id: 'wb-digital-adoption',
    name: 'Internet use & mobile subscriptions',
    category: 'technology',
    provider: 'World Bank',
    seriesIds: ['IT.NET.USER.ZS', 'IT.CEL.SETS.P2'],
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'Individuals using the internet (% of population) and mobile cellular subscriptions per 100 people, originally compiled by the ITU and redistributed by the World Bank. The internet series counts any use in the previous three months at any speed, so it measures reach rather than quality of access. Subscriptions exceed 100 in many countries because of dual-SIM use.',
    sourceUrl: 'https://data.worldbank.org/indicator/IT.NET.USER.ZS',
  },

  // ── Eurostat (EU tech and R&D) ────────────────────────────────────────
  {
    id: 'eurostat-tech',
    name: 'R&D spending, patents & high-tech exports (EU)',
    category: 'technology',
    provider: 'Eurostat',
    refreshCadence: 'annual',
    live: true,
    lastUpdated: LIVE,
    notes: 'EU-27 R&D expenditure, EPO patent applications, and high-tech exports as share of total. Fetched from the Eurostat SDMX endpoint.',
    sourceUrl: 'https://ec.europa.eu/eurostat/data/database',
  },

  // ── IMF direct (fallback for policy rates and debt) ───────────────────
  {
    id: 'imf-direct',
    name: 'IMF SDMX (interest rates & government debt)',
    category: 'macro',
    provider: 'IMF',
    seriesIds: ['IFS/*/PMP_IX', 'IFS/*/GGXWDG_GDP'],
    refreshCadence: 'quarterly',
    live: true,
    lastUpdated: LIVE,
    notes: 'IMF International Financial Statistics as a secondary source for policy rates and general-government gross debt, used when FRED / OECD coverage is thin.',
    sourceUrl: 'https://data.imf.org/',
  },

  // ── BIS direct (policy rates fallback) ────────────────────────────────
  {
    id: 'bis-direct',
    name: 'BIS SDMX (policy rates, REER)',
    category: 'rates',
    provider: 'BIS',
    refreshCadence: 'monthly',
    live: true,
    lastUpdated: LIVE,
    notes: 'Direct BIS SDMX feed for central-bank policy rates and real effective exchange rates, used as a fallback layer alongside FRED and OECD.',
    sourceUrl: 'https://stats.bis.org/',
  },

  // ── OECD PISA (education) ─────────────────────────────────────────────
  {
    id: 'oecd-pisa',
    name: 'OECD PISA 2022 assessment',
    category: 'cultural',
    provider: 'OECD',
    refreshCadence: 'irregular',
    live: false,
    lastUpdated: '2023-12-05',
    notes: 'PISA is a triennial 15-year-old assessment, so this is the oldest snapshot on the site by design rather than by neglect. The 2022 wave is the current release; the next wave is expected end of 2026. Reading / math / science mean scores by country.',
    sourceUrl: 'https://www.oecd.org/pisa/',
    qualityFlags: ['frozen', 'curated'],
  },
];

// Helpers for the /data-sources page.
export const CATEGORY_LABELS: Record<DataCategory, string> = {
  macro: 'Macro Fundamentals',
  rates: 'Interest Rates',
  defense: 'Defence',
  resources: 'Resources & Commodities',
  cultural: 'Cultural Capital',
  climate: 'Climate',
  fx: 'Foreign Exchange',
  housing: 'Housing',
  governance: 'Governance',
  trade: 'Trade',
  mobility: 'Mobility & Passport',
  technology: 'Technology & Innovation',
  migration: 'Migration',
  health: 'Health',
  energy: 'Energy',
  labor: 'Labour',
};

// Returns true when a curated snapshot is older than `stalenessMonths`.
// Live series are never stale.
export function isStale(entry: DataSourceEntry, stalenessMonths: number = 12): boolean {
  if (entry.live) return false;
  const parsed = Date.parse(entry.lastUpdated);
  if (Number.isNaN(parsed)) return false;
  const ageMs = Date.now() - parsed;
  return ageMs > stalenessMonths * 30 * 24 * 60 * 60 * 1000;
}
