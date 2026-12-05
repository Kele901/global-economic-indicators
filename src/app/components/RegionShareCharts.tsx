'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { CONTINENTS, CONTINENT_COLORS, yearLabel, type ShareRow } from '../lib/gravity';

interface Props {
  shares: ShareRow[];
  illustrative: ShareRow[];
}

const ILL = 'ill_';

function Chart({
  data,
  domain,
  ticks,
  withIllustrative,
  title,
  dark,
}: {
  data: Record<string, number>[];
  domain: [number, number];
  ticks: number[];
  withIllustrative: boolean;
  title: string;
  dark: boolean;
}) {
  const axis = dark ? '#9ca3af' : '#4b5563';
  const grid = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  return (
    <figure>
      <figcaption className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">{title}</figcaption>
      <div className="h-[260px] sm:h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid stroke={grid} vertical={false} />
            <XAxis
              dataKey="year"
              type="number"
              domain={domain}
              ticks={ticks}
              tickFormatter={yearLabel}
              tick={{ fontSize: 12, fill: axis }}
              stroke={axis}
              allowDataOverflow
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={v => `${v}%`}
              tick={{ fontSize: 12, fill: axis }}
              stroke={axis}
              width={44}
            />
            <Tooltip
              labelFormatter={v => yearLabel(Number(v))}
              formatter={(value: number, name: string) => [
                `${value.toFixed(1)}%`,
                name.startsWith(ILL) ? `${name.slice(ILL.length)} (illustrative)` : name,
              ]}
              contentStyle={{
                backgroundColor: dark ? '#1f2937' : '#ffffff',
                border: `1px solid ${dark ? '#374151' : '#e5e7eb'}`,
                borderRadius: 8,
                color: dark ? '#e5e7eb' : '#111827',
                fontSize: 13,
              }}
              itemSorter={item => -(item.value as number)}
            />
            {withIllustrative &&
              CONTINENTS.map(c => (
                <Area
                  key={ILL + c}
                  dataKey={ILL + c}
                  type="linear"
                  stackId="ill"
                  stroke={CONTINENT_COLORS[c]}
                  strokeOpacity={0.4}
                  strokeDasharray="4 3"
                  fill={CONTINENT_COLORS[c]}
                  fillOpacity={0.25}
                  isAnimationActive={false}
                />
              ))}
            {CONTINENTS.map(c => (
              <Area
                key={c}
                dataKey={c}
                type="linear"
                stackId="data"
                stroke={CONTINENT_COLORS[c]}
                fill={CONTINENT_COLORS[c]}
                fillOpacity={0.75}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}

export default function RegionShareCharts({ shares, illustrative }: Props) {
  const [dark] = useLocalStorage('isDarkMode', false);
  const latest = shares[shares.length - 1].year;

  const pick = (row: ShareRow, prefix = '') =>
    Object.fromEntries([['year', row.year], ...CONTINENTS.map(c => [prefix + c, row[c]])]) as Record<string, number>;

  const first = shares.find(s => s.year === 1)!;
  const early = [
    ...illustrative.map(r => pick(r, ILL)),
    { ...pick(first), ...pick(first, ILL) },
    ...shares.filter(s => s.year > 1 && s.year <= 1820).map(r => pick(r)),
  ];
  const modern = shares.filter(s => s.year >= 1820).map(r => pick(r));

  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700 dark:text-gray-300" aria-label="Legend">
        {CONTINENTS.map(c => (
          <li key={c} className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: CONTINENT_COLORS[c] }} aria-hidden />
            {c}
          </li>
        ))}
      </ul>
      <div className="grid gap-8 lg:grid-cols-2">
        <Chart
          title="2000 BCE to 1820"
          data={early}
          domain={[-2000, 1820]}
          ticks={[-2000, -1000, 1, 1000, 1500, 1820]}
          withIllustrative
          dark={dark}
        />
        <Chart
          title={`1820 to ${latest}`}
          data={modern}
          domain={[1820, latest]}
          ticks={[1820, 1870, 1913, 1950, 1980, 2000, latest].filter(t => t <= latest)}
          withIllustrative={false}
          dark={dark}
        />
      </div>
      <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
        The faded, dashed part before 1 CE is illustrative only: there are no GDP estimates for that period. Points
        between benchmark years are joined with straight lines, not estimated.
      </p>
    </div>
  );
}
