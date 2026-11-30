'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, BarChart, Bar, ComposedChart, Brush } from 'recharts';
import { fetchGlobalData } from '../services/worldbank';
import type { CountryData, GlobalData } from '../services/worldbank';
import type { AnomalyReading } from '../services/anomalyDetection';
import { METRIC_GROUPS, type MetricKey } from '../data/dashboardMetrics';
import { describeSnapshot, type SnapshotMeta } from '../lib/snapshotMeta';
import { niceTicks } from '../lib/chartTicks';
import { COUNTRY_FLAGS as countryFlags } from './CountryFlag';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from './ThemeToggle';
import {
  COUNTRY_COLORS as countryColors,
  COUNTRY_KEYS,
  COUNTRY_REGIONS,
  REGION_ORDER,
  DEFAULT_DASHBOARD_SELECTION,
  COUNTRY_DISPLAY_NAMES,
} from '../utils/countryMappings';
import AdSense from './AdSense';
import ChartDownloadButton from './ChartDownloadButton';
import BulkChartDownload from './BulkChartDownload';
import ChartA11yCaption from './ChartA11yCaption';
import AnomalyBanner from './AnomalyBanner';
import MethodologyPopover, { type MethodologyPopoverProps } from './MethodologyPopover';
import SocialShareMenu from './SocialShareMenu';
import { slugify } from '../lib/share';

// Custom Tooltip Component to prevent duplicates
const CustomTooltip = ({ active, payload, label, isDarkMode }: any) => {
  if (active && payload && payload.length) {
    // Remove duplicates by creating a Map with country name as key
    const uniqueData = new Map();
    payload.forEach((entry: any) => {
      if (entry.value !== null && entry.value !== undefined) {
        uniqueData.set(entry.dataKey, {
          name: entry.dataKey,
          value: entry.value,
          color: entry.color
        });
      }
    });

    return (
      <div 
        className="custom-tooltip"
        style={{
          backgroundColor: isDarkMode ? '#333' : '#fff',
          border: isDarkMode ? '1px solid #555' : '1px solid #ccc',
          borderRadius: '4px',
          padding: '10px',
          fontSize: '12px',
          color: isDarkMode ? '#fff' : '#000'
        }}
      >
        <p style={{ fontWeight: 'bold', marginBottom: '5px' }}>{label}</p>
        {Array.from(uniqueData.values()).map((entry: any) => (
          <p 
            key={entry.name}
            style={{ 
              margin: '2px 0',
              color: entry.color
            }}
          >
            {entry.name}: {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
          </p>
        ))}
      </div>
    );
  }

  return null;
};

const InterestRateSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <h3 className="text-base sm:text-lg font-semibold mb-2">Understanding Interest Rates</h3>
    <div className="space-y-2 sm:space-y-3">
      <p className="text-xs sm:text-sm">
        This chart shows each central bank&apos;s policy rate, the rate it sets to steer borrowing costs across the economy, averaged over each calendar year. Rates come from the Bank for International Settlements, with FRED and the OECD covering central banks the BIS does not; euro-area members show the ECB rate from the year they joined the euro.
      </p>
      <div className="bg-white/10 p-2 sm:p-3 rounded">
        <h4 className="font-medium mb-1 text-sm sm:text-base">Key Insights:</h4>
        <ul className="list-disc list-inside text-xs sm:text-sm space-y-1">
          <li>These are nominal rates; the real policy rate chart subtracts inflation</li>
          <li>Higher rates typically indicate tighter monetary policy</li>
          <li>Rates at or below zero signal very loose monetary conditions</li>
          <li>Rates influence currency values and international capital flows</li>
        </ul>
      </div>
      <p className="text-xs sm:text-sm italic">
        Historical trends show how central banks use interest rates to manage inflation and economic growth.
      </p>
    </div>
  </div>
);

const EmploymentSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <h3 className="text-base sm:text-lg font-semibold mb-2">Employment Rate Analysis</h3>
    <div className="space-y-2 sm:space-y-3">
      <p className="text-xs sm:text-sm">
        Employment rates provide crucial insights into labor market health and economic vitality. Our comprehensive data covers employment trends from 1990 onwards, measuring the percentage of working-age population (ages 15-64) engaged in productive work.
      </p>
      <div className="bg-white/10 p-2 sm:p-3 rounded">
        <h4 className="font-medium mb-1 text-sm sm:text-base">Employment Indicators:</h4>
        <ul className="list-disc list-inside text-xs sm:text-sm space-y-1">
          <li>Labour force participation trends</li>
          <li>Sectoral employment distribution</li>
          <li>Regional employment variations</li>
          <li>Gender-based employment metrics</li>
        </ul>
      </div>
      <p className="text-xs sm:text-sm italic">
        Higher employment rates often correlate with economic growth and improved living standards.
      </p>
    </div>
  </div>
);

const UnemploymentSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      The unemployment rate shows the percentage of the labour force that is actively seeking employment but unable to find work. This metric is a key indicator of labour market health and economic conditions, with lower rates generally indicating a stronger economy. Data shown from 1990 onwards.
    </p>
  </div>
);

const DebtSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      General government gross debt (central, state and local government plus social security funds) as a percentage of each country's GDP. A value of 100% means the government's debt equals one year's GDP. This ratio is a key measure of fiscal sustainability, but who holds the debt, in what currency and at what interest rate matter as much as the level. Series come from the IMF World Economic Outlook; the World Bank&apos;s central-government figures are used only for countries the IMF does not cover.
    </p>
  </div>
);

const InflationSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      The inflation rate measures the annual percentage change in consumer prices. It indicates how quickly the general level of prices for goods and services is rising, and consequently, how quickly purchasing power is falling. Data available from 1960 onwards provides insights into long-term price stability trends.
    </p>
  </div>
);

const GDPGrowthSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      GDP (Gross Domestic Product) growth shows the annual percentage increase in a country's economic output. A positive rate indicates economic expansion, while a negative rate suggests contraction. This metric is crucial for understanding economic health and living standards. Data available from 1960 onwards provides insights into long-term economic development patterns.
    </p>
  </div>
);

const CPISummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      The Consumer Price Index (CPI) measures changes in the price level of a weighted average market basket of consumer goods and services. 
      The index is normalized to 100 in the base year (2010), making it easy to track price level changes over time. 
      A rising CPI indicates increasing consumer prices and potentially decreased purchasing power.
    </p>
  </div>
);

const PopulationGrowthSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
          <p className="text-xs sm:text-sm">
        Population growth rate shows the annual percentage change in a country&apos;s total population. This metric reflects demographic trends, 
        labour force availability, and long-term economic potential. Higher growth rates can indicate expanding markets and labour pools, 
        while lower rates may suggest ageing populations and potential labour shortages.
      </p>
  </div>
);

const FDISummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      Foreign Direct Investment (FDI) represents international capital flows into a country, measured as a percentage of GDP. 
      FDI indicates investor confidence, economic openness, and potential for technology transfer and job creation. 
      Higher FDI levels often correlate with economic growth and international integration.
    </p>
  </div>
);

const TradeBalanceSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      Trade balance shows the difference between a country&apos;s exports and imports as a percentage of GDP. 
      Positive values indicate trade surpluses (exports &gt; imports), while negative values show trade deficits. 
      This metric reflects economic competitiveness, currency strength, and global market position.
    </p>
  </div>
);

const GovernmentSpendingSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      Government spending represents total public expenditure as a percentage of GDP. This includes infrastructure, 
      social services, defence, and other public investments. Higher spending can stimulate economic activity 
      but may also indicate fiscal expansion and potential debt concerns.
    </p>
  </div>
);

const LaborProductivitySummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      Labour productivity measures economic output per hour worked, indicating efficiency and technological advancement. 
      Higher productivity suggests better resource utilisation, innovation, and competitive advantages. 
      This metric is crucial for understanding long-term economic growth potential.
    </p>
  </div>
);

const GiniCoefficientSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      The Gini coefficient measures income inequality on a scale from 0 (perfect equality) to 1 (perfect inequality). 
      Lower values indicate more equal income distribution, while higher values suggest greater inequality. 
      This metric helps assess social stability and economic inclusiveness.
    </p>
    <div className={`mt-2 p-2 rounded ${isDarkMode ? 'bg-green-900/30 text-green-200' : 'bg-green-100 text-green-800'}`}>
      <p className="text-xs">
        <strong>Data Sources:</strong> Income inequality data combines World Bank statistics, OECD reports, 
        and academic research to provide comprehensive coverage across all countries.
      </p>
    </div>
  </div>
);

const RDSpendingSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      Research and Development spending as a percentage of GDP indicates a country&apos;s commitment to innovation and 
      technological advancement. Higher R&D investment often correlates with future economic competitiveness, 
      productivity gains, and long-term growth potential.
    </p>
  </div>
);

const EnergyConsumptionSummary = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <div className={`p-3 sm:p-4 rounded-md mb-4 ${isDarkMode ? 'bg-gray-700 text-white' : 'bg-blue-50 text-gray-800'}`}>
    <p className="text-xs sm:text-sm">
      Energy consumption per capita reflects economic activity levels, industrialisation, and living standards. 
      Higher consumption often indicates more developed economies, though efficiency improvements can reduce 
      this correlation. This metric helps assess economic development and sustainability challenges.
    </p>
  </div>
);

const CountryEconomicSummary = ({ 
  country, 
  data, 
  isDarkMode 
}: { 
  country: string;
  data: {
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
  };
  isDarkMode: boolean;
}) => {
  if (!country) return null;

  const FlagComponent = countryFlags[country];

  // Prepare data for the combined chart
  const combinedData = data.interestRates.map(yearData => {
    const year = yearData.year;
    return {
      year,
      'Interest Rate': yearData[country] || null,
      'Employment': data.employmentRates.find(d => d.year === year)?.[country] || null,
      'Unemployment': data.unemploymentRates.find(d => d.year === year)?.[country] || null,
      'Govt Debt': data.governmentDebt.find(d => d.year === year)?.[country] || null,
      'Inflation': data.inflationRates.find(d => d.year === year)?.[country] || null,
      'GDP Growth': data.gdpGrowth.find(d => d.year === year)?.[country] || null,
      'Population Growth': data.populationGrowth.find(d => d.year === year)?.[country] || null,
      'FDI': data.fdi.find(d => d.year === year)?.[country] || null,
      'Trade Balance': data.tradeBalance.find(d => d.year === year)?.[country] || null,
      'Govt Spending': data.governmentSpending.find(d => d.year === year)?.[country] || null,
      'Labour Productivity': data.laborProductivity.find(d => d.year === year)?.[country] || null,
      'Gini Coefficient': data.giniCoefficient.find(d => d.year === year)?.[country] || null,
      'R&D Spending': data.rdSpending.find(d => d.year === year)?.[country] || null,
      'Energy Consumption': data.energyConsumption.find(d => d.year === year)?.[country] || null,
    };
  }).filter(d => 
    d['Interest Rate'] !== null || 
    d['Employment'] !== null || 
    d['Unemployment'] !== null || 
    d['Govt Debt'] !== null || 
    d['Inflation'] !== null || 
    d['GDP Growth'] !== null ||
    d['Population Growth'] !== null ||
    d['FDI'] !== null ||
    d['Trade Balance'] !== null ||
    d['Govt Spending'] !== null ||
    d['Labour Productivity'] !== null ||
    d['Gini Coefficient'] !== null ||
    d['R&D Spending'] !== null ||
    d['Energy Consumption'] !== null
  );

  // Calculate metrics as before
  const calculateMetrics = (dataset: CountryData[], countryKey: string) => {
    const countryData = dataset
      .filter(d => d[countryKey] !== 0)
      .map(d => ({ year: d.year, value: Number(d[countryKey]) || 0 }));
    
    if (countryData.length === 0) return { recent: 0, avg: 0, trend: 'stable' };
    
    const recent = countryData[countryData.length - 1].value;
    const avg = countryData.reduce((sum, d) => sum + d.value, 0) / countryData.length;
    
    const recentYears = countryData.slice(-5);
    const trend = recentYears[recentYears.length - 1]?.value > recentYears[0]?.value 
      ? 'increasing' 
      : recentYears[recentYears.length - 1]?.value < recentYears[0]?.value 
        ? 'decreasing' 
        : 'stable';
    
    return { recent, avg, trend };
  };

  const metrics = {
    interest: calculateMetrics(data.interestRates, country),
    employment: calculateMetrics(data.employmentRates, country),
    unemployment: calculateMetrics(data.unemploymentRates, country),
    debt: calculateMetrics(data.governmentDebt, country),
    inflation: calculateMetrics(data.inflationRates, country),
    gdp: calculateMetrics(data.gdpGrowth, country),
    cpi: calculateMetrics(data.cpiData, country),
    population: calculateMetrics(data.populationGrowth, country),
    fdi: calculateMetrics(data.fdi, country),
    trade: calculateMetrics(data.tradeBalance, country),
    spending: calculateMetrics(data.governmentSpending, country),
    productivity: calculateMetrics(data.laborProductivity, country),
    gini: calculateMetrics(data.giniCoefficient, country),
    rd: calculateMetrics(data.rdSpending, country),
    energy: calculateMetrics(data.energyConsumption, country),
    gdpPerCapita: calculateMetrics(data.gdpPerCapitaPPP, country),
    currentAccount: calculateMetrics(data.currentAccount, country),
    capitalFormation: calculateMetrics(data.grossCapitalFormation, country),
    reserves: calculateMetrics(data.reservesMonthsImports, country),
    exchangeRate: calculateMetrics(data.exchangeRate, country),
    poverty: calculateMetrics(data.povertyRate, country),
    education: calculateMetrics(data.tertiaryEnrollment, country),
    taxRevenue: calculateMetrics(data.taxRevenue, country),
    credit: calculateMetrics(data.domesticCredit, country),
    exports: calculateMetrics(data.exports, country),
    imports: calculateMetrics(data.imports, country),
    lifeExpectancy: calculateMetrics(data.lifeExpectancy, country),
    urbanPop: calculateMetrics(data.urbanPopulation, country),
    hightech: calculateMetrics(data.hightechExports, country),
    co2: calculateMetrics(data.co2Emissions, country),
    migration: calculateMetrics(data.netMigration, country),
    laborForce: calculateMetrics(data.laborForceParticipation, country),
    budget: calculateMetrics(data.budgetBalance, country),
    healthcare: calculateMetrics(data.healthcareExpenditure, country),
    eduExpenditure: calculateMetrics(data.educationExpenditure, country),
    internet: calculateMetrics(data.internetUsers, country),
    youthUnemployment: calculateMetrics(data.youthUnemployment, country),
    manufacturing: calculateMetrics(data.manufacturingValueAdded, country),
    household: calculateMetrics(data.householdConsumption, country),
    renewable: calculateMetrics(data.renewableEnergy, country),
    femaleLaborForce: calculateMetrics(data.femaleLaborForce, country),
    military: calculateMetrics(data.militaryExpenditure, country),
    marketCap: calculateMetrics(data.marketCapitalization, country),
    sciPublications: calculateMetrics(data.scientificPublications, country),
    ictExports: calculateMetrics(data.ictExports, country),
    mobile: calculateMetrics(data.mobileSubscriptions, country),
    patents: calculateMetrics(data.patentApplications, country),
    socialSpending: calculateMetrics(data.socialSpending, country),
    debtService: calculateMetrics(data.publicDebtService, country),
    services: calculateMetrics(data.servicesValueAdded, country),
    agriculture: calculateMetrics(data.agriculturalValueAdded, country),
    tradeOpenness: calculateMetrics(data.tradeOpenness, country),
    tariffs: calculateMetrics(data.tariffRate, country),
    tourism: calculateMetrics(data.tourismReceipts, country),
    privateInvest: calculateMetrics(data.privateInvestment, country),
    newBusiness: calculateMetrics(data.newBusinessDensity, country),
  };

  const getTrendEmoji = (trend: string) => {
    switch (trend) {
      case 'increasing': return '↗️';
      case 'decreasing': return '↘️';
      default: return '➡️';
    }
  };

  // Define line colors for the combined chart
  const metricColors = {
    'Interest Rate': '#8884d8',
    'Employment': '#82ca9d',
    'Unemployment': '#ffc658',
    'Govt Debt': '#ff8042',
    'Inflation': '#a4de6c',
    'GDP Growth': '#83a6ed',
    'Population Growth': '#ff6b6b',
    'FDI': '#4ecdc4',
    'Trade Balance': '#45b7d1',
    'Govt Spending': '#96ceb4',
    'Labour Productivity': '#feca57',
    'Gini Coefficient': '#ff9ff3',
    'R&D Spending': '#54a0ff',
    'Energy Consumption': '#5f27cd'
  };

  const summaryTitle = `Economic Summary for ${country}`;

  return (
    <div id={slugify(summaryTitle)} className={`p-3 sm:p-4 rounded-lg mb-4 ${isDarkMode ? 'bg-gray-700' : 'bg-blue-50'}`}>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <h3 className="text-base sm:text-lg font-semibold">{summaryTitle}</h3>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {FlagComponent && (
            <div className="w-12 h-8 sm:w-16 sm:h-10 overflow-hidden rounded-md shadow-lg border-2 border-gray-200 dark:border-gray-600 hover:scale-110 transition-transform duration-200">
              <FlagComponent />
            </div>
          )}
          <SocialShareMenu title={summaryTitle} isDarkMode={isDarkMode} />
        </div>
      </div>
      <hr className={`my-3 sm:my-4 border-t ${isDarkMode ? 'border-gray-600' : 'border-gray-300'}`} />
      
      <div className="mb-4 sm:mb-6 h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={combinedData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#555' : '#ccc'} />
            <XAxis 
              dataKey="year" 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={50}
            />
            <YAxis 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              width={35}
            />
            <Tooltip content={<CustomTooltip isDarkMode={isDarkMode} />} />
            <Legend 
              wrapperStyle={{ fontSize: '10px', marginTop: '8px' }}
            />
            {Object.entries(metricColors).map(([metric, color]) => (
              <Line
                key={metric}
                type="monotone"
                dataKey={metric}
                stroke={color}
                dot={false}
                activeDot={{ r: 3 }}
                strokeWidth={1.5}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {(() => {
        const has = (m: { recent: number; avg: number }) => m.recent !== 0 || m.avg !== 0;
        const fmt = (n: number) => n.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

        const coreItems = [
          has(metrics.gdp) && <p key="gdp"><strong>GDP Growth:</strong> {metrics.gdp.recent.toFixed(1)}% {getTrendEmoji(metrics.gdp.trend)} (Avg: {metrics.gdp.avg.toFixed(1)}%)</p>,
          has(metrics.gdpPerCapita) && <p key="gdppc"><strong>GDP per Capita (PPP):</strong> ${fmt(metrics.gdpPerCapita.recent)} {getTrendEmoji(metrics.gdpPerCapita.trend)} (Avg: ${fmt(metrics.gdpPerCapita.avg)})</p>,
          has(metrics.interest) && <p key="int"><strong>Interest Rates:</strong> {metrics.interest.recent.toFixed(1)}% {getTrendEmoji(metrics.interest.trend)} (Avg: {metrics.interest.avg.toFixed(1)}%)</p>,
          has(metrics.inflation) && <p key="inf"><strong>Inflation Rate:</strong> {metrics.inflation.recent.toFixed(1)}% {getTrendEmoji(metrics.inflation.trend)} (Avg: {metrics.inflation.avg.toFixed(1)}%)</p>,
          has(metrics.cpi) && <p key="cpi"><strong>Consumer Price Index:</strong> {metrics.cpi.recent.toFixed(1)} {getTrendEmoji(metrics.cpi.trend)} (Base 2010 = 100, Avg: {metrics.cpi.avg.toFixed(1)})</p>,
          has(metrics.exchangeRate) && <p key="fx"><strong>Exchange Rate:</strong> {metrics.exchangeRate.recent.toFixed(2)} LCU/USD {getTrendEmoji(metrics.exchangeRate.trend)} (Avg: {metrics.exchangeRate.avg.toFixed(2)})</p>,
        ].filter(Boolean);

        const employmentItems = [
          has(metrics.employment) && <p key="emp"><strong>Employment:</strong> {metrics.employment.recent.toFixed(1)}% {getTrendEmoji(metrics.employment.trend)} (Avg: {metrics.employment.avg.toFixed(1)}%)</p>,
          has(metrics.unemployment) && <p key="unemp"><strong>Unemployment:</strong> {metrics.unemployment.recent.toFixed(1)}% {getTrendEmoji(metrics.unemployment.trend)} (Avg: {metrics.unemployment.avg.toFixed(1)}%)</p>,
          has(metrics.youthUnemployment) && <p key="yunemp"><strong>Youth Unemployment:</strong> {metrics.youthUnemployment.recent.toFixed(1)}% {getTrendEmoji(metrics.youthUnemployment.trend)} (Avg: {metrics.youthUnemployment.avg.toFixed(1)}%)</p>,
          has(metrics.laborForce) && <p key="lf"><strong>Labour Force Participation:</strong> {metrics.laborForce.recent.toFixed(1)}% {getTrendEmoji(metrics.laborForce.trend)} (Avg: {metrics.laborForce.avg.toFixed(1)}%)</p>,
          has(metrics.femaleLaborForce) && <p key="flf"><strong>Female Labour Force:</strong> {metrics.femaleLaborForce.recent.toFixed(1)}% {getTrendEmoji(metrics.femaleLaborForce.trend)} (Avg: {metrics.femaleLaborForce.avg.toFixed(1)}%)</p>,
          has(metrics.productivity) && <p key="prod"><strong>Labour Productivity:</strong> {metrics.productivity.recent.toFixed(0)} {getTrendEmoji(metrics.productivity.trend)} (Avg: {metrics.productivity.avg.toFixed(0)})</p>,
        ].filter(Boolean);

        const govItems = [
          has(metrics.debt) && <p key="debt"><strong>Government Debt:</strong> {metrics.debt.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.debt.trend)} (Avg: {metrics.debt.avg.toFixed(1)}%)</p>,
          has(metrics.spending) && <p key="spend"><strong>Government Spending:</strong> {metrics.spending.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.spending.trend)} (Avg: {metrics.spending.avg.toFixed(1)}%)</p>,
          has(metrics.budget) && <p key="budget"><strong>Budget Balance:</strong> {metrics.budget.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.budget.trend)} (Avg: {metrics.budget.avg.toFixed(1)}%)</p>,
          has(metrics.taxRevenue) && <p key="tax"><strong>Tax Revenue:</strong> {metrics.taxRevenue.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.taxRevenue.trend)} (Avg: {metrics.taxRevenue.avg.toFixed(1)}%)</p>,
          has(metrics.debtService) && <p key="ds"><strong>Debt Service:</strong> {metrics.debtService.recent.toFixed(1)}% of revenue {getTrendEmoji(metrics.debtService.trend)} (Avg: {metrics.debtService.avg.toFixed(1)}%)</p>,
          has(metrics.military) && <p key="mil"><strong>Military Expenditure:</strong> {metrics.military.recent.toFixed(2)}% of GDP {getTrendEmoji(metrics.military.trend)} (Avg: {metrics.military.avg.toFixed(2)}%)</p>,
          has(metrics.healthcare) && <p key="hc"><strong>Healthcare Expenditure:</strong> {metrics.healthcare.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.healthcare.trend)} (Avg: {metrics.healthcare.avg.toFixed(1)}%)</p>,
          has(metrics.eduExpenditure) && <p key="edux"><strong>Education Expenditure:</strong> {metrics.eduExpenditure.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.eduExpenditure.trend)} (Avg: {metrics.eduExpenditure.avg.toFixed(1)}%)</p>,
          has(metrics.socialSpending) && <p key="soc"><strong>Social Protection:</strong> {metrics.socialSpending.recent.toFixed(1)}% coverage {getTrendEmoji(metrics.socialSpending.trend)} (Avg: {metrics.socialSpending.avg.toFixed(1)}%)</p>,
        ].filter(Boolean);

        const tradeItems = [
          has(metrics.trade) && <p key="trade"><strong>Trade Balance:</strong> {metrics.trade.recent.toFixed(2)}% of GDP {getTrendEmoji(metrics.trade.trend)} (Avg: {metrics.trade.avg.toFixed(2)}%)</p>,
          has(metrics.exports) && <p key="exp"><strong>Exports:</strong> {metrics.exports.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.exports.trend)} (Avg: {metrics.exports.avg.toFixed(1)}%)</p>,
          has(metrics.imports) && <p key="imp"><strong>Imports:</strong> {metrics.imports.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.imports.trend)} (Avg: {metrics.imports.avg.toFixed(1)}%)</p>,
          has(metrics.currentAccount) && <p key="ca"><strong>Current Account:</strong> {metrics.currentAccount.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.currentAccount.trend)} (Avg: {metrics.currentAccount.avg.toFixed(1)}%)</p>,
          has(metrics.fdi) && <p key="fdi"><strong>FDI:</strong> {metrics.fdi.recent.toFixed(2)}% of GDP {getTrendEmoji(metrics.fdi.trend)} (Avg: {metrics.fdi.avg.toFixed(2)}%)</p>,
          has(metrics.tradeOpenness) && <p key="to"><strong>Trade Openness:</strong> {metrics.tradeOpenness.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.tradeOpenness.trend)} (Avg: {metrics.tradeOpenness.avg.toFixed(1)}%)</p>,
          has(metrics.tariffs) && <p key="tar"><strong>Tariff Rate:</strong> {metrics.tariffs.recent.toFixed(1)}% {getTrendEmoji(metrics.tariffs.trend)} (Avg: {metrics.tariffs.avg.toFixed(1)}%)</p>,
          has(metrics.hightech) && <p key="ht"><strong>High-tech Exports:</strong> {metrics.hightech.recent.toFixed(1)}% of mfg exports {getTrendEmoji(metrics.hightech.trend)} (Avg: {metrics.hightech.avg.toFixed(1)}%)</p>,
          has(metrics.ictExports) && <p key="ict"><strong>ICT Exports:</strong> {metrics.ictExports.recent.toFixed(1)}% of goods exports {getTrendEmoji(metrics.ictExports.trend)} (Avg: {metrics.ictExports.avg.toFixed(1)}%)</p>,
          has(metrics.tourism) && <p key="tour"><strong>Tourism Receipts:</strong> {metrics.tourism.recent.toFixed(1)}% of exports {getTrendEmoji(metrics.tourism.trend)} (Avg: {metrics.tourism.avg.toFixed(1)}%)</p>,
        ].filter(Boolean);

        const financeItems = [
          has(metrics.credit) && <p key="cred"><strong>Domestic Credit:</strong> {metrics.credit.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.credit.trend)} (Avg: {metrics.credit.avg.toFixed(1)}%)</p>,
          has(metrics.reserves) && <p key="res"><strong>Foreign Reserves:</strong> {metrics.reserves.recent.toFixed(1)} months of imports {getTrendEmoji(metrics.reserves.trend)} (Avg: {metrics.reserves.avg.toFixed(1)})</p>,
          has(metrics.capitalFormation) && <p key="cf"><strong>Capital Formation:</strong> {metrics.capitalFormation.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.capitalFormation.trend)} (Avg: {metrics.capitalFormation.avg.toFixed(1)}%)</p>,
          has(metrics.household) && <p key="hh"><strong>Household Consumption:</strong> {metrics.household.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.household.trend)} (Avg: {metrics.household.avg.toFixed(1)}%)</p>,
          has(metrics.marketCap) && <p key="mc"><strong>Market Capitalization:</strong> {metrics.marketCap.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.marketCap.trend)} (Avg: {metrics.marketCap.avg.toFixed(1)}%)</p>,
          has(metrics.privateInvest) && <p key="pi"><strong>Private Investment:</strong> {metrics.privateInvest.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.privateInvest.trend)} (Avg: {metrics.privateInvest.avg.toFixed(1)}%)</p>,
        ].filter(Boolean);

        const socialItems = [
          has(metrics.population) && <p key="pop"><strong>Population Growth:</strong> {metrics.population.recent.toFixed(2)}% {getTrendEmoji(metrics.population.trend)} (Avg: {metrics.population.avg.toFixed(2)}%)</p>,
          has(metrics.migration) && <p key="mig"><strong>Net Migration:</strong> {fmt(metrics.migration.recent)} {getTrendEmoji(metrics.migration.trend)} (Avg: {fmt(metrics.migration.avg)})</p>,
          has(metrics.lifeExpectancy) && <p key="le"><strong>Life Expectancy:</strong> {metrics.lifeExpectancy.recent.toFixed(1)} years {getTrendEmoji(metrics.lifeExpectancy.trend)} (Avg: {metrics.lifeExpectancy.avg.toFixed(1)} years)</p>,
          has(metrics.urbanPop) && <p key="urb"><strong>Urbanization:</strong> {metrics.urbanPop.recent.toFixed(1)}% {getTrendEmoji(metrics.urbanPop.trend)} (Avg: {metrics.urbanPop.avg.toFixed(1)}%)</p>,
          has(metrics.poverty) && <p key="pov"><strong>Poverty Rate:</strong> {metrics.poverty.recent.toFixed(1)}% {getTrendEmoji(metrics.poverty.trend)} (Avg: {metrics.poverty.avg.toFixed(1)}%)</p>,
          has(metrics.gini) && <p key="gini"><strong>Income Inequality (Gini):</strong> {metrics.gini.recent.toFixed(3)} {getTrendEmoji(metrics.gini.trend)} (Avg: {metrics.gini.avg.toFixed(3)})</p>,
          has(metrics.education) && <p key="edu"><strong>Tertiary Education:</strong> {metrics.education.recent.toFixed(1)}% enrolment {getTrendEmoji(metrics.education.trend)} (Avg: {metrics.education.avg.toFixed(1)}%)</p>,
          has(metrics.internet) && <p key="net"><strong>Internet Users:</strong> {metrics.internet.recent.toFixed(1)}% of population {getTrendEmoji(metrics.internet.trend)} (Avg: {metrics.internet.avg.toFixed(1)}%)</p>,
          has(metrics.mobile) && <p key="mob"><strong>Mobile Subscriptions:</strong> {metrics.mobile.recent.toFixed(1)} per 100 people {getTrendEmoji(metrics.mobile.trend)} (Avg: {metrics.mobile.avg.toFixed(1)})</p>,
        ].filter(Boolean);

        const innovationItems = [
          has(metrics.rd) && <p key="rd"><strong>R&amp;D Spending:</strong> {metrics.rd.recent.toFixed(2)}% of GDP {getTrendEmoji(metrics.rd.trend)} (Avg: {metrics.rd.avg.toFixed(2)}%)</p>,
          has(metrics.patents) && <p key="pat"><strong>Patent Applications:</strong> {fmt(metrics.patents.recent)} {getTrendEmoji(metrics.patents.trend)} (Avg: {fmt(metrics.patents.avg)})</p>,
          has(metrics.sciPublications) && <p key="sci"><strong>Scientific Publications:</strong> {fmt(metrics.sciPublications.recent)} {getTrendEmoji(metrics.sciPublications.trend)} (Avg: {fmt(metrics.sciPublications.avg)})</p>,
          has(metrics.energy) && <p key="ener"><strong>Energy Consumption:</strong> {fmt(metrics.energy.recent)} kg oil eq. per person {getTrendEmoji(metrics.energy.trend)} (Avg: {fmt(metrics.energy.avg)})</p>,
          has(metrics.co2) && <p key="co2"><strong>CO2 Emissions:</strong> {metrics.co2.recent.toFixed(1)} tons/capita {getTrendEmoji(metrics.co2.trend)} (Avg: {metrics.co2.avg.toFixed(1)} tons)</p>,
          has(metrics.renewable) && <p key="ren"><strong>Renewable Energy:</strong> {metrics.renewable.recent.toFixed(1)}% of total {getTrendEmoji(metrics.renewable.trend)} (Avg: {metrics.renewable.avg.toFixed(1)}%)</p>,
        ].filter(Boolean);

        const structureItems = [
          has(metrics.services) && <p key="svc"><strong>Services Value Added:</strong> {metrics.services.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.services.trend)} (Avg: {metrics.services.avg.toFixed(1)}%)</p>,
          has(metrics.manufacturing) && <p key="mfg"><strong>Manufacturing:</strong> {metrics.manufacturing.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.manufacturing.trend)} (Avg: {metrics.manufacturing.avg.toFixed(1)}%)</p>,
          has(metrics.agriculture) && <p key="agr"><strong>Agriculture:</strong> {metrics.agriculture.recent.toFixed(1)}% of GDP {getTrendEmoji(metrics.agriculture.trend)} (Avg: {metrics.agriculture.avg.toFixed(1)}%)</p>,
          has(metrics.newBusiness) && <p key="nb"><strong>New Business Density:</strong> {metrics.newBusiness.recent.toFixed(1)} per 1,000 people {getTrendEmoji(metrics.newBusiness.trend)} (Avg: {metrics.newBusiness.avg.toFixed(1)})</p>,
        ].filter(Boolean);

        const overviewParts: string[] = [];
        if (has(metrics.gdp)) overviewParts.push(`${country}'s economy shows ${metrics.gdp.recent > 2 ? 'strong' : metrics.gdp.recent > 0 ? 'moderate' : 'challenging'} growth at ${metrics.gdp.recent.toFixed(1)}%`);
        if (has(metrics.gdpPerCapita)) overviewParts.push(`with a GDP per capita of $${fmt(metrics.gdpPerCapita.recent)} (PPP)`);
        if (has(metrics.inflation)) overviewParts.push(`and ${metrics.inflation.recent > 5 ? 'high' : metrics.inflation.recent > 2 ? 'moderate' : 'low'} inflation (${metrics.inflation.recent.toFixed(1)}%)`);
        if (has(metrics.employment)) overviewParts.push(`Employment levels are ${metrics.employment.recent > 65 ? 'robust' : metrics.employment.recent > 55 ? 'moderate' : 'concerning'} at ${metrics.employment.recent.toFixed(1)}%`);
        if (has(metrics.youthUnemployment)) overviewParts.push(`with youth unemployment at ${metrics.youthUnemployment.recent.toFixed(1)}%`);
        if (has(metrics.debt)) overviewParts.push(`Government debt stands at ${metrics.debt.recent.toFixed(1)}% of GDP (${metrics.debt.recent > 100 ? 'significantly high' : metrics.debt.recent > 60 ? 'moderate' : 'manageable'})`);
        if (has(metrics.budget)) overviewParts.push(`while the budget balance is ${metrics.budget.recent > 0 ? 'in surplus' : 'in deficit'} at ${metrics.budget.recent.toFixed(1)}% of GDP`);
        if (has(metrics.interest)) overviewParts.push(`${metrics.interest.recent > 5 ? 'High' : metrics.interest.recent > 2 ? 'Moderate' : 'Low'} interest rates (${metrics.interest.recent.toFixed(1)}%) suggest ${metrics.interest.recent > 5 ? 'tight' : metrics.interest.recent > 2 ? 'balanced' : 'accommodative'} monetary policy`);
        if (has(metrics.trade)) overviewParts.push(`The trade balance sits at ${metrics.trade.recent.toFixed(1)}% of GDP`);
        if (has(metrics.tradeOpenness)) overviewParts.push(`with trade openness of ${metrics.tradeOpenness.recent.toFixed(0)}%`);
        if (has(metrics.reserves)) overviewParts.push(`and foreign reserves cover ${metrics.reserves.recent.toFixed(1)} months of imports`);
        if (has(metrics.lifeExpectancy)) overviewParts.push(`Life expectancy is ${metrics.lifeExpectancy.recent.toFixed(0)} years`);
        if (has(metrics.urbanPop)) overviewParts.push(`${metrics.urbanPop.recent.toFixed(0)}% of the population is urbanised`);
        if (has(metrics.internet)) overviewParts.push(`and ${metrics.internet.recent.toFixed(0)}% have internet access`);
        if (has(metrics.rd)) overviewParts.push(`R&D spending is at ${metrics.rd.recent.toFixed(2)}% of GDP`);
        if (has(metrics.patents)) overviewParts.push(`with ${fmt(metrics.patents.recent)} patent applications`);
        if (has(metrics.services) || has(metrics.manufacturing) || has(metrics.agriculture)) {
          const parts = [];
          if (has(metrics.services)) parts.push(`services at ${metrics.services.recent.toFixed(0)}%`);
          if (has(metrics.manufacturing)) parts.push(`manufacturing at ${metrics.manufacturing.recent.toFixed(0)}%`);
          if (has(metrics.agriculture)) parts.push(`agriculture at ${metrics.agriculture.recent.toFixed(0)}%`);
          const structureType = has(metrics.services) && metrics.services.recent > 60 ? 'services-dominated' : has(metrics.manufacturing) && metrics.manufacturing.recent > 25 ? 'manufacturing-oriented' : 'diversified';
          overviewParts.push(`The economy is ${structureType}, with ${parts.join(', ')} of GDP`);
        }
        if (has(metrics.co2)) overviewParts.push(`CO2 emissions are ${metrics.co2.recent > 10 ? 'high' : metrics.co2.recent > 5 ? 'moderate' : 'relatively low'} at ${metrics.co2.recent.toFixed(1)} tons per capita`);
        if (has(metrics.renewable)) overviewParts.push(`with renewable energy comprising ${metrics.renewable.recent.toFixed(0)}% of consumption`);

        return (
          <div className="space-y-1 text-xs sm:text-sm">
            {coreItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-2 mb-1 ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>Core Economic</h4>
                {coreItems}
              </>
            )}
            {employmentItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-green-300' : 'text-green-700'}`}>Employment &amp; Labour</h4>
                {employmentItems}
              </>
            )}
            {govItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-yellow-300' : 'text-yellow-700'}`}>Government &amp; Fiscal</h4>
                {govItems}
              </>
            )}
            {tradeItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>Trade &amp; Investment</h4>
                {tradeItems}
              </>
            )}
            {financeItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-orange-300' : 'text-orange-700'}`}>Financial &amp; Monetary</h4>
                {financeItems}
              </>
            )}
            {socialItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-pink-300' : 'text-pink-700'}`}>Social &amp; Demographics</h4>
                {socialItems}
              </>
            )}
            {innovationItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-teal-300' : 'text-teal-700'}`}>Innovation &amp; Environment</h4>
                {innovationItems}
              </>
            )}
            {structureItems.length > 0 && (
              <>
                <h4 className={`font-semibold text-sm mt-3 mb-1 ${isDarkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>Economic Structure</h4>
                {structureItems}
              </>
            )}

            {overviewParts.length > 0 && (
              <div className={`mt-4 sm:mt-6 p-3 sm:p-4 rounded-md ${isDarkMode ? 'bg-gray-600' : 'bg-blue-100'}`}>
                <p className="text-xs sm:text-sm">
                  <strong>Economic Overview:</strong> {overviewParts.join('. ')}.
                </p>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};

export interface GlobalInterestRateAppProps {
  /** Snapshot series for the charts on this page, read on the server. */
  initialData: Partial<GlobalData>;
  /** Charts this page shows, in registry order. */
  metrics: MetricKey[];
  /** Namespaces the remembered metric filter so pages don't override each other. */
  pageKey: string;
  title: string;
  intro: string;
  meta: SnapshotMeta;
  anomalies?: AnomalyReading[];
  /** Topic slug of the current page, highlighted in the topic links. */
  currentTopic?: string;
}

const GlobalInterestRateApp = ({
  initialData,
  metrics,
  pageKey,
  title,
  intro,
  meta,
  anomalies = [],
  currentTopic,
}: GlobalInterestRateAppProps) => {
  const [selectedPeriod, setSelectedPeriod] = useLocalStorage('selectedPeriod', 'all');
  const [selectedCountries, setSelectedCountries] = useLocalStorage<string[]>('selectedCountries', [...DEFAULT_DASHBOARD_SELECTION]);
  const [maxYAxis, setMaxYAxis] = useLocalStorage('maxYAxis', 20);
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const [isGridView, setIsGridView] = useLocalStorage('isGridView', false);
  const [storedMetric, setSelectedMetric] = useLocalStorage<MetricKey | 'all'>(`selectedMetric:${pageKey}`, 'all');

  const allowedMetrics = useMemo(() => new Set<MetricKey>(metrics), [metrics]);
  const selectedMetric: MetricKey | 'all' =
    storedMetric !== 'all' && allowedMetrics.has(storedMetric) ? storedMetric : 'all';
  const show = (key: MetricKey) => allowedMetrics.has(key) && (selectedMetric === 'all' || selectedMetric === key);
  const metricGroups = METRIC_GROUPS
    .map(group => ({ ...group, metrics: group.metrics.filter(metric => allowedMetrics.has(metric.key)) }))
    .filter(group => group.metrics.length > 0);
  const hasData = Object.values(initialData).some(series => Array.isArray(series) && series.length > 0);

  const [searchTerm, setSearchTerm] = useState('');
  const [fullDataLoaded, setFullDataLoaded] = useState(false);
  const [data, setData] = useState<{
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
    // Tier 1+2 additions
    governanceCorruption: CountryData[];
    governanceEffectiveness: CountryData[];
    governanceStability: CountryData[];
    governanceRegulation: CountryData[];
    governanceRuleOfLaw: CountryData[];
    governanceVoice: CountryData[];
    popAge014: CountryData[];
    popAge1564: CountryData[];
    popAge65Plus: CountryData[];
    fertilityRate: CountryData[];
    dependencyRatio: CountryData[];
    physiciansPer1000: CountryData[];
    hospitalBeds: CountryData[];
    immunizationDPT: CountryData[];
    immunizationMeasles: CountryData[];
    under5Mortality: CountryData[];
    maternalMortality: CountryData[];
    totalResourceRents: CountryData[];
    oilRents: CountryData[];
    mineralRents: CountryData[];
    incomeShareTop10: CountryData[];
    incomeShareBottom40: CountryData[];
    palmaRatio: CountryData[];
    externalDebt: CountryData[];
    reer: CountryData[];
    pm25: CountryData[];
    realPolicyRate: CountryData[];
    termSpread: CountryData[];
    houseRealPriceIndex: CountryData[];
    houseNominalPriceIndex: CountryData[];
  }>(() => ({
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
    giniCoefficient: [],
    rdSpending: [],
    energyConsumption: [],
    gdpPerCapitaPPP: [],
    currentAccount: [],
    grossCapitalFormation: [],
    reservesMonthsImports: [],
    exchangeRate: [],
    povertyRate: [],
    tertiaryEnrollment: [],
    taxRevenue: [],
    domesticCredit: [],
    exports: [],
    imports: [],
    lifeExpectancy: [],
    urbanPopulation: [],
    hightechExports: [],
    co2Emissions: [],
    netMigration: [],
    laborForceParticipation: [],
    budgetBalance: [],
    healthcareExpenditure: [],
    educationExpenditure: [],
    internetUsers: [],
    youthUnemployment: [],
    manufacturingValueAdded: [],
    householdConsumption: [],
    renewableEnergy: [],
    femaleLaborForce: [],
    militaryExpenditure: [],
    marketCapitalization: [],
    scientificPublications: [],
    ictExports: [],
    mobileSubscriptions: [],
    patentApplications: [],
    socialSpending: [],
    publicDebtService: [],
    servicesValueAdded: [],
    agriculturalValueAdded: [],
    tradeOpenness: [],
    tariffRate: [],
    tourismReceipts: [],
    privateInvestment: [],
    newBusinessDensity: [],
    governanceCorruption: [],
    governanceEffectiveness: [],
    governanceStability: [],
    governanceRegulation: [],
    governanceRuleOfLaw: [],
    governanceVoice: [],
    popAge014: [],
    popAge1564: [],
    popAge65Plus: [],
    fertilityRate: [],
    dependencyRatio: [],
    physiciansPer1000: [],
    hospitalBeds: [],
    immunizationDPT: [],
    immunizationMeasles: [],
    under5Mortality: [],
    maternalMortality: [],
    totalResourceRents: [],
    oilRents: [],
    mineralRents: [],
    incomeShareTop10: [],
    incomeShareBottom40: [],
    palmaRatio: [],
    externalDebt: [],
    reer: [],
    pm25: [],
    realPolicyRate: [],
    termSpread: [],
    houseRealPriceIndex: [],
    houseNominalPriceIndex: [],
    ...initialData,
  }));
  const [selectedCountryForSummary, setSelectedCountryForSummary] = useState<string>('');

  // The page ships only its own charts' series. The country summary spans
  // every indicator, so the full snapshot is fetched the first time one is shown.
  useEffect(() => {
    if (!selectedCountryForSummary || fullDataLoaded) return;
    let cancelled = false;
    fetchGlobalData()
      .then(result => {
        if (cancelled) return;
        setData(prev => ({ ...prev, ...result }));
        setFullDataLoaded(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [selectedCountryForSummary, fullDataLoaded]);

  // Theme bootstrap and the themeChange broadcast both used to live here.
  // The pre-paint script in layout.tsx now sets the document attributes
  // before first paint, and useLocalStorage announces every write, so the
  // duplicate copies of that logic are gone.

  const filterData = (period: string, data: CountryData[]) => {
    const referenceYear = data.length > 0 ? data[data.length - 1].year : new Date().getFullYear();
    switch (period) {
      case '20years':
        return data.filter(item => item.year >= referenceYear - 20);
      case '10years':
        return data.filter(item => item.year >= referenceYear - 10);
      case '5years':
        return data.filter(item => item.year >= referenceYear - 5);
      default:
        return data;
    }
  };

  const handlePeriodChange = (value: string) => {
    setSelectedPeriod(value);
  };

  
  const handleCountryToggle = (country: string) => {
    setSelectedCountries((prev: string[]) =>
      prev.includes(country)
        ? prev.filter(c => c !== country)
        : [...prev, country]
    );
  };

  // The picker offers every country we actually fetch, grouped by region so 47
  // checkboxes stay scannable. Search matches both the internal key and the
  // display name, so "South Korea" and "SouthKorea" both work.
  const matchesSearch = (country: string) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      country.toLowerCase().includes(q) ||
      (COUNTRY_DISPLAY_NAMES[country as keyof typeof COUNTRY_DISPLAY_NAMES] ?? '')
        .toLowerCase()
        .includes(q)
    );
  };

  const countriesByRegion = REGION_ORDER
    .map(region => ({ region, countries: COUNTRY_REGIONS[region].filter(matchesSearch) }))
    .filter(group => group.countries.length > 0);

  const filteredCountries = COUNTRY_KEYS.filter(matchesSearch);

  const formatYAxisTick = (value: number): string => {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
    if (Math.abs(value) >= 10_000) return `${(value / 1_000).toFixed(0)}K`;
    if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
    if (Number.isInteger(value)) return value.toString();
    return value.toFixed(1);
  };

  // Create a reusable chart component with different styles for different metrics
  const Chart = ({ 
    title, 
    data, 
    yDomain, 
    subtitle,
    summary: SummaryComponent,
    chartType = 'line',
    methodology,
  }: { 
    title: string;
    data: CountryData[];
    yDomain: [number, number];
    subtitle: string;
    summary?: React.ComponentType<{ isDarkMode: boolean }>;
    chartType?: 'line' | 'area' | 'bar' | 'composed';
    methodology?: Omit<MethodologyPopoverProps, 'isDarkMode'>;
  }) => {
    const chartRef = useRef<HTMLDivElement>(null);
    const yTicks = niceTicks(yDomain);
    const renderChart = () => {
      const filtered = filterData(selectedPeriod, data);
      const commonProps = {
        data: filtered,
        margin: { top: 5, right: 15, left: 5, bottom: 5 }
      };

      // World Bank series run from 1960, so on "All" the 1970s and the
      // post-2021 moves land in the same handful of pixels. The brush lets
      // the reader isolate a window without losing the full context. Grid
      // view panels are too short to fit the handles, so it is skipped there.
      const brush = !isGridView && filtered.length > 15 ? (
        <Brush
          dataKey="year"
          height={24}
          travellerWidth={10}
          stroke={isDarkMode ? '#60a5fa' : '#2563eb'}
          fill={isDarkMode ? '#1f2937' : '#f9fafb'}
        />
      ) : null;

      if (chartType === 'area') {
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#555' : '#ccc'} />
            <XAxis 
              dataKey="year" 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={50}
            />
            <YAxis 
              domain={yDomain} 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              width={55}
              tickFormatter={formatYAxisTick}
              ticks={yTicks}
            />
            <Tooltip content={<CustomTooltip isDarkMode={isDarkMode} />} />
            <Legend 
              wrapperStyle={{ fontSize: '10px', marginTop: '8px' }}
            />
            {selectedCountries.map(country => (
              <Area
                key={country}
                type="monotone"
                dataKey={country}
                stroke={countryColors[country as keyof typeof countryColors]}
                fill={countryColors[country as keyof typeof countryColors]}
                fillOpacity={0.3}
                activeDot={isGridView ? false : { r: 4 }}
                strokeWidth={2}
              />
            ))}
            {brush}
          </AreaChart>
        );
      }

      if (chartType === 'bar') {
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#555' : '#ccc'} />
            <XAxis 
              dataKey="year" 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={50}
            />
            <YAxis 
              domain={yDomain} 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              width={55}
              tickFormatter={formatYAxisTick}
              ticks={yTicks}
            />
            <Tooltip content={<CustomTooltip isDarkMode={isDarkMode} />} />
            <Legend 
              wrapperStyle={{ fontSize: '10px', marginTop: '8px' }}
            />
            {selectedCountries.map(country => (
              <Bar
                key={country}
                dataKey={country}
                fill={countryColors[country as keyof typeof countryColors]}
                radius={[2, 2, 0, 0]}
              />
            ))}
          </BarChart>
        );
      }

      if (chartType === 'composed') {
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#555' : '#ccc'} />
            <XAxis 
              dataKey="year" 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              angle={-45}
              textAnchor="end"
              height={50}
            />
            <YAxis 
              domain={yDomain} 
              stroke={isDarkMode ? '#fff' : '#666'}
              tick={{ fontSize: 10 }}
              width={55}
              tickFormatter={formatYAxisTick}
              ticks={yTicks}
            />
            <Tooltip content={<CustomTooltip isDarkMode={isDarkMode} />} />
            <Legend 
              wrapperStyle={{ fontSize: '10px', marginTop: '8px' }}
            />
            {selectedCountries.map(country => (
              <Area
                key={country}
                type="monotone"
                dataKey={country}
                stroke={countryColors[country as keyof typeof countryColors]}
                fill={countryColors[country as keyof typeof countryColors]}
                fillOpacity={0.1}
                strokeWidth={2}
                legendType="none"
              />
            ))}
            {selectedCountries.map(country => (
              <Line
                key={`${country}-line`}
                type="monotone"
                dataKey={country}
                stroke={countryColors[country as keyof typeof countryColors]}
                strokeWidth={1}
                dot={false}
                activeDot={{ r: 3 }}
              />
            ))}
            {brush}
          </ComposedChart>
        );
      }

      // Default line chart with enhanced styling
      return (
        <LineChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#555' : '#ccc'} />
          <XAxis 
            dataKey="year" 
            stroke={isDarkMode ? '#fff' : '#666'}
            tick={{ fontSize: 10 }}
            angle={-45}
            textAnchor="end"
            height={50}
          />
          <YAxis 
            domain={yDomain} 
            stroke={isDarkMode ? '#fff' : '#666'}
            tick={{ fontSize: 10 }}
            width={55}
            tickFormatter={formatYAxisTick}
            ticks={yTicks}
          />
          <Tooltip content={<CustomTooltip isDarkMode={isDarkMode} />} />
          <Legend 
            wrapperStyle={{ fontSize: '10px', marginTop: '8px' }}
          />
          {selectedCountries.map(country => (
            <Line
              key={country}
              type="monotone"
              dataKey={country}
              stroke={countryColors[country as keyof typeof countryColors]}
              activeDot={isGridView ? false : { r: 4 }}
              dot={isGridView ? false : { r: 2 }}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {brush}
        </LineChart>
      );
    };

    return (
      <div 
        ref={chartRef}
        id={slugify(title)}
        data-chart-container
        data-chart-title={title}
        className={`mb-6 sm:mb-8 ${isGridView ? 'h-[350px] sm:h-[400px] md:h-[500px]' : ''}`}
      >
        <div className="flex justify-between items-start mb-2 sm:mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg md:text-xl font-semibold">{title}</h2>
            {methodology && (
              <MethodologyPopover {...methodology} isDarkMode={isDarkMode} />
            )}
          </div>
          <ChartDownloadButton
            chartElement={chartRef.current}
            chartData={{
              title,
              data: filterData(selectedPeriod, data),
              type: chartType,
              countries: selectedCountries
            }}
            variant="outline"
            size="sm"
          />
        </div>
        <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mb-2">
          {subtitle}
        </div>
         {!isGridView && SummaryComponent && <SummaryComponent isDarkMode={isDarkMode} />}
        {(() => {
          const filtered = filterData(selectedPeriod, data);
          const last = [...filtered]
            .reverse()
            .find(row => selectedCountries.some(c => typeof row[c] === 'number'));
          if (!last) return null;
          const rows = selectedCountries
            .map(c => ({
              label: COUNTRY_DISPLAY_NAMES[c as keyof typeof COUNTRY_DISPLAY_NAMES] ?? c,
              value: typeof last[c] === 'number' ? (last[c] as number) : null,
            }));
          return (
            <ChartA11yCaption
              title={`${title} (${last.year})`}
              precision={2}
              rows={rows}
            />
          );
        })()}
        <div className={`${isGridView ? 'h-[250px] md:h-[350px]' : 'h-[250px] sm:h-[300px] md:h-[400px]'} w-full`}>
          <ResponsiveContainer>
            {renderChart()}
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const topicLinks = (
    <nav aria-label="Indicator topics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
      {METRIC_GROUPS.map(group => (
        <Link
          key={group.slug}
          href={`/indicators/${group.slug}`}
          aria-current={group.slug === currentTopic ? 'page' : undefined}
          className={`rounded-md border px-3 py-2 text-sm transition-colors ${
            group.slug === currentTopic
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
              : isDarkMode
                ? 'border-gray-600 hover:bg-gray-700'
                : 'border-gray-200 hover:bg-gray-100'
          }`}
        >
          <span className="font-medium">{group.label}</span>
          <span className="text-gray-600 dark:text-gray-400"> · {group.metrics.length} charts</span>
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="w-full max-w-4xl mx-auto p-3 sm:p-4">
      <AnomalyBanner isDarkMode={isDarkMode} anomalies={anomalies} />
      <div className="mb-4 sm:mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold">{title}</h1>
          <div className="flex items-center space-x-2">
            <BulkChartDownload variant="primary" size="sm" />
            <ThemeToggle isDarkMode={isDarkMode} />
          </div>
        </div>
        <div className="space-y-2 sm:space-y-3 mb-6">
          <p className="text-sm sm:text-base text-gray-700 dark:text-gray-200">{intro}</p>
          <p className="text-xs text-gray-500 dark:text-gray-300">
            {describeSnapshot(meta)}.{' '}
            <Link href="/methodology" className="underline hover:no-underline">
              How the data is collected
            </Link>
          </p>
        </div>

        {!currentTopic && (
          <section className="mb-6 sm:mb-8">
            <h2 className="text-base sm:text-lg font-semibold mb-2">Browse every indicator by topic</h2>
            {topicLinks}
          </section>
        )}
      </div>

      <div className="mb-4 space-y-3 sm:space-y-4">
        {/* Controls Grid - Mobile First */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <select
            value={selectedPeriod}
            onChange={(e) => handlePeriodChange(e.target.value)}
            className={`w-full p-2 sm:p-2.5 rounded-md border text-sm ${isDarkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'}`}
            aria-label="Select time period"
          >
            <option value="all">All Time</option>
            <option value="20years">Last 20 Years</option>
            <option value="10years">Last 10 Years</option>
            <option value="5years">Last 5 Years</option>
          </select>
          <select
            value={selectedMetric}
            onChange={(e) => setSelectedMetric(e.target.value as typeof selectedMetric)}
            className={`w-full p-2 sm:p-2.5 rounded-md border text-sm ${isDarkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'}`}
            aria-label="Select economic metric"
          >
            <option value="all">All {metrics.length} charts on this page</option>
            {metricGroups.map(group => (
              <optgroup key={group.slug} label={group.label}>
                {group.metrics.map(metric => (
                  <option key={metric.key} value={metric.key}>{metric.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            onClick={() => setIsGridView(!isGridView)}
            className={`w-full p-2 sm:p-2.5 rounded-md text-sm font-medium ${
              isDarkMode 
                ? 'bg-blue-600 text-white hover:bg-blue-700' 
                : 'bg-blue-100 text-blue-800 hover:bg-blue-200'
            }`}
          >
            {isGridView ? 'Stack View' : 'Grid View'}
          </button>
          <input
            type="text"
            placeholder="Search countries..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              const searchValue = e.target.value.toLowerCase();
              const matchedCountry = COUNTRY_KEYS.find(
                country =>
                  country.toLowerCase() === searchValue ||
                  COUNTRY_DISPLAY_NAMES[country].toLowerCase() === searchValue
              );
              setSelectedCountryForSummary(matchedCountry || '');
            }}
            className={`w-full p-2 sm:p-2.5 rounded-md border text-sm ${isDarkMode ? 'bg-gray-700 text-white border-gray-600' : 'bg-white border-gray-300'}`}
          />
        </div>

        {allowedMetrics.has('interest') && (
        <div className={`flex flex-col sm:flex-row items-start sm:items-center gap-2 p-3 sm:p-4 rounded-lg border ${
          isDarkMode 
            ? 'bg-gray-800 border-gray-600' 
            : 'bg-gray-50 border-gray-200'
        }`}>
          <label htmlFor="maxYAxis" className={`${isDarkMode ? 'text-gray-100' : 'text-gray-700'} text-sm font-medium whitespace-nowrap`}>
            Max Y-Axis Value (Policy Rates):
          </label>
          <input
            id="maxYAxis"
            type="number"
            value={maxYAxis}
            onChange={(e) => setMaxYAxis(Number(e.target.value))}
            className={`w-full sm:w-[120px] p-2 rounded-md border text-sm transition-colors duration-200 ${
              isDarkMode 
                ? 'bg-gray-700 text-white border-gray-600 focus:border-blue-400 focus:ring-1 focus:ring-blue-400' 
                : 'bg-white border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
            }`}
          />
        </div>
        )}

        {/* Country Selection - Improved Mobile Layout */}
        <div className={`rounded-lg p-3 sm:p-4 border ${
          isDarkMode 
            ? 'bg-gray-800 border-gray-600' 
            : 'bg-gray-50 border-gray-200'
        }`}>
          <div className="flex justify-between items-center mb-3">
            <h2 className={`text-sm sm:text-base font-medium ${
              isDarkMode ? 'text-gray-100' : 'text-gray-700'
            }`}>
              Select Countries to Display:
            </h2>
            <button
              onClick={() => setSelectedCountries([...DEFAULT_DASHBOARD_SELECTION])}
              className={`text-xs px-2 py-1 rounded ${
                isDarkMode
                  ? 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                  : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
              }`}
            >
              Reset Defaults
            </button>
          </div>
          <p className={`text-xs mb-3 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            {selectedCountries.length} of {COUNTRY_KEYS.length} selected
          </p>
          <div className="space-y-4">
            {countriesByRegion.map(({ region, countries }) => {
              const allSelected = countries.every(c => selectedCountries.includes(c));
              return (
                <div key={region}>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className={`text-xs font-semibold uppercase tracking-wide ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      {region}
                    </h3>
                    <button
                      onClick={() =>
                        setSelectedCountries(prev =>
                          allSelected
                            ? prev.filter(c => !countries.includes(c as typeof countries[number]))
                            : Array.from(new Set([...prev, ...countries]))
                        )
                      }
                      className={`text-[11px] px-2 py-0.5 rounded transition-colors ${
                        isDarkMode ? 'text-blue-400 hover:bg-gray-700' : 'text-blue-600 hover:bg-gray-200'
                      }`}
                    >
                      {allSelected ? 'Clear' : 'Select all'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
                    {countries.map(country => (
                      <div
                        key={country}
                        className={`flex items-center space-x-2 p-2 rounded border transition-colors duration-200 ${
                          isDarkMode
                            ? 'bg-gray-700 border-gray-600 hover:bg-gray-600'
                            : 'bg-white border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          id={country}
                          checked={selectedCountries.includes(country)}
                          onChange={() => handleCountryToggle(country)}
                          className={`rounded w-4 h-4 transition-colors duration-200 ${
                            isDarkMode
                              ? 'border-gray-500 text-blue-400 focus:ring-blue-400'
                              : 'border-gray-300 text-blue-600 focus:ring-blue-500'
                          }`}
                        />
                        <label
                          htmlFor={country}
                          className={`${isDarkMode ? 'text-gray-100' : 'text-gray-700'} text-xs sm:text-sm truncate cursor-pointer transition-colors duration-200`}
                        >
                          {COUNTRY_DISPLAY_NAMES[country]}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            {countriesByRegion.length === 0 && (
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                No countries match &ldquo;{searchTerm}&rdquo;.
              </p>
            )}
          </div>
        </div>

        {selectedCountryForSummary && (
          <>
            <CountryEconomicSummary
              country={selectedCountryForSummary}
              data={data}
              isDarkMode={isDarkMode}
            />
            {/* Middle Ad Placement - only show when data is loaded */}
            <div className="my-8">
              <AdSense show={hasData} />
            </div>
          </>
        )}
      </div>

      <div className={`${isGridView ? 'grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8' : 'space-y-12 sm:space-y-16'} mt-8 sm:mt-12`}>
        {show('interest') && (
          <Chart
            title="Central Bank Policy Rates (%)"
            data={data.interestRates}
            yDomain={[0, maxYAxis]}
            subtitle="Annual average of each central bank's policy rate, where 5 = 5%. Sources: BIS, FRED, OECD."
            summary={InterestRateSummary}
            chartType="line"
          />
        )}

        {show('employment') && (
          <Chart
            title="Employment Rates (%)"
            data={data.employmentRates}
            yDomain={[40, 80]}
            subtitle="Vertical axis shows percentage of working-age population employed, where 60 = 60% of population is employed"
            summary={EmploymentSummary}
            chartType="composed"
          />
        )}

        {show('unemployment') && (
          <Chart
            title="Unemployment Rates (%)"
            data={data.unemploymentRates}
            yDomain={[0, 30]}
            subtitle="Vertical axis shows percentage of labour force unemployed, where 10 = 10% of labour force is seeking work"
            summary={UnemploymentSummary}
            chartType="line"
          />
        )}

        {show('debt') && (
          <Chart
            title="Government Debt (% of GDP)"
            data={data.governmentDebt}
            yDomain={[0, 250]}
            subtitle="General government gross debt (IMF World Economic Outlook) as a percentage of GDP, where 100 = debt equals one year's GDP"
            summary={DebtSummary}
            chartType="area"
          />
        )}

        {show('inflation') && (
          <Chart
            title="Inflation Rates (%)"
            data={data.inflationRates}
            yDomain={[0, 25]}
            subtitle="Vertical axis shows annual percentage change in consumer prices, where 5 = 5% price increase per year"
            summary={InflationSummary}
            chartType="line"
          />
        )}

        {show('gdp') && (
          <Chart
            title="GDP Growth (%)"
            data={data.gdpGrowth}
            yDomain={[-10, 15]}
            subtitle="Vertical axis shows annual GDP growth as a percentage, where 3 = 3% growth in economic output"
            summary={GDPGrowthSummary}
            chartType="composed"
          />
        )}

        {show('cpi') && (
          <Chart
            title="Consumer Price Index"
            data={data.cpiData}
            yDomain={[0, 200]}
            subtitle="Base year 2010 = 100. Values above 100 indicate price increases since 2010, below 100 indicate decreases."
            summary={CPISummary}
            chartType="line"
          />
        )}

        {show('population') && (
          <Chart
            title="Population Growth Rate (%)"
            data={data.populationGrowth}
            yDomain={[-2, 5]}
            subtitle="Annual percentage change in total population. Positive values indicate growth, negative values indicate decline."
            summary={PopulationGrowthSummary}
            chartType="composed"
          />
        )}

        {show('fdi') && (
          <Chart
            title="Foreign Direct Investment (% of GDP)"
            data={data.fdi}
            yDomain={[-5, 15]}
            subtitle="FDI inflows as a percentage of GDP. Higher values indicate greater international investment confidence."
            summary={FDISummary}
            chartType="area"
          />
        )}

        {show('trade') && (
          <Chart
            title="Trade Balance (% of GDP)"
            data={data.tradeBalance}
            yDomain={[-20, 40]}
            subtitle="Exports minus imports of goods and services as a percentage of GDP: positive is a surplus, negative a deficit."
            summary={TradeBalanceSummary}
            chartType="composed"
          />
        )}

        {show('spending') && (
          <Chart
            title="Government Consumption (% of GDP)"
            data={data.governmentSpending}
            yDomain={[0, 50]}
            subtitle="General government final consumption: public-sector wages and purchases of goods and services. Excludes transfers such as pensions and debt interest."
            summary={GovernmentSpendingSummary}
            chartType="area"
          />
        )}

        {show('productivity') && (
          <Chart
            title="Labour Productivity (GDP per Person Employed, PPP $)"
            data={data.laborProductivity}
            yDomain={[0, 250000]}
            subtitle="GDP per person employed in constant purchasing-power-parity dollars: how much each worker produces on average."
            summary={LaborProductivitySummary}
            chartType="bar"
          />
        )}

        {show('gini') && (
          <Chart
            title="Income Inequality (Gini Coefficient)"
            data={data.giniCoefficient}
            yDomain={[20, 70]}
            subtitle="World Bank Gini index: 0 = everyone has the same income, 100 = one person has all of it."
            summary={GiniCoefficientSummary}
            chartType="line"
          />
        )}

        {show('rd') && (
          <Chart
            title="Research & Development Spending (% of GDP)"
            data={data.rdSpending}
            yDomain={[0, 5]}
            subtitle="R&D investment as a percentage of GDP, indicating innovation commitment and future competitiveness."
            summary={RDSpendingSummary}
            chartType="area"
          />
        )}

        {show('energy') && (
          <Chart
            title="Energy Use per Person (kg of Oil Equivalent)"
            data={data.energyConsumption}
            yDomain={[0, 22000]}
            subtitle="Primary energy use per person, in kilograms of oil equivalent per year. Reflects industrial structure, climate and living standards."
            summary={EnergyConsumptionSummary}
            chartType="bar"
          />
        )}

        {show('gdpPerCapita') && (
          <Chart
            title="GDP per Capita (PPP, current international $)"
            data={data.gdpPerCapitaPPP}
            yDomain={[0, 100000]}
            subtitle="GDP per person adjusted for purchasing power parity, showing standard of living across countries."
            chartType="area"
          />
        )}

        {show('currentAccount') && (
          <Chart
            title="Current Account Balance (% of GDP)"
            data={data.currentAccount}
            yDomain={[-20, 20]}
            subtitle="Current account surplus (positive) or deficit (negative), indicating external balance."
            chartType="composed"
          />
        )}

        {show('capitalFormation') && (
          <Chart
            title="Gross Capital Formation (% of GDP)"
            data={data.grossCapitalFormation}
            yDomain={[0, 60]}
            subtitle="Investment in fixed assets and inventory changes, indicating future economic capacity."
            chartType="area"
          />
        )}

        {show('reserves') && (
          <Chart
            title="Total Reserves (Months of Imports)"
            data={data.reservesMonthsImports}
            yDomain={[0, 30]}
            subtitle="Foreign reserves measured in months of import coverage, indicating economic resilience."
            chartType="line"
          />
        )}

        {show('exchangeRate') && (
          <Chart
            title="Exchange Rate (LCU per USD)"
            data={data.exchangeRate}
            yDomain={[0, 100]}
            subtitle="Official exchange rate of local currency units per US dollar, showing currency strength."
            chartType="line"
          />
        )}

        {show('poverty') && (
          <Chart
            title="Poverty Rate (% below $2.15/day, 2017 PPP)"
            data={data.povertyRate}
            yDomain={[0, 100]}
            subtitle="Percentage of population living below international poverty line."
            chartType="bar"
          />
        )}

        {show('education') && (
          <Chart
            title="Tertiary Education Enrolment (% gross)"
            data={data.tertiaryEnrollment}
            yDomain={[0, 120]}
            subtitle="University/college enrolment rate, indicating human capital development."
            chartType="area"
          />
        )}

        {show('taxRevenue') && (
          <Chart
            title="Tax Revenue (% of GDP)"
            data={data.taxRevenue}
            yDomain={[0, 50]}
            subtitle="Government tax revenue as percentage of GDP, showing fiscal capacity."
            chartType="bar"
          />
        )}

        {show('credit') && (
          <Chart
            title="Domestic Credit to Private Sector (% of GDP)"
            data={data.domesticCredit}
            yDomain={[0, 250]}
            subtitle="Private sector credit as percentage of GDP, indicating financial sector development."
            chartType="line"
          />
        )}

        {show('exports') && (
          <Chart
            title="Exports of Goods & Services (% of GDP)"
            data={data.exports}
            yDomain={[0, 120]}
            subtitle="Total exports as percentage of GDP, showing trade openness and competitiveness."
            chartType="area"
          />
        )}

        {show('imports') && (
          <Chart
            title="Imports of Goods & Services (% of GDP)"
            data={data.imports}
            yDomain={[0, 120]}
            subtitle="Total imports as percentage of GDP, reflecting domestic consumption and investment."
            chartType="area"
          />
        )}

        {show('lifeExpectancy') && (
          <Chart
            title="Life Expectancy at Birth (years)"
            data={data.lifeExpectancy}
            yDomain={[40, 90]}
            subtitle="Average lifespan in years, a key indicator of health and development."
            chartType="line"
          />
        )}

        {show('urbanization') && (
          <Chart
            title="Urban Population (% of total)"
            data={data.urbanPopulation}
            yDomain={[0, 100]}
            subtitle="Percentage of population living in urban areas, reflecting development patterns."
            chartType="area"
          />
        )}

        {show('hightech') && (
          <Chart
            title="High-technology Exports (% of manufactured exports)"
            data={data.hightechExports}
            yDomain={[0, 60]}
            subtitle="High-tech products as share of manufactured exports, indicating technological sophistication."
            chartType="bar"
          />
        )}

        {show('co2') && (
          <Chart
            title="CO2 Emissions (metric tons per capita)"
            data={data.co2Emissions}
            yDomain={[0, 25]}
            subtitle="Carbon dioxide emissions per person, reflecting environmental impact and energy use."
            chartType="area"
          />
        )}

        {show('migration') && (
          <Chart
            title="Net Migration"
            data={data.netMigration}
            yDomain={[-500000, 1500000]}
            subtitle="Net number of migrants entering (positive) or leaving (negative) the country."
            chartType="composed"
          />
        )}

        {show('laborForce') && (
          <Chart
            title="Labour Force Participation Rate"
            data={data.laborForceParticipation}
            yDomain={[30, 90]}
            subtitle="Percentage of the working-age population (15+) that is economically active."
            chartType="line"
          />
        )}

        {show('budget') && (
          <Chart
            title="Budget Balance (Fiscal Surplus/Deficit)"
            data={data.budgetBalance}
            yDomain={[-20, 10]}
            subtitle="Government cash surplus or deficit as a percentage of GDP (positive values indicate surplus, negative indicate deficit)."
            chartType="composed"
          />
        )}

        {show('healthcare') && (
          <Chart
            title="Healthcare Expenditure"
            data={data.healthcareExpenditure}
            yDomain={[0, 20]}
            subtitle="Current health expenditure as a percentage of GDP, indicating investment in public health."
            chartType="area"
          />
        )}

        {show('eduExpenditure') && (
          <Chart
            title="Education Expenditure"
            data={data.educationExpenditure}
            yDomain={[0, 10]}
            subtitle="Government expenditure on education as a percentage of GDP, reflecting investment in human capital."
            chartType="area"
          />
        )}

        {show('internet') && (
          <Chart
            title="Internet Users"
            data={data.internetUsers}
            yDomain={[0, 100]}
            subtitle="Percentage of population with internet access, indicating digital connectivity and technological advancement."
            chartType="line"
          />
        )}

        {show('youthUnemployment') && (
          <Chart
            title="Youth Unemployment Rate"
            data={data.youthUnemployment}
            yDomain={[0, 60]}
            subtitle="Unemployment rate among youth aged 15-24, a key indicator of labour market health and future economic prospects."
            chartType="line"
          />
        )}

        {show('manufacturing') && (
          <Chart
            title="Manufacturing Value Added"
            data={data.manufacturingValueAdded}
            yDomain={[0, 40]}
            subtitle="Manufacturing sector's contribution to GDP as a percentage, indicating industrial capacity."
            chartType="area"
          />
        )}

        {show('household') && (
          <Chart
            title="Household Consumption"
            data={data.householdConsumption}
            yDomain={[30, 90]}
            subtitle="Household final consumption expenditure as a percentage of GDP, reflecting consumer spending patterns."
            chartType="area"
          />
        )}

        {show('renewable') && (
          <Chart
            title="Renewable Energy Consumption"
            data={data.renewableEnergy}
            yDomain={[0, 100]}
            subtitle="Renewable energy consumption as a percentage of total final energy consumption, indicating sustainability efforts."
            chartType="line"
          />
        )}

        {show('femaleLaborForce') && (
          <Chart
            title="Female Labour Force Participation Rate"
            data={data.femaleLaborForce}
            yDomain={[20, 80]}
            subtitle="Percentage of female working-age population (15+) that is economically active, reflecting gender equality in labour markets."
            chartType="line"
          />
        )}

        {show('military') && (
          <Chart
            title="Military Expenditure"
            data={data.militaryExpenditure}
            yDomain={[0, 10]}
            subtitle="Military expenditure as a percentage of GDP, indicating defence spending priorities."
            chartType="area"
          />
        )}

        {show('marketCap') && (
          <Chart
            title="Market Capitalisation"
            data={data.marketCapitalization}
            yDomain={[0, 300]}
            subtitle="Market capitalisation of listed domestic companies as a percentage of GDP, reflecting stock market depth."
            chartType="line"
          />
        )}

        {show('sciPublications') && (
          <Chart
            title="Scientific and Technical Publications"
            data={data.scientificPublications}
            yDomain={[0, 500000]}
            subtitle="Number of scientific and technical journal articles published, indicating research output and innovation capacity."
            chartType="bar"
          />
        )}

        {show('ictExports') && (
          <Chart
            title="ICT Goods Exports"
            data={data.ictExports}
            yDomain={[0, 40]}
            subtitle="Information and communications technology goods exports as a percentage of total goods exports."
            chartType="area"
          />
        )}

        {show('mobile') && (
          <Chart
            title="Mobile Cellular Subscriptions"
            data={data.mobileSubscriptions}
            yDomain={[0, 200]}
            subtitle="Mobile cellular subscriptions per 100 people, indicating telecommunications infrastructure and adoption."
            chartType="line"
          />
        )}

        {show('patents') && (
          <Chart
            title="Patent Applications (Residents)"
            data={data.patentApplications}
            yDomain={[0, 600000]}
            subtitle="Number of patent applications filed by residents, reflecting innovation and intellectual property creation."
            chartType="bar"
          />
        )}

        {show('socialSpending') && (
          <Chart
            title="Social Protection Coverage"
            data={data.socialSpending}
            yDomain={[0, 100]}
            subtitle="Percentage of population covered by social protection programs, indicating social safety net strength."
            chartType="area"
          />
        )}

        {show('debtService') && (
          <Chart
            title="Public Debt Service (Interest Payments)"
            data={data.publicDebtService}
            yDomain={[0, 40]}
            subtitle="Interest payments as a percentage of government revenue, indicating debt burden."
            chartType="composed"
          />
        )}

        {show('services') && (
          <Chart
            title="Services Sector Value Added"
            data={data.servicesValueAdded}
            yDomain={[30, 90]}
            subtitle="Services sector's contribution to GDP as a percentage, indicating economic structure."
            chartType="area"
          />
        )}

        {show('agriculture') && (
          <Chart
            title="Agricultural Sector Value Added"
            data={data.agriculturalValueAdded}
            yDomain={[0, 50]}
            subtitle="Agriculture, forestry, and fishing sector's contribution to GDP as a percentage."
            chartType="area"
          />
        )}

        {show('tradeOpen') && (
          <Chart
            title="Trade Openness"
            data={data.tradeOpenness}
            yDomain={[0, 400]}
            subtitle="Sum of exports and imports as a percentage of GDP, measuring economic openness to international trade."
            chartType="line"
          />
        )}

        {show('tariffs') && (
          <Chart
            title="Average Tariff Rate"
            data={data.tariffRate}
            yDomain={[0, 20]}
            subtitle="Simple mean of applied tariff rates on all products, indicating trade policy restrictiveness."
            chartType="line"
          />
        )}

        {show('tourism') && (
          <Chart
            title="Tourism Receipts"
            data={data.tourismReceipts}
            yDomain={[0, 30]}
            subtitle="International tourism receipts as a percentage of total exports, showing tourism sector importance."
            chartType="area"
          />
        )}

        {show('privateInvest') && (
          <Chart
            title="Private Sector Investment"
            data={data.privateInvestment}
            yDomain={[0, 40]}
            subtitle="Gross fixed capital formation by private sector as a percentage of GDP, reflecting private investment activity."
            chartType="area"
          />
        )}

        {show('newBusiness') && (
          <Chart
            title="New Business Density"
            data={data.newBusinessDensity}
            yDomain={[0, 30]}
            subtitle="New businesses registered per 1,000 people ages 15-64, indicating entrepreneurial activity."
            chartType="bar"
          />
        )}

        {show('realPolicy') && (
          <Chart
            title="Real Policy Rate (%)"
            data={data.realPolicyRate}
            yDomain={[-15, 15]}
            subtitle="Nominal policy/short-term rate minus headline inflation. Positive = monetary policy is restrictive; negative = stimulative."
            chartType="composed"
            methodology={{
              slug: 'real-policy-rate',
              title: 'Real policy rate',
              description:
                'Nominal short-term policy rate stripped of headline inflation. Roughly captures how restrictive or stimulative monetary policy is in real (inflation-adjusted) terms.',
              formula: 'real = policyRate − CPI YoY (%)',
              inputs: [
                'Policy rate — FRED FEDFUNDS / OECD IRSTCI01 / BIS',
                'Inflation — World Bank FP.CPI.TOTL.ZG',
              ],
            }}
          />
        )}

        {show('termSpread') && (
          <Chart
            title="Term Spread (10Y - Policy Rate, %)"
            data={data.termSpread}
            yDomain={[-3, 6]}
            subtitle="OECD long-term government bond yield minus short-term policy rate. Negative values often precede recessions."
            chartType="composed"
            methodology={{
              slug: 'term-spread',
              title: 'Term spread',
              description:
                'Difference between the 10-year sovereign bond yield and the short-term policy rate. Persistently negative values (an inverted yield curve) have historically preceded US recessions.',
              formula: 'termSpread = LT bond yield (10Y) − short-term policy rate',
              inputs: [
                '10-year yield — FRED-hosted BIS IRLTLT01XXM156N',
                'Policy rate — FRED FEDFUNDS / OECD IRSTCI01 / BIS',
              ],
            }}
          />
        )}

        {show('govCorruption') && (
          <Chart
            title="Control of Corruption (WGI Estimate)"
            data={data.governanceCorruption}
            yDomain={[-2.5, 2.5]}
            subtitle="World Bank Worldwide Governance Indicator. Range -2.5 (weak) to +2.5 (strong) control of corruption."
            chartType="line"
          />
        )}

        {show('govEffectiveness') && (
          <Chart
            title="Government Effectiveness (WGI Estimate)"
            data={data.governanceEffectiveness}
            yDomain={[-2.5, 2.5]}
            subtitle="Quality of public services, civil service, and policy formulation. -2.5 (weak) to +2.5 (strong)."
            chartType="line"
          />
        )}

        {show('govStability') && (
          <Chart
            title="Political Stability & Absence of Violence (WGI)"
            data={data.governanceStability}
            yDomain={[-2.5, 2.5]}
            subtitle="Likelihood of political instability or politically-motivated violence. -2.5 (unstable) to +2.5 (stable)."
            chartType="line"
          />
        )}

        {show('govRegulation') && (
          <Chart
            title="Regulatory Quality (WGI Estimate)"
            data={data.governanceRegulation}
            yDomain={[-2.5, 2.5]}
            subtitle="Ability of government to formulate and implement sound policies that promote private-sector development."
            chartType="line"
          />
        )}

        {show('govRuleOfLaw') && (
          <Chart
            title="Rule of Law (WGI Estimate)"
            data={data.governanceRuleOfLaw}
            yDomain={[-2.5, 2.5]}
            subtitle="Confidence in and abidance by the rules of society - contract enforcement, property rights, courts."
            chartType="line"
          />
        )}

        {show('govVoice') && (
          <Chart
            title="Voice & Accountability (WGI Estimate)"
            data={data.governanceVoice}
            yDomain={[-2.5, 2.5]}
            subtitle="Extent of citizen participation in selecting government, plus freedom of expression and media."
            chartType="line"
          />
        )}

        {show('popAge014') && (
          <Chart
            title="Population Aged 0-14 (% of Total)"
            data={data.popAge014}
            yDomain={[10, 50]}
            subtitle="Share of total population aged 0-14 years. Indicates the size of the future workforce."
            chartType="area"
          />
        )}

        {show('popAge1564') && (
          <Chart
            title="Population Aged 15-64 (% of Total)"
            data={data.popAge1564}
            yDomain={[40, 80]}
            subtitle="Share of total population in the working-age bracket. Higher = larger labour pool relative to dependents."
            chartType="area"
          />
        )}

        {show('popAge65Plus') && (
          <Chart
            title="Population Aged 65+ (% of Total)"
            data={data.popAge65Plus}
            yDomain={[0, 35]}
            subtitle="Share of total population aged 65 and above. Rising values indicate population ageing pressure."
            chartType="area"
          />
        )}

        {show('fertility') && (
          <Chart
            title="Fertility Rate (births per woman)"
            data={data.fertilityRate}
            yDomain={[0, 7]}
            subtitle="Average number of children born to a woman over her lifetime. 2.1 ≈ replacement rate."
            chartType="line"
          />
        )}

        {show('dependencyRatio') && (
          <Chart
            title="Old-age Dependency Ratio (%)"
            data={data.dependencyRatio}
            yDomain={[0, 60]}
            subtitle="Population aged 65+ as a share of the working-age population (15-64). Pressure on pensions and healthcare."
            chartType="area"
          />
        )}

        {show('physicians') && (
          <Chart
            title="Physicians (per 1,000 people)"
            data={data.physiciansPer1000}
            yDomain={[0, 8]}
            subtitle="Density of medical doctors. Strong proxy for healthcare system capacity."
            chartType="bar"
          />
        )}

        {show('hospitalBeds') && (
          <Chart
            title="Hospital Beds (per 1,000 people)"
            data={data.hospitalBeds}
            yDomain={[0, 15]}
            subtitle="Inpatient bed density - acute, chronic and psychiatric beds combined."
            chartType="bar"
          />
        )}

        {show('immunDPT') && (
          <Chart
            title="DPT Immunization (% of children 12-23 mo)"
            data={data.immunizationDPT}
            yDomain={[0, 100]}
            subtitle="Share of children aged 12-23 months who received Diphtheria-Pertussis-Tetanus vaccinations."
            chartType="line"
          />
        )}

        {show('immunMeasles') && (
          <Chart
            title="Measles Immunization (% of children 12-23 mo)"
            data={data.immunizationMeasles}
            yDomain={[0, 100]}
            subtitle="Share of children aged 12-23 months who received measles vaccination."
            chartType="line"
          />
        )}

        {show('under5Mortality') && (
          <Chart
            title="Under-5 Mortality (per 1,000 live births)"
            data={data.under5Mortality}
            yDomain={[0, 150]}
            subtitle="Probability per 1,000 that a newborn dies before age 5. Lower is better."
            chartType="line"
          />
        )}

        {show('maternalMortality') && (
          <Chart
            title="Maternal Mortality (per 100,000 live births)"
            data={data.maternalMortality}
            yDomain={[0, 1000]}
            subtitle="Deaths of women during pregnancy or within 42 days of termination, per 100,000 live births."
            chartType="line"
          />
        )}

        {show('totalRents') && (
          <Chart
            title="Total Natural Resource Rents (% of GDP)"
            data={data.totalResourceRents}
            yDomain={[0, 50]}
            subtitle="Sum of oil, natural gas, coal, mineral and forest rents as a share of GDP. High values flag resource dependence."
            chartType="area"
          />
        )}

        {show('oilRents') && (
          <Chart
            title="Oil Rents (% of GDP)"
            data={data.oilRents}
            yDomain={[0, 50]}
            subtitle="Difference between crude oil production value and production costs, as a share of GDP."
            chartType="area"
          />
        )}

        {show('mineralRents') && (
          <Chart
            title="Mineral Rents (% of GDP)"
            data={data.mineralRents}
            yDomain={[0, 25]}
            subtitle="Difference between value of mineral output and production costs, as a share of GDP."
            chartType="area"
          />
        )}

        {show('incomeTop10') && (
          <Chart
            title="Income Share Held by Top 10% (%)"
            data={data.incomeShareTop10}
            yDomain={[15, 55]}
            subtitle="Share of national income held by the wealthiest 10% of the population."
            chartType="bar"
          />
        )}

        {show('incomeBottom40') && (
          <Chart
            title="Income Share Held by Bottom 40% (%)"
            data={data.incomeShareBottom40}
            yDomain={[5, 30]}
            subtitle="Share of national income held by the poorest 40% of the population."
            chartType="bar"
            methodology={{
              slug: 'income-share-bottom-40',
              title: 'Income share of bottom 40%',
              description:
                'World Bank publishes income shares by quintile (bottom 20%, second 20%, ..., top 20%). We add the two poorest quintiles to reconstruct the bottom 40% share, since WB does not publish that boundary directly.',
              formula: 'bottom40 = SI.DST.FRST.20 + SI.DST.02ND.20',
              inputs: [
                'Poorest quintile share — WB SI.DST.FRST.20',
                'Second quintile share — WB SI.DST.02ND.20',
              ],
            }}
          />
        )}

        {show('palma') && (
          <Chart
            title="Palma Ratio (Top 10% / Bottom 40%)"
            data={data.palmaRatio}
            yDomain={[0, 8]}
            subtitle="Income share of the richest 10% divided by the poorest 40%. Higher values indicate sharper inequality."
            chartType="line"
            methodology={{
              slug: 'palma-ratio',
              title: 'Palma ratio',
              description:
                'Ratio of the income share of the richest 10% to the poorest 40%. Cobham & Sumner argue this ratio is more informative than Gini because most inequality-change happens at the extremes.',
              formula: 'palma = top10 / (bottom20 + secondBottom20)',
              inputs: [
                'Top 10% share — WB SI.DST.10TH.10',
                'Bottom 40% share — sum of SI.DST.FRST.20 + SI.DST.02ND.20',
              ],
            }}
          />
        )}

        {show('externalDebt') && (
          <Chart
            title="External Debt Stocks (% of GNI)"
            data={data.externalDebt}
            yDomain={[0, 250]}
            subtitle="Total external debt owed to non-residents as a share of Gross National Income. Reported for developing economies."
            chartType="area"
          />
        )}

        {show('reer') && (
          <Chart
            title="Real Effective Exchange Rate (Index, 2010 = 100)"
            data={data.reer}
            yDomain={[60, 160]}
            subtitle="Trade-weighted, inflation-adjusted exchange rate index. Above 100 = currency stronger than 2010 baseline."
            chartType="line"
          />
        )}

        {show('pm25') && (
          <Chart
            title="PM2.5 Air Pollution (µg/m³)"
            data={data.pm25}
            yDomain={[0, 120]}
            subtitle="Mean annual exposure to PM2.5 fine particulate matter. WHO 2021 guideline = 5 µg/m³."
            chartType="bar"
          />
        )}

        {show('houseRealPrice') && (
          <Chart
            title="Real House Price Index (BIS, 2010 = 100)"
            data={data.houseRealPriceIndex}
            yDomain={[20, 220]}
            subtitle="Nominal house prices deflated by consumer prices. Values above 100 = real housing is more expensive than 2010. Source: BIS Selected Property Prices via FRED."
            chartType="line"
          />
        )}

        {show('houseNominalPrice') && (
          <Chart
            title="Nominal House Price Index (BIS, 2010 = 100)"
            data={data.houseNominalPriceIndex}
            yDomain={[0, 300]}
            subtitle="Nominal residential property price index. Gap between this and the real index reflects cumulative inflation. Source: BIS Selected Property Prices via FRED."
            chartType="line"
          />
        )}
      </div>

      <div className="mt-6 sm:mt-8 mb-4 space-y-4 sm:space-y-6">
        {currentTopic && (
          <section>
            <h2 className="text-base sm:text-lg font-semibold mb-2">Other indicator topics</h2>
            {topicLinks}
          </section>
        )}
        <section
          className={`p-4 sm:p-6 rounded-lg border ${
            isDarkMode ? 'bg-gray-900 border-gray-700' : 'bg-white border-gray-200'
          }`}
        >
          <h2 className="text-lg sm:text-xl font-bold mb-3">Where these numbers come from</h2>
          <div className="space-y-3 text-sm sm:text-base text-gray-700 dark:text-gray-200">
            <p>
              Most series are annual figures from the World Bank&apos;s World Development Indicators. Policy rates
              come from the Bank for International Settlements (euro-area members use the ECB rate from the year
              they joined the euro), long-term rates from the OECD, government debt gaps are filled from the IMF
              World Economic Outlook, and US gaps from the Federal Reserve Bank of St. Louis (FRED).
            </p>
            <p>
              A scheduled job downloads every series once a day and publishes it as a fixed snapshot, so each
              page shows the same numbers to every reader. Official statistics are released with a lag: the
              latest year shown for a series is the latest year its publisher has released, not the current
              year.
            </p>
            <p>
              <Link href="/methodology" className="text-blue-600 dark:text-blue-400 underline hover:no-underline">
                Read the full methodology
              </Link>{' '}
              for indicator definitions, transformations and known gaps.
            </p>
          </div>
        </section>
        <AdSense show={hasData} />
      </div>
    </div>
  );
};

export default GlobalInterestRateApp; 