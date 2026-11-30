import type { GlobalData } from '../services/worldbank';

// Every chart on the dashboard pages, grouped by topic. Each group is one
// /indicators/[topic] page; the homepage shows HOMEPAGE_METRICS.

export type MetricKey =
  | 'interest' | 'inflation' | 'gdp' | 'gdpPerCapita' | 'cpi' | 'realPolicy' | 'termSpread'
  | 'employment' | 'unemployment' | 'productivity' | 'laborForce' | 'youthUnemployment' | 'femaleLaborForce'
  | 'debt' | 'spending' | 'taxRevenue' | 'budget' | 'healthcare' | 'eduExpenditure' | 'military'
  | 'debtService' | 'socialSpending' | 'externalDebt'
  | 'fdi' | 'trade' | 'exports' | 'imports' | 'currentAccount' | 'hightech' | 'manufacturing'
  | 'ictExports' | 'tradeOpen' | 'tariffs' | 'tourism'
  | 'credit' | 'reserves' | 'exchangeRate' | 'capitalFormation' | 'household' | 'marketCap'
  | 'privateInvest' | 'reer'
  | 'population' | 'migration' | 'gini' | 'poverty' | 'lifeExpectancy' | 'education' | 'urbanization'
  | 'internet' | 'mobile' | 'incomeTop10' | 'incomeBottom40' | 'palma'
  | 'rd' | 'energy' | 'co2' | 'renewable' | 'sciPublications' | 'patents' | 'totalRents' | 'oilRents'
  | 'mineralRents' | 'pm25'
  | 'govCorruption' | 'govEffectiveness' | 'govStability' | 'govRegulation' | 'govRuleOfLaw' | 'govVoice'
  | 'popAge014' | 'popAge1564' | 'popAge65Plus' | 'fertility' | 'dependencyRatio'
  | 'physicians' | 'hospitalBeds' | 'immunDPT' | 'immunMeasles' | 'under5Mortality' | 'maternalMortality'
  | 'houseRealPrice' | 'houseNominalPrice'
  | 'services' | 'agriculture' | 'newBusiness';

export interface DashboardMetric {
  key: MetricKey;
  label: string;
  dataKey: keyof GlobalData;
}

export interface MetricGroup {
  slug: string;
  label: string;
  title: string;
  description: string;
  metrics: DashboardMetric[];
}

const m = (key: MetricKey, label: string, dataKey: keyof GlobalData): DashboardMetric => ({ key, label, dataKey });

export const METRIC_GROUPS: MetricGroup[] = [
  {
    slug: 'rates-inflation-growth',
    label: 'Rates, inflation and growth',
    title: 'Interest rates, inflation and growth',
    description:
      'Policy and market interest rates, consumer price inflation and real GDP growth: the core of the macroeconomic picture, with the real policy rate and the yield-curve term spread derived from them.',
    metrics: [
      m('interest', 'Central bank policy rates', 'interestRates'),
      m('inflation', 'Inflation', 'inflationRates'),
      m('gdp', 'GDP growth', 'gdpGrowth'),
      m('gdpPerCapita', 'GDP per capita (PPP)', 'gdpPerCapitaPPP'),
      m('cpi', 'Consumer price index', 'cpiData'),
      m('realPolicy', 'Real policy rate', 'realPolicyRate'),
      m('termSpread', 'Term spread (10-year minus policy rate)', 'termSpread'),
    ],
  },
  {
    slug: 'labour-market',
    label: 'Labour market',
    title: 'Labour market',
    description:
      'Employment, unemployment and participation, including youth unemployment and female participation, plus output per worker as a measure of productivity.',
    metrics: [
      m('employment', 'Employment rate', 'employmentRates'),
      m('unemployment', 'Unemployment rate', 'unemploymentRates'),
      m('productivity', 'Labour productivity', 'laborProductivity'),
      m('laborForce', 'Labour force participation', 'laborForceParticipation'),
      m('youthUnemployment', 'Youth unemployment', 'youthUnemployment'),
      m('femaleLaborForce', 'Female labour force participation', 'femaleLaborForce'),
    ],
  },
  {
    slug: 'public-finances',
    label: 'Public finances',
    title: 'Public finances',
    description:
      'Government debt, spending, tax revenue and the budget balance, with the cost of servicing debt and spending on health, education, defence and social protection.',
    metrics: [
      m('debt', 'Government debt', 'governmentDebt'),
      m('spending', 'Government consumption', 'governmentSpending'),
      m('taxRevenue', 'Tax revenue', 'taxRevenue'),
      m('budget', 'Budget balance', 'budgetBalance'),
      m('healthcare', 'Health expenditure', 'healthcareExpenditure'),
      m('eduExpenditure', 'Education expenditure', 'educationExpenditure'),
      m('military', 'Military expenditure', 'militaryExpenditure'),
      m('debtService', 'Interest payments', 'publicDebtService'),
      m('socialSpending', 'Social protection coverage', 'socialSpending'),
      m('externalDebt', 'External debt', 'externalDebt'),
    ],
  },
  {
    slug: 'trade-and-investment',
    label: 'Trade and investment',
    title: 'Trade and investment',
    description:
      'Exports, imports, the trade and current account balances, tariffs and foreign direct investment, along with the composition of what countries sell abroad.',
    metrics: [
      m('trade', 'Trade balance', 'tradeBalance'),
      m('exports', 'Exports', 'exports'),
      m('imports', 'Imports', 'imports'),
      m('currentAccount', 'Current account balance', 'currentAccount'),
      m('fdi', 'Foreign direct investment', 'fdi'),
      m('tradeOpen', 'Trade openness', 'tradeOpenness'),
      m('tariffs', 'Tariff rate', 'tariffRate'),
      m('hightech', 'High-tech exports', 'hightechExports'),
      m('manufacturing', 'Manufacturing value added', 'manufacturingValueAdded'),
      m('ictExports', 'ICT goods exports', 'ictExports'),
      m('tourism', 'Tourism receipts', 'tourismReceipts'),
    ],
  },
  {
    slug: 'money-and-finance',
    label: 'Money and finance',
    title: 'Money, credit and exchange rates',
    description:
      'Exchange rates, foreign reserves, private credit, stock market depth and investment: how much finance an economy has and what its currency is worth.',
    metrics: [
      m('exchangeRate', 'Exchange rate', 'exchangeRate'),
      m('reer', 'Real effective exchange rate', 'reer'),
      m('reserves', 'Foreign reserves', 'reservesMonthsImports'),
      m('credit', 'Domestic credit to the private sector', 'domesticCredit'),
      m('marketCap', 'Market capitalisation', 'marketCapitalization'),
      m('capitalFormation', 'Gross capital formation', 'grossCapitalFormation'),
      m('household', 'Household consumption', 'householdConsumption'),
      m('privateInvest', 'Private investment', 'privateInvestment'),
    ],
  },
  {
    slug: 'society-and-development',
    label: 'Society and development',
    title: 'Society, inequality and development',
    description:
      'Population growth, migration, poverty, inequality, life expectancy, education and digital access: the social side of economic development.',
    metrics: [
      m('population', 'Population growth', 'populationGrowth'),
      m('migration', 'Net migration', 'netMigration'),
      m('gini', 'Gini index', 'giniCoefficient'),
      m('poverty', 'Poverty rate', 'povertyRate'),
      m('incomeTop10', 'Income share of the top 10%', 'incomeShareTop10'),
      m('incomeBottom40', 'Income share of the bottom 40%', 'incomeShareBottom40'),
      m('palma', 'Palma ratio', 'palmaRatio'),
      m('lifeExpectancy', 'Life expectancy', 'lifeExpectancy'),
      m('education', 'Tertiary enrolment', 'tertiaryEnrollment'),
      m('urbanization', 'Urban population', 'urbanPopulation'),
      m('internet', 'Internet users', 'internetUsers'),
      m('mobile', 'Mobile subscriptions', 'mobileSubscriptions'),
    ],
  },
  {
    slug: 'innovation-and-environment',
    label: 'Innovation and environment',
    title: 'Innovation, energy and the environment',
    description:
      'Research spending, patents and scientific output alongside energy use, renewables, emissions, air quality and the natural-resource rents economies depend on.',
    metrics: [
      m('rd', 'R&D spending', 'rdSpending'),
      m('patents', 'Patent applications', 'patentApplications'),
      m('sciPublications', 'Scientific publications', 'scientificPublications'),
      m('energy', 'Energy use per person', 'energyConsumption'),
      m('renewable', 'Renewable energy share', 'renewableEnergy'),
      m('co2', 'CO2 emissions per person', 'co2Emissions'),
      m('pm25', 'PM2.5 air pollution', 'pm25'),
      m('totalRents', 'Natural resource rents', 'totalResourceRents'),
      m('oilRents', 'Oil rents', 'oilRents'),
      m('mineralRents', 'Mineral rents', 'mineralRents'),
    ],
  },
  {
    slug: 'governance',
    label: 'Governance',
    title: 'Governance and institutions',
    description:
      'The six Worldwide Governance Indicators: corruption control, government effectiveness, political stability, regulatory quality, rule of law, and voice and accountability.',
    metrics: [
      m('govCorruption', 'Control of corruption', 'governanceCorruption'),
      m('govEffectiveness', 'Government effectiveness', 'governanceEffectiveness'),
      m('govStability', 'Political stability', 'governanceStability'),
      m('govRegulation', 'Regulatory quality', 'governanceRegulation'),
      m('govRuleOfLaw', 'Rule of law', 'governanceRuleOfLaw'),
      m('govVoice', 'Voice and accountability', 'governanceVoice'),
    ],
  },
  {
    slug: 'demographics',
    label: 'Demographics',
    title: 'Demographics and ageing',
    description:
      'Age structure, fertility and the old-age dependency ratio: the slow-moving forces behind labour supply, pensions and public spending.',
    metrics: [
      m('popAge014', 'Population aged 0-14', 'popAge014'),
      m('popAge1564', 'Population aged 15-64', 'popAge1564'),
      m('popAge65Plus', 'Population aged 65+', 'popAge65Plus'),
      m('fertility', 'Fertility rate', 'fertilityRate'),
      m('dependencyRatio', 'Old-age dependency ratio', 'dependencyRatio'),
    ],
  },
  {
    slug: 'health-systems',
    label: 'Health systems',
    title: 'Health systems and outcomes',
    description:
      'Doctors and hospital beds per person, childhood immunisation, and child and maternal mortality across the tracked economies.',
    metrics: [
      m('physicians', 'Physicians per 1,000 people', 'physiciansPer1000'),
      m('hospitalBeds', 'Hospital beds per 1,000 people', 'hospitalBeds'),
      m('immunDPT', 'DPT immunisation', 'immunizationDPT'),
      m('immunMeasles', 'Measles immunisation', 'immunizationMeasles'),
      m('under5Mortality', 'Under-5 mortality', 'under5Mortality'),
      m('maternalMortality', 'Maternal mortality', 'maternalMortality'),
    ],
  },
  {
    slug: 'housing',
    label: 'Housing',
    title: 'House prices',
    description:
      'Residential property prices in real and nominal terms from the BIS, indexed to 2010, showing how far housing has outpaced or lagged general inflation.',
    metrics: [
      m('houseRealPrice', 'Real house price index', 'houseRealPriceIndex'),
      m('houseNominalPrice', 'Nominal house price index', 'houseNominalPriceIndex'),
    ],
  },
  {
    slug: 'economic-structure',
    label: 'Economic structure',
    title: 'Economic structure',
    description:
      'How output splits between services and agriculture, and how many new businesses are registered: the shape of each economy rather than its size.',
    metrics: [
      m('services', 'Services value added', 'servicesValueAdded'),
      m('agriculture', 'Agriculture value added', 'agriculturalValueAdded'),
      m('newBusiness', 'New business density', 'newBusinessDensity'),
    ],
  },
];

export const ALL_DASHBOARD_METRICS: DashboardMetric[] = METRIC_GROUPS.flatMap(g => g.metrics);

/** The headline charts on the homepage. */
export const HOMEPAGE_METRICS: MetricKey[] = [
  'interest',
  'inflation',
  'gdp',
  'unemployment',
  'debt',
  'gdpPerCapita',
  'currentAccount',
  'houseRealPrice',
];

export function getMetricGroup(slug: string): MetricGroup | undefined {
  return METRIC_GROUPS.find(g => g.slug === slug);
}

export function groupForMetric(key: MetricKey): MetricGroup | undefined {
  return METRIC_GROUPS.find(g => g.metrics.some(metric => metric.key === key));
}

export function dataKeysFor(keys: MetricKey[]): (keyof GlobalData)[] {
  const wanted = new Set(keys);
  return ALL_DASHBOARD_METRICS.filter(metric => wanted.has(metric.key)).map(metric => metric.dataKey);
}
