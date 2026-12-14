'use client';

import { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { fetchGlobalData, CountryData } from '../../services/worldbank';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_COLORS, type CountryKey } from '../../utils/countryMappings';
import { getMetricByKey, formatMetricValue } from '../../utils/metricCategories';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import SocialShareMenu from '../../components/SocialShareMenu';
import { slugify } from '../../lib/share';
import { resolveCountryList, resolveMetricKey } from '../../utils/embedKeys';

export default function EmbedChartClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const chartType = params?.type as string || 'chart';

  const rawMetric = searchParams?.get('metric') || 'gdpGrowth';
  const metric = resolveMetricKey(rawMetric) ?? rawMetric;
  const countriesParam = searchParams?.get('countries') || 'USA,UK';
  const { keys: countries, unknown: unknownCountries } = useMemo(() => resolveCountryList(countriesParam), [countriesParam]);
  const periodParam = searchParams?.get('period') || '10';
  const period = parseInt(periodParam) || 10;
  const theme = searchParams?.get('theme') || 'light';

  const [data, setData] = useState<Record<string, CountryData[]> | null>(null);
  const [loading, setLoading] = useState(true);
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    fetchGlobalData().then(d => { setData(d as any); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  // Our own gallery and builder previews frame this page and carry their own share.
  useEffect(() => {
    try {
      setShowShare(window.top === window.self || window.top?.location.origin !== window.location.origin);
    } catch {
      setShowShare(true);
    }
  }, []);

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#374151' : '#e5e7eb';
  const axisColor = isDark ? '#9ca3af' : '#6b7280';
  const tooltipStyle = isDark
    ? { backgroundColor: '#1f2937', border: '1px solid #374151', color: '#fff', borderRadius: '8px' } as React.CSSProperties
    : { backgroundColor: '#fff', border: '1px solid #e5e7eb', color: '#111827', borderRadius: '8px' } as React.CSSProperties;

  const metricDef = getMetricByKey(metric);
  const title = metricDef?.label || metric;

  const chartData = useMemo(() => {
    if (!data) return [];
    const series = data[metric];
    if (!series) return [];
    const currentYear = new Date().getFullYear();
    const startYear = period > 0 ? currentYear - period : 0;
    return series.filter(r => Number(r.year) >= startYear).map(row => {
      const point: Record<string, number | string> = { year: row.year };
      countries.forEach(ck => {
        const raw = row[ck];
        if (raw === null || raw === undefined || raw === '') return;
        const v = Number(raw);
        if (Number.isFinite(v)) point[ck] = v;
      });
      return point;
    });
  }, [data, metric, countries, period]);

  const missing = useMemo(() => {
    const noData = countries.filter(ck => !chartData.some(p => p[ck] !== undefined)).map(ck => COUNTRY_DISPLAY_NAMES[ck]);
    return [...unknownCountries, ...noData];
  }, [countries, chartData, unknownCountries]);

  if (loading) {
    return (
      <div className={`flex items-center justify-center h-[300px] ${isDark ? 'bg-gray-900 text-gray-400' : 'bg-white text-gray-500'}`}>
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div id={slugify(title)} className={`p-3 ${isDark ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
      <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {showShare && (
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <SocialShareMenu title={title} isDarkMode={isDark} iconOnly />
          </div>
        )}
      </div>
      <div className="h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 15, left: 5, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis dataKey="year" stroke={axisColor} tick={{ fontSize: 10 }} />
            <YAxis stroke={axisColor} tick={{ fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: '10px' }} />
            {countries.map((ck, i) => (
              <Line key={ck} type="monotone" dataKey={ck}
                name={COUNTRY_DISPLAY_NAMES[ck]}
                stroke={COUNTRY_COLORS[ck] || ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b'][i % 4]}
                dot={false} strokeWidth={2} connectNulls />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {!metricDef && (
        <p className={`mt-1 text-[11px] ${isDark ? 'text-amber-300' : 'text-amber-700'}`}>Unknown metric &ldquo;{rawMetric}&rdquo;.</p>
      )}
      {metricDef && missing.length > 0 && (
        <p className={`mt-1 text-[11px] ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>No data for {missing.join(', ')}.</p>
      )}
    </div>
  );
}
