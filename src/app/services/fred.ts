import axios from "axios";
import { clientCache, CacheKeys } from "./clientCache";
import { debugLog, debugWarn } from '../lib/log';

// FRED Series IDs for US Economic Indicators
const FRED_SERIES = {
  INTEREST_RATE: 'FEDFUNDS', // Federal Funds Effective Rate (most current, updated monthly)
  // Alternative: 'INTDSRUSM193N' - Interest Rates, Discount Rate for United States
  // Alternative: 'DGS10' - 10-Year Treasury Rate
  UNEMPLOYMENT_RATE: 'UNRATE', // Unemployment Rate
  EMPLOYMENT_RATE: 'EMRATIO', // Employment-Population Ratio
  INFLATION_RATE: 'FPCPITOTLZGUSA', // Inflation, consumer prices for the United States
  GDP_GROWTH: 'A191RL1Q225SBEA', // Real GDP Growth Rate
  CPI: 'CPIAUCSL', // Consumer Price Index for All Urban Consumers
  GOVERNMENT_DEBT: 'GFDEGDQ188S', // Federal Debt: Total Public Debt as Percent of GDP
  POPULATION_GROWTH: 'SPPOPGROWUSA', // Population growth rate
  FDI: 'ROWFDIQ027S', // Foreign Direct Investment in US
  TRADE_BALANCE: 'BOPGSTB', // Trade Balance: Goods and Services, Balance of Payments Basis
  LABOR_PRODUCTIVITY: 'OPHNFB', // Nonfarm Business Sector: Real Output Per Hour
  GOVERNMENT_SPENDING: 'GCEC1', // Government Consumption Expenditures
  RD_SPENDING: 'Y694RC1Q027SBEA', // Research and Development Expenditures
  // No energy-use series: FRED discontinued TOTALENUSA (HTTP 400), and its
  // unit (quadrillion BTU) never matched World Bank EG.USE.PCAP.KG.OE.

  // Additional Economic Indicators
  GDP_PER_CAPITA: 'A939RC0Q052SBEA', // Real gross domestic product per capita
  CURRENT_ACCOUNT: 'NETFI', // Net Capital Account, Flow (USD)
  GROSS_CAPITAL_FORMATION: 'GPDI', // Gross Private Domestic Investment
  RESERVES: 'TRESEGUSM052N', // Total Reserves excluding Gold for United States
  EXCHANGE_RATE_INDEX: 'DTWEXBGS', // Trade Weighted U.S. Dollar Index: Broad, Goods and Services
  TERTIARY_ENROLLMENT: 'BARTERICMP25UPZSUSA', // Population age 25+ with tertiary schooling (Barro-Lee)
  TAX_REVENUE: 'FGRECPT', // Federal Government Current Tax Receipts
  DOMESTIC_CREDIT: 'DPSACBW027SBOG', // Domestic Private Sector Credit
  EXPORTS: 'EXPGS', // Exports of Goods and Services
  IMPORTS: 'IMPGS', // Imports of Goods and Services
  HIGHTECH_EXPORTS: 'IQ', // High-tech Industry Production Index (proxy)
  CO2_EMISSIONS: 'EMISSCO2TOTVTTTOUSA', // Total CO2 Emissions From All Sectors, All Fuels (Million Metric Tons)
  
  // Top 10 High-Impact Additional Indicators
  LABOR_FORCE_PARTICIPATION: 'CIVPART', // Labour Force Participation Rate
  BUDGET_BALANCE: 'FYFSGDA188S', // Federal Surplus or Deficit as Percent of GDP
  HEALTHCARE_EXPENDITURE: 'DHLCRG3Q086SBEA', // Personal consumption expenditures: Health care (chain-type quantity index)
  EDUCATION_EXPENDITURE: 'G160191A027NBEA', // Government total expenditures: Education
  YOUTH_UNEMPLOYMENT: 'LNS14000012', // Unemployment Rate - 16-19 yrs.
  MANUFACTURING_VALUE_ADDED: 'VAPGDPMA', // Value Added by Private Industries: Manufacturing as a Percentage of GDP
  HOUSEHOLD_CONSUMPTION: 'DPCERG3A086NBEA', // Personal Consumption Expenditures
  FEMALE_LABOR_FORCE: 'LNS11300002', // Labour Force Participation Rate - Women
  
  // Advanced Economic & Development Indicators
  MILITARY_EXPENDITURE: 'FDEFX', // Federal Defense Consumption Expenditures
  MARKET_CAPITALIZATION: 'DDDM01USA156NWDB', // Market capitalisation of listed domestic companies (% of GDP) for United States
  PUBLIC_DEBT_SERVICE: 'A091RC1Q027SBEA', // Federal government: Interest payments
  SERVICES_VALUE_ADDED: 'VAPGDPSPI', // Value Added by Private Services-Producing Industries as a Percentage of GDP
  AGRICULTURAL_VALUE_ADDED: 'VAPGDPAFH', // Value Added by Agriculture, Forestry, Fishing, and Hunting as a Percentage of GDP
  PRIVATE_INVESTMENT: 'GPDI', // Gross Private Domestic Investment
  
  // Technology & Innovation Indicators
  PATENTS_TOTAL: 'PATENTUSALLTOTAL', // Total Patents Originating in the United States
  PATENTS_ALL: 'PATENTALLALLTOTAL', // Total Patents Granted (All Origins)
  RD_REAL: 'Y694RX1Q020SBEA', // Real Gross Domestic Product: Research and Development
  RD_PRIVATE: 'Y006RC1Q027SBEA', // Private R&D Investment
  RD_GOVERNMENT: 'Y057RC1Q027SBEA', // Government R&D Investment
  ADVANCED_TECH_EXPORTS: 'EXP0007', // U.S. Exports of Advance Technology Products
  ICT_SERVICES_EXPORTS: 'ITXTCIM133S', // Telecommunications, Computer, and Information Services Exports
  STEM_EMPLOYMENT: 'CES6054000001', // Employment in Professional, Scientific, and Technical Services
  COMPUTER_EMPLOYMENT: 'CES5051200001', // Employment in Computer Systems Design and Related Services
  INTERNET_SUBSCRIPTIONS: 'ITNETUSERP2USA', // Internet Users (% of population)
};

interface FREDObservation {
  date: string;
  value: string;
}

interface FREDResponse {
  observations: FREDObservation[];
}

export interface USADataPoint {
  year: number;
  value: number;
}

// Fetch data from FRED API with retry logic (via Next.js API route to avoid CORS)
async function fetchFREDSeries(
  seriesId: string,
  startDate: string = '1960-01-01',
  endDate: string = '2026-12-31',
  retries: number = 3
): Promise<USADataPoint[]> {
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const cacheKey = `fred_${seriesId}`;
      const cached = clientCache.get<USADataPoint[]>(cacheKey);
      
      if (cached) {
        debugLog(`Using cached FRED data for ${seriesId}`);
        return cached;
      }

      // Use Next.js API route to avoid CORS issues
      const url = `/api/fred?series_id=${seriesId}&observation_start=${startDate}&observation_end=${endDate}`;
      
      debugLog(`FRED: Fetching ${seriesId} via API route...`);
      
      const response = await axios.get<FREDResponse>(url, { 
        timeout: 10000
      });
      
      debugLog(`FRED: Received response for ${seriesId}, status: ${response.status}`);
      
      if (!response.data || !response.data.observations) {
        debugWarn(`No FRED data found for series ${seriesId}`);
        return [];
      }

      // Group by year and calculate annual average
      const yearlyData: { [year: number]: number[] } = {};
      
      response.data.observations.forEach((obs) => {
        const value = parseFloat(obs.value);
        if (!isNaN(value) && obs.value !== '.') {
          const year = parseInt(obs.date.split('-')[0]);
          if (!yearlyData[year]) {
            yearlyData[year] = [];
          }
          yearlyData[year].push(value);
        }
      });

      // Calculate annual averages
      const result: USADataPoint[] = Object.entries(yearlyData)
        .map(([year, values]) => ({
          year: parseInt(year),
          value: values.reduce((sum, val) => sum + val, 0) / values.length
        }))
        .sort((a, b) => a.year - b.year);

      // Cache for 24 hours
      clientCache.set(cacheKey, result, 1000 * 60 * 60 * 24);
      
      debugLog(`FRED: Found ${result.length} years of data for ${seriesId}`);
      return result;
      
    } catch (error: any) {
      const status: number | undefined = error.response?.status;
      // A 4xx (other than rate limiting) means a bad or discontinued series;
      // retrying only repeats the failure.
      const isClientError = status !== undefined && status >= 400 && status < 500 && status !== 429;
      if (isClientError || attempt === retries - 1) {
        console.warn(`FRED: ${seriesId} unavailable (${status ?? error.message})`);
        return [];
      }

      const waitTime = 1000 * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  
  return [];
}

// Fetch all US economic data from FRED
export async function fetchUSADataFromFRED(): Promise<{
  interestRates: USADataPoint[];
  employmentRates: USADataPoint[];
  unemploymentRates: USADataPoint[];
  governmentDebt: USADataPoint[];
  inflationRates: USADataPoint[];
  gdpGrowth: USADataPoint[];
  cpiData: USADataPoint[];
  populationGrowth: USADataPoint[];
  fdi: USADataPoint[];
  tradeBalance: USADataPoint[];
  governmentSpending: USADataPoint[];
  laborProductivity: USADataPoint[];
  rdSpending: USADataPoint[];
  energyConsumption: USADataPoint[];
  gdpPerCapitaPPP: USADataPoint[];
  currentAccount: USADataPoint[];
  grossCapitalFormation: USADataPoint[];
  reservesMonthsImports: USADataPoint[];
  exchangeRate: USADataPoint[];
  tertiaryEnrollment: USADataPoint[];
  taxRevenue: USADataPoint[];
  domesticCredit: USADataPoint[];
  exports: USADataPoint[];
  imports: USADataPoint[];
  hightechExports: USADataPoint[];
  co2Emissions: USADataPoint[];
  laborForceParticipation: USADataPoint[];
  budgetBalance: USADataPoint[];
  healthcareExpenditure: USADataPoint[];
  educationExpenditure: USADataPoint[];
  youthUnemployment: USADataPoint[];
  manufacturingValueAdded: USADataPoint[];
  householdConsumption: USADataPoint[];
  femaleLaborForce: USADataPoint[];
  militaryExpenditure: USADataPoint[];
  marketCapitalization: USADataPoint[];
  publicDebtService: USADataPoint[];
  servicesValueAdded: USADataPoint[];
  agriculturalValueAdded: USADataPoint[];
  privateInvestment: USADataPoint[];
}> {
  try {
    debugLog('========================================');
    debugLog('FRED API: Fetching comprehensive US data via API route');
    debugLog('========================================');
    const startTime = Date.now();
    
    // These values fill gaps in World Bank series for the USA, so only series
    // in the World Bank's unit are used. The rest (dollar totals and indices
    // standing in for % of GDP, for example) would plot as impossible values
    // in the latest years, so they are skipped.
    const notComparable = (): Promise<USADataPoint[]> => Promise.resolve([]);

    const results = await Promise.allSettled([
      fetchFREDSeries(FRED_SERIES.INTEREST_RATE),
      fetchFREDSeries(FRED_SERIES.EMPLOYMENT_RATE),
      fetchFREDSeries(FRED_SERIES.UNEMPLOYMENT_RATE),
      fetchFREDSeries(FRED_SERIES.GOVERNMENT_DEBT),
      fetchFREDSeries(FRED_SERIES.INFLATION_RATE),
      fetchFREDSeries(FRED_SERIES.GDP_GROWTH),
      fetchFREDSeries(FRED_SERIES.CPI),
      fetchFREDSeries(FRED_SERIES.POPULATION_GROWTH),
      notComparable(), // FDI: US$ millions vs % of GDP
      notComparable(), // Trade balance: US$ millions vs trade % of GDP
      notComparable(), // Government spending: US$ billions vs % of GDP
      notComparable(), // Labour productivity: index vs constant PPP $
      notComparable(), // R&D: US$ millions vs % of GDP
      fetchFREDSeries(FRED_SERIES.GDP_PER_CAPITA),
      notComparable(), // Current account: US$ billions vs % of GDP
      notComparable(), // Gross capital formation: US$ billions vs % of GDP
      notComparable(), // Reserves: US$ millions vs months of imports
      notComparable(), // Exchange rate: dollar index vs LCU per US$
      notComparable(), // Tertiary: attainment share vs gross enrolment
      notComparable(), // Tax revenue: US$ billions vs % of GDP
      notComparable(), // Domestic credit: US$ billions vs % of GDP
      notComparable(), // Exports: US$ billions vs % of GDP
      notComparable(), // Imports: US$ billions vs % of GDP
      notComparable(), // High-tech exports: production index vs % of manufactured exports
      notComparable(), // CO2: million tonnes total vs tonnes per capita
      fetchFREDSeries(FRED_SERIES.LABOR_FORCE_PARTICIPATION),
      fetchFREDSeries(FRED_SERIES.BUDGET_BALANCE),
      notComparable(), // Health spending: quantity index vs % of GDP
      notComparable(), // Education spending: US$ billions vs % of GDP
      fetchFREDSeries(FRED_SERIES.YOUTH_UNEMPLOYMENT),
      fetchFREDSeries(FRED_SERIES.MANUFACTURING_VALUE_ADDED),
      notComparable(), // Household consumption: price index vs % of GDP
      fetchFREDSeries(FRED_SERIES.FEMALE_LABOR_FORCE),
      fetchFREDSeries(FRED_SERIES.MILITARY_EXPENDITURE),
      fetchFREDSeries(FRED_SERIES.MARKET_CAPITALIZATION),
      notComparable(), // Interest payments: US$ billions vs % of revenue
      fetchFREDSeries(FRED_SERIES.SERVICES_VALUE_ADDED),
      fetchFREDSeries(FRED_SERIES.AGRICULTURAL_VALUE_ADDED),
      notComparable(), // Private investment: US$ billions vs % of GDP
    ]);

    const [
      interestRates,
      employmentRates,
      unemploymentRates,
      governmentDebt,
      inflationRates,
      gdpGrowth,
      cpiData,
      populationGrowth,
      fdi,
      tradeBalance,
      governmentSpending,
      laborProductivity,
      rdSpending,
      gdpPerCapitaPPP,
      currentAccount,
      grossCapitalFormation,
      reservesMonthsImports,
      exchangeRate,
      tertiaryEnrollment,
      taxRevenue,
      domesticCredit,
      exports,
      imports,
      hightechExports,
      co2Emissions,
      laborForceParticipation,
      budgetBalance,
      healthcareExpenditure,
      educationExpenditure,
      youthUnemployment,
      manufacturingValueAdded,
      householdConsumption,
      femaleLaborForce,
      militaryExpenditure,
      marketCapitalization,
      publicDebtService,
      servicesValueAdded,
      agriculturalValueAdded,
      privateInvestment
    ] = results.map(result => result.status === 'fulfilled' ? result.value : []);
    const energyConsumption: USADataPoint[] = [];

    const elapsedTime = Date.now() - startTime;
    const failedCount = results.filter(r => r.status === 'rejected').length;
    
    debugLog(`FRED: Fetched US data in ${elapsedTime}ms (${failedCount} failures)`);

    return {
      interestRates,
      employmentRates,
      unemploymentRates,
      governmentDebt,
      inflationRates,
      gdpGrowth,
      cpiData,
      populationGrowth,
      fdi,
      tradeBalance,
      governmentSpending,
      laborProductivity,
      rdSpending,
      energyConsumption,
      gdpPerCapitaPPP,
      currentAccount,
      grossCapitalFormation,
      reservesMonthsImports,
      exchangeRate,
      tertiaryEnrollment,
      taxRevenue,
      domesticCredit,
      exports,
      imports,
      hightechExports,
      co2Emissions,
      laborForceParticipation,
      budgetBalance,
      healthcareExpenditure,
      educationExpenditure,
      youthUnemployment,
      manufacturingValueAdded,
      householdConsumption,
      femaleLaborForce,
      militaryExpenditure,
      marketCapitalization,
      publicDebtService,
      servicesValueAdded,
      agriculturalValueAdded,
      privateInvestment
    };
  } catch (error) {
    console.error('Critical error fetching US data from FRED:', error);
    return {
      interestRates: [],
      employmentRates: [],
      unemploymentRates: [],
      governmentDebt: [],
      inflationRates: [],
      gdpGrowth: [],
      cpiData: [],
      populationGrowth: [],
      fdi: [],
      tradeBalance: [],
      governmentSpending: [],
      laborProductivity: [],
      rdSpending: [],
      energyConsumption: [],
      gdpPerCapitaPPP: [],
      currentAccount: [],
      grossCapitalFormation: [],
      reservesMonthsImports: [],
      exchangeRate: [],
      tertiaryEnrollment: [],
      taxRevenue: [],
      domesticCredit: [],
      exports: [],
      imports: [],
      hightechExports: [],
      co2Emissions: [],
      laborForceParticipation: [],
      budgetBalance: [],
      healthcareExpenditure: [],
      educationExpenditure: [],
      youthUnemployment: [],
      manufacturingValueAdded: [],
      householdConsumption: [],
      femaleLaborForce: [],
      militaryExpenditure: [],
      marketCapitalization: [],
      publicDebtService: [],
      servicesValueAdded: [],
      agriculturalValueAdded: [],
      privateInvestment: []
    };
  }
}

// Export function to clear FRED cache
export function clearFREDCache(): void {
  Object.values(FRED_SERIES).forEach(seriesId => {
    clientCache.delete(`fred_${seriesId}`);
  });
  debugLog('Cleared all FRED cached data');
}

// US Technology Data from FRED
export interface USATechData {
  patentsGranted: USADataPoint[];
  patentsTotal: USADataPoint[];
  rdSpending: USADataPoint[];
  rdPrivate: USADataPoint[];
  rdGovernment: USADataPoint[];
  advancedTechExports: USADataPoint[];
  ictServicesExports: USADataPoint[];
  stemEmployment: USADataPoint[];
  computerEmployment: USADataPoint[];
  internetUsers: USADataPoint[];
}

// Fetch US Technology data from FRED
export async function fetchUSATechDataFromFRED(): Promise<USATechData> {
  try {
    debugLog('========================================');
    debugLog('FRED API: Fetching US Technology Data');
    debugLog('========================================');
    const startTime = Date.now();
    
    const results = await Promise.allSettled([
      fetchFREDSeries(FRED_SERIES.PATENTS_TOTAL),
      fetchFREDSeries(FRED_SERIES.PATENTS_ALL),
      fetchFREDSeries(FRED_SERIES.RD_SPENDING),
      fetchFREDSeries(FRED_SERIES.RD_PRIVATE),
      fetchFREDSeries(FRED_SERIES.RD_GOVERNMENT),
      fetchFREDSeries(FRED_SERIES.ADVANCED_TECH_EXPORTS),
      fetchFREDSeries(FRED_SERIES.ICT_SERVICES_EXPORTS),
      fetchFREDSeries(FRED_SERIES.STEM_EMPLOYMENT),
      fetchFREDSeries(FRED_SERIES.COMPUTER_EMPLOYMENT),
      fetchFREDSeries(FRED_SERIES.INTERNET_SUBSCRIPTIONS)
    ]);

    const [
      patentsGranted,
      patentsTotal,
      rdSpending,
      rdPrivate,
      rdGovernment,
      advancedTechExports,
      ictServicesExports,
      stemEmployment,
      computerEmployment,
      internetUsers
    ] = results.map(result => result.status === 'fulfilled' ? result.value : []);

    const elapsedTime = Date.now() - startTime;
    const failedCount = results.filter(r => r.status === 'rejected').length;
    const successCount = results.filter(r => r.status === 'fulfilled').length;
    
    debugLog(`FRED Tech: Fetched in ${elapsedTime}ms (${successCount} success, ${failedCount} failures)`);
    
    // Log data availability
    debugLog('Data availability:');
    debugLog(`   - Patents (US): ${patentsGranted.length} years`);
    debugLog(`   - Patents (All): ${patentsTotal.length} years`);
    debugLog(`   - R&D Spending: ${rdSpending.length} years`);
    debugLog(`   - R&D Private: ${rdPrivate.length} years`);
    debugLog(`   - R&D Government: ${rdGovernment.length} years`);
    debugLog(`   - Advanced Tech Exports: ${advancedTechExports.length} years`);
    debugLog(`   - ICT Services Exports: ${ictServicesExports.length} years`);
    debugLog(`   - STEM Employment: ${stemEmployment.length} years`);
    debugLog(`   - Computer Employment: ${computerEmployment.length} years`);
    debugLog(`   - Internet Users: ${internetUsers.length} years`);

    return {
      patentsGranted,
      patentsTotal,
      rdSpending,
      rdPrivate,
      rdGovernment,
      advancedTechExports,
      ictServicesExports,
      stemEmployment,
      computerEmployment,
      internetUsers
    };
  } catch (error) {
    console.error('Critical error fetching US tech data from FRED:', error);
    return {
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
  }
}

