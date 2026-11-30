import axios from "axios";
import { clientCache, CacheKeys, CURRENT_CACHE_VERSION } from "./clientCache";
import { fetchUSADataFromFRED, fetchUSATechDataFromFRED, clearFREDCache, type USADataPoint, type USATechData } from "./fred";
import { fetchAllPolicyRates, fetchAllLongTermRates, clearPolicyRatesCache, type PolicyRateDataPoint } from "./policyRates";
import { fetchHousePrices, type HousePricePoint } from "./housePrices";
import { fetchOECDPolicyRates, fetchOECDTechnologyData, fetchOECDLongTermRates, fetchOECDHousePrices, clearOECDCache, type OECDDataPoint, type OECDTechData } from "./oecd";
import { fetchJapanGovernmentDebtIMF, fetchIMFGovernmentDebt, clearIMFCache, type IMFDataPoint } from "./imf";
import { fetchBISPolicyRates, clearBISCache, type BISDataPoint } from "./bis";
import { fetchUnhcrRefugeesByOrigin } from "./unhcr";
import { TECHNOLOGY_FALLBACK_DATA, type FallbackDataPoint } from "../data/technologyFallbackData";
import { 
  vcFundingData, 
  unicornData, 
  aiPatentData, 
  ecommerceAdoptionData, 
  digitalPaymentData,
  stemGraduatesData,
  techEmploymentData,
  startupDensityData,
  convertToCountryData
} from "../data/extendedTechData";
import { fetchWIPOPatentData, type WIPOTechData, type WIPODataPoint } from "./wipo";
import { fetchEurostatTechnologyData, type EurostatTechData, type EurostatDataPoint } from "./eurostat";
import { fetchITUTechnologyData, type ITUTechData, type ITUDataPoint } from "./itu";
import { debugLog, debugWarn } from '../lib/log';

// Type definitions for economic data
export interface CountryData {
  year: number;
  [countryCode: string]: number | string;
}

// World Bank API — routed through our own Next.js proxy at /api/worldbank
// instead of api.worldbank.org directly. The public WB endpoint fronts a
// WAF/CDN that intermittently blocks browser requests for specific series
// (in particular the MS.MIL.* family) with 403 / HTML challenge pages;
// making the call server-side sidesteps that fingerprinting.
const WORLD_BANK_PROXY_URL = '/api/worldbank';
const INDICATORS = {
  INTEREST_RATE: 'FR.INR.RINR', // Real interest rate
  EMPLOYMENT_RATE: 'SL.EMP.TOTL.SP.ZS', // Employment to population ratio
  UNEMPLOYMENT_RATE: 'SL.UEM.TOTL.ZS', // Unemployment rate
  GOVERNMENT_DEBT: 'GC.DOD.TOTL.GD.ZS', // Central government debt, total (% of GDP)
  INFLATION_RATE: 'FP.CPI.TOTL.ZG', // Inflation, consumer prices (annual %)
  GDP_GROWTH: 'NY.GDP.MKTP.KD.ZG', // GDP growth (annual %)
  CPI: 'FP.CPI.TOTL', // Consumer price index (2010 = 100)
  POPULATION_GROWTH: 'SP.POP.GROW', // Population growth (annual %)
  FDI: 'BX.KLT.DINV.WD.GD.ZS', // Foreign direct investment, net inflows (% of GDP)
  TRADE_BALANCE: 'NE.TRD.GNFS.ZS', // Trade (% of GDP)
  GOVERNMENT_SPENDING: 'NE.CON.GOVT.ZS', // General government final consumption expenditure (% of GDP)
  LABOR_PRODUCTIVITY: 'SL.GDP.PCAP.EM.KD', // GDP per person employed (constant 2017 PPP $)
  GINI_COEFFICIENT: 'SI.POV.GINI', // Gini index
  RD_SPENDING: 'GB.XPD.RSDV.GD.ZS', // Research and development expenditure (% of GDP)
  ENERGY_CONSUMPTION: 'EG.USE.PCAP.KG.OE', // Energy use (kg of oil equivalent per capita)
  
  // Additional Economic Indicators
  GDP_PER_CAPITA_PPP: 'NY.GDP.PCAP.PP.CD', // GDP per capita, PPP (current international $)
  CURRENT_ACCOUNT: 'BN.CAB.XOKA.GD.ZS', // Current account balance (% of GDP)
  GROSS_CAPITAL_FORMATION: 'NE.GDI.TOTL.ZS', // Gross capital formation (% of GDP)
  RESERVES_MONTHS_IMPORTS: 'FI.RES.TOTL.MO', // Total reserves in months of imports
  EXCHANGE_RATE: 'PA.NUS.FCRF', // Official exchange rate (LCU per US$, period average)
  POVERTY_RATE: 'SI.POV.DDAY', // Poverty headcount ratio at $2.15 a day (2017 PPP) (% of population)
  TERTIARY_ENROLLMENT: 'SE.TER.ENRR', // School enrolment, tertiary (% gross)
  TAX_REVENUE: 'GC.TAX.TOTL.GD.ZS', // Tax revenue (% of GDP)
  DOMESTIC_CREDIT: 'FS.AST.PRVT.GD.ZS', // Domestic credit to private sector (% of GDP)
  EXPORTS: 'NE.EXP.GNFS.ZS', // Exports of goods and services (% of GDP)
  IMPORTS: 'NE.IMP.GNFS.ZS', // Imports of goods and services (% of GDP)
  LIFE_EXPECTANCY: 'SP.DYN.LE00.IN', // Life expectancy at birth, total (years)
  URBAN_POPULATION: 'SP.URB.TOTL.IN.ZS', // Urban population (% of total population)
  HIGHTECH_EXPORTS: 'TX.VAL.TECH.MF.ZS', // High-technology exports (% of manufactured exports)
  CO2_EMISSIONS: 'EN.GHG.CO2.PC.CE.AR5', // CO2 emissions excl. LULUCF (t CO2e per capita); replaced archived EN.ATM.CO2E.PC
  NET_MIGRATION: 'SM.POP.NETM', // Net migration
  
  // Top 10 High-Impact Additional Indicators
  LABOR_FORCE_PARTICIPATION: 'SL.TLF.CACT.ZS', // Labour force participation rate (% of total population ages 15+)
  BUDGET_BALANCE: 'GC.NLD.TOTL.GD.ZS', // Net lending (+) / net borrowing (-) (% of GDP); GC.BAL.CASH.GD.ZS no longer returns data
  HEALTHCARE_EXPENDITURE: 'SH.XPD.CHEX.GD.ZS', // Current health expenditure (% of GDP)
  EDUCATION_EXPENDITURE: 'SE.XPD.TOTL.GD.ZS', // Government expenditure on education, total (% of GDP)
  INTERNET_USERS: 'IT.NET.USER.ZS', // Individuals using the Internet (% of population)
  YOUTH_UNEMPLOYMENT: 'SL.UEM.1524.ZS', // Unemployment, youth total (% of total labour force ages 15-24)
  MANUFACTURING_VALUE_ADDED: 'NV.IND.MANF.ZS', // Manufacturing, value added (% of GDP)
  HOUSEHOLD_CONSUMPTION: 'NE.CON.PRVT.ZS', // Households and NPISHs final consumption expenditure (% of GDP)
  RENEWABLE_ENERGY: 'EG.FEC.RNEW.ZS', // Renewable energy consumption (% of total final energy consumption)
  FEMALE_LABOR_FORCE: 'SL.TLF.CACT.FE.ZS', // Labour force participation rate, female (% of female population ages 15+)
  
  // Advanced Economic & Development Indicators
  MILITARY_EXPENDITURE: 'MS.MIL.XPND.GD.ZS', // Military expenditure (% of GDP)
  // Defence Ledger additions — SIPRI-sourced series exposed via World Bank
  MILITARY_EXPENDITURE_USD: 'MS.MIL.XPND.CD', // Military expenditure (current US$)
  MILITARY_PCT_GOV_EXP: 'MS.MIL.XPND.ZS', // Military expenditure (% of central government expenditure)
  ARMS_EXPORTS_TIV: 'MS.MIL.XPRT.KD', // Arms exports (SIPRI trend indicator values, constant 1990 US$)
  ARMS_IMPORTS_TIV: 'MS.MIL.MPRT.KD', // Arms imports (SIPRI trend indicator values, constant 1990 US$)
  ARMED_FORCES_PERSONNEL: 'MS.MIL.TOTL.P1', // Armed forces personnel, total
  MARKET_CAPITALIZATION: 'CM.MKT.LCAP.GD.ZS', // Market capitalisation of listed domestic companies (% of GDP)
  SCIENTIFIC_PUBLICATIONS: 'IP.JRN.ARTC.SC', // Scientific and technical journal articles
  ICT_EXPORTS: 'TX.VAL.ICTG.ZS.UN', // ICT goods exports (% of total goods exports)
  MOBILE_SUBSCRIPTIONS: 'IT.CEL.SETS.P2', // Mobile cellular subscriptions (per 100 people)
  PATENT_APPLICATIONS: 'IP.PAT.RESD', // Patent applications, residents
  SOCIAL_SPENDING: 'per_si_allsi.cov_pop_tot', // Social protection coverage (% of population)
  PUBLIC_DEBT_SERVICE: 'GC.XPN.INTP.RV.ZS', // Interest payments (% of revenue)
  SERVICES_VALUE_ADDED: 'NV.SRV.TOTL.ZS', // Services, value added (% of GDP)
  AGRICULTURAL_VALUE_ADDED: 'NV.AGR.TOTL.ZS', // Agriculture, forestry, and fishing, value added (% of GDP)
  TRADE_OPENNESS: 'NE.TRD.GNFS.ZS', // Trade (% of GDP) - sum of exports and imports
  TARIFF_RATE: 'TM.TAX.MRCH.SM.AR.ZS', // Tariff rate, applied, simple mean, all products (%)
  TOURISM_RECEIPTS: 'ST.INT.RCPT.XP.ZS', // International tourism, receipts (% of total exports)
  PRIVATE_INVESTMENT: 'NE.GDI.FPRV.ZS', // Gross fixed capital formation, private sector (% of GDP)
  NEW_BUSINESS_DENSITY: 'IC.BUS.NDNS.ZS', // New businesses registered (number per 1,000 people ages 15-64)
  
  // Technology & Innovation Indicators
  PATENT_APPLICATIONS_NONRES: 'IP.PAT.NRES', // Patent applications, non-residents
  TRADEMARK_APPLICATIONS: 'IP.TMK.RESD', // Trademark applications, direct resident
  RESEARCHERS_RD: 'SP.POP.SCIE.RD.P6', // Researchers in R&D (per million people)
  TECHNICIANS_RD: 'SP.POP.TECH.RD.P6', // Technicians in R&D (per million people)
  IP_RECEIPTS: 'BX.GSR.ROYL.CD', // Charges for the use of intellectual property, receipts (BoP, current US$)
  IP_PAYMENTS: 'BM.GSR.ROYL.CD', // Charges for the use of intellectual property, payments (BoP, current US$)
  
  // Digital Infrastructure Indicators
  BROADBAND_SUBSCRIPTIONS: 'IT.NET.BBND.P2', // Fixed broadband subscriptions (per 100 people)
  SECURE_SERVERS: 'IT.NET.SECR.P6', // Secure Internet servers (per 1 million people)
  ICT_GOODS_IMPORTS: 'TM.VAL.ICTG.ZS.UN', // ICT goods imports (% of total goods imports)
  
  // Digital Economy Indicators
  ICT_SERVICE_EXPORTS: 'BX.GSR.CCIS.ZS', // ICT service exports (% of service exports)

  // Live replacements for formerly static-only datasets
  STEM_GRADUATES: 'SE.TER.GRAD.SC.ZS', // STEM graduates (% of total tertiary graduates)

  // Cultural Capital Indicators
  TOURISM_ARRIVALS: 'ST.INT.ARVL', // International tourism, number of arrivals
  TOURISM_RECEIPTS_USD: 'ST.INT.RCPT.CD', // International tourism, receipts (current US$)
  TOURISM_EXPENDITURE_USD: 'ST.INT.XPND.CD', // International tourism, expenditure (current US$)
  TOURISM_DEPARTURES: 'ST.INT.DPRT', // International tourism, number of departures

  // Worldwide Governance Indicators (range -2.5 to +2.5, annual).
  // World Bank archived the legacy CC.EST / GE.EST etc. codes in 2024 and
  // moved WGI into its own database (source=3). New codes are GOV_WGI_<dim>.EST.
  GOVERNANCE_CORRUPTION: 'GOV_WGI_CC.EST', // Control of Corruption: Estimate
  GOVERNANCE_EFFECTIVENESS: 'GOV_WGI_GE.EST', // Government Effectiveness: Estimate
  GOVERNANCE_STABILITY: 'GOV_WGI_PV.EST', // Political Stability and Absence of Violence/Terrorism: Estimate
  GOVERNANCE_REGULATION: 'GOV_WGI_RQ.EST', // Regulatory Quality: Estimate
  GOVERNANCE_RULEOFLAW: 'GOV_WGI_RL.EST', // Rule of Law: Estimate
  GOVERNANCE_VOICE: 'GOV_WGI_VA.EST', // Voice and Accountability: Estimate

  // Demographics
  POP_AGE_0_14: 'SP.POP.0014.TO.ZS', // Population ages 0-14 (% of total)
  POP_AGE_15_64: 'SP.POP.1564.TO.ZS', // Population ages 15-64 (% of total)
  POP_AGE_65PLUS: 'SP.POP.65UP.TO.ZS', // Population ages 65 and above (% of total)
  FERTILITY_RATE: 'SP.DYN.TFRT.IN', // Fertility rate, total (births per woman)
  DEPENDENCY_RATIO: 'SP.POP.DPND.OL', // Age dependency ratio, old (% of working-age population)

  // Health systems depth
  PHYSICIANS_PER_1000: 'SH.MED.PHYS.ZS', // Physicians (per 1,000 people)
  HOSPITAL_BEDS: 'SH.MED.BEDS.ZS', // Hospital beds (per 1,000 people)
  IMMUNIZATION_DPT: 'SH.IMM.IDPT', // Immunization, DPT (% of children ages 12-23 months)
  IMMUNIZATION_MEASLES: 'SH.IMM.MEAS', // Immunization, measles (% of children ages 12-23 months)
  UNDER5_MORTALITY: 'SH.DYN.MORT', // Mortality rate, under-5 (per 1,000 live births)
  MATERNAL_MORTALITY: 'SH.STA.MMRT', // Maternal mortality ratio (per 100,000 live births)

  // Resource rents
  TOTAL_RESOURCE_RENTS: 'NY.GDP.TOTL.RT.ZS', // Total natural resources rents (% of GDP)
  OIL_RENTS: 'NY.GDP.PETR.RT.ZS', // Oil rents (% of GDP)
  MINERAL_RENTS: 'NY.GDP.MINR.RT.ZS', // Mineral rents (% of GDP)
  COAL_RENTS: 'NY.GDP.COAL.RT.ZS', // Coal rents (% of GDP)
  NATURAL_GAS_RENTS: 'NY.GDP.NGAS.RT.ZS', // Natural gas rents (% of GDP)
  FOREST_RENTS: 'NY.GDP.FRST.RT.ZS', // Forest rents (% of GDP)
  ENERGY_IMPORTS_NET: 'EG.IMP.CONS.ZS', // Energy imports, net (% of energy use)
  FOSSIL_FUEL_EXPORTS: 'TX.VAL.FUEL.ZS.UN', // Fuel exports (% of merchandise exports)
  ORES_METALS_EXPORTS: 'TX.VAL.MMTL.ZS.UN', // Ores and metals exports (% of merchandise exports)
  ELECTRICITY_ACCESS: 'EG.ELC.ACCS.ZS', // Access to electricity (% of population)

  // Inequality / income distribution
  // World Bank publishes quintile / decile shares, not a direct "bottom 40%" series.
  // We compute bottom 40% client-side as FRST.20 + 02ND.20.
  INCOME_SHARE_TOP10: 'SI.DST.10TH.10', // Income share held by highest 10%
  INCOME_SHARE_LOWEST20: 'SI.DST.FRST.20', // Income share held by lowest 20%
  INCOME_SHARE_SECOND20: 'SI.DST.02ND.20', // Income share held by second 20%

  // External debt & external balance
  EXTERNAL_DEBT: 'DT.DOD.DECT.GN.ZS', // External debt stocks (% of GNI)
  REER: 'PX.REX.REER', // Real effective exchange rate index (2010 = 100)

  // Environment
  PM25: 'EN.ATM.PM25.MC.M3', // PM2.5 air pollution, mean annual exposure (µg/m³)

  // Climate Ledger (v25) — greenhouse gas totals, land / protected area,
  // energy-mix composition. urban population (SP.URB.TOTL.IN.ZS) and net
  // energy imports (EG.IMP.CONS.ZS) are already exposed above via
  // URBAN_POPULATION and ENERGY_IMPORTS_NET.
  // The World Bank archived the EN.ATM.*.KT codes; the EN.GHG.* replacements
  // are in Mt CO2e and are scaled to kt in fetchGlobalDataLive.
  CO2_EMISSIONS_KT: 'EN.GHG.CO2.MT.CE.AR5', // CO2 emissions excl. LULUCF
  METHANE_EMISSIONS: 'EN.GHG.CH4.MT.CE.AR5', // Methane emissions (CO2 equivalent)
  NITROUS_OXIDE_EMISSIONS: 'EN.GHG.N2O.MT.CE.AR5', // N2O emissions (CO2 equivalent)
  FOREST_AREA_PCT: 'AG.LND.FRST.ZS', // Forest area (% of land area)
  PROTECTED_AREA_PCT: 'ER.LND.PTLD.ZS', // Terrestrial protected areas (% of total land area)
  FOSSIL_FUEL_SHARE: 'EG.USE.COMM.FO.ZS', // Fossil fuel energy consumption (% of total)
  ELEC_FROM_COAL: 'EG.ELC.COAL.ZS', // Electricity production from coal sources (% of total)
  ELEC_FROM_RENEWABLES: 'EG.ELC.RNEW.ZS', // Renewable electricity output (% of total electricity output)

  // Migration Ledger (v28) — remittances received, migrant stock, refugees
  // by country of origin. All annual, sparse in some low-income countries.
  REMITTANCES_RECEIVED_USD: 'BX.TRF.PWKR.CD.DT', // Personal remittances, received (current US$)
  MIGRANT_STOCK: 'SM.POP.TOTL',                   // International migrant stock, total
};

// Country codes for major economies (exported for cross-service consistency
// checks and unit tests — see services/climateCurated roster drift check).
export const COUNTRY_CODES = [
  'US', 'CA', 'GB', 'FR', 'DE', 'IT', 'JP', 'AU', 'MX', 'KR', 'ES', 'SE', 'CH', 'TR', 'NG', 'CN', 'RU', 'BR', 'CL', 'AR', 'IN', 'NO',
  'NL', 'PT', 'BE', 'ID', 'ZA', 'PL', 'SA', 'EG', 'IL', 'SG',
  // Defence Ledger (v21) additions
  'UA',
  // Roster expansion (v26) — Africa, Middle East, South & Southeast Asia,
  // Latin America. Chosen to close obvious geographic gaps and enable the
  // Trade/Migration/AI ledgers to reason over remittance corridors, tariff
  // walls, and rising-manufacturer economies.
  'KE', 'ET', 'GH', 'MA', 'IR', 'AE', 'QA', 'PK', 'BD', 'VN', 'TH', 'CO',
  // Roster repair: Greece appears in DEBT_COUNTRY_META and the Philippines in
  // MIGRATION_COUNTRY_META, but neither was ever fetched, so both rows were
  // silently dropped at every latestEntry() join.
  'GR', 'PH',
];

// Country name mapping (exported so ledger roster metas can be validated
// against it in tests without duplicating the list).
export const COUNTRY_NAMES: { [key: string]: string } = {
  'US': 'USA',
  'CA': 'Canada',
  'GB': 'UK',
  'FR': 'France',
  'DE': 'Germany',
  'IT': 'Italy',
  'JP': 'Japan',
  'AU': 'Australia',
  'MX': 'Mexico',
  'KR': 'SouthKorea',
  'ES': 'Spain',
  'SE': 'Sweden',
  'CH': 'Switzerland',
  'TR': 'Turkey',
  'NG': 'Nigeria',
  'CN': 'China',
  'RU': 'Russia',
  'BR': 'Brazil',
  'CL': 'Chile',
  'AR': 'Argentina',
  'IN': 'India',
  'NO': 'Norway',
  'NL': 'Netherlands',
  'PT': 'Portugal',
  'BE': 'Belgium',
  'ID': 'Indonesia',
  'ZA': 'SouthAfrica',
  'PL': 'Poland',
  'SA': 'SaudiArabia',
  'EG': 'Egypt',
  'IL': 'Israel',
  'SG': 'Singapore',
  'UA': 'Ukraine',
  // v26 roster expansion
  'KE': 'Kenya',
  'ET': 'Ethiopia',
  'GH': 'Ghana',
  'MA': 'Morocco',
  'IR': 'Iran',
  'AE': 'UAE',
  'QA': 'Qatar',
  'PK': 'Pakistan',
  'BD': 'Bangladesh',
  'VN': 'Vietnam',
  'TH': 'Thailand',
  'CO': 'Colombia',
  'GR': 'Greece',
  'PH': 'Philippines'
};

// Function to fetch data with retry logic and exponential backoff
async function fetchWithRetry(
  url: string, 
  retries: number = 3,
  delay: number = 1000
): Promise<any> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await axios.get(url, {
        timeout: 10000, // 10 second timeout
        // Removed User-Agent header - causes browser warnings and is not needed
      });
      
      if (response.status === 200 && response.data) {
        return response.data;
      }
      
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    } catch (error: any) {
      const isLastAttempt = attempt === retries - 1;
      
      // Don't retry on 404 or client errors
      if (error.response?.status >= 400 && error.response?.status < 500) {
        throw error;
      }
      
      if (isLastAttempt) {
        throw error;
      }
      
      // Exponential backoff
      const waitTime = delay * Math.pow(2, attempt);
      debugWarn(`Retry attempt ${attempt + 1}/${retries} after ${waitTime}ms for ${url}`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  throw new Error('Max retries exceeded');
}

// Function to fetch data for a specific indicator with caching.
// Optional `source` parameter routes the request to a non-default World Bank
// database (e.g. source=3 for the Worldwide Governance Indicators).
async function fetchIndicatorData(
  indicator: string, 
  countries: string[],
  useCache: boolean = true,
  source?: number
): Promise<CountryData[]> {
  try {
    // Check cache version - invalidate if outdated
    const cachedVersion = clientCache.get<number>(CacheKeys.cacheVersion());
    if (cachedVersion !== CURRENT_CACHE_VERSION) {
      debugLog(`Indicator cache version mismatch. Clearing...`);
      // Clear only this indicator's cache
      const cacheKey = CacheKeys.worldBankIndicator(indicator);
      clientCache.delete(cacheKey);
    }
    
    // Check cache first
    const cacheKey = CacheKeys.worldBankIndicator(indicator);
    if (useCache) {
      const cached = clientCache.get<CountryData[]>(cacheKey);
      if (cached) {
        debugLog(`Using cached data for ${indicator}`);
        return cached;
      }
    }

    const countryString = countries.join(';');
    const sourceParam = source != null ? `&source=${source}` : '';
    // Talk to our server-side proxy, not api.worldbank.org, so the request
    // isn't fingerprinted as browser traffic and (soft-)blocked by the WAF.
    const url = `${WORLD_BANK_PROXY_URL}?countries=${countryString}&indicator=${indicator}&date=1960:2026&per_page=20000${sourceParam}`;
    
    debugLog(`Fetching fresh data for ${indicator}...`);
    debugLog(`API URL: ${url}`);
    const response = await fetchWithRetry(url);
    const data = response[1]; // World Bank returns data in second element
    
    if (!data || !Array.isArray(data)) {
      debugWarn(`No data found for indicator ${indicator}`);
      return [];
    }

    debugLog(`Received ${data.length} data points for ${indicator}`);

    // Group data by year
    const yearData: { [year: string]: CountryData } = {};
    const countriesFound = new Set<string>();
    const countryCodesFound = new Set<string>();
    
    data.forEach((item: any) => {
      if (item.value !== null && item.date && item.country?.id) {
        const year = parseInt(item.date);
        const countryCode = item.country.id;
        const countryName = COUNTRY_NAMES[countryCode];
        
        countryCodesFound.add(countryCode);
        
        if (countryName) {
          countriesFound.add(countryName);
          if (!yearData[year]) {
            yearData[year] = { year };
          }
          yearData[year][countryName] = item.value;
        } else if (countryCode) {
          // Log unmapped country codes for debugging
          debugWarn(`Unmapped country code: ${countryCode}`);
        }
      }
    });

    const result = Object.values(yearData).sort((a, b) => a.year - b.year);
    
    // Enhanced debug logging
    debugLog(`Indicator ${indicator}:`);
    debugLog(`   - Country codes found: ${Array.from(countryCodesFound).sort().join(', ')}`);
    debugLog(`   - Mapped countries: ${Array.from(countriesFound).sort().join(', ')}`);
    debugLog(`   - Years with data: ${result.length}`);
    
    // Check if Japan has data
    if (countryCodesFound.has('JP')) {
      // Count how many years have Japan data
      const japanYears = result.filter(yearData => yearData.Japan !== undefined && yearData.Japan !== null);
      debugLog(`   Japan: HAS DATA (${japanYears.length} years)`);
      
      // Log sample Japan data point
      if (japanYears.length > 0) {
        const latestJapanData = japanYears[japanYears.length - 1];
        debugLog(`   Japan latest: ${latestJapanData.year} = ${latestJapanData.Japan}`);
      }
    } else {
      debugWarn(`   Japan: NO DATA - This indicator may not be available for Japan`);
    }
    
    // Check which of our new countries have data
    const newCountries = ['NL', 'PT', 'BE', 'ID', 'ZA', 'PL', 'SA', 'EG'];
    const newCountriesWithData = newCountries.filter(code => countryCodesFound.has(code));
    const newCountriesWithoutData = newCountries.filter(code => !countryCodesFound.has(code));
    
    if (newCountriesWithData.length > 0) {
      debugLog(`   New countries with data: ${newCountriesWithData.join(', ')}`);
    }
    if (newCountriesWithoutData.length > 0) {
      debugLog(`   New countries without data: ${newCountriesWithoutData.join(', ')}`);
    }
    
    // Cache the result for 24 hours
    clientCache.set(cacheKey, result, 1000 * 60 * 60 * 24);
    
    return result;
  } catch (error: any) {
    console.error(`Error fetching data for indicator ${indicator}:`, error.message || error);
    
    // Try to return cached data even if expired as fallback
    const cacheKey = CacheKeys.worldBankIndicator(indicator);
    const staleCache = clientCache.get<CountryData[]>(cacheKey);
    if (staleCache) {
      console.warn(`Using stale cache for ${indicator} due to API error`);
      return staleCache;
    }
    
    return [];
  }
}

// Helper function to merge FRED USA data into World Bank data.
// `rebase` is for index series with different base years (World Bank CPI is
// 2010 = 100, FRED CPIAUCSL is 1982-84 = 100): FRED values are scaled to the
// World Bank base at the latest overlapping year before filling gaps, so a
// FRED-only year is never compared against a World Bank one on another base.
function mergeUSADataFromFRED(
  worldBankData: CountryData[],
  fredData: USADataPoint[],
  { rebase = false }: { rebase?: boolean } = {}
): CountryData[] {
  if (fredData.length === 0) {
    debugWarn('No FRED data to merge for USA');
    return worldBankData;
  }

  if (rebase) {
    const wbUsa = new Map<number, number>();
    worldBankData.forEach(item => {
      if (typeof item.USA === 'number' && item.USA > 0) wbUsa.set(item.year, item.USA);
    });
    if (wbUsa.size > 0) {
      const anchor = [...fredData].reverse().find(p => p.value > 0 && wbUsa.has(p.year));
      if (!anchor) return worldBankData;
      const factor = wbUsa.get(anchor.year)! / anchor.value;
      fredData = fredData.map(p => ({ ...p, value: p.value * factor }));
    }
  }

  // Create a map of existing years
  const dataMap = new Map<number, CountryData>();
  worldBankData.forEach(item => {
    dataMap.set(item.year, { ...item });
  });

  // Add or update USA data from FRED
  let addedCount = 0;
  let updatedCount = 0;
  
  fredData.forEach(({ year, value }) => {
    if (dataMap.has(year)) {
      const existing = dataMap.get(year)!;
      // Only update if USA data doesn't exist or is null
      if (existing.USA === undefined || existing.USA === null) {
        existing.USA = value;
        updatedCount++;
      }
    } else {
      dataMap.set(year, { year, USA: value });
      addedCount++;
    }
  });

  debugLog(`FRED merge: Added ${addedCount} new years, updated ${updatedCount} existing years for USA`);
  
  return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
}

/**
 * Uses a source's whole series for every country it covers, so a country's
 * line never switches definition part-way (e.g. central- to general-government
 * debt). Countries the source lacks keep their values from `base`.
 */
type SeriesPoint = { year: number; value: number };

function replaceCountriesFromSource(
  base: CountryData[],
  source: { [country: string]: SeriesPoint[] }
): CountryData[] {
  const covered = Object.entries(source).filter(([, points]) => points.length > 0);
  if (covered.length === 0) return base;

  const rows = new Map<number, CountryData>();
  for (const row of base) {
    const copy: CountryData = { ...row };
    for (const [country] of covered) delete copy[country];
    rows.set(row.year, copy);
  }
  for (const [country, points] of covered) {
    for (const { year, value } of points) {
      const row = rows.get(year) ?? { year };
      row[country] = value;
      rows.set(year, row);
    }
  }
  return Array.from(rows.values()).sort((a, b) => a.year - b.year);
}

// Helper function to merge OECD/IMF data into World Bank data
function mergeAlternativeSource(
  worldBankData: CountryData[],
  alternativeData: { [country: string]: (OECDDataPoint | IMFDataPoint)[] },
  sourceName: string
): CountryData[] {
  if (Object.keys(alternativeData).length === 0) {
    debugWarn(`No ${sourceName} data to merge`);
    return worldBankData;
  }

  // Create a map of existing years
  const dataMap = new Map<number, CountryData>();
  worldBankData.forEach(item => {
    dataMap.set(item.year, { ...item });
  });

  let totalAdded = 0;
  let totalUpdated = 0;
  
  // Merge alternative source data for each country
  Object.entries(alternativeData).forEach(([country, data]) => {
    if (data.length === 0) return;
    
    let addedCount = 0;
    let updatedCount = 0;
    
    data.forEach(({ year, value }) => {
      if (dataMap.has(year)) {
        const existing = dataMap.get(year)!;
        // Fill gaps or update with more recent data
        if (existing[country] === undefined || existing[country] === null) {
          existing[country] = value;
          updatedCount++;
        }
      } else {
        const newEntry: CountryData = { year };
        newEntry[country] = value;
        dataMap.set(year, newEntry);
        addedCount++;
      }
    });
    
    if (addedCount > 0 || updatedCount > 0) {
      debugLog(`${sourceName === 'OECD' ? '' : ''} ${sourceName} for ${country}: Added ${addedCount}, updated ${updatedCount} years`);
      totalAdded += addedCount;
      totalUpdated += updatedCount;
    }
  });

  debugLog(`${sourceName === 'OECD' ? '' : ''} Total ${sourceName} merge: Added ${totalAdded} new years, updated ${totalUpdated} existing years`);
  
  return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
}

// Published by scripts/build-snapshot.ts (daily GitHub Action) and served as
// a static file, so a page view costs one cached request instead of ~250
// upstream calls.
export const GLOBAL_SNAPSHOT_URL = '/data/snapshots/global.json';

let snapshotPromise: Promise<GlobalData> | null = null;

/** Seed the in-memory snapshot with data a server component already rendered. */
export function primeGlobalData(data: GlobalData): void {
  snapshotPromise = Promise.resolve(data);
}

export async function fetchGlobalData(forceRefresh: boolean = false): Promise<GlobalData> {
  if (!snapshotPromise || forceRefresh) {
    snapshotPromise = fetch(GLOBAL_SNAPSHOT_URL, { cache: forceRefresh ? 'reload' : 'default' })
      .then(res => {
        if (!res.ok) throw new Error(`Snapshot request failed: HTTP ${res.status}`);
        return res.json() as Promise<GlobalData>;
      })
      .catch(err => {
        // Only reachable before the first snapshot has been generated (e.g. a
        // fresh checkout); deployed builds always ship the file.
        console.warn('Data snapshot unavailable, fetching live:', err.message);
        snapshotPromise = null;
        return fetchGlobalDataLive(forceRefresh);
      });
  }
  return snapshotPromise;
}

export type GlobalData = Awaited<ReturnType<typeof fetchGlobalDataLive>>;

// Fetches every series from the upstream APIs. Used by the snapshot builder;
// pages read the published snapshot through fetchGlobalData().
export async function fetchGlobalDataLive(forceRefresh: boolean = false): Promise<{
  interestRates: CountryData[];
  employmentRates: CountryData[];
  unemploymentRates: CountryData[];
  governmentDebt: CountryData[];
  inflationRates: CountryData[];
  gdpGrowth: CountryData[];
  cpiData: CountryData[];
  populationGrowth: CountryData[];
  fdi: CountryData[];
  tradeBalance: CountryData[];
  governmentSpending: CountryData[];
  laborProductivity: CountryData[];
  giniCoefficient: CountryData[];
  rdSpending: CountryData[];
  energyConsumption: CountryData[];
  gdpPerCapitaPPP: CountryData[];
  currentAccount: CountryData[];
  grossCapitalFormation: CountryData[];
  reservesMonthsImports: CountryData[];
  exchangeRate: CountryData[];
  povertyRate: CountryData[];
  tertiaryEnrollment: CountryData[];
  taxRevenue: CountryData[];
  domesticCredit: CountryData[];
  exports: CountryData[];
  imports: CountryData[];
  lifeExpectancy: CountryData[];
  urbanPopulation: CountryData[];
  hightechExports: CountryData[];
  co2Emissions: CountryData[];
  netMigration: CountryData[];
  laborForceParticipation: CountryData[];
  budgetBalance: CountryData[];
  healthcareExpenditure: CountryData[];
  educationExpenditure: CountryData[];
  internetUsers: CountryData[];
  youthUnemployment: CountryData[];
  manufacturingValueAdded: CountryData[];
  householdConsumption: CountryData[];
  renewableEnergy: CountryData[];
  femaleLaborForce: CountryData[];
  militaryExpenditure: CountryData[];
  // Defence Ledger (v21) additions
  militaryExpenditureUsd: CountryData[];
  militaryPercentGovExp: CountryData[];
  armsExports: CountryData[];
  armsImports: CountryData[];
  armedForcesPersonnel: CountryData[];
  marketCapitalization: CountryData[];
  scientificPublications: CountryData[];
  ictExports: CountryData[];
  mobileSubscriptions: CountryData[];
  patentApplications: CountryData[];
  socialSpending: CountryData[];
  publicDebtService: CountryData[];
  servicesValueAdded: CountryData[];
  agriculturalValueAdded: CountryData[];
  tradeOpenness: CountryData[];
  tariffRate: CountryData[];
  tourismReceipts: CountryData[];
  privateInvestment: CountryData[];
  newBusinessDensity: CountryData[];
  // Worldwide Governance Indicators
  governanceCorruption: CountryData[];
  governanceEffectiveness: CountryData[];
  governanceStability: CountryData[];
  governanceRegulation: CountryData[];
  governanceRuleOfLaw: CountryData[];
  governanceVoice: CountryData[];
  // Demographics
  popAge014: CountryData[];
  popAge1564: CountryData[];
  popAge65Plus: CountryData[];
  fertilityRate: CountryData[];
  dependencyRatio: CountryData[];
  // Health systems depth
  physiciansPer1000: CountryData[];
  hospitalBeds: CountryData[];
  immunizationDPT: CountryData[];
  immunizationMeasles: CountryData[];
  under5Mortality: CountryData[];
  maternalMortality: CountryData[];
  // Resource rents
  totalResourceRents: CountryData[];
  oilRents: CountryData[];
  mineralRents: CountryData[];
  coalRents: CountryData[];
  naturalGasRents: CountryData[];
  forestRents: CountryData[];
  netEnergyImports: CountryData[];
  fossilFuelExports: CountryData[];
  oresMetalsExports: CountryData[];
  electricityAccess: CountryData[];
  // Inequality / income shares
  incomeShareTop10: CountryData[];
  incomeShareBottom40: CountryData[];
  palmaRatio: CountryData[]; // derived: top10 / bottom40
  // External / FX
  externalDebt: CountryData[];
  reer: CountryData[];
  // Environment
  pm25: CountryData[];
  // Monetary derived/OECD
  realPolicyRate: CountryData[]; // derived: policy rate - inflation
  termSpread: CountryData[]; // derived: OECD long-term - short-term rates
  // Housing (FRED-BIS primary, OECD fallback)
  houseRealPriceIndex: CountryData[];
  houseNominalPriceIndex: CountryData[];
  // Climate Ledger (v25) — greenhouse gas totals, land, energy mix
  co2EmissionsKt: CountryData[];
  methaneEmissions: CountryData[];
  nitrousOxideEmissions: CountryData[];
  forestAreaPct: CountryData[];
  protectedAreaPct: CountryData[];
  fossilFuelShare: CountryData[];
  elecFromCoal: CountryData[];
  elecFromRenewables: CountryData[];
  // Migration Ledger (v28) — remittances, migrant stock, refugees
  remittancesReceived: CountryData[];  // BX.TRF.PWKR.CD.DT
  migrantStock: CountryData[];          // SM.POP.TOTL
  refugeesByOrigin: CountryData[];      // UNHCR Refugee Data Finder
}> {
  try {
    // Check cache version - invalidate if outdated
    const cachedVersion = clientCache.get<number>(CacheKeys.cacheVersion());
    if (cachedVersion !== CURRENT_CACHE_VERSION) {
      debugLog(`Cache version mismatch (${cachedVersion} !== ${CURRENT_CACHE_VERSION}). Clearing old cache...`);
      clientCache.clear();
      clearFREDCache();
      clientCache.set(CacheKeys.cacheVersion(), CURRENT_CACHE_VERSION);
    }
    
    // Check for cached complete dataset first
    const cacheKey = CacheKeys.worldBankAll();
    if (!forceRefresh) {
      const cached = clientCache.get<any>(cacheKey);
      if (cached) {
        debugLog('Using cached complete dataset');
        return cached;
      }
    }

    debugLog('Fetching global economic data from World Bank...');
    const startTime = Date.now();
    
    // Fetch all indicators using Promise.allSettled to handle partial failures
    const results = await Promise.allSettled([
      fetchIndicatorData(INDICATORS.INTEREST_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.EMPLOYMENT_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.UNEMPLOYMENT_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.GOVERNMENT_DEBT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.INFLATION_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.GDP_GROWTH, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.CPI, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.POPULATION_GROWTH, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FDI, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TRADE_BALANCE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.GOVERNMENT_SPENDING, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.LABOR_PRODUCTIVITY, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.GINI_COEFFICIENT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.RD_SPENDING, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ENERGY_CONSUMPTION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.GDP_PER_CAPITA_PPP, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.CURRENT_ACCOUNT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.GROSS_CAPITAL_FORMATION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.RESERVES_MONTHS_IMPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.EXCHANGE_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.POVERTY_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TERTIARY_ENROLLMENT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TAX_REVENUE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.DOMESTIC_CREDIT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IMPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.LIFE_EXPECTANCY, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.URBAN_POPULATION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.HIGHTECH_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.CO2_EMISSIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.NET_MIGRATION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.LABOR_FORCE_PARTICIPATION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.BUDGET_BALANCE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.HEALTHCARE_EXPENDITURE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.EDUCATION_EXPENDITURE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.INTERNET_USERS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.YOUTH_UNEMPLOYMENT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MANUFACTURING_VALUE_ADDED, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.HOUSEHOLD_CONSUMPTION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.RENEWABLE_ENERGY, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FEMALE_LABOR_FORCE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MILITARY_EXPENDITURE, COUNTRY_CODES, !forceRefresh),
      // Defence Ledger (v21) — SIPRI-sourced via WB
      fetchIndicatorData(INDICATORS.MILITARY_EXPENDITURE_USD, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MILITARY_PCT_GOV_EXP, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ARMS_EXPORTS_TIV, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ARMS_IMPORTS_TIV, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ARMED_FORCES_PERSONNEL, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MARKET_CAPITALIZATION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.SCIENTIFIC_PUBLICATIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ICT_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MOBILE_SUBSCRIPTIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PATENT_APPLICATIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.SOCIAL_SPENDING, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PUBLIC_DEBT_SERVICE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.SERVICES_VALUE_ADDED, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.AGRICULTURAL_VALUE_ADDED, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TRADE_OPENNESS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TARIFF_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TOURISM_RECEIPTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PRIVATE_INVESTMENT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.NEW_BUSINESS_DENSITY, COUNTRY_CODES, !forceRefresh),
      // Tier 1 + 2 additions
      // WGI indicators require source=3 (Worldwide Governance Indicators database)
      fetchIndicatorData(INDICATORS.GOVERNANCE_CORRUPTION, COUNTRY_CODES, !forceRefresh, 3),
      fetchIndicatorData(INDICATORS.GOVERNANCE_EFFECTIVENESS, COUNTRY_CODES, !forceRefresh, 3),
      fetchIndicatorData(INDICATORS.GOVERNANCE_STABILITY, COUNTRY_CODES, !forceRefresh, 3),
      fetchIndicatorData(INDICATORS.GOVERNANCE_REGULATION, COUNTRY_CODES, !forceRefresh, 3),
      fetchIndicatorData(INDICATORS.GOVERNANCE_RULEOFLAW, COUNTRY_CODES, !forceRefresh, 3),
      fetchIndicatorData(INDICATORS.GOVERNANCE_VOICE, COUNTRY_CODES, !forceRefresh, 3),
      fetchIndicatorData(INDICATORS.POP_AGE_0_14, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.POP_AGE_15_64, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.POP_AGE_65PLUS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FERTILITY_RATE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.DEPENDENCY_RATIO, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PHYSICIANS_PER_1000, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.HOSPITAL_BEDS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IMMUNIZATION_DPT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IMMUNIZATION_MEASLES, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.UNDER5_MORTALITY, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MATERNAL_MORTALITY, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TOTAL_RESOURCE_RENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.OIL_RENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MINERAL_RENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.INCOME_SHARE_TOP10, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.INCOME_SHARE_LOWEST20, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.INCOME_SHARE_SECOND20, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.EXTERNAL_DEBT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.REER, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PM25, COUNTRY_CODES, !forceRefresh),
      // Resource Atlas additions (v16)
      fetchIndicatorData(INDICATORS.COAL_RENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.NATURAL_GAS_RENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FOREST_RENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ENERGY_IMPORTS_NET, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FOSSIL_FUEL_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ORES_METALS_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ELECTRICITY_ACCESS, COUNTRY_CODES, !forceRefresh),
      // Climate Ledger (v25) additions
      fetchIndicatorData(INDICATORS.CO2_EMISSIONS_KT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.METHANE_EMISSIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.NITROUS_OXIDE_EMISSIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FOREST_AREA_PCT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PROTECTED_AREA_PCT, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.FOSSIL_FUEL_SHARE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ELEC_FROM_COAL, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ELEC_FROM_RENEWABLES, COUNTRY_CODES, !forceRefresh),
      // Migration Ledger (v28) additions
      fetchIndicatorData(INDICATORS.REMITTANCES_RECEIVED_USD, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MIGRANT_STOCK, COUNTRY_CODES, !forceRefresh),
      fetchUnhcrRefugeesByOrigin()
    ]);

    // Extract results and track failures
    const [
      interestRatesResult,
      employmentRatesResult,
      unemploymentRatesResult,
      governmentDebtResult,
      inflationRatesResult,
      gdpGrowthResult,
      cpiDataResult,
      populationGrowthResult,
      fdiResult,
      tradeBalanceResult,
      governmentSpendingResult,
      laborProductivityResult,
      giniCoefficientResult,
      rdSpendingResult,
      energyConsumptionResult,
      gdpPerCapitaPPPResult,
      currentAccountResult,
      grossCapitalFormationResult,
      reservesMonthsImportsResult,
      exchangeRateResult,
      povertyRateResult,
      tertiaryEnrollmentResult,
      taxRevenueResult,
      domesticCreditResult,
      exportsResult,
      importsResult,
      lifeExpectancyResult,
      urbanPopulationResult,
      hightechExportsResult,
      co2EmissionsResult,
      netMigrationResult,
      laborForceParticipationResult,
      budgetBalanceResult,
      healthcareExpenditureResult,
      educationExpenditureResult,
      internetUsersResult,
      youthUnemploymentResult,
      manufacturingValueAddedResult,
      householdConsumptionResult,
      renewableEnergyResult,
      femaleLaborForceResult,
      militaryExpenditureResult,
      // Defence Ledger (v21)
      militaryExpenditureUsdResult,
      militaryPercentGovExpResult,
      armsExportsResult,
      armsImportsResult,
      armedForcesPersonnelResult,
      marketCapitalizationResult,
      scientificPublicationsResult,
      ictExportsResult,
      mobileSubscriptionsResult,
      patentApplicationsResult,
      socialSpendingResult,
      publicDebtServiceResult,
      servicesValueAddedResult,
      agriculturalValueAddedResult,
      tradeOpennessResult,
      tariffRateResult,
      tourismReceiptsResult,
      privateInvestmentResult,
      newBusinessDensityResult,
      // Tier 1 + 2 additions
      governanceCorruptionResult,
      governanceEffectivenessResult,
      governanceStabilityResult,
      governanceRegulationResult,
      governanceRuleOfLawResult,
      governanceVoiceResult,
      popAge014Result,
      popAge1564Result,
      popAge65PlusResult,
      fertilityRateResult,
      dependencyRatioResult,
      physiciansPer1000Result,
      hospitalBedsResult,
      immunizationDPTResult,
      immunizationMeaslesResult,
      under5MortalityResult,
      maternalMortalityResult,
      totalResourceRentsResult,
      oilRentsResult,
      mineralRentsResult,
      incomeShareTop10Result,
      incomeShareLowest20Result,
      incomeShareSecond20Result,
      externalDebtResult,
      reerResult,
      pm25Result,
      // Resource Atlas additions (v16)
      coalRentsResult,
      naturalGasRentsResult,
      forestRentsResult,
      netEnergyImportsResult,
      fossilFuelExportsResult,
      oresMetalsExportsResult,
      electricityAccessResult,
      // Climate Ledger (v25) additions
      co2EmissionsKtResult,
      methaneEmissionsResult,
      nitrousOxideEmissionsResult,
      forestAreaPctResult,
      protectedAreaPctResult,
      fossilFuelShareResult,
      elecFromCoalResult,
      elecFromRenewablesResult,
      // Migration Ledger (v28) additions
      remittancesReceivedResult,
      migrantStockResult,
      refugeesByOriginResult
    ] = results;

    // Log any failures
    const indicatorNames = [
      'Interest Rates', 'Employment', 'Unemployment', 'Government Debt', 
      'Inflation', 'GDP Growth', 'CPI', 'Population Growth', 'FDI', 
      'Trade Balance', 'Government Spending', 'Labour Productivity', 
      'Gini Coefficient', 'R&D Spending', 'Energy Consumption',
      'GDP per Capita (PPP)', 'Current Account', 'Gross Capital Formation',
      'Reserves (Months of Imports)', 'Exchange Rate', 'Poverty Rate',
      'Tertiary Enrolment', 'Tax Revenue', 'Domestic Credit',
      'Exports', 'Imports', 'Life Expectancy', 'Urban Population',
      'High-tech Exports', 'CO2 Emissions', 'Net Migration',
      'Labour Force Participation', 'Budget Balance', 'Healthcare Expenditure',
      'Education Expenditure', 'Internet Users', 'Youth Unemployment',
      'Manufacturing Value Added', 'Household Consumption', 'Renewable Energy',
      'Female Labour Force Participation', 'Military Expenditure',
      // Defence Ledger (v21)
      'Military Expenditure (US$)', 'Military % Gov Expenditure',
      'Arms Exports (TIV)', 'Arms Imports (TIV)', 'Armed Forces Personnel',
      'Market Capitalisation',
      'Scientific Publications', 'ICT Exports', 'Mobile Subscriptions',
      'Patent Applications', 'Social Spending', 'Public Debt Service',
      'Services Value Added', 'Agricultural Value Added', 'Trade Openness',
      'Tariff Rate', 'Tourism Receipts', 'Private Investment', 'New Business Density',
      'Control of Corruption', 'Government Effectiveness', 'Political Stability',
      'Regulatory Quality', 'Rule of Law', 'Voice & Accountability',
      'Population 0-14 (%)', 'Population 15-64 (%)', 'Population 65+ (%)',
      'Fertility Rate', 'Old-age Dependency Ratio',
      'Physicians per 1,000', 'Hospital Beds per 1,000', 'DPT Immunization',
      'Measles Immunization', 'Under-5 Mortality', 'Maternal Mortality',
      'Total Resource Rents', 'Oil Rents', 'Mineral Rents',
      'Income Share Top 10%', 'Income Share Lowest 20%', 'Income Share Second 20%',
      'External Debt (% GNI)', 'REER (2010=100)', 'PM2.5 Air Pollution',
      // Resource Atlas
      'Coal Rents', 'Natural Gas Rents', 'Forest Rents',
      'Net Energy Imports', 'Fossil Fuel Exports', 'Ores & Metals Exports',
      'Electricity Access'
    ];
    
    let failedCount = 0;
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(`Failed to fetch ${indicatorNames[index]}:`, result.reason);
        failedCount++;
      }
    });

    if (failedCount > 0) {
      console.warn(`${failedCount} out of ${results.length} indicators failed to load`);
    }

    const elapsedTime = Date.now() - startTime;
    debugLog(`Successfully fetched economic data in ${elapsedTime}ms (${failedCount} failures)`);
    
    // Fetch comprehensive USA data from FRED API
    debugLog('========================================');
    debugLog('Fetching supplementary US data from FRED API...');
    debugLog('========================================');
    const usaData = await fetchUSADataFromFRED();
    debugLog('FRED fetch complete. Processing USA data merge...');
    
    // Fetch policy rates from multiple sources for comprehensive coverage
    // Priority: BIS > OECD > FRED > IMF
    
    // 1. BIS - Bank for International Settlements (best coverage for policy rates)
    debugLog('========================================');
    debugLog('BIS: Fetching Central Bank Policy Rates...');
    debugLog('========================================');
    let bisPolicyRates: { [country: string]: BISDataPoint[] } = {};
    try {
      bisPolicyRates = await fetchBISPolicyRates();
      debugLog('BIS policy rates fetch complete.');
    } catch (error: any) {
      console.warn('BIS fetch failed (non-critical):', error.message);
      debugLog('ℹ️ Continuing without BIS data...');
    }
    
    // 2. OECD - Organisation for Economic Co-operation and Development
    debugLog('========================================');
    debugLog('OECD: Fetching Policy Rates...');
    debugLog('========================================');
    let oecdPolicyRates: { [country: string]: OECDDataPoint[] } = {};
    try {
      oecdPolicyRates = await fetchOECDPolicyRates();
      debugLog('OECD policy rates fetch complete.');
    } catch (error: any) {
      console.warn('OECD policy rates fetch failed (non-critical):', error.message);
      debugLog('ℹ️ Continuing without OECD policy rates...');
    }

    // 2a. OECD - Long-term interest rates (10Y govt bond yields)
    debugLog('========================================');
    debugLog('OECD: Fetching Long-Term Rates (10Y)...');
    debugLog('========================================');
    let oecdLongTermRates: { [country: string]: OECDDataPoint[] } = {};
    try {
      oecdLongTermRates = await fetchOECDLongTermRates();
      debugLog('OECD long-term rates fetch complete.');
    } catch (error: any) {
      console.warn('OECD long-term rates fetch failed (non-critical):', error.message);
      debugLog('ℹ️ Continuing without OECD long-term rates...');
    }

    // 2b. OECD - House prices (Real Price Index + Price-to-Income)
    debugLog('========================================');
    debugLog('OECD: Fetching House Prices...');
    debugLog('========================================');
    let oecdHousePrices: {
      realPriceIndex: { [country: string]: OECDDataPoint[] };
      priceToIncome: { [country: string]: OECDDataPoint[] };
    } = { realPriceIndex: {}, priceToIncome: {} };
    try {
      oecdHousePrices = await fetchOECDHousePrices();
      debugLog('OECD house prices fetch complete.');
    } catch (error: any) {
      console.warn('OECD house prices fetch failed (non-critical):', error.message);
      debugLog('ℹ️ Continuing without OECD house prices...');
    }
    
    // 3. FRED - Federal Reserve Economic Data (international OECD data via FRED)
    debugLog('========================================');
    debugLog('FRED: Fetching Central Bank Policy Rates...');
    debugLog('========================================');
    const policyRatesData = await fetchAllPolicyRates();
    debugLog('FRED policy rates fetch complete. Processing merge...');

    // 3a. FRED - Long-Term (10Y) Government Bond Yields - used for term spread.
    debugLog('========================================');
    debugLog('FRED: Fetching Long-Term (10Y) Bond Yields...');
    debugLog('========================================');
    let fredLongTermRates: { [country: string]: PolicyRateDataPoint[] } = {};
    try {
      fredLongTermRates = await fetchAllLongTermRates();
      debugLog('FRED long-term rates fetch complete.');
    } catch (error: any) {
      console.warn('FRED long-term rates fetch failed (non-critical):', error.message);
    }

    // 3b. FRED-BIS - Real & Nominal Residential Property Price Indices.
    // Primary source for housing charts; OECD SDMX endpoint is currently 404ing.
    debugLog('========================================');
    debugLog('FRED-BIS: Fetching House Prices...');
    debugLog('========================================');
    let bisHousePrices: {
      real: { [country: string]: HousePricePoint[] };
      nominal: { [country: string]: HousePricePoint[] };
    } = { real: {}, nominal: {} };
    try {
      bisHousePrices = await fetchHousePrices();
      debugLog('FRED-BIS house prices fetch complete.');
    } catch (error: any) {
      console.warn('FRED-BIS house prices fetch failed (non-critical):', error.message);
    }
    
    // IMF WEO government debt (the primary debt series, see governmentDebt below)
    const [imfGovDebt, imfJapanDebt] = await Promise.all([
      fetchIMFGovernmentDebt().catch((err): { [country: string]: IMFDataPoint[] } => {
        console.warn('IMF government debt unavailable:', err.message);
        return {};
      }),
      fetchJapanGovernmentDebtIMF().catch((err): IMFDataPoint[] => {
        console.warn('IMF Japan debt unavailable:', err.message);
        return [];
      }),
    ]);
    
// Interest rates are central-bank policy rates, and each country's whole line
// comes from the first source that covers it: BIS, then FRED's Fed funds rate
// for the USA, then FRED-hosted policy/call-money rates, then OECD short-term
// rates. The World Bank series (FR.INR.RINR) is a *real lending* rate, a
// different measure, so it is never spliced in.
let interestRatesComplete: CountryData[] = [];
const policyRateSources: { [country: string]: SeriesPoint[] }[] = [
  bisPolicyRates,
  { USA: usaData.interestRates },
  policyRatesData,
  oecdPolicyRates,
];
for (const source of policyRateSources) {
  const uncovered = Object.fromEntries(
    Object.entries(source).filter(
      ([country, points]) =>
        points.length > 0 && !interestRatesComplete.some(row => typeof row[country] === 'number')
    )
  );
  interestRatesComplete = replaceCountriesFromSource(interestRatesComplete, uncovered);
}

const completeData = {
  interestRates: interestRatesComplete,
      employmentRates: mergeUSADataFromFRED(
        employmentRatesResult.status === 'fulfilled' ? employmentRatesResult.value : [],
        usaData.employmentRates
      ),
      unemploymentRates: mergeUSADataFromFRED(
        unemploymentRatesResult.status === 'fulfilled' ? unemploymentRatesResult.value : [],
        usaData.unemploymentRates
      ),
      governmentDebt: (() => {
        const govDebt = mergeUSADataFromFRED(
          governmentDebtResult.status === 'fulfilled' ? governmentDebtResult.value : [],
          usaData.governmentDebt
        );

        // IMF WEO general government gross debt is the primary series for every
        // country it covers. The World Bank's central-government series (and FRED
        // for the USA) only stands in for countries the IMF lacks entirely.
        const imfDebt = { ...imfGovDebt };
        if (!imfDebt.Japan?.length && imfJapanDebt.length > 0) imfDebt.Japan = imfJapanDebt;
        return replaceCountriesFromSource(govDebt, imfDebt);
      })(),
      inflationRates: mergeUSADataFromFRED(
        inflationRatesResult.status === 'fulfilled' ? inflationRatesResult.value : [],
        usaData.inflationRates
      ),
      gdpGrowth: mergeUSADataFromFRED(
        gdpGrowthResult.status === 'fulfilled' ? gdpGrowthResult.value : [],
        usaData.gdpGrowth
      ),
      cpiData: mergeUSADataFromFRED(
        cpiDataResult.status === 'fulfilled' ? cpiDataResult.value : [],
        usaData.cpiData,
        { rebase: true }
      ),
      populationGrowth: mergeUSADataFromFRED(
        populationGrowthResult.status === 'fulfilled' ? populationGrowthResult.value : [],
        usaData.populationGrowth
      ),
      fdi: mergeUSADataFromFRED(
        fdiResult.status === 'fulfilled' ? fdiResult.value : [],
        usaData.fdi
      ),
      tradeBalance: mergeUSADataFromFRED(
        tradeBalanceResult.status === 'fulfilled' ? tradeBalanceResult.value : [],
        usaData.tradeBalance
      ),
      governmentSpending: mergeUSADataFromFRED(
        governmentSpendingResult.status === 'fulfilled' ? governmentSpendingResult.value : [],
        usaData.governmentSpending
      ),
      laborProductivity: mergeUSADataFromFRED(
        laborProductivityResult.status === 'fulfilled' ? laborProductivityResult.value : [],
        usaData.laborProductivity
      ),
      giniCoefficient: giniCoefficientResult.status === 'fulfilled' ? giniCoefficientResult.value : [],
      rdSpending: mergeUSADataFromFRED(
        rdSpendingResult.status === 'fulfilled' ? rdSpendingResult.value : [],
        usaData.rdSpending
      ),
      energyConsumption: mergeUSADataFromFRED(
        energyConsumptionResult.status === 'fulfilled' ? energyConsumptionResult.value : [],
        usaData.energyConsumption
      ),
      gdpPerCapitaPPP: mergeUSADataFromFRED(
        gdpPerCapitaPPPResult.status === 'fulfilled' ? gdpPerCapitaPPPResult.value : [],
        usaData.gdpPerCapitaPPP
      ),
      currentAccount: mergeUSADataFromFRED(
        currentAccountResult.status === 'fulfilled' ? currentAccountResult.value : [],
        usaData.currentAccount
      ),
      grossCapitalFormation: mergeUSADataFromFRED(
        grossCapitalFormationResult.status === 'fulfilled' ? grossCapitalFormationResult.value : [],
        usaData.grossCapitalFormation
      ),
      reservesMonthsImports: mergeUSADataFromFRED(
        reservesMonthsImportsResult.status === 'fulfilled' ? reservesMonthsImportsResult.value : [],
        usaData.reservesMonthsImports
      ),
      exchangeRate: mergeUSADataFromFRED(
        exchangeRateResult.status === 'fulfilled' ? exchangeRateResult.value : [],
        usaData.exchangeRate
      ),
      povertyRate: povertyRateResult.status === 'fulfilled' ? povertyRateResult.value : [],
      tertiaryEnrollment: mergeUSADataFromFRED(
        tertiaryEnrollmentResult.status === 'fulfilled' ? tertiaryEnrollmentResult.value : [],
        usaData.tertiaryEnrollment
      ),
      taxRevenue: mergeUSADataFromFRED(
        taxRevenueResult.status === 'fulfilled' ? taxRevenueResult.value : [],
        usaData.taxRevenue
      ),
      domesticCredit: mergeUSADataFromFRED(
        domesticCreditResult.status === 'fulfilled' ? domesticCreditResult.value : [],
        usaData.domesticCredit
      ),
      exports: mergeUSADataFromFRED(
        exportsResult.status === 'fulfilled' ? exportsResult.value : [],
        usaData.exports
      ),
      imports: mergeUSADataFromFRED(
        importsResult.status === 'fulfilled' ? importsResult.value : [],
        usaData.imports
      ),
      lifeExpectancy: lifeExpectancyResult.status === 'fulfilled' ? lifeExpectancyResult.value : [],
      urbanPopulation: urbanPopulationResult.status === 'fulfilled' ? urbanPopulationResult.value : [],
      hightechExports: mergeUSADataFromFRED(
        hightechExportsResult.status === 'fulfilled' ? hightechExportsResult.value : [],
        usaData.hightechExports
      ),
      co2Emissions: mergeUSADataFromFRED(
        co2EmissionsResult.status === 'fulfilled' ? co2EmissionsResult.value : [],
        usaData.co2Emissions
      ),
      netMigration: netMigrationResult.status === 'fulfilled' ? netMigrationResult.value : [],
      laborForceParticipation: mergeUSADataFromFRED(
        laborForceParticipationResult.status === 'fulfilled' ? laborForceParticipationResult.value : [],
        usaData.laborForceParticipation
      ),
      budgetBalance: mergeUSADataFromFRED(
        budgetBalanceResult.status === 'fulfilled' ? budgetBalanceResult.value : [],
        usaData.budgetBalance
      ),
      healthcareExpenditure: mergeUSADataFromFRED(
        healthcareExpenditureResult.status === 'fulfilled' ? healthcareExpenditureResult.value : [],
        usaData.healthcareExpenditure
      ),
      educationExpenditure: mergeUSADataFromFRED(
        educationExpenditureResult.status === 'fulfilled' ? educationExpenditureResult.value : [],
        usaData.educationExpenditure
      ),
      internetUsers: internetUsersResult.status === 'fulfilled' ? internetUsersResult.value : [],
      youthUnemployment: mergeUSADataFromFRED(
        youthUnemploymentResult.status === 'fulfilled' ? youthUnemploymentResult.value : [],
        usaData.youthUnemployment
      ),
      manufacturingValueAdded: mergeUSADataFromFRED(
        manufacturingValueAddedResult.status === 'fulfilled' ? manufacturingValueAddedResult.value : [],
        usaData.manufacturingValueAdded
      ),
      householdConsumption: mergeUSADataFromFRED(
        householdConsumptionResult.status === 'fulfilled' ? householdConsumptionResult.value : [],
        usaData.householdConsumption
      ),
      renewableEnergy: renewableEnergyResult.status === 'fulfilled' ? renewableEnergyResult.value : [],
      femaleLaborForce: mergeUSADataFromFRED(
        femaleLaborForceResult.status === 'fulfilled' ? femaleLaborForceResult.value : [],
        usaData.femaleLaborForce
      ),
      // militaryExpenditure is % of GDP (WB MS.MIL.XPND.GD.ZS).
      // FRED FDEFX is billions of US$, so merging it into this array produces
      // nonsense USA values like "1184%". Route FDEFX into militaryExpenditureUsd
      // (converting billions → absolute US$) instead, and leave this series
      // untouched.
      militaryExpenditure: militaryExpenditureResult.status === 'fulfilled' ? militaryExpenditureResult.value : [],
      // Defence Ledger (v21) — raw SIPRI-via-WB series, with FRED FDEFX
      // populated as the USA fallback in absolute dollars (FDEFX is in $B).
      militaryExpenditureUsd: mergeUSADataFromFRED(
        militaryExpenditureUsdResult.status === 'fulfilled' ? militaryExpenditureUsdResult.value : [],
        (usaData.militaryExpenditure ?? []).map(p => ({ year: p.year, value: p.value * 1e9 })),
      ),
      militaryPercentGovExp: militaryPercentGovExpResult.status === 'fulfilled' ? militaryPercentGovExpResult.value : [],
      armsExports: armsExportsResult.status === 'fulfilled' ? armsExportsResult.value : [],
      armsImports: armsImportsResult.status === 'fulfilled' ? armsImportsResult.value : [],
      armedForcesPersonnel: armedForcesPersonnelResult.status === 'fulfilled' ? armedForcesPersonnelResult.value : [],
      marketCapitalization: mergeUSADataFromFRED(
        marketCapitalizationResult.status === 'fulfilled' ? marketCapitalizationResult.value : [],
        usaData.marketCapitalization
      ),
      scientificPublications: scientificPublicationsResult.status === 'fulfilled' ? scientificPublicationsResult.value : [],
      ictExports: ictExportsResult.status === 'fulfilled' ? ictExportsResult.value : [],
      mobileSubscriptions: mobileSubscriptionsResult.status === 'fulfilled' ? mobileSubscriptionsResult.value : [],
      patentApplications: patentApplicationsResult.status === 'fulfilled' ? patentApplicationsResult.value : [],
      socialSpending: socialSpendingResult.status === 'fulfilled' ? socialSpendingResult.value : [],
      publicDebtService: mergeUSADataFromFRED(
        publicDebtServiceResult.status === 'fulfilled' ? publicDebtServiceResult.value : [],
        usaData.publicDebtService
      ),
      servicesValueAdded: mergeUSADataFromFRED(
        servicesValueAddedResult.status === 'fulfilled' ? servicesValueAddedResult.value : [],
        usaData.servicesValueAdded
      ),
      agriculturalValueAdded: mergeUSADataFromFRED(
        agriculturalValueAddedResult.status === 'fulfilled' ? agriculturalValueAddedResult.value : [],
        usaData.agriculturalValueAdded
      ),
      tradeOpenness: tradeOpennessResult.status === 'fulfilled' ? tradeOpennessResult.value : [],
      tariffRate: tariffRateResult.status === 'fulfilled' ? tariffRateResult.value : [],
      tourismReceipts: tourismReceiptsResult.status === 'fulfilled' ? tourismReceiptsResult.value : [],
      privateInvestment: mergeUSADataFromFRED(
        privateInvestmentResult.status === 'fulfilled' ? privateInvestmentResult.value : [],
        usaData.privateInvestment
      ),
      newBusinessDensity: newBusinessDensityResult.status === 'fulfilled' ? newBusinessDensityResult.value : [],
      // Worldwide Governance Indicators
      governanceCorruption: governanceCorruptionResult.status === 'fulfilled' ? governanceCorruptionResult.value : [],
      governanceEffectiveness: governanceEffectivenessResult.status === 'fulfilled' ? governanceEffectivenessResult.value : [],
      governanceStability: governanceStabilityResult.status === 'fulfilled' ? governanceStabilityResult.value : [],
      governanceRegulation: governanceRegulationResult.status === 'fulfilled' ? governanceRegulationResult.value : [],
      governanceRuleOfLaw: governanceRuleOfLawResult.status === 'fulfilled' ? governanceRuleOfLawResult.value : [],
      governanceVoice: governanceVoiceResult.status === 'fulfilled' ? governanceVoiceResult.value : [],
      // Demographics
      popAge014: popAge014Result.status === 'fulfilled' ? popAge014Result.value : [],
      popAge1564: popAge1564Result.status === 'fulfilled' ? popAge1564Result.value : [],
      popAge65Plus: popAge65PlusResult.status === 'fulfilled' ? popAge65PlusResult.value : [],
      fertilityRate: fertilityRateResult.status === 'fulfilled' ? fertilityRateResult.value : [],
      dependencyRatio: dependencyRatioResult.status === 'fulfilled' ? dependencyRatioResult.value : [],
      // Health systems depth
      physiciansPer1000: physiciansPer1000Result.status === 'fulfilled' ? physiciansPer1000Result.value : [],
      hospitalBeds: hospitalBedsResult.status === 'fulfilled' ? hospitalBedsResult.value : [],
      immunizationDPT: immunizationDPTResult.status === 'fulfilled' ? immunizationDPTResult.value : [],
      immunizationMeasles: immunizationMeaslesResult.status === 'fulfilled' ? immunizationMeaslesResult.value : [],
      under5Mortality: under5MortalityResult.status === 'fulfilled' ? under5MortalityResult.value : [],
      maternalMortality: maternalMortalityResult.status === 'fulfilled' ? maternalMortalityResult.value : [],
      // Resource rents
      totalResourceRents: totalResourceRentsResult.status === 'fulfilled' ? totalResourceRentsResult.value : [],
      oilRents: oilRentsResult.status === 'fulfilled' ? oilRentsResult.value : [],
      mineralRents: mineralRentsResult.status === 'fulfilled' ? mineralRentsResult.value : [],
      coalRents: coalRentsResult.status === 'fulfilled' ? coalRentsResult.value : [],
      naturalGasRents: naturalGasRentsResult.status === 'fulfilled' ? naturalGasRentsResult.value : [],
      forestRents: forestRentsResult.status === 'fulfilled' ? forestRentsResult.value : [],
      netEnergyImports: netEnergyImportsResult.status === 'fulfilled' ? netEnergyImportsResult.value : [],
      fossilFuelExports: fossilFuelExportsResult.status === 'fulfilled' ? fossilFuelExportsResult.value : [],
      oresMetalsExports: oresMetalsExportsResult.status === 'fulfilled' ? oresMetalsExportsResult.value : [],
      electricityAccess: electricityAccessResult.status === 'fulfilled' ? electricityAccessResult.value : [],
      // Inequality / income shares (raw; bottom40 and palmaRatio computed below)
      incomeShareTop10: incomeShareTop10Result.status === 'fulfilled' ? incomeShareTop10Result.value : [],
      incomeShareBottom40: [] as CountryData[],
      palmaRatio: [] as CountryData[],
      // External & FX
      externalDebt: externalDebtResult.status === 'fulfilled' ? externalDebtResult.value : [],
      reer: reerResult.status === 'fulfilled' ? reerResult.value : [],
      // Environment
      pm25: pm25Result.status === 'fulfilled' ? pm25Result.value : [],
      // Monetary derived/OECD (filled in below)
      realPolicyRate: [] as CountryData[],
      termSpread: [] as CountryData[],
      // Housing (FRED-BIS - filled in below)
      houseRealPriceIndex: [] as CountryData[],
      houseNominalPriceIndex: [] as CountryData[],
      // Climate Ledger (v25) additions
      co2EmissionsKt: co2EmissionsKtResult.status === 'fulfilled' ? co2EmissionsKtResult.value : [],
      methaneEmissions: methaneEmissionsResult.status === 'fulfilled' ? methaneEmissionsResult.value : [],
      nitrousOxideEmissions: nitrousOxideEmissionsResult.status === 'fulfilled' ? nitrousOxideEmissionsResult.value : [],
      forestAreaPct: forestAreaPctResult.status === 'fulfilled' ? forestAreaPctResult.value : [],
      protectedAreaPct: protectedAreaPctResult.status === 'fulfilled' ? protectedAreaPctResult.value : [],
      fossilFuelShare: fossilFuelShareResult.status === 'fulfilled' ? fossilFuelShareResult.value : [],
      elecFromCoal: elecFromCoalResult.status === 'fulfilled' ? elecFromCoalResult.value : [],
      elecFromRenewables: elecFromRenewablesResult.status === 'fulfilled' ? elecFromRenewablesResult.value : [],
      // Migration Ledger (v28) additions
      remittancesReceived: remittancesReceivedResult.status === 'fulfilled' ? remittancesReceivedResult.value : [],
      migrantStock: migrantStockResult.status === 'fulfilled' ? migrantStockResult.value : [],
      refugeesByOrigin: refugeesByOriginResult.status === 'fulfilled' ? refugeesByOriginResult.value : [],
    };

    // ============================================
    // Derived & OECD-driven metric computation
    // ============================================

    // Helper: merge an OECDDataPoint dictionary into year-keyed CountryData[]
    const buildFromOECDDict = (
      dict: { [country: string]: OECDDataPoint[] }
    ): CountryData[] => {
      const byYear: { [year: number]: CountryData } = {};
      Object.entries(dict).forEach(([country, points]) => {
        points.forEach(p => {
          if (!byYear[p.year]) byYear[p.year] = { year: p.year } as CountryData;
          (byYear[p.year] as any)[country] = p.value;
        });
      });
      return Object.values(byYear).sort((a, b) => a.year - b.year);
    };

    // Helper: subtract two CountryData[] arrays by year × country (a - b)
    const subtractSeries = (
      a: CountryData[],
      b: CountryData[]
    ): CountryData[] => {
      const bByYear: { [year: number]: CountryData } = {};
      b.forEach(row => { bByYear[row.year] = row; });
      return a.map(row => {
        const out: CountryData = { year: row.year };
        const bRow = bByYear[row.year];
        Object.keys(row).forEach(key => {
          if (key === 'year') return;
          const aVal = (row as any)[key];
          const bVal = bRow ? (bRow as any)[key] : undefined;
          if (typeof aVal === 'number' && typeof bVal === 'number') {
            (out as any)[key] = aVal - bVal;
          }
        });
        return out;
      });
    };

    // Helper: divide two CountryData[] arrays by year × country (a / b)
    const divideSeries = (
      a: CountryData[],
      b: CountryData[]
    ): CountryData[] => {
      const bByYear: { [year: number]: CountryData } = {};
      b.forEach(row => { bByYear[row.year] = row; });
      return a.map(row => {
        const out: CountryData = { year: row.year };
        const bRow = bByYear[row.year];
        Object.keys(row).forEach(key => {
          if (key === 'year') return;
          const aVal = (row as any)[key];
          const bVal = bRow ? (bRow as any)[key] : undefined;
          if (typeof aVal === 'number' && typeof bVal === 'number' && bVal !== 0) {
            (out as any)[key] = aVal / bVal;
          }
        });
        return out;
      });
    };

    const megatonnesToKilotonnes = (rows: CountryData[]): CountryData[] =>
      rows.map(row => {
        const out: CountryData = { year: row.year };
        Object.entries(row).forEach(([key, value]) => {
          if (key !== 'year') out[key] = typeof value === 'number' ? value * 1000 : value;
        });
        return out;
      });
    completeData.co2EmissionsKt = megatonnesToKilotonnes(completeData.co2EmissionsKt);
    completeData.methaneEmissions = megatonnesToKilotonnes(completeData.methaneEmissions);
    completeData.nitrousOxideEmissions = megatonnesToKilotonnes(completeData.nitrousOxideEmissions);

    // Every consumer reads tradeBalance as a surplus/deficit, but NE.TRD.GNFS.ZS
    // is total trade (exports + imports). The balance is exports minus imports.
    completeData.tradeBalance = subtractSeries(completeData.exports, completeData.imports);

    // Real policy rate = nominal interest/policy rate - inflation rate
    completeData.realPolicyRate = subtractSeries(
      completeData.interestRates,
      completeData.inflationRates
    );

    // Helper: add two CountryData[] arrays by year × country (a + b)
    const addSeries = (
      a: CountryData[],
      b: CountryData[]
    ): CountryData[] => {
      const bByYear: { [year: number]: CountryData } = {};
      b.forEach(row => { bByYear[row.year] = row; });
      return a.map(row => {
        const out: CountryData = { year: row.year };
        const bRow = bByYear[row.year];
        Object.keys(row).forEach(key => {
          if (key === 'year') return;
          const aVal = (row as any)[key];
          const bVal = bRow ? (bRow as any)[key] : undefined;
          if (typeof aVal === 'number' && typeof bVal === 'number') {
            (out as any)[key] = aVal + bVal;
          }
        });
        return out;
      });
    };

    // Bottom 40% income share = lowest 20% + second 20% (WB only publishes quintiles).
    const lowest20 = incomeShareLowest20Result.status === 'fulfilled' ? incomeShareLowest20Result.value : [];
    const second20 = incomeShareSecond20Result.status === 'fulfilled' ? incomeShareSecond20Result.value : [];
    completeData.incomeShareBottom40 = addSeries(lowest20, second20);

    // Palma ratio = top 10% income share / bottom 40% income share
    completeData.palmaRatio = divideSeries(
      completeData.incomeShareTop10,
      completeData.incomeShareBottom40
    );

    // Term spread = long-term (10Y) rate - short-term policy rate.
    // Primary source: FRED (consistent, monthly-updated, covers ~20 countries).
    // Fallback source: OECD SDMX (filled in only where FRED has no series).
    const fredLTDict: { [country: string]: OECDDataPoint[] } = {};
    Object.entries(fredLongTermRates).forEach(([country, points]) => {
      fredLTDict[country] = points.map(p => ({ country, year: p.year, value: p.value }));
    });
    const fredSTDict: { [country: string]: OECDDataPoint[] } = {};
    Object.entries(policyRatesData).forEach(([country, points]) => {
      fredSTDict[country] = points.map(p => ({ country, year: p.year, value: p.value }));
    });

    // Merge OECD data only for countries FRED didn't cover (so FRED takes priority)
    const ltMerged: { [country: string]: OECDDataPoint[] } = { ...fredLTDict };
    Object.entries(oecdLongTermRates).forEach(([country, points]) => {
      if (!ltMerged[country] || ltMerged[country].length === 0) {
        ltMerged[country] = points;
      }
    });
    const stMerged: { [country: string]: OECDDataPoint[] } = { ...fredSTDict };
    Object.entries(oecdPolicyRates).forEach(([country, points]) => {
      if (!stMerged[country] || stMerged[country].length === 0) {
        stMerged[country] = points;
      }
    });

    const ltSeries = buildFromOECDDict(ltMerged);
    const stSeries = buildFromOECDDict(stMerged);
    completeData.termSpread = subtractSeries(ltSeries, stSeries);
    debugLog(`Term spread computed: ${completeData.termSpread.length} year rows, LT countries=${Object.keys(ltMerged).length}, ST countries=${Object.keys(stMerged).length}`);

    // Housing - FRED-BIS Real + Nominal Residential Property Price indices.
    // OECD acts as a soft fallback for countries FRED-BIS doesn't cover.
    const housePointsToCountryData = (
      dict: { [country: string]: HousePricePoint[] }
    ): { [country: string]: OECDDataPoint[] } => {
      const out: { [country: string]: OECDDataPoint[] } = {};
      Object.entries(dict).forEach(([country, pts]) => {
        out[country] = pts.map(p => ({ country, year: p.year, value: p.value }));
      });
      return out;
    };

    const realMerged: { [country: string]: OECDDataPoint[] } = housePointsToCountryData(bisHousePrices.real);
    Object.entries(oecdHousePrices.realPriceIndex).forEach(([country, pts]) => {
      if (!realMerged[country] || realMerged[country].length === 0) {
        realMerged[country] = pts;
      }
    });
    completeData.houseRealPriceIndex = buildFromOECDDict(realMerged);

    const nominalMerged: { [country: string]: OECDDataPoint[] } = housePointsToCountryData(bisHousePrices.nominal);
    completeData.houseNominalPriceIndex = buildFromOECDDict(nominalMerged);

    debugLog(`Housing series populated: real=${completeData.houseRealPriceIndex.length} years, nominal=${completeData.houseNominalPriceIndex.length} years`);

    // Debug: Check if USA data exists in merged data
    const sampleYear = completeData.interestRates.find(d => d.USA !== undefined);
    debugLog('Sample merged interest rate data with USA:', sampleYear);
    debugLog('Total interest rate data points after merge:', completeData.interestRates.length);
    
    // Cache the complete dataset for 24 hours
    clientCache.set(cacheKey, completeData, 1000 * 60 * 60 * 24);
    
    // Store cache version
    clientCache.set(CacheKeys.cacheVersion(), CURRENT_CACHE_VERSION);
    
    // Store last update timestamp
    clientCache.set(CacheKeys.lastUpdate(), new Date().toISOString(), 1000 * 60 * 60 * 24);

    return completeData;
  } catch (error) {
    console.error('Critical error fetching global data:', error);
    
    // Try to return cached data as last resort
    const cacheKey = CacheKeys.worldBankAll();
    const staleCache = clientCache.get<any>(cacheKey);
    if (staleCache) {
      console.warn('Returning stale cached data due to critical API error');
      return staleCache;
    }
    
    throw new Error('Failed to fetch economic data from World Bank API. Please try again later.');
  }
}

// Fetch additional named indicators (for pages needing data beyond fetchGlobalData's default set).
// Accepts a map of { alias: worldBankIndicatorCode } and returns { alias: CountryData[] }.
// Series outside WDI (source 2) need their World Bank source id: { code, source }.
export type ExtraIndicatorSpec = string | { code: string; source: number };

export async function fetchExtraIndicators(
  indicators: Record<string, ExtraIndicatorSpec>,
  forceRefresh: boolean = false
): Promise<Record<string, CountryData[]>> {
  const entries = Object.entries(indicators);
  const results = await Promise.allSettled(
    entries.map(([, spec]) =>
      typeof spec === 'string'
        ? fetchIndicatorData(spec, COUNTRY_CODES, !forceRefresh)
        : fetchIndicatorData(spec.code, COUNTRY_CODES, !forceRefresh, spec.source)
    )
  );
  const out: Record<string, CountryData[]> = {};
  entries.forEach(([alias], i) => {
    const r = results[i];
    out[alias] = r.status === 'fulfilled' ? r.value : [];
  });
  return out;
}

// Export function to clear cache (useful for testing or manual refresh)
export function clearDataCache(): void {
  clientCache.clear();
  clearFREDCache();
  clearBISCache();
  clearPolicyRatesCache();
  clearOECDCache();
  clearIMFCache();
  // Reset cache version after clearing
  clientCache.set(CacheKeys.cacheVersion(), CURRENT_CACHE_VERSION);
  debugLog('Cleared all cached economic data (World Bank + FRED + BIS + OECD + Policy Rates + IMF)');
}

// Debug function to test API connectivity for specific countries
export async function testCountryDataAvailability(countryCodes: string[] = ['NL', 'PT', 'BE', 'ID', 'ZA', 'PL', 'SA', 'EG']): Promise<void> {
  debugLog('========================================');
  debugLog('Testing data availability for new countries...');
  debugLog('Testing countries:', countryCodes.join(', '));
  debugLog('========================================');
  
  const testIndicator = INDICATORS.GDP_GROWTH; // Use GDP growth as test indicator
  const countryString = countryCodes.join(';');
  const url = `${WORLD_BANK_PROXY_URL}?countries=${countryString}&indicator=${testIndicator}&date=2020:2026&per_page=100`;
  
  debugLog('Test URL:', url);
  
  try {
    const response = await axios.get(url, { timeout: 10000 });
    const data = response.data[1];
    
    if (data && Array.isArray(data)) {
      debugLog(`Received ${data.length} data points`);
      
      const foundCountries = new Set<string>();
      data.forEach((item: any) => {
        if (item.value !== null && item.country?.id) {
          foundCountries.add(item.country.id);
        }
      });
      
      debugLog('Countries with data:', Array.from(foundCountries).sort().join(', '));
      
      const missingCountries = countryCodes.filter(code => !foundCountries.has(code));
      if (missingCountries.length > 0) {
        debugWarn('Countries without data:', missingCountries.join(', '));
      }
      
      // Sample data for one country
      const sampleCountry = data.find((item: any) => countryCodes.includes(item.country?.id));
      if (sampleCountry) {
        debugLog('Sample data point:', {
          country: sampleCountry.country.value,
          code: sampleCountry.country.id,
          year: sampleCountry.date,
          value: sampleCountry.value
        });
      }
      
      debugLog('========================================');
      debugLog('Test Complete!');
      debugLog('========================================');
    } else {
      debugWarn('No data returned from API');
    }
  } catch (error: any) {
    console.error('Test failed:', error.message);
    console.error('Full error:', error);
  }
}

// Diagnostic function to check data availability across all indicators
export async function checkDataAvailability(): Promise<void> {
  debugLog('========================================');
  debugLog('DIAGNOSTIC: Checking Data Availability');
  debugLog('========================================');
  
  const indicatorsToCheck = [
    { name: 'Interest Rates', code: INDICATORS.INTEREST_RATE },
    { name: 'GDP Growth', code: INDICATORS.GDP_GROWTH },
    { name: 'Inflation', code: INDICATORS.INFLATION_RATE },
    { name: 'Unemployment', code: INDICATORS.UNEMPLOYMENT_RATE },
    { name: 'Government Debt', code: INDICATORS.GOVERNMENT_DEBT },
    { name: 'CPI', code: INDICATORS.CPI },
    { name: 'GDP per Capita (PPP)', code: INDICATORS.GDP_PER_CAPITA_PPP },
    { name: 'Life Expectancy', code: INDICATORS.LIFE_EXPECTANCY },
    { name: 'CO2 Emissions', code: INDICATORS.CO2_EMISSIONS },
    { name: 'Internet Users', code: INDICATORS.INTERNET_USERS }
  ];
  
  const sampleCountries = ['US', 'GB', 'CN', 'NL', 'EG']; // Sample of old and new countries
  
  for (const indicator of indicatorsToCheck) {
    try {
      const countryString = sampleCountries.join(';');
      const url = `${WORLD_BANK_PROXY_URL}?countries=${countryString}&indicator=${indicator.code}&date=2020:2026&per_page=500`;
      
      const response = await axios.get(url, { timeout: 10000 });
      const data = response.data[1];
      
      if (data && Array.isArray(data)) {
        // Find latest year with data
        const years = new Set<number>();
        const countriesWithData = new Set<string>();
        
        data.forEach((item: any) => {
          if (item.value !== null && item.date && item.country?.id) {
            years.add(parseInt(item.date));
            countriesWithData.add(item.country.id);
          }
        });
        
        const latestYear = Math.max(...Array.from(years));
        const has2024 = years.has(2024);
        const has2023 = years.has(2023);
        
        debugLog(`${indicator.name}:`);
        debugLog(`   Latest year: ${latestYear}`);
        debugLog(`   Has 2024 data: ${has2024 ? '' : ''}`);
        debugLog(`   Has 2023 data: ${has2023 ? '' : ''}`);
        debugLog(`   Countries with data: ${Array.from(countriesWithData).join(', ')}`);
      } else {
        debugWarn(`${indicator.name}: No data returned`);
      }
    } catch (error: any) {
      console.error(`${indicator.name}: Error -`, error.message);
    }
  }
  
  debugLog('========================================');
  debugLog('Diagnostic Complete!');
  debugLog('========================================');
}

// Diagnostic function to test Japan data specifically
export async function testJapanData(): Promise<void> {
  debugLog('========================================');
  debugLog('Testing Data Availability for Japan (JP)');
  debugLog('========================================');
  
  const japanTests = [
    { name: 'GDP Growth', code: INDICATORS.GDP_GROWTH },
    { name: 'Interest Rates (World Bank)', code: INDICATORS.INTEREST_RATE },
    { name: 'Inflation', code: INDICATORS.INFLATION_RATE },
    { name: 'Unemployment', code: INDICATORS.UNEMPLOYMENT_RATE },
    { name: 'CPI', code: INDICATORS.CPI },
    { name: 'Government Debt', code: INDICATORS.GOVERNMENT_DEBT },
    { name: 'Population Growth', code: INDICATORS.POPULATION_GROWTH }
  ];
  
  for (const test of japanTests) {
    try {
      const url = `${WORLD_BANK_PROXY_URL}?countries=JP&indicator=${test.code}&date=1960:2026&per_page=500`;
      debugLog(`\nTesting: ${test.name}`);
      debugLog(`   URL: ${url}`);
      
      const response = await axios.get(url, { timeout: 10000 });
      const data = response.data[1];
      
      if (data && Array.isArray(data)) {
        const validData = data.filter((item: any) => item.value !== null);
        const years = validData.map((item: any) => parseInt(item.date));
        const latestYear = Math.max(...years);
        const earliestYear = Math.min(...years);
        
        debugLog(`   ${test.name}:`);
        debugLog(`      - Total data points: ${validData.length}`);
        debugLog(`      - Date range: ${earliestYear} - ${latestYear}`);
        debugLog(`      - Latest value: ${validData[validData.length - 1]?.value}`);
        debugLog(`      - Sample (2020): ${validData.find((d: any) => d.date === '2020')?.value || 'N/A'}`);
      } else {
        debugWarn(`   ${test.name}: No data returned from World Bank API`);
      }
    } catch (error: any) {
      console.error(`   ${test.name}: Error -`, error.message);
    }
  }
  
  debugLog('\n========================================');
  debugLog('Testing Policy Rates (FRED) for Japan...');
  debugLog('========================================');
  
  // Test policy rates from FRED
  try {
    const policyRates = await fetchAllPolicyRates();
    if (policyRates.Japan && policyRates.Japan.length > 0) {
      const japanPolicyData = policyRates.Japan;
      const latestYear = japanPolicyData[japanPolicyData.length - 1];
      debugLog(`\nJapan Policy Rates (FRED):`);
      debugLog(`   - Total data points: ${japanPolicyData.length}`);
      debugLog(`   - Latest year: ${latestYear.year}`);
      debugLog(`   - Latest value: ${latestYear.value}%`);
      debugLog(`   - This should supplement World Bank data after 2017!`);
    } else {
      debugWarn(`\nNo policy rate data found for Japan from FRED`);
    }
  } catch (error: any) {
    console.error(`\nError fetching policy rates:`, error.message);
  }
  
  debugLog('\n========================================');
  debugLog('Japan Data Test Complete!');
  debugLog('========================================');
}

// Make test functions available globally for easy debugging in console
if (typeof window !== 'undefined') {
  (window as any).testCountryData = testCountryDataAvailability;
  (window as any).checkDataAvailability = checkDataAvailability;
  (window as any).testJapanData = testJapanData;
  (window as any).clearAppCache = () => {
    clearDataCache();
    debugLog('Cache cleared! Reloading page...');
    window.location.reload();
  };
}

// Helper function to merge USA R&D spending data from FRED
// FRED R&D data is in billions of dollars, we need to convert to % of GDP
// US GDP is approximately $25-27 trillion, so we estimate the percentage
function mergeUSARDSpendingData(
  worldBankData: CountryData[],
  fredData: USADataPoint[]
): CountryData[] {
  if (fredData.length === 0) {
    return worldBankData;
  }

  // US GDP by year (approximate, in billions) for conversion
  const usGDPByYear: { [year: number]: number } = {
    2000: 10250, 2001: 10582, 2002: 10936, 2003: 11458, 2004: 12214,
    2005: 13037, 2006: 13815, 2007: 14452, 2008: 14713, 2009: 14449,
    2010: 14992, 2011: 15543, 2012: 16197, 2013: 16785, 2014: 17522,
    2015: 18219, 2016: 18707, 2017: 19485, 2018: 20494, 2019: 21381,
    2020: 20894, 2021: 22996, 2022: 25463, 2023: 27361, 2024: 28500
  };

  const dataMap = new Map<number, CountryData>();
  worldBankData.forEach(item => {
    dataMap.set(item.year, { ...item });
  });

  let addedCount = 0;
  let updatedCount = 0;

  fredData.forEach(({ year, value }) => {
    // Convert FRED R&D (in billions) to % of GDP
    const gdp = usGDPByYear[year];
    if (!gdp) return;
    
    // FRED R&D value is already in billions, calculate percentage
    const rdPercentGDP = (value / gdp) * 100;
    
    if (dataMap.has(year)) {
      const existing = dataMap.get(year)!;
      if (existing.USA === undefined || existing.USA === null) {
        existing.USA = rdPercentGDP;
        updatedCount++;
      }
    } else {
      dataMap.set(year, { year, USA: rdPercentGDP });
      addedCount++;
    }
  });

  if (addedCount > 0 || updatedCount > 0) {
    debugLog(`Merged USA R&D spending: ${addedCount} new years, ${updatedCount} updated`);
  }

  return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
}

// Technology & Innovation Data Fetching
export interface TechnologyData {
  patentApplicationsResident: CountryData[];
  patentApplicationsNonResident: CountryData[];
  trademarkApplications: CountryData[];
  rdSpending: CountryData[];
  researchersRD: CountryData[];
  techniciansRD: CountryData[];
  hightechExports: CountryData[];
  ictExports: CountryData[];
  scientificPublications: CountryData[];
  ipReceipts: CountryData[];
  ipPayments: CountryData[];
  internetUsers: CountryData[];
  mobileSubscriptions: CountryData[];
  
  // Digital Infrastructure
  broadbandSubscriptions: CountryData[];
  secureServers: CountryData[];
  ictGoodsImports: CountryData[];
  
  // Startup & VC (from static data)
  vcFunding: CountryData[];
  unicornCount: CountryData[];
  startupDensity: CountryData[];
  
  // AI & Emerging Tech
  aiPatents: CountryData[];
  
  // Digital Economy
  ecommerceAdoption: CountryData[];
  digitalPayments: CountryData[];
  ictServiceExports: CountryData[];
  
  // Tech Workforce
  stemGraduates: CountryData[];
  techEmployment: CountryData[];
}

// Fetch technology and innovation data for the Technology page
export async function fetchTechnologyData(forceRefresh: boolean = false): Promise<TechnologyData> {
  try {
    const cacheKey = `technology_data_all_v${CURRENT_CACHE_VERSION}`;
    
    if (!forceRefresh) {
      const cached = clientCache.get<TechnologyData>(cacheKey);
      if (cached) {
        debugLog('Using cached technology data');
        return cached;
      }
    }

    debugLog('========================================');
    debugLog('Fetching Technology & Innovation Data...');
    debugLog('========================================');
    const startTime = Date.now();

    const results = await Promise.allSettled([
      fetchIndicatorData(INDICATORS.PATENT_APPLICATIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.PATENT_APPLICATIONS_NONRES, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TRADEMARK_APPLICATIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.RD_SPENDING, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.RESEARCHERS_RD, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TECHNICIANS_RD, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.HIGHTECH_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ICT_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.SCIENTIFIC_PUBLICATIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IP_RECEIPTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IP_PAYMENTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.INTERNET_USERS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.MOBILE_SUBSCRIPTIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.BROADBAND_SUBSCRIPTIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.SECURE_SERVERS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ICT_GOODS_IMPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ICT_SERVICE_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.NEW_BUSINESS_DENSITY, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.STEM_GRADUATES, COUNTRY_CODES, !forceRefresh),
    ]);

    const [
      patentResidentResult,
      patentNonResidentResult,
      trademarkResult,
      rdSpendingResult,
      researchersResult,
      techniciansResult,
      hightechExportsResult,
      ictExportsResult,
      scientificPubsResult,
      ipReceiptsResult,
      ipPaymentsResult,
      internetUsersResult,
      mobileSubsResult,
      broadbandResult,
      secureServersResult,
      ictImportsResult,
      ictServiceExportsResult,
      newBusinessDensityResult,
      stemGraduatesResult,
    ] = results;

    const indicatorNames = [
      'Patent Applications (Resident)', 'Patent Applications (Non-Resident)', 
      'Trademark Applications', 'R&D Spending', 'Researchers in R&D',
      'Technicians in R&D', 'High-tech Exports', 'ICT Exports',
      'Scientific Publications', 'IP Receipts', 'IP Payments',
      'Internet Users', 'Mobile Subscriptions',
      'Broadband Subscriptions', 'Secure Servers', 'ICT Goods Imports',
      'ICT Service Exports', 'New Business Density', 'STEM Graduates'
    ];

    let failedCount = 0;
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.error(`Failed to fetch ${indicatorNames[index]}:`, result.reason);
        failedCount++;
      }
    });

    const elapsedTime = Date.now() - startTime;
    debugLog(`Technology data fetched in ${elapsedTime}ms (${failedCount} failures)`);

    // Fetch US Technology data from FRED to supplement World Bank data
    debugLog('========================================');
    debugLog('Fetching US Technology data from FRED...');
    debugLog('========================================');
    
    let usaTechData: USATechData = {
      patentsGranted: [],
      patentsTotal: [],
      rdSpending: [],
      rdPrivate: [],
      rdGovernment: [],
      advancedTechExports: [],
      ictServicesExports: [],
      stemEmployment: [],
      computerEmployment: [],
      internetUsers: []
    };
    
    try {
      usaTechData = await fetchUSATechDataFromFRED();
    } catch (error: any) {
      console.warn('Failed to fetch US tech data from FRED:', error.message);
    }

    // Fetch OECD Technology data to supplement World Bank data
    debugLog('========================================');
    debugLog('Fetching OECD Technology data...');
    debugLog('========================================');
    
    let oecdTechData: OECDTechData = {
      rdSpending: {},
      researchers: {},
      patents: {},
      hightechExports: {}
    };
    
    try {
      oecdTechData = await fetchOECDTechnologyData();
    } catch (error: any) {
      console.warn('Failed to fetch OECD tech data:', error.message);
    }

    // Fetch WIPO Patent data
    debugLog('========================================');
    debugLog('Fetching WIPO Patent data...');
    debugLog('========================================');
    
    let wipoTechData: WIPOTechData = {
      patentApplications: {},
      patentGrants: {},
      trademarkApplications: {}
    };
    
    try {
      wipoTechData = await fetchWIPOPatentData();
    } catch (error: any) {
      console.warn('Failed to fetch WIPO patent data:', error.message);
    }

    // Fetch Eurostat Technology data (EU countries)
    debugLog('========================================');
    debugLog('Fetching Eurostat Technology data...');
    debugLog('========================================');
    
    let eurostatTechData: EurostatTechData = {
      rdSpending: {},
      researchers: {},
      hightechExports: {},
      patents: {},
      internetUsers: {}
    };
    
    try {
      eurostatTechData = await fetchEurostatTechnologyData();
    } catch (error: any) {
      console.warn('Failed to fetch Eurostat tech data:', error.message);
    }

    // Fetch ITU ICT data (internet users, mobile subscriptions)
    debugLog('========================================');
    debugLog('Fetching ITU ICT data...');
    debugLog('========================================');
    
    let ituTechData: ITUTechData = {
      internetUsers: {},
      mobileSubscriptions: {},
      fixedBroadband: {},
      mobileBroadband: {}
    };
    
    try {
      ituTechData = await fetchITUTechnologyData();
    } catch (error: any) {
      console.warn('Failed to fetch ITU ICT data:', error.message);
    }

    // Helper function to merge USA data into World Bank data
    const mergeUSATechData = (
      worldBankData: CountryData[],
      fredData: USADataPoint[]
    ): CountryData[] => {
      if (fredData.length === 0) {
        return worldBankData;
      }

      const dataMap = new Map<number, CountryData>();
      worldBankData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      let addedCount = 0;
      let updatedCount = 0;

      fredData.forEach(({ year, value }) => {
        if (dataMap.has(year)) {
          const existing = dataMap.get(year)!;
          if (existing.USA === undefined || existing.USA === null) {
            existing.USA = value;
            updatedCount++;
          }
        } else {
          dataMap.set(year, { year, USA: value });
          addedCount++;
        }
      });

      if (addedCount > 0 || updatedCount > 0) {
        debugLog(`Merged USA tech data: ${addedCount} new years, ${updatedCount} updated`);
      }

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Helper function to merge OECD data into existing data
    const mergeOECDTechData = (
      existingData: CountryData[],
      oecdData: { [country: string]: OECDDataPoint[] }
    ): CountryData[] => {
      if (Object.keys(oecdData).length === 0) {
        return existingData;
      }

      const dataMap = new Map<number, CountryData>();
      existingData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      let totalAdded = 0;
      let totalUpdated = 0;

      Object.entries(oecdData).forEach(([country, dataPoints]) => {
        dataPoints.forEach(({ year, value }) => {
          if (dataMap.has(year)) {
            const existing = dataMap.get(year)!;
            if (existing[country] === undefined || existing[country] === null) {
              existing[country] = value;
              totalUpdated++;
            }
          } else {
            dataMap.set(year, { year, [country]: value });
            totalAdded++;
          }
        });
      });

      if (totalAdded > 0 || totalUpdated > 0) {
        const countries = Object.keys(oecdData).join(', ');
        debugLog(`Merged OECD data for ${Object.keys(oecdData).length} countries: ${totalAdded} new, ${totalUpdated} updated`);
      }

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Helper function to merge WIPO data into existing data
    const mergeWIPOData = (
      existingData: CountryData[],
      wipoData: { [country: string]: WIPODataPoint[] }
    ): CountryData[] => {
      if (Object.keys(wipoData).length === 0) {
        return existingData;
      }

      const dataMap = new Map<number, CountryData>();
      existingData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      let totalAdded = 0;
      let totalUpdated = 0;

      Object.entries(wipoData).forEach(([country, dataPoints]) => {
        dataPoints.forEach(({ year, value }) => {
          if (dataMap.has(year)) {
            const existing = dataMap.get(year)!;
            if (existing[country] === undefined || existing[country] === null) {
              existing[country] = value;
              totalUpdated++;
            }
          } else {
            dataMap.set(year, { year, [country]: value });
            totalAdded++;
          }
        });
      });

      if (totalAdded > 0 || totalUpdated > 0) {
        debugLog(`Merged WIPO data for ${Object.keys(wipoData).length} countries: ${totalAdded} new, ${totalUpdated} updated`);
      }

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Helper function to merge Eurostat data into existing data
    const mergeEurostatData = (
      existingData: CountryData[],
      eurostatData: { [country: string]: EurostatDataPoint[] }
    ): CountryData[] => {
      if (Object.keys(eurostatData).length === 0) {
        return existingData;
      }

      const dataMap = new Map<number, CountryData>();
      existingData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      let totalAdded = 0;
      let totalUpdated = 0;

      Object.entries(eurostatData).forEach(([country, dataPoints]) => {
        dataPoints.forEach(({ year, value }) => {
          if (dataMap.has(year)) {
            const existing = dataMap.get(year)!;
            if (existing[country] === undefined || existing[country] === null) {
              existing[country] = value;
              totalUpdated++;
            }
          } else {
            dataMap.set(year, { year, [country]: value });
            totalAdded++;
          }
        });
      });

      if (totalAdded > 0 || totalUpdated > 0) {
        debugLog(`Merged Eurostat data for ${Object.keys(eurostatData).length} countries: ${totalAdded} new, ${totalUpdated} updated`);
      }

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Helper function to merge ITU data into existing data
    const mergeITUData = (
      existingData: CountryData[],
      ituData: { [country: string]: ITUDataPoint[] }
    ): CountryData[] => {
      if (Object.keys(ituData).length === 0) {
        return existingData;
      }

      const dataMap = new Map<number, CountryData>();
      existingData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      let totalAdded = 0;
      let totalUpdated = 0;

      Object.entries(ituData).forEach(([country, dataPoints]) => {
        dataPoints.forEach(({ year, value }) => {
          if (dataMap.has(year)) {
            const existing = dataMap.get(year)!;
            if (existing[country] === undefined || existing[country] === null) {
              existing[country] = value;
              totalUpdated++;
            }
          } else {
            dataMap.set(year, { year, [country]: value });
            totalAdded++;
          }
        });
      });

      if (totalAdded > 0 || totalUpdated > 0) {
        debugLog(`Merged ITU data for ${Object.keys(ituData).length} countries: ${totalAdded} new, ${totalUpdated} updated`);
      }

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Build technology data with data merged from all sources
    // Order: World Bank -> FRED (USA) -> OECD -> WIPO -> Eurostat -> ITU -> Fallback
    
    // Patent data: World Bank + FRED + OECD + WIPO
    let patentData = mergeUSATechData(
      patentResidentResult.status === 'fulfilled' ? patentResidentResult.value : [],
      usaTechData.patentsGranted
    );
    patentData = mergeOECDTechData(patentData, oecdTechData.patents);
    patentData = mergeWIPOData(patentData, wipoTechData.patentApplications);
    patentData = mergeEurostatData(patentData, eurostatTechData.patents);

    // R&D data: World Bank + FRED + OECD + Eurostat
    let rdData = mergeUSARDSpendingData(
      rdSpendingResult.status === 'fulfilled' ? rdSpendingResult.value : [],
      usaTechData.rdSpending
    );
    rdData = mergeOECDTechData(rdData, oecdTechData.rdSpending);
    rdData = mergeEurostatData(rdData, eurostatTechData.rdSpending);

    // Researchers data: World Bank + FRED + OECD
    let researchersData = mergeUSATechData(
      researchersResult.status === 'fulfilled' ? researchersResult.value : [],
      usaTechData.stemEmployment
    );
    researchersData = mergeOECDTechData(researchersData, oecdTechData.researchers);

    // Helper function to merge fallback data for countries with missing data
    const mergeFallbackData = (
      existingData: CountryData[],
      metric: 'rdSpending' | 'researchers' | 'patents' | 'internetUsers'
    ): CountryData[] => {
      const dataMap = new Map<number, CountryData>();
      existingData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      let countriesFilled = 0;
      let dataPointsAdded = 0;

      // Check each country in fallback data
      Object.entries(TECHNOLOGY_FALLBACK_DATA).forEach(([country, fallbackData]) => {
        const metricData = fallbackData[metric];
        if (!metricData) return;

        let countryFilled = false;
        metricData.forEach(({ year, value }) => {
          if (dataMap.has(year)) {
            const existing = dataMap.get(year)!;
            // Only fill if country data is missing
            if (existing[country] === undefined || existing[country] === null) {
              existing[country] = value;
              dataPointsAdded++;
              countryFilled = true;
            }
          } else {
            dataMap.set(year, { year, [country]: value });
            dataPointsAdded++;
            countryFilled = true;
          }
        });
        
        if (countryFilled) countriesFilled++;
      });

      if (countriesFilled > 0) {
        debugLog(`Merged fallback ${metric} data: ${countriesFilled} countries, ${dataPointsAdded} data points`);
      }

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Apply fallback data for countries with missing API data
    debugLog('========================================');
    debugLog('Applying fallback data for missing countries...');
    debugLog('========================================');

    patentData = mergeFallbackData(patentData, 'patents');
    rdData = mergeFallbackData(rdData, 'rdSpending');
    researchersData = mergeFallbackData(researchersData, 'researchers');

    // Internet users: World Bank + FRED + ITU + Fallback
    let internetData = mergeUSATechData(
      internetUsersResult.status === 'fulfilled' ? internetUsersResult.value : [],
      usaTechData.internetUsers
    );
    internetData = mergeITUData(internetData, ituTechData.internetUsers);
    internetData = mergeFallbackData(internetData, 'internetUsers');

    // Mobile subscriptions: World Bank + ITU
    let mobileData = mobileSubsResult.status === 'fulfilled' ? mobileSubsResult.value : [];
    mobileData = mergeITUData(mobileData, ituTechData.mobileSubscriptions);

    // High-tech exports: World Bank + FRED + Eurostat
    let hightechData = mergeUSATechData(
      hightechExportsResult.status === 'fulfilled' ? hightechExportsResult.value : [],
      usaTechData.advancedTechExports
    );
    hightechData = mergeEurostatData(hightechData, eurostatTechData.hightechExports);

    // Broadband data: World Bank + ITU fixed broadband
    let broadbandData = broadbandResult.status === 'fulfilled' ? broadbandResult.value : [];
    broadbandData = mergeITUData(broadbandData, ituTechData.fixedBroadband);

    // Helper: merge static data into live data — live values take precedence, static fills gaps
    const mergeStaticIntoLive = (
      liveData: CountryData[],
      staticData: CountryData[]
    ): CountryData[] => {
      const dataMap = new Map<number, CountryData>();

      // Start with static data as base
      staticData.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      // Overlay live data — live values always win
      liveData.forEach(item => {
        const existing = dataMap.get(item.year) || { year: item.year };
        Object.entries(item).forEach(([key, value]) => {
          if (key !== 'year' && value !== undefined && value !== null) {
            existing[key] = value;
          }
        });
        dataMap.set(item.year, existing);
      });

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Helper: build tech employment data from researchers + technicians (per million) as proxy
    // Converts per-million-population to approximate % of workforce (dividing by ~5000 to normalize)
    const buildTechEmploymentData = (
      researchersData: CountryData[],
      techniciansData: CountryData[],
      staticFallback: CountryData[]
    ): CountryData[] => {
      const dataMap = new Map<number, CountryData>();

      // Start with static fallback
      staticFallback.forEach(item => {
        dataMap.set(item.year, { ...item });
      });

      // Merge researchers + technicians as proxy (per million -> approx % of workforce)
      const allYears = new Set<number>();
      researchersData.forEach(item => allYears.add(item.year));
      techniciansData.forEach(item => allYears.add(item.year));

      const researchersMap = new Map(researchersData.map(d => [d.year, d]));
      const techniciansMap = new Map(techniciansData.map(d => [d.year, d]));

      allYears.forEach(year => {
        const res = researchersMap.get(year);
        const tech = techniciansMap.get(year);
        const existing = dataMap.get(year) || { year };

        if (res || tech) {
          const countries = new Set<string>();
          if (res) Object.keys(res).filter(k => k !== 'year').forEach(c => countries.add(c));
          if (tech) Object.keys(tech).filter(k => k !== 'year').forEach(c => countries.add(c));

          countries.forEach(country => {
            const resVal = res ? Number(res[country]) || 0 : 0;
            const techVal = tech ? Number(tech[country]) || 0 : 0;
            const combined = resVal + techVal;
            if (combined > 0 && (existing[country] === undefined || existing[country] === null)) {
              existing[country] = parseFloat((combined / 5000 * 100).toFixed(1));
            }
          });
        }

        dataMap.set(year, existing);
      });

      return Array.from(dataMap.values()).sort((a, b) => a.year - b.year);
    };

    // Build live + static hybrid data for datasets that now have API sources
    debugLog('Building hybrid live+static data...');

    // Startup Density: World Bank IC.BUS.NDNS.ZS with static fallback
    const liveStartupDensity = newBusinessDensityResult.status === 'fulfilled' ? newBusinessDensityResult.value : [];
    const staticStartupDensity = convertToCountryData(startupDensityData);
    const startupDensityCountryData = mergeStaticIntoLive(liveStartupDensity, staticStartupDensity);
    debugLog('   - startupDensity: live=' + liveStartupDensity.length + ' years, merged=' + startupDensityCountryData.length + ' years');

    // STEM Graduates: World Bank SE.TER.GRAD.SC.ZS with static fallback
    const liveStemGraduates = stemGraduatesResult.status === 'fulfilled' ? stemGraduatesResult.value : [];
    const staticStemGraduates = convertToCountryData(stemGraduatesData);
    const stemGraduatesCountryData = mergeStaticIntoLive(liveStemGraduates, staticStemGraduates);
    debugLog('   - stemGraduates: live=' + liveStemGraduates.length + ' years, merged=' + stemGraduatesCountryData.length + ' years');

    // Tech Employment: combine live researchers + technicians per million as proxy, with static fallback
    const liveResearchers = researchersResult.status === 'fulfilled' ? researchersResult.value : [];
    const liveTechnicians = techniciansResult.status === 'fulfilled' ? techniciansResult.value : [];
    const staticTechEmployment = convertToCountryData(techEmploymentData);
    const techEmploymentCountryData = buildTechEmploymentData(liveResearchers, liveTechnicians, staticTechEmployment);
    debugLog('   - techEmployment: merged=' + techEmploymentCountryData.length + ' years');

    // Convert remaining static-only data to CountryData format
    debugLog('Converting remaining static data to CountryData format...');
    const vcFundingCountryData = convertToCountryData(vcFundingData);
    debugLog('   - vcFunding:', vcFundingCountryData.length, 'years');

    const aiPatentCountryData = convertToCountryData(aiPatentData);
    debugLog('   - aiPatents:', aiPatentCountryData.length, 'years');

    const ecommerceCountryData = convertToCountryData(ecommerceAdoptionData);
    debugLog('   - ecommerce:', ecommerceCountryData.length, 'years');

    const digitalPaymentCountryData = convertToCountryData(digitalPaymentData);
    debugLog('   - digitalPayments:', digitalPaymentCountryData.length, 'years');

    // Convert unicorn data (single year snapshot) to CountryData format
    const unicornCountryData: CountryData[] = [{
      year: 2025,
      ...unicornData
    }];
    debugLog('   - unicorns:', unicornCountryData.length, 'years');

    const technologyData: TechnologyData = {
      patentApplicationsResident: patentData,
      patentApplicationsNonResident: patentNonResidentResult.status === 'fulfilled' ? patentNonResidentResult.value : [],
      trademarkApplications: trademarkResult.status === 'fulfilled' ? trademarkResult.value : [],
      rdSpending: rdData,
      researchersRD: researchersData,
      techniciansRD: mergeUSATechData(
        techniciansResult.status === 'fulfilled' ? techniciansResult.value : [],
        usaTechData.computerEmployment // Use computer employment as proxy
      ),
      hightechExports: hightechData,
      ictExports: mergeUSATechData(
        ictExportsResult.status === 'fulfilled' ? ictExportsResult.value : [],
        usaTechData.ictServicesExports
      ),
      scientificPublications: scientificPubsResult.status === 'fulfilled' ? scientificPubsResult.value : [],
      ipReceipts: ipReceiptsResult.status === 'fulfilled' ? ipReceiptsResult.value : [],
      ipPayments: ipPaymentsResult.status === 'fulfilled' ? ipPaymentsResult.value : [],
      internetUsers: internetData,
      mobileSubscriptions: mobileData,
      
      // Digital Infrastructure
      broadbandSubscriptions: broadbandData,
      secureServers: secureServersResult.status === 'fulfilled' ? secureServersResult.value : [],
      ictGoodsImports: ictImportsResult.status === 'fulfilled' ? ictImportsResult.value : [],
      
      // Startup & VC (from static data)
      vcFunding: vcFundingCountryData,
      unicornCount: unicornCountryData,
      startupDensity: startupDensityCountryData,
      
      // AI & Emerging Tech
      aiPatents: aiPatentCountryData,
      
      // Digital Economy
      ecommerceAdoption: ecommerceCountryData,
      digitalPayments: digitalPaymentCountryData,
      ictServiceExports: ictServiceExportsResult.status === 'fulfilled' ? ictServiceExportsResult.value : [],
      
      // Tech Workforce
      stemGraduates: stemGraduatesCountryData,
      techEmployment: techEmploymentCountryData
    };

    // Cache for 24 hours
    clientCache.set(cacheKey, technologyData, 1000 * 60 * 60 * 24);
    
    debugLog('========================================');
    debugLog('Technology Data Fetch Complete!');
    debugLog('Data Sources Used:');
    debugLog('   - World Bank API (primary: patents, R&D, trade, startup density, STEM grads)');
    debugLog('   - FRED API (US-specific tech data)');
    debugLog('   - WIPO (global patents up to 2023)');
    debugLog('   - Eurostat (EU countries up to 2023)');
    debugLog('   - ITU (internet/mobile up to 2024)');
    debugLog('   - Live: IC.BUS.NDNS.ZS (startup density), SE.TER.GRAD.SC.ZS (STEM grads)');
    debugLog('   - Live proxy: researchers + technicians -> tech employment');
    debugLog('   - Static fallback (VC funding, unicorns, AI patents, e-commerce, digital payments)');
    debugLog('========================================');

    return technologyData;
  } catch (error) {
    console.error('Critical error fetching technology data:', error);
    
    // Try to return cached data as fallback
    const cached = clientCache.get<TechnologyData>(`technology_data_all_v${CURRENT_CACHE_VERSION}`);
    if (cached) {
      console.warn('Returning stale cached technology data due to API error');
      return cached;
    }
    
    // Return empty data structure
    return {
      patentApplicationsResident: [],
      patentApplicationsNonResident: [],
      trademarkApplications: [],
      rdSpending: [],
      researchersRD: [],
      techniciansRD: [],
      hightechExports: [],
      ictExports: [],
      scientificPublications: [],
      ipReceipts: [],
      ipPayments: [],
      internetUsers: [],
      mobileSubscriptions: [],
      broadbandSubscriptions: [],
      secureServers: [],
      ictGoodsImports: [],
      vcFunding: [],
      unicornCount: [],
      startupDensity: [],
      aiPatents: [],
      ecommerceAdoption: [],
      digitalPayments: [],
      ictServiceExports: [],
      stemGraduates: [],
      techEmployment: []
    };
  }
}

// Cultural Capital Data Fetching
export interface CulturalData {
  tourismArrivals: CountryData[];
  tourismReceipts: CountryData[];
  tourismExpenditure: CountryData[];
  tourismDepartures: CountryData[];
  educationExpenditure: CountryData[];
  trademarkApplications: CountryData[];
  netMigration: CountryData[];
  ictServiceExports: CountryData[];
  ipReceipts: CountryData[];
  ipPayments: CountryData[];
}

export async function fetchCulturalData(forceRefresh: boolean = false): Promise<CulturalData> {
  try {
    const cacheKey = `cultural_data_all_v${CURRENT_CACHE_VERSION}`;

    if (!forceRefresh) {
      const cached = clientCache.get<CulturalData>(cacheKey);
      if (cached) {
        debugLog('Using cached cultural data');
        return cached;
      }
    }

    debugLog('Fetching Cultural Capital Data...');
    const startTime = Date.now();

    const results = await Promise.allSettled([
      fetchIndicatorData(INDICATORS.TOURISM_ARRIVALS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TOURISM_RECEIPTS_USD, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TOURISM_EXPENDITURE_USD, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TOURISM_DEPARTURES, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.EDUCATION_EXPENDITURE, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.TRADEMARK_APPLICATIONS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.NET_MIGRATION, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.ICT_SERVICE_EXPORTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IP_RECEIPTS, COUNTRY_CODES, !forceRefresh),
      fetchIndicatorData(INDICATORS.IP_PAYMENTS, COUNTRY_CODES, !forceRefresh),
    ]);

    const [
      tourismArrivalsResult,
      tourismReceiptsResult,
      tourismExpenditureResult,
      tourismDeparturesResult,
      educationExpenditureResult,
      trademarkApplicationsResult,
      netMigrationResult,
      ictServiceExportsResult,
      ipReceiptsResult,
      ipPaymentsResult,
    ] = results;

    const culturalData: CulturalData = {
      tourismArrivals: tourismArrivalsResult.status === 'fulfilled' ? tourismArrivalsResult.value : [],
      tourismReceipts: tourismReceiptsResult.status === 'fulfilled' ? tourismReceiptsResult.value : [],
      tourismExpenditure: tourismExpenditureResult.status === 'fulfilled' ? tourismExpenditureResult.value : [],
      tourismDepartures: tourismDeparturesResult.status === 'fulfilled' ? tourismDeparturesResult.value : [],
      educationExpenditure: educationExpenditureResult.status === 'fulfilled' ? educationExpenditureResult.value : [],
      trademarkApplications: trademarkApplicationsResult.status === 'fulfilled' ? trademarkApplicationsResult.value : [],
      netMigration: netMigrationResult.status === 'fulfilled' ? netMigrationResult.value : [],
      ictServiceExports: ictServiceExportsResult.status === 'fulfilled' ? ictServiceExportsResult.value : [],
      ipReceipts: ipReceiptsResult.status === 'fulfilled' ? ipReceiptsResult.value : [],
      ipPayments: ipPaymentsResult.status === 'fulfilled' ? ipPaymentsResult.value : [],
    };

    const elapsed = Date.now() - startTime;
    debugLog(`Cultural data fetched in ${elapsed}ms`);
    debugLog(`  Tourism Arrivals: ${culturalData.tourismArrivals.length} years`);
    debugLog(`  Tourism Receipts: ${culturalData.tourismReceipts.length} years`);
    debugLog(`  Education Expenditure: ${culturalData.educationExpenditure.length} years`);

    clientCache.set(cacheKey, culturalData, 1000 * 60 * 60 * 24);
    return culturalData;
  } catch (error: any) {
    console.error('Critical error fetching cultural data:', error);

    const cached = clientCache.get<CulturalData>(`cultural_data_all_v${CURRENT_CACHE_VERSION}`);
    if (cached) {
      console.warn('Returning stale cached cultural data due to API error');
      return cached;
    }

    return {
      tourismArrivals: [],
      tourismReceipts: [],
      tourismExpenditure: [],
      tourismDepartures: [],
      educationExpenditure: [],
      trademarkApplications: [],
      netMigration: [],
      ictServiceExports: [],
      ipReceipts: [],
      ipPayments: [],
    };
  }
}
