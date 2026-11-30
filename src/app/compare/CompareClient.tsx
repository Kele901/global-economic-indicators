'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import CountryComparisonDashboard from '../components/CountryComparisonDashboard';
import AdSense from '../components/AdSense';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import type { CountryData } from '../services/worldbank';

const CountryRankBump = dynamic(() => import('../components/CountryRankBump'), { ssr: false });
const MetricSparklineGrid = dynamic(() => import('../components/MetricSparklineGrid'), { ssr: false });

type CompareData = ComponentProps<typeof CountryComparisonDashboard>['data'];

interface Props {
  data: CompareData;
  countryCount: number;
  snapshotLabel: string;
}

export default function CompareClient({ data, countryCount, snapshotLabel }: Props) {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const scanData = data as unknown as Record<string, CountryData[]>;

  return (
    <div className={`min-h-screen transition-colors duration-200 ${isDarkMode ? 'dark bg-gray-900 text-white' : 'bg-gray-50 text-gray-900'}`}>
      <div className="w-full max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className={`text-xl sm:text-2xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Economic Indicators Comparison</h1>
            <p className={`text-sm mt-1 leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              Put up to four of the {countryCount} tracked economies side by side across growth, prices, jobs,
              public finances, trade and development indicators.
            </p>
            <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-500' : 'text-gray-500'}`}>{snapshotLabel}.</p>
          </div>
          <ThemeToggle isDarkMode={isDarkMode} />
        </div>

        <div className={`rounded-xl border p-4 sm:p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h2 className={`text-lg sm:text-xl font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>How to use the comparison</h2>
          <p className={`text-sm sm:text-base leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
            Pick countries and a time range, then read the charts and the head-to-head statistics below them. Further down,
            the ranking chart shows how all {countryCount} economies reshuffled over time on a single measure, and the
            small multiples show whether a pattern you spotted in four countries holds across the whole group.
          </p>
        </div>

        <AdSense show />

        <CountryComparisonDashboard data={data} isDarkMode={isDarkMode} />

        <div className="space-y-6">
          <CountryRankBump isDarkMode={isDarkMode} data={scanData} />
          <MetricSparklineGrid isDarkMode={isDarkMode} data={scanData} />
        </div>

        <AdSense show />

        <div className={`rounded-xl border p-4 sm:p-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
          <h2 className={`text-base sm:text-lg font-semibold mb-3 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>Reading cross-country comparisons</h2>
          <p className={`text-sm mb-3 leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            Differences in levels often reflect definitions as much as economics: unemployment is modelled by the ILO to
            make countries comparable, government debt mixes central and general government depending on the source,
            and GDP per capita uses purchasing-power parity so that prices are comparable across currencies.
          </p>
          <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            The series come from the World Bank&apos;s World Development Indicators, the IMF World Economic Outlook, the
            BIS, the OECD and FRED. The{' '}
            <Link href="/methodology" className="underline hover:no-underline">methodology page</Link> lists each
            source and how gaps are filled.
          </p>
        </div>
      </div>
    </div>
  );
}
