'use client';

import { useMemo } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CASE_BY_SLUG, CASES, FACTOR_BY_ID, GROUP_COLORS, LINK_BY_ID, caseCountryName, type CaseStudy } from '../../services/dominoCurated';
import { DirectionBadge, EvidenceBadge, SourceList, Tabs, tone, type DominoAnnualData } from './shared';

const PALETTE = ['#7c3aed', '#d97706', '#0284c7', '#dc2626', '#059669'];

function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

interface ChartSeries {
  key: string;
  label: string;
  axis: 'left' | 'right';
}

function chartData(c: CaseStudy, data: DominoAnnualData) {
  const ch = c.chart;
  const series: ChartSeries[] = ch.series.map((s, i) => ({ key: `s${i}`, label: s.label, axis: 'left' }));
  const curatedKeys = Object.keys(ch.curatedLabels ?? {});
  const dual = ch.unit.includes('/') && curatedKeys.length > 1;
  curatedKeys.forEach((k, i) => series.push({ key: k, label: ch.curatedLabels![k], axis: dual && i > 0 ? 'right' : 'left' }));
  const rows: Record<string, number | null>[] = [];
  for (let y = ch.from; y <= ch.to; y++) {
    const row: Record<string, number | null> = { year: y };
    ch.series.forEach((s, i) => {
      const hit = data[s.metric]?.find(r => r.year === y);
      const v = hit?.[s.country];
      row[`s${i}`] = typeof v === 'number' && Number.isFinite(v) ? +v.toFixed(2) : null;
    });
    const cur = ch.curated?.find(p => p.year === y);
    for (const k of curatedKeys) row[k] = cur?.values[k] ?? null;
    rows.push(row);
  }
  return { rows, series, dual };
}

interface Props {
  isDarkMode: boolean;
  data: DominoAnnualData;
  caseSlug: string;
  setCaseSlug: (slug: string) => void;
  onOpenFactor: (id: string) => void;
}

export default function CaseStudies({ isDarkMode, data, caseSlug, setCaseSlug, onOpenFactor }: Props) {
  const t = tone(isDarkMode);
  const c = CASE_BY_SLUG[caseSlug] ?? CASES[0];
  const era = c.era;
  const list = CASES.filter(x => x.era === era);
  const { rows, series, dual } = useMemo(() => chartData(c, data), [c, data]);
  const hasData = rows.some(r => series.some(s => r[s.key] !== null));
  const leftUnit = dual ? c.chart.unit.split('/')[0].trim() : c.chart.unit;
  const rightUnit = dual ? c.chart.unit.split('/')[1]?.trim() : '';

  return (
    <div>
      <Tabs
        id="domino-cases"
        label="Case study era"
        value={era}
        onChange={v => setCaseSlug(CASES.find(x => x.era === v)!.slug)}
        isDarkMode={isDarkMode}
        tabs={[
          { value: 'recent', label: `Recent (${CASES.filter(x => x.era === 'recent').length})` },
          { value: 'historical', label: `Historical (${CASES.filter(x => x.era === 'historical').length})` },
        ]}
      />
      <div id="domino-cases-panel" role="tabpanel" aria-labelledby={`domino-cases-tab-${era}`}>
        <div role="group" aria-label="Choose a case study" className="mb-4 flex flex-wrap gap-1.5">
          {list.map(x => (
            <button
              key={x.slug}
              type="button"
              aria-pressed={x.slug === c.slug}
              onClick={() => setCaseSlug(x.slug)}
              className={`rounded-full border px-3 py-1 text-sm transition-colors ${x.slug === c.slug ? t.chipOn : t.chip}`}
            >
              {x.title}
            </button>
          ))}
        </div>

        <div className={`rounded-xl border p-4 sm:p-5 ${t.card}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-3xl">
              <h3 className={`text-xl font-bold ${t.textPrimary}`}>{c.title}</h3>
              <p className={`mt-0.5 text-xs ${t.textMuted}`}>
                {c.period} · {c.countries.map(caseCountryName).join(', ')}
              </p>
              <p className={`mt-2 text-sm ${t.textSec}`}>{c.summary}</p>
            </div>
            <DirectionBadge direction={c.direction} isDarkMode={isDarkMode} />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <h4 className={`mb-3 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>Timeline</h4>
              <ol className={`relative space-y-3 border-l pl-4 ${t.border}`}>
                {c.events.map(e => {
                  const f = e.factor ? FACTOR_BY_ID[e.factor] : null;
                  return (
                    <li key={e.date + e.text} className="relative">
                      <span
                        aria-hidden
                        className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 ${isDarkMode ? 'border-gray-800' : 'border-white'}`}
                        style={{ backgroundColor: f ? GROUP_COLORS[f.group] : isDarkMode ? '#6b7280' : '#9ca3af' }}
                      />
                      <time dateTime={e.date} className={`block text-[11px] font-semibold tabular-nums ${t.textMuted}`}>
                        {formatDate(e.date)}
                      </time>
                      <p className={`text-sm ${t.textSec}`}>{e.text}</p>
                      {f && (
                        <button
                          type="button"
                          onClick={() => onOpenFactor(f.id)}
                          className="mt-0.5 rounded-full border px-2 py-0 text-[11px] hover:underline"
                          style={{ borderColor: GROUP_COLORS[f.group], color: GROUP_COLORS[f.group] }}
                        >
                          {f.label}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="lg:col-span-3">
              <h4 className={`mb-1 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>{c.chart.title}</h4>
              <p className={`mb-2 text-[11px] ${t.textMuted}`}>Annual figures, {c.chart.unit}. Dashed lines mark the key events.</p>
              {hasData ? (
                <div className="h-72" role="img" aria-label={`${c.chart.title}, ${c.chart.from} to ${c.chart.to}`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={rows} margin={{ top: 18, right: dual ? 8 : 16, bottom: 0, left: -8 }}>
                      <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
                      <XAxis dataKey="year" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={48} />
                      {dual && <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={40} />}
                      <Tooltip
                        contentStyle={t.tooltip}
                        formatter={(v: number, name: string) => {
                          const s = series.find(x => x.label === name);
                          const unit = s?.axis === 'right' ? rightUnit : leftUnit;
                          return [`${v}${unit === '%' ? '%' : unit === 'millions' ? ' million' : ` ${unit}`}`, name];
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {c.chart.markers.map(m => (
                        <ReferenceLine
                          key={m.year + m.label}
                          x={m.year}
                          yAxisId="left"
                          stroke={isDarkMode ? '#a78bfa' : '#7c3aed'}
                          strokeDasharray="4 3"
                          label={{ value: m.label, position: 'top', fontSize: 10, fill: isDarkMode ? '#c4b5fd' : '#6d28d9' }}
                        />
                      ))}
                      {series.map((s, i) => (
                        <Line
                          key={s.key}
                          yAxisId={s.axis}
                          type="monotone"
                          dataKey={s.key}
                          name={s.label}
                          stroke={PALETTE[i % PALETTE.length]}
                          strokeWidth={2}
                          dot={{ r: 2.5 }}
                          connectNulls
                          isAnimationActive={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className={`text-sm ${t.textMuted}`}>No annual data available for this window.</p>
              )}
              {c.chart.note && <p className={`mt-2 text-[11px] ${t.textMuted}`}>{c.chart.note}</p>}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className={`rounded-lg border p-3 ${t.inset}`}>
              <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>Lessons</h4>
              <ul className={`list-disc space-y-1.5 pl-4 text-sm ${t.textSec}`}>
                {c.lessons.map(l => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <div className={`rounded-lg border p-3 ${t.inset}`}>
              <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>What the simple story leaves out</h4>
              <ul className={`list-disc space-y-1.5 pl-4 text-sm ${t.textSec}`}>
                {c.counterpoints.map(l => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4">
            <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>Links from the map at work here</h4>
            <ul className="flex flex-wrap gap-2">
              {c.links.map(id => {
                const l = LINK_BY_ID[id];
                if (!l) return null;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => onOpenFactor(l.from)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs ${t.chip}`}
                    >
                      <span>{l.summary}</span>
                      <EvidenceBadge evidence={l.evidence} isDarkMode={isDarkMode} className="shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className={`mt-4 border-t pt-3 ${t.border}`}>
            <h4 className={`mb-1 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>Sources</h4>
            <SourceList sources={c.sources} isDarkMode={isDarkMode} />
            <p className={`mt-2 text-[11px] ${t.textMuted}`}>Last reviewed {c.lastReviewed}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
