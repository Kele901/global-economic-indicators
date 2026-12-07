'use client';

import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { CURATED_LAST_UPDATED, FUEL_REFORMS, SRC, TRUST_OECD_AVERAGE, TRUST_READINGS } from '../../services/dominoCurated';
import { WAGES_2023 } from '../../services/laborCurated';
import { POLITICS_BY_KEY } from '../../services/politicsCurated';
import { COUNTRY_COLORS, COUNTRY_DISPLAY_NAMES, COUNTRY_KEYS, ISO3_TO_COUNTRY, type CountryKey } from '../../utils/countryMappings';
import { POPULIST_COUNTRIES, incumbentSwing, latestMisery, miseryIndex, populistShare } from '../../utils/domino/measures';
import type { DominoSnapshot } from '../../lib/dominoSnapshot';
import { Card, CardTitle, SourceList, Tabs, correlation, fmt, signed, tone, type DominoAnnualData } from './shared';

export type EconTab = 'misery' | 'wages' | 'food' | 'populism';

const THIS_YEAR = Number(CURATED_LAST_UPDATED.slice(0, 4));
const DEMOCRACY = new Set(['liberal-democracy', 'electoral-democracy']);
const name = (k: CountryKey) => COUNTRY_DISPLAY_NAMES[k];

interface Props {
  isDarkMode: boolean;
  data: DominoAnnualData;
  snap: DominoSnapshot | null;
  tab: EconTab;
  setTab: (t: EconTab) => void;
  country: CountryKey | null;
}

export default function EconToPolitics({ isDarkMode, data, snap, tab, setTab, country }: Props) {
  return (
    <div>
      <Tabs
        id="domino-econ"
        label="Economy to politics measures"
        value={tab}
        onChange={setTab}
        isDarkMode={isDarkMode}
        tabs={[
          { value: 'misery', label: 'Misery and the vote' },
          { value: 'wages', label: 'Real wages' },
          { value: 'food', label: 'Food, fuel and unrest' },
          { value: 'populism', label: 'Populism and trust' },
        ]}
      />
      <div id="domino-econ-panel" role="tabpanel" aria-labelledby={`domino-econ-tab-${tab}`}>
        {tab === 'misery' && <MiseryPanel isDarkMode={isDarkMode} data={data} />}
        {tab === 'wages' && <WagesPanel isDarkMode={isDarkMode} />}
        {tab === 'food' && <FoodPanel isDarkMode={isDarkMode} snap={snap} country={country} />}
        {tab === 'populism' && <PopulismPanel isDarkMode={isDarkMode} />}
      </div>
    </div>
  );
}

// ── Misery index and incumbent swing ─────────────────────────────

function MiseryPanel({ isDarkMode, data }: { isDarkMode: boolean; data: DominoAnnualData }) {
  const t = tone(isDarkMode);
  const [showAll, setShowAll] = useState(false);

  const ranking = useMemo(() => {
    const rows = COUNTRY_KEYS.map(k => ({ key: k, m: latestMisery(miseryIndex(data.inflationRates, data.unemploymentRates, k), THIS_YEAR) }))
      .filter((r): r is { key: CountryKey; m: NonNullable<typeof r.m> } => !!r.m && r.m.year >= THIS_YEAR - 2)
      .sort((a, b) => b.m.misery - a.m.misery);
    return rows;
  }, [data]);
  // Scale to the runner-up so one hyperinflation doesn't flatten every other bar.
  const max = Math.max(10, (ranking[1]?.m.misery ?? ranking[0]?.m.misery ?? 10) * 1.15);

  const scatter = useMemo(() => {
    const pts: { x: number; y: number; label: string; detail: string }[] = [];
    for (const k of COUNTRY_KEYS) {
      if (!DEMOCRACY.has(POLITICS_BY_KEY[k]?.system.regime ?? '')) continue;
      const misery = miseryIndex(data.inflationRates, data.unemploymentRates, k);
      const at = (y: number) => misery.find(p => p.year === y)?.misery;
      for (const s of incumbentSwing(k)) {
        if (s.year < 1995) continue;
        const now = at(s.year - 1);
        const before = at(s.year - 4);
        if (now === undefined || before === undefined) continue;
        pts.push({
          x: +(now - before).toFixed(1),
          y: s.swing,
          label: `${name(k)} ${s.year}`,
          detail: `${s.party}: ${s.prevPct}% to ${s.pct}%`,
        });
      }
    }
    return pts;
  }, [data]);
  const r = correlation(scatter.map(p => p.x), scatter.map(p => p.y));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card isDarkMode={isDarkMode} id="measure-misery">
        <CardTitle
          isDarkMode={isDarkMode}
          title="The misery index"
          sub="Inflation plus unemployment, latest year. Arthur Okun's rough gauge of economic pain."
        />
        <ol className="space-y-1.5">
          {(showAll ? ranking : ranking.slice(0, 15)).map((row, i) => (
            <li key={row.key} className="grid grid-cols-[1.5rem_7.5rem_1fr_5.5rem] items-center gap-2 text-xs">
              <span className={`tabular-nums ${t.textMuted}`}>{i + 1}</span>
              <span className={`truncate ${t.textPrimary}`}>{name(row.key)}</span>
              <span className="relative flex h-3 overflow-hidden rounded-sm" title={`Inflation ${fmt(row.m.inflation)}%, unemployment ${fmt(row.m.unemployment)}%`}>
                {row.m.misery > max ? (
                  <>
                    <span className="bg-rose-500" style={{ width: '100%' }} />
                    <span aria-hidden className={`absolute right-3 top-0 h-full w-1.5 skew-x-[-20deg] ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`} />
                  </>
                ) : (
                  <>
                    <span className="bg-rose-500" style={{ width: `${(Math.max(0, row.m.inflation) / max) * 100}%` }} />
                    <span className="bg-sky-500" style={{ width: `${(row.m.unemployment / max) * 100}%` }} />
                  </>
                )}
              </span>
              <span className={`text-right tabular-nums ${t.textSec}`}>
                {fmt(row.m.misery, 1)}
                <span className={`ml-1 ${t.textMuted}`}>({row.m.year})</span>
              </span>
            </li>
          ))}
        </ol>
        <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] ${t.textMuted}`}>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><span aria-hidden className="h-2 w-3 bg-rose-500" />Inflation</span>
            <span className="inline-flex items-center gap-1"><span aria-hidden className="h-2 w-3 bg-sky-500" />Unemployment</span>
          </span>
          {ranking.length > 15 && (
            <button type="button" className={t.link} onClick={() => setShowAll(s => !s)}>
              {showAll ? 'Show top 15' : `Show all ${ranking.length}`}
            </button>
          )}
        </div>
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          {ranking[0] && ranking[0].m.misery > max ? `${name(ranking[0].key)}'s bar is cut short to keep the others readable. ` : ''}
          Source: World Bank and IMF annual inflation and unemployment, from the site&apos;s daily snapshot.
        </p>
      </Card>

      <Card isDarkMode={isDarkMode} id="measure-swing">
        <CardTitle
          isDarkMode={isDarkMode}
          title="Rising misery and the governing party's vote"
          sub="Each dot is a national election in a country that is a democracy today, since 1995."
        />
        <div className="h-72" role="img" aria-label={`Scatter of ${scatter.length} elections: change in the misery index before the vote against the change in the governing party's vote share`}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, bottom: 22, left: -6 }}>
              <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                name="Change in misery"
                tick={{ fontSize: 11, fill: t.axis }}
                stroke={t.grid}
                label={{ value: 'Change in misery index over the 3 years before the vote (points)', position: 'insideBottom', offset: -12, fontSize: 10, fill: t.axis }}
              />
              <YAxis type="number" dataKey="y" name="Swing" unit="" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
              <ZAxis range={[36, 36]} />
              <ReferenceLine y={0} stroke={t.axis} />
              <ReferenceLine x={0} stroke={t.axis} />
              <Tooltip
                contentStyle={t.tooltip}
                cursor={{ strokeDasharray: '3 3' }}
                content={({ payload }) => {
                  const p = payload?.[0]?.payload as (typeof scatter)[number] | undefined;
                  if (!p) return null;
                  return (
                    <div style={t.tooltip} className="px-2 py-1.5">
                      <div className="font-semibold">{p.label}</div>
                      <div>{p.detail}</div>
                      <div>Swing {signed(p.y)} points; misery {signed(p.x)}</div>
                    </div>
                  );
                }}
              />
              <Scatter data={scatter} fill={isDarkMode ? '#a78bfa' : '#7c3aed'} fillOpacity={0.7} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className={`mt-2 text-xs ${t.textSec}`}>
          Correlation across {scatter.length} elections: <span className="font-semibold tabular-nums">r = {fmt(r, 2)}</span>. Governing parties lose
          votes at most elections whatever the economy does (the cost of ruling), but the losses tend to be larger when misery has risen. This is a
          correlation, not a controlled estimate.
        </p>
        <p className={`mt-1 text-[11px] ${t.textMuted}`}>
          Swing is the change in the vote share of the party that held power on 1 January of the election year, against the previous vote of the
          same kind. Contested votes and parties that can&apos;t be matched are skipped. Research:{' '}
          <a className={t.link} href={SRC.lewisBeck.url} target="_blank" rel="noopener noreferrer">
            Lewis-Beck and Stegmaier
          </a>
          .
        </p>
      </Card>
    </div>
  );
}

// ── Real wages ─────────────────────────────────────────────────────

function WagesPanel({ isDarkMode }: { isDarkMode: boolean }) {
  const t = tone(isDarkMode);
  const pts = useMemo(() => {
    const out: { x: number; y: number; label: string; tag: string; detail: string }[] = [];
    for (const w of WAGES_2023) {
      const key = ISO3_TO_COUNTRY[w.code];
      if (!key) continue;
      const s = incumbentSwing(key).filter(v => v.year >= 2022 && v.year <= THIS_YEAR)[0];
      if (!s) continue;
      const label = name(key);
      const outlier = Math.abs(w.realWageGrowth2019to2023Pct) > 4 || Math.abs(s.swing) > 12;
      out.push({
        x: w.realWageGrowth2019to2023Pct,
        y: s.swing,
        label,
        tag: outlier ? label : '',
        detail: `${s.year} ${s.type}: ${s.party} ${s.prevPct}% to ${s.pct}%`,
      });
    }
    return out.sort((a, b) => a.x - b.x);
  }, []);
  const r = correlation(pts.map(p => p.x), pts.map(p => p.y));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card isDarkMode={isDarkMode} className="lg:col-span-2" id="measure-wages">
        <CardTitle
          isDarkMode={isDarkMode}
          title="The cost-of-living elections"
          sub="Real wage growth from 2019 to 2023 against the governing party's swing at the first national election from 2022 on."
        />
        <div className="h-80" role="img" aria-label={`Scatter of ${pts.length} countries: real wage growth 2019 to 2023 against incumbent swing`}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 24, bottom: 22, left: -6 }}>
              <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                tick={{ fontSize: 11, fill: t.axis }}
                stroke={t.grid}
                label={{ value: 'Real wage growth 2019–2023 (%)', position: 'insideBottom', offset: -12, fontSize: 10, fill: t.axis }}
              />
              <YAxis type="number" dataKey="y" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
              <ZAxis range={[48, 48]} />
              <ReferenceLine y={0} stroke={t.axis} />
              <ReferenceLine x={0} stroke={t.axis} />
              <Tooltip
                content={({ payload }) => {
                  const p = payload?.[0]?.payload as (typeof pts)[number] | undefined;
                  if (!p) return null;
                  return (
                    <div style={t.tooltip} className="px-2 py-1.5">
                      <div className="font-semibold">{p.label}</div>
                      <div>{p.detail}</div>
                      <div>Real wages {signed(p.x)}%; swing {signed(p.y)} points</div>
                    </div>
                  );
                }}
              />
              <Scatter data={pts} fill={isDarkMode ? '#fbbf24' : '#d97706'} isAnimationActive={false}>
                <LabelList dataKey="tag" position="top" fontSize={10} fill={t.axis} />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className={`mt-2 text-xs ${t.textSec}`}>
          {pts.length} countries; <span className="font-semibold tabular-nums">r = {fmt(r, 2)}</span>.{' '}
          {pts.filter(p => p.y < 0).length} of {pts.length} governing parties lost vote share.{' '}
          {r !== null && Math.abs(r) < 0.3
            ? 'Across these countries the link with wages is weak: incumbents lost ground whether or not pay kept up with prices.'
            : r !== null && r > 0
              ? 'Governing parties tended to lose more where real wages fell further, though with this few countries the pattern is fragile.'
              : 'With this few countries the pattern is fragile.'}
        </p>
      </Card>
      <Card isDarkMode={isDarkMode}>
        <CardTitle isDarkMode={isDarkMode} title="Why real wages matter" />
        <p className={`text-sm ${t.textSec}`}>
          Real wages are pay after inflation: what a pay packet buys. In {WAGES_2023.filter(w => w.realWageGrowth2019to2023Pct < 0).length} of the{' '}
          {WAGES_2023.length} countries in the chart&apos;s source table they were lower in 2023 than in 2019, as prices outran pay. Voters feel that
          directly, and the cost of living dominated election campaigns from 2022 to 2024.
        </p>
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>Wage figures come from the Labour Ledger&apos;s OECD and ILO table.</p>
        <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.iloWages]} />
      </Card>
    </div>
  );
}

// ── Food, fuel and unrest ─────────────────────────────────────────

const COMMODITIES = [
  { key: 'food', label: 'FAO food index' },
  { key: 'cereals', label: 'Cereals' },
  { key: 'oils', label: 'Vegetable oils' },
  { key: 'wheat', label: 'Wheat ($/t)' },
  { key: 'brent', label: 'Brent ($/bbl)' },
] as const;

function FoodPanel({ isDarkMode, snap, country }: { isDarkMode: boolean; snap: DominoSnapshot | null; country: CountryKey | null }) {
  const t = tone(isDarkMode);
  const [commodity, setCommodity] = useState<(typeof COMMODITIES)[number]['key']>('food');
  const unrestKeys = useMemo(() => (snap?.unrest ? Object.keys(snap.unrest.data.series).sort((a, b) => (COUNTRY_DISPLAY_NAMES[a as CountryKey] ?? a).localeCompare(COUNTRY_DISPLAY_NAMES[b as CountryKey] ?? b)) : []), [snap]);
  const [unrestCountry, setUnrestCountry] = useState<string>(country ?? 'France');
  const shownCountry = unrestKeys.includes(unrestCountry) ? unrestCountry : unrestKeys[0];

  const monthly = useMemo(() => {
    if (!snap?.food) return [];
    const series = snap.food.data[commodity];
    if (!series) return [];
    const events = snap.unrest?.data.events ?? {};
    const counts = new Map<string, number>();
    for (const months of Object.values(events)) for (const m of months) counts.set(m, (counts.get(m) ?? 0) + 1);
    return series.points
      .filter(([d]) => d >= '2005-01')
      .map(([d, v]) => ({ month: d, price: v, unrest: d >= '2010-01' && snap.unrest ? counts.get(d) ?? 0 : null }));
  }, [snap, commodity]);

  const unrestSeries = useMemo(() => {
    if (!snap?.unrest || !shownCountry) return [];
    const ev = new Set(snap.unrest.data.events[shownCountry] ?? []);
    return snap.unrest.data.series[shownCountry].points.map(([d, v]) => ({ month: d, index: v, event: ev.has(d) ? v : null }));
  }, [snap, shownCountry]);

  const label = (k: string) => COUNTRY_DISPLAY_NAMES[k as CountryKey] ?? ({ SriLanka: 'Sri Lanka' } as Record<string, string>)[k] ?? k;

  return (
    <div className="space-y-4">
      <Card isDarkMode={isDarkMode} id="measure-food">
        <CardTitle
          isDarkMode={isDarkMode}
          title="World food prices and unrest"
          sub="Monthly prices (line) and the number of countries with a major unrest event flagged by the IMF's index (bars, from 2010; covers the site's countries plus Sri Lanka, Tunisia and Kazakhstan)."
          right={
            <select
              aria-label="Price series"
              className={`rounded-md border px-2 py-1 text-xs ${t.input}`}
              value={commodity}
              onChange={e => setCommodity(e.target.value as typeof commodity)}
            >
              {COMMODITIES.map(c => (
                <option key={c.key} value={c.key}>{c.label}</option>
              ))}
            </select>
          }
        />
        {!snap ? (
          <p className={`text-sm ${t.textMuted}`}>Loading monthly data…</p>
        ) : (
          <div className="h-72" role="img" aria-label="Monthly food or energy prices since 2005 with counts of countries in major unrest">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={monthly} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
                <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} minTickGap={40} tickFormatter={(d: string) => d.slice(0, 4)} />
                <YAxis yAxisId="p" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
                <YAxis yAxisId="u" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={28} />
                <ReferenceArea yAxisId="p" x1="2007-06" x2="2008-07" fill={isDarkMode ? '#f59e0b' : '#fde68a'} fillOpacity={isDarkMode ? 0.12 : 0.4} label={{ value: '2008 food crisis', position: 'insideTop', fontSize: 10, fill: t.axis }} />
                <ReferenceArea yAxisId="p" x1="2010-07" x2="2011-04" fill={isDarkMode ? '#f59e0b' : '#fde68a'} fillOpacity={isDarkMode ? 0.12 : 0.4} label={{ value: 'Arab Spring', position: 'insideTop', fontSize: 10, fill: t.axis }} />
                <ReferenceArea yAxisId="p" x1="2022-02" x2="2022-09" fill={isDarkMode ? '#f59e0b' : '#fde68a'} fillOpacity={isDarkMode ? 0.12 : 0.4} label={{ value: 'Ukraine war', position: 'insideTop', fontSize: 10, fill: t.axis }} />
                <Tooltip contentStyle={t.tooltip} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="u" dataKey="unrest" name="Countries with major unrest" fill={isDarkMode ? '#f87171' : '#fca5a5'} isAnimationActive={false} />
                <Line yAxisId="p" dataKey="price" name={COMMODITIES.find(c => c.key === commodity)!.label} stroke={isDarkMode ? '#fbbf24' : '#b45309'} dot={false} strokeWidth={2} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          {snap?.food?.source}. {snap?.unrest?.source}. Food price spikes raise the risk of unrest (strong evidence), but most spikes pass without
          upheaval: governments that cushion prices usually avoid it.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card isDarkMode={isDarkMode} id="measure-unrest">
          <CardTitle
            isDarkMode={isDarkMode}
            title="Unrest index by country"
            sub="IMF Reported Social Unrest Index: press coverage of unrest, scaled for each country. Dots mark months the IMF flags as major events."
            right={
              <select
                aria-label="Country"
                className={`rounded-md border px-2 py-1 text-xs ${t.input}`}
                value={shownCountry ?? ''}
                onChange={e => setUnrestCountry(e.target.value)}
              >
                {unrestKeys.map(k => (
                  <option key={k} value={k}>{label(k)}</option>
                ))}
              </select>
            }
          />
          {!snap ? (
            <p className={`text-sm ${t.textMuted}`}>Loading monthly data…</p>
          ) : (
            <div className="h-60" role="img" aria-label={`Monthly unrest index for ${label(shownCountry ?? '')}`}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={unrestSeries} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
                  <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} minTickGap={40} tickFormatter={(d: string) => d.slice(0, 4)} />
                  <YAxis tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
                  <Tooltip contentStyle={t.tooltip} />
                  <Line dataKey="index" name="Unrest index" stroke={isDarkMode ? '#f87171' : '#dc2626'} dot={false} strokeWidth={1.5} isAnimationActive={false} />
                  <Scatter dataKey="event" name="Major event" fill={isDarkMode ? '#fde68a' : '#7c2d12'} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className={`mt-2 text-[11px] ${t.textMuted}`}>
            Readings are comparable over time within a country, not across countries.{' '}
            <a className={t.link} href={SRC.rsui.url} target="_blank" rel="noopener noreferrer">
              Barrett and others (2020)
            </a>
            .
          </p>
        </Card>

        <Card isDarkMode={isDarkMode} id="measure-fuel">
          <CardTitle isDarkMode={isDarkMode} title="Fuel subsidy reforms and the reaction" sub="Cutting fuel subsidies saves money but is among the riskiest reforms a government can make." />
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {[...FUEL_REFORMS].sort((a, b) => b.date.localeCompare(a.date)).map(f => (
              <li key={f.country + f.date} className={`rounded-lg border p-2.5 text-xs ${t.inset}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-semibold ${t.textPrimary}`}>
                    {f.country} <span className={`font-normal ${t.textMuted}`}>{f.date.slice(0, 7)}</span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      f.outcome === 'kept'
                        ? isDarkMode ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-50 text-emerald-800'
                        : f.outcome === 'reversed'
                          ? isDarkMode ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-50 text-rose-800'
                          : isDarkMode ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {f.outcome === 'kept' ? 'Kept' : f.outcome === 'reversed' ? 'Reversed' : 'Partly reversed'}
                  </span>
                </div>
                <p className={`mt-1 ${t.textSec}`}>{f.change}</p>
                <p className={`mt-0.5 ${t.textMuted}`}>{f.reaction}</p>
                {f.cushion && <p className={`mt-0.5 ${t.textMuted}`}><span className="font-semibold">Cushion: </span>{f.cushion}</p>}
              </li>
            ))}
          </ul>
          <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.imfEnergy, SRC.imfFossil]} />
        </Card>
      </div>
    </div>
  );
}

// ── Populism and trust ────────────────────────────────────────────

const DEFAULT_POPULIST: CountryKey[] = ['Italy', 'France', 'Germany', 'Sweden', 'Spain'];

function PopulismPanel({ isDarkMode }: { isDarkMode: boolean }) {
  const t = tone(isDarkMode);
  const [picked, setPicked] = useState<CountryKey[]>(DEFAULT_POPULIST);
  const all = useMemo(() => Object.fromEntries(POPULIST_COUNTRIES.map(k => [k, populistShare(k).filter(p => p.year >= 1990)])) as Record<CountryKey, ReturnType<typeof populistShare>>, []);
  const latest = useMemo(
    () =>
      POPULIST_COUNTRIES.map(k => ({ key: k, p: all[k][all[k].length - 1] }))
        .filter(r => r.p)
        .sort((a, b) => b.p.share - a.p.share),
    [all],
  );
  const toggle = (k: CountryKey) => setPicked(p => (p.includes(k) ? p.filter(x => x !== k) : [...p, k]));
  const trust = [...TRUST_READINGS].sort((a, b) => b.pct - a.pct);
  const italyRise = useMemo(() => {
    const it = all.Italy ?? [];
    const from = it.filter(p => p.year <= 2008).slice(-1)[0];
    const peak = it.reduce<(typeof it)[number] | undefined>((m, p) => (!m || p.share > m.share ? p : m), undefined);
    return from && peak && peak.year > from.year ? { from, peak } : null;
  }, [all]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card isDarkMode={isDarkMode} className="lg:col-span-2" id="measure-populist">
        <CardTitle
          isDarkMode={isDarkMode}
          title="The populist vote"
          sub="Combined vote share of parties the PopuList classifies as populist, at each national election since 1990."
        />
        <div role="group" aria-label="Countries shown" className="mb-3 flex flex-wrap gap-1.5">
          {POPULIST_COUNTRIES.map(k => (
            <button
              key={k}
              type="button"
              aria-pressed={picked.includes(k)}
              onClick={() => toggle(k)}
              className={`rounded-full border px-2.5 py-0.5 text-xs ${picked.includes(k) ? t.chipOn : t.chip}`}
            >
              {name(k)}
            </button>
          ))}
        </div>
        <div className="h-72" role="img" aria-label={`Populist vote share since 1990 for ${picked.map(name).join(', ')}`}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart margin={{ top: 8, right: 12, bottom: 0, left: -8 }}>
              <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
              <XAxis type="number" dataKey="year" domain={[1990, THIS_YEAR]} allowDecimals={false} tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} />
              <YAxis unit="%" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
              <Tooltip contentStyle={t.tooltip} labelFormatter={(y: number) => String(y)} formatter={(v: number, n: string) => [`${v}%`, n]} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {picked.map(k => (
                <Line
                  key={k}
                  data={all[k]}
                  dataKey="share"
                  name={name(k)}
                  stroke={COUNTRY_COLORS[k]}
                  strokeWidth={2}
                  dot={{ r: 2.5 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
        <p className={`mt-2 text-xs ${t.textSec}`}>
          Financial crises are followed by a rise in the far-right vote of about 30% on average (Funke, Schularick and Trebesch).
          {italyRise && ` Italy shows how far populism can go: the populist parties' combined share rose from ${fmt(italyRise.from.share, 0)}% in ${italyRise.from.year} to ${fmt(italyRise.peak.share, 0)}% in ${italyRise.peak.year}, after the euro crisis.`}
        </p>
        <details className="mt-3">
          <summary className={`cursor-pointer text-xs ${t.link}`}>Latest populist share in all {latest.length} countries</summary>
          <table className={`mt-2 w-full text-xs ${t.textSec}`}>
            <thead>
              <tr className={t.textMuted}>
                <th scope="col" className="py-1 text-left font-medium">Country</th>
                <th scope="col" className="py-1 text-left font-medium">Election</th>
                <th scope="col" className="py-1 text-right font-medium">Share</th>
                <th scope="col" className="py-1 pl-3 text-left font-medium">Parties</th>
              </tr>
            </thead>
            <tbody>
              {latest.map(r => (
                <tr key={r.key} className={`border-t ${t.border}`}>
                  <td className="py-1">{name(r.key)}</td>
                  <td className="py-1">{r.p.year}</td>
                  <td className="py-1 text-right tabular-nums">{fmt(r.p.share)}%</td>
                  <td className="py-1 pl-3">{r.p.parties.map(p => `${p.name} ${p.pct}%`).join(', ') || '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.popuList, SRC.funke2016]} />
      </Card>

      <Card isDarkMode={isDarkMode} id="measure-trust">
        <CardTitle isDarkMode={isDarkMode} title="Trust in national government" sub="Share with high or moderately high trust, OECD Trust Survey 2023." />
        <ol className="space-y-1">
          {trust.map(r => (
            <li key={r.key} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-xs">
              <span className={`truncate ${t.textPrimary}`}>{name(r.key)}</span>
              <span className={`relative h-2.5 rounded-sm ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`}>
                <span className="absolute inset-y-0 left-0 rounded-sm bg-violet-500" style={{ width: `${r.pct}%` }} />
                <span aria-hidden className="absolute inset-y-[-3px] w-px bg-gray-500" style={{ left: `${TRUST_OECD_AVERAGE}%` }} />
              </span>
              <span className={`text-right tabular-nums ${t.textSec}`}>{fmt(r.pct, 0)}%</span>
            </li>
          ))}
        </ol>
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          The grey tick marks the OECD average of {TRUST_OECD_AVERAGE}%. Low trust makes reforms harder to sell and voters readier to back outsiders.
        </p>
        <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.oecdTrust]} />
      </Card>
    </div>
  );
}
