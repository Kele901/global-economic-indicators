'use client';

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { CURATED_LAST_UPDATED, IMF_PROGRAMMES, SANCTION_EPISODES, SRC, caseCountryName, type CaseCountry } from '../../services/dominoCurated';
import { SOVEREIGN_DEFAULTS_2000_2024 } from '../../services/debtCurated';
import { CHECKS_BY_KEY } from '../../services/politicsCurated';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_KEYS, type CountryKey } from '../../utils/countryMappings';
import type { DominoSnapshot, MonthSeries } from '../../lib/dominoSnapshot';
import { Card, CardTitle, SourceList, Tabs, correlation, fmt, signed, tone, type DominoAnnualData } from './shared';

export type PolTab = 'uncertainty' | 'bonds' | 'cbi' | 'sanctions' | 'coups' | 'imf';

const THIS_YEAR = Number(CURATED_LAST_UPDATED.slice(0, 4));
const name = (k: string) => COUNTRY_DISPLAY_NAMES[k as CountryKey] ?? k;

interface Props {
  isDarkMode: boolean;
  data: DominoAnnualData;
  snap: DominoSnapshot | null;
  tab: PolTab;
  setTab: (t: PolTab) => void;
}

export default function PoliticsToEcon({ isDarkMode, data, snap, tab, setTab }: Props) {
  return (
    <div>
      <Tabs
        id="domino-pol"
        label="Politics to economy measures"
        value={tab}
        onChange={setTab}
        isDarkMode={isDarkMode}
        tabs={[
          { value: 'uncertainty', label: 'Policy uncertainty' },
          { value: 'bonds', label: 'Bond markets' },
          { value: 'cbi', label: 'Central banks' },
          { value: 'sanctions', label: 'Sanctions' },
          { value: 'coups', label: 'Coups and conflict' },
          { value: 'imf', label: 'IMF and defaults' },
        ]}
      />
      <div id="domino-pol-panel" role="tabpanel" aria-labelledby={`domino-pol-tab-${tab}`}>
        {tab === 'uncertainty' && <UncertaintyPanel isDarkMode={isDarkMode} snap={snap} />}
        {tab === 'bonds' && <BondsPanel isDarkMode={isDarkMode} snap={snap} />}
        {tab === 'cbi' && <CbiPanel isDarkMode={isDarkMode} data={data} />}
        {tab === 'sanctions' && <SanctionsPanel isDarkMode={isDarkMode} />}
        {tab === 'coups' && <CoupsPanel isDarkMode={isDarkMode} data={data} snap={snap} />}
        {tab === 'imf' && <ImfPanel isDarkMode={isDarkMode} />}
      </div>
    </div>
  );
}

function Loading({ isDarkMode }: { isDarkMode: boolean }) {
  return <p className={`text-sm ${tone(isDarkMode).textMuted}`}>Loading monthly data…</p>;
}

/** Joins several monthly series into chart rows keyed by month. */
function joinMonthly(series: Record<string, MonthSeries | undefined>, from: string, to = '9999-12') {
  const rows = new Map<string, Record<string, number | string>>();
  for (const [key, s] of Object.entries(series)) {
    for (const [d, v] of s?.points ?? []) {
      if (d < from || d > to) continue;
      const row = rows.get(d) ?? { month: d };
      row[key] = v;
      rows.set(d, row);
    }
  }
  return Array.from(rows.values()).sort((a, b) => String(a.month).localeCompare(String(b.month)));
}

// ── Policy uncertainty ──────────────────────────────────────────

const EPU_EVENTS = [
  { month: '2001-09', label: '9/11' },
  { month: '2008-09', label: 'Lehman' },
  { month: '2011-08', label: 'US debt ceiling' },
  { month: '2016-06', label: 'Brexit vote' },
  { month: '2016-11', label: 'Trump elected' },
  { month: '2020-03', label: 'Pandemic' },
  { month: '2022-02', label: 'Ukraine invaded' },
  { month: '2025-04', label: 'US tariffs' },
];
const EPU_COLORS = ['#7c3aed', '#2563eb', '#dc2626', '#059669', '#d97706', '#0891b2', '#db2777', '#4b5563', '#65a30d'];

export function UncertaintyPanel({ isDarkMode, snap }: { isDarkMode: boolean; snap: DominoSnapshot | null }) {
  const t = tone(isDarkMode);
  const keys = snap?.epu ? Object.keys(snap.epu.data) : [];
  const [picked, setPicked] = useState<string[]>(['Global', 'USA', 'UK']);
  const rows = useMemo(() => (snap?.epu ? joinMonthly(Object.fromEntries(picked.map(k => [k, snap.epu!.data[k]])), '2000-01') : []), [snap, picked]);
  const toggle = (k: string) => setPicked(p => (p.includes(k) ? p.filter(x => x !== k) : [...p, k]));

  return (
    <Card isDarkMode={isDarkMode} id="measure-epu">
      <CardTitle
        isDarkMode={isDarkMode}
        title="Economic Policy Uncertainty"
        sub="How often newspapers mention economic policy uncertainty, scaled so each country's long-run average is about 100. Monthly since 2000."
      />
      {!snap?.epu ? (
        <Loading isDarkMode={isDarkMode} />
      ) : (
        <>
          <div role="group" aria-label="Series shown" className="mb-3 flex flex-wrap gap-1.5">
            {keys.map(k => (
              <button
                key={k}
                type="button"
                aria-pressed={picked.includes(k)}
                onClick={() => toggle(k)}
                className={`rounded-full border px-2.5 py-0.5 text-xs ${picked.includes(k) ? t.chipOn : t.chip}`}
              >
                {snap.epu!.data[k].label}
              </button>
            ))}
          </div>
          <div className="h-80" role="img" aria-label={`Monthly policy uncertainty since 2000 for ${picked.join(', ')}, with major political events marked`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 18, right: 8, bottom: 0, left: -8 }}>
                <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} minTickGap={40} tickFormatter={(d: string) => d.slice(0, 4)} />
                <YAxis tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
                <Tooltip contentStyle={t.tooltip} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {EPU_EVENTS.map((e, i) => (
                  <ReferenceLine
                    key={e.month}
                    x={e.month}
                    stroke={t.axis}
                    strokeDasharray="3 3"
                    label={{ value: e.label, position: i % 2 ? 'insideTopRight' : 'top', fontSize: 9, fill: t.axis }}
                  />
                ))}
                {picked.map(k => (
                  <Line
                    key={k}
                    dataKey={k}
                    name={snap.epu!.data[k]?.label ?? k}
                    stroke={EPU_COLORS[keys.indexOf(k) % EPU_COLORS.length]}
                    dot={false}
                    strokeWidth={1.5}
                    connectNulls
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className={`mt-2 text-xs ${t.textSec}`}>
            The biggest spikes are political: the Brexit vote, elections, trade wars and debt-ceiling standoffs, as well as wars and the pandemic.
            Higher uncertainty is followed by lower investment and hiring (strong evidence), as firms wait to see what happens.
          </p>
          <p className={`mt-1 text-[11px] ${t.textMuted}`}>
            {snap.epu.source}, to {snap.epu.asOf}.{' '}
            <a className={t.link} href={SRC.bbd.url} target="_blank" rel="noopener noreferrer">
              Baker, Bloom and Davis (2016)
            </a>
            .
          </p>
        </>
      )}
    </Card>
  );
}

// ── Bond yields around political events ─────────────────────────

const BOND_EVENTS: { id: string; label: string; country: CountryKey; bench: CountryKey; month: string; note: string }[] = [
  { id: 'uk-2022', label: 'UK mini-budget, Sep 2022', country: 'UK', bench: 'Germany', month: '2022-09', note: 'Unfunded tax cuts: gilt yields jumped and the prime minister was gone within weeks.' },
  { id: 'uk-2016', label: 'Brexit vote, Jun 2016', country: 'UK', bench: 'Germany', month: '2016-06', note: 'A counterexample: gilt yields fell, as investors expected weaker growth and a rate cut, which the Bank of England delivered in August.' },
  { id: 'greece-2015', label: 'Syriza elected, Jan 2015', country: 'Greece', bench: 'Germany', month: '2015-01', note: 'A government elected to reject the bailout terms; yields rose until it accepted a third programme in July.' },
  { id: 'greece-2012', label: 'Greek double election, May 2012', country: 'Greece', bench: 'Germany', month: '2012-05', note: 'An inconclusive vote raised fears of a euro exit; the June rerun produced a pro-bailout coalition.' },
  { id: 'portugal-2011', label: 'Portugal asks for a bailout, Apr 2011', country: 'Portugal', bench: 'Germany', month: '2011-04', note: 'The government fell over its austerity budget in March and requested EU–IMF aid in April.' },
  { id: 'italy-2018', label: 'Italy\'s populist coalition, May 2018', country: 'Italy', bench: 'Germany', month: '2018-05', note: 'The Five Star and League coalition floated a parallel currency; the spread over Germany widened sharply.' },
  { id: 'france-2024', label: 'French snap election, Jun 2024', country: 'France', bench: 'Germany', month: '2024-06', note: 'Called after the European elections; the spread over Germany rose to its highest since 2012.' },
  { id: 'us-2016', label: 'Trump elected, Nov 2016', country: 'USA', bench: 'Germany', month: '2016-11', note: 'Yields rose on expectations of tax cuts and higher deficits.' },
  { id: 'chile-2019', label: 'Chile\'s estallido social, Oct 2019', country: 'Chile', bench: 'USA', month: '2019-10', note: 'Mass protests over a metro fare rise led to a referendum on a new constitution.' },
  { id: 'mexico-2024', label: 'Mexico\'s judicial reform, Jun 2024', country: 'Mexico', bench: 'USA', month: '2024-06', note: 'A landslide gave Morena the votes to elect judges by popular vote; the peso fell sharply.' },
];

function shiftMonth(m: string, by: number): string {
  const d = new Date(`${m}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

function BondsPanel({ isDarkMode, snap }: { isDarkMode: boolean; snap: DominoSnapshot | null }) {
  const t = tone(isDarkMode);
  const [eventId, setEventId] = useState(BOND_EVENTS[0].id);
  const ev = BOND_EVENTS.find(e => e.id === eventId)!;
  const rows = useMemo(() => {
    if (!snap?.yields) return [];
    const y = snap.yields.data;
    return joinMonthly({ country: y[ev.country], bench: y[ev.bench] }, shiftMonth(ev.month, -12), shiftMonth(ev.month, 12)).map(
      (r): { month: string; spread: number | null } & Record<string, number | string | null> => ({
        ...r,
        month: String(r.month),
        spread: typeof r.country === 'number' && typeof r.bench === 'number' ? +(r.country - r.bench).toFixed(2) : null,
      }),
    );
  }, [snap, ev]);
  const at = (m: string) => rows.find(r => r.month === m);
  const before = at(shiftMonth(ev.month, -1));
  const after = at(shiftMonth(ev.month, 2));
  const change = before?.spread != null && after?.spread != null ? after.spread - before.spread : null;
  const peak = (() => {
    const base = before?.spread;
    if (base == null) return null;
    const span = [0, 1, 2].map(k => at(shiftMonth(ev.month, k))?.spread).filter((v): v is number => v != null);
    if (!span.length) return null;
    return span.reduce((m, v) => (Math.abs(v - base) > Math.abs(m - base) ? v : m)) - base;
  })();

  return (
    <Card isDarkMode={isDarkMode} id="measure-yields">
      <CardTitle
        isDarkMode={isDarkMode}
        title="Bond yields around political events"
        sub="Ten-year government bond yields, monthly averages, a year either side of the event, with a benchmark country and the gap between them."
        right={
          <select aria-label="Event" className={`rounded-md border px-2 py-1 text-xs ${t.input}`} value={eventId} onChange={e => setEventId(e.target.value)}>
            {BOND_EVENTS.map(e => (
              <option key={e.id} value={e.id}>{e.label}</option>
            ))}
          </select>
        }
      />
      {!snap?.yields ? (
        <Loading isDarkMode={isDarkMode} />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 h-72" role="img" aria-label={`${name(ev.country)} and ${name(ev.bench)} ten-year yields around ${ev.label}`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 18, right: 8, bottom: 0, left: -8 }}>
                <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} minTickGap={30} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={48} />
                <Tooltip contentStyle={t.tooltip} formatter={(v: number, n: string) => [`${v}%`, n]} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <ReferenceLine x={ev.month} stroke={isDarkMode ? '#a78bfa' : '#7c3aed'} strokeDasharray="4 3" label={{ value: 'Event', position: 'top', fontSize: 10, fill: t.axis }} />
                <Line dataKey="country" name={name(ev.country)} stroke="#dc2626" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line dataKey="bench" name={name(ev.bench)} stroke="#2563eb" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line dataKey="spread" name="Gap" stroke={t.axis} strokeDasharray="4 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className={`text-sm ${t.textSec}`}>
            <div className={`text-[11px] uppercase tracking-wider ${t.textMuted}`}>Gap over {name(ev.bench)}</div>
            <div className={`text-2xl font-semibold tabular-nums ${t.textPrimary}`}>{peak === null ? '–' : `${signed(peak * 100, 0)} bp`}</div>
            <p className={`text-xs ${t.textMuted}`}>largest move in the gap within two months of the event, against the month before</p>
            {change !== null && (
              <p className={`mt-1 text-xs ${t.textMuted}`}>
                Two months on: <span className="font-semibold tabular-nums">{signed(change * 100, 0)} bp</span>
              </p>
            )}
            <p className="mt-3">{ev.note}</p>
            <p className={`mt-3 text-[11px] ${t.textMuted}`}>
              Monthly averages smooth out intraday and daily spikes, so the peak move was often larger. {snap.yields.source}, to {snap.yields.asOf}.
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}

// ── Central bank independence ───────────────────────────────────

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function CbiPanel({ isDarkMode, data }: { isDarkMode: boolean; data: DominoAnnualData }) {
  const t = tone(isDarkMode);
  const from = THIS_YEAR - 11;
  const to = THIS_YEAR - 2;
  const pts = useMemo(() => {
    const out: { x: number; y: number; score: number; label: string }[] = [];
    COUNTRY_KEYS.forEach((k, i) => {
      const score = CHECKS_BY_KEY[k]?.centralBankIndependence;
      if (score === undefined) return;
      const vals = (data.inflationRates ?? [])
        .filter(r => r.year >= from && r.year <= to)
        .map(r => r[k])
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      const m = median(vals);
      if (m === null || vals.length < 6) return;
      out.push({ x: score + (((i * 37) % 9) - 4) * 0.045, y: +Math.max(m, 0.05).toFixed(1), score, label: name(k) });
    });
    return out;
  }, [data, from, to]);
  const groups = [0, 1, 2, 3, 4].map(s => ({ s, n: pts.filter(p => p.score === s).length, med: median(pts.filter(p => p.score === s).map(p => p.y)) }));
  const r = correlation(pts.map(p => p.score), pts.map(p => Math.log(p.y)));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card isDarkMode={isDarkMode} className="lg:col-span-2" id="measure-cbi">
        <CardTitle
          isDarkMode={isDarkMode}
          title="Central bank independence and inflation"
          sub={`How insulated the central bank is from the government (Politics Ledger rating, 0 to 4) against median inflation ${from}–${to}. Log scale.`}
        />
        <div className="h-80" role="img" aria-label={`Scatter of ${pts.length} countries: central bank independence rating against median inflation`}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, bottom: 22, left: -4 }}>
              <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
              <XAxis
                type="number"
                dataKey="x"
                domain={[-0.5, 4.5]}
                ticks={[0, 1, 2, 3, 4]}
                tick={{ fontSize: 11, fill: t.axis }}
                stroke={t.grid}
                label={{ value: 'Central bank independence (0 = controlled, 4 = fully independent)', position: 'insideBottom', offset: -12, fontSize: 10, fill: t.axis }}
              />
              <YAxis type="number" dataKey="y" scale="log" domain={[0.1, 'auto']} allowDataOverflow ticks={[0.5, 1, 2, 5, 10, 20, 50, 100]} unit="%" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={48} />
              <ZAxis range={[44, 44]} />
              <Tooltip
                content={({ payload }) => {
                  const p = payload?.[0]?.payload as (typeof pts)[number] | undefined;
                  if (!p) return null;
                  return (
                    <div style={t.tooltip} className="px-2 py-1.5">
                      <div className="font-semibold">{p.label}</div>
                      <div>Independence {p.score} of 4; median inflation {p.y}%</div>
                    </div>
                  );
                }}
              />
              <Scatter data={pts} fill={isDarkMode ? '#a78bfa' : '#7c3aed'} fillOpacity={0.75} isAnimationActive={false} />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
        <p className={`mt-2 text-xs ${t.textSec}`}>
          Correlation between the rating and log inflation: <span className="font-semibold tabular-nums">r = {fmt(r, 2)}</span> across {pts.length} countries.
          Median inflation by rating:{' '}
          {groups.filter(g => g.n).map(g => `${g.s}: ${fmt(g.med)}% (${g.n})`).join(' · ')}.
        </p>
      </Card>
      <Card isDarkMode={isDarkMode}>
        <CardTitle isDarkMode={isDarkMode} title="Why independence matters" />
        <p className={`text-sm ${t.textSec}`}>
          A government facing an election is tempted to push for lower interest rates or to have the central bank fund its spending. Rich
          countries with more independent central banks had lower inflation from the 1950s to the 1980s, with no loss of growth (Alesina and
          Summers). The pattern is clear in the extremes here: Argentina, Iran and Türkiye combine weak independence with very high inflation.
        </p>
        <p className={`mt-2 text-xs ${t.textMuted}`}>
          It is not the whole story: some central banks with little formal independence, such as China&apos;s, have kept inflation low, and
          independence can be eroded without any change in law.
        </p>
        <SourceList className="mt-3" isDarkMode={isDarkMode} sources={[SRC.alesinaSummers, SRC.cukierman]} />
      </Card>
    </div>
  );
}

// ── Sanctions ───────────────────────────────────────────────────

function SanctionsPanel({ isDarkMode }: { isDarkMode: boolean }) {
  const t = tone(isDarkMode);
  const list = [...SANCTION_EPISODES].sort((a, b) => b.start.localeCompare(a.start));
  return (
    <div id="measure-sanctions">
      <p className={`mb-3 max-w-3xl text-sm ${t.textSec}`}>
        Sanctions reliably damage the target&apos;s economy: one study found UN sanctions cut growth by more than 2 percentage points a year while
        they last, and US sanctions by roughly half a point to a point. They change the policy they target much less often. Regimes tend to survive by shifting the pain onto their opponents
        and rallying the public against the outside world.
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {list.map(s => (
          <div key={s.target + s.start} className={`rounded-xl border p-3 text-xs ${t.card}`}>
            <div className="flex items-baseline justify-between gap-2">
              <span className={`text-sm font-semibold ${t.textPrimary}`}>{s.target}</span>
              <span className={`tabular-nums ${t.textMuted}`}>{s.start.slice(0, 4)}</span>
            </div>
            <p className={`mt-0.5 ${t.textMuted}`}>{s.senders}</p>
            <p className={`mt-2 ${t.textSec}`}><span className="font-semibold">Measures: </span>{s.measures}</p>
            <p className={`mt-1 ${t.textSec}`}><span className="font-semibold">Economic effect: </span>{s.effects}</p>
            <p className={`mt-1 ${t.textSec}`}><span className="font-semibold">Political outcome: </span>{s.outcome}</p>
          </div>
        ))}
      </div>
      <SourceList className="mt-3" isDarkMode={isDarkMode} sources={[SRC.gsdb, SRC.peksen, SRC.neuenkirch]} />
    </div>
  );
}

// ── Coups and conflict ──────────────────────────────────────────

const REGION_COLORS: Record<string, string> = { Africa: '#d97706', 'Middle East': '#dc2626', Asia: '#7c3aed', Europe: '#2563eb', Americas: '#059669', Other: '#6b7280' };

function CoupsPanel({ isDarkMode, data, snap }: { isDarkMode: boolean; data: DominoAnnualData; snap: DominoSnapshot | null }) {
  const t = tone(isDarkMode);

  const study = useMemo(() => {
    if (!snap?.coups) return null;
    const growth = data.gdpGrowth ?? [];
    const g = (k: string, y: number) => {
      const v = growth.find(r => r.year === y)?.[k];
      return typeof v === 'number' && Number.isFinite(v) ? v : null;
    };
    const used: string[] = [];
    const sums = new Map<number, number[]>();
    const seen = new Set<string>();
    for (const c of snap.coups.data.featured) {
      if (!c.successful || !c.key) continue;
      const year = Number(c.date.slice(0, 4));
      const id = `${c.key}-${year}`;
      if (seen.has(id)) continue;
      const vals = [-3, -2, -1, 0, 1, 2, 3].map(o => g(c.key!, year + o));
      if (vals.some(v => v === null)) continue;
      seen.add(id);
      used.push(`${name(c.key)} ${year}`);
      vals.forEach((v, i) => sums.set(i - 3, [...(sums.get(i - 3) ?? []), v as number]));
    }
    const rows = [-3, -2, -1, 0, 1, 2, 3].map(o => {
      const v = sums.get(o) ?? [];
      return { offset: o === 0 ? 'Coup year' : o > 0 ? `+${o}` : String(o), mean: v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : null, median: median(v) };
    });
    return { rows, used };
  }, [data, snap]);

  const conflict = snap?.conflict?.data;
  const regions = conflict ? Array.from(new Set(conflict.byYear.flatMap(y => Object.keys(y.byRegion)))) : [];
  const conflictRows = conflict ? conflict.byYear.map(y => ({ year: y.year, ...y.byRegion })) : [];
  const recent = snap?.coups?.data.recent.filter(c => c.date >= '2020-01-01') ?? [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card isDarkMode={isDarkMode} id="measure-coups">
          <CardTitle isDarkMode={isDarkMode} title="Coup attempts worldwide" sub="Successful and failed attempts each year since 1950." />
          {!snap?.coups ? (
            <Loading isDarkMode={isDarkMode} />
          ) : (
            <>
              <div className="h-64" role="img" aria-label="Coup attempts per year since 1950, successful and failed">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={snap.coups.data.byYear} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                    <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} minTickGap={24} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={40} />
                    <Tooltip contentStyle={t.tooltip} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="successful" name="Succeeded" stackId="c" fill="#dc2626" isAnimationActive={false} />
                    <Bar dataKey="failed" name="Failed" stackId="c" fill={isDarkMode ? '#6b7280' : '#d1d5db'} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className={`mt-2 text-xs ${t.textSec}`}>
                Coups fell steadily after the Cold War, then returned in the 2020s, mostly in the Sahel and West Africa. Since 2020:{' '}
                {recent.filter(c => c.successful).map(c => `${c.country} (${c.date.slice(0, 7)})`).join(', ') || 'none'} succeeded.
              </p>
              <p className={`mt-1 text-[11px] ${t.textMuted}`}>{snap.coups.source}, to {snap.coups.asOf}.</p>
            </>
          )}
        </Card>

        <Card isDarkMode={isDarkMode}>
          <CardTitle
            isDarkMode={isDarkMode}
            title="Growth before and after a coup"
            sub="Average real GDP growth in the three years either side of successful coups in the site's countries since 1961."
          />
          {!study ? (
            <Loading isDarkMode={isDarkMode} />
          ) : (
            <>
              <div className="h-64" role="img" aria-label="Average GDP growth before and after successful coups">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={study.rows} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                    <CartesianGrid stroke={t.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="offset" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} />
                    <YAxis unit="%" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={44} />
                    <ReferenceLine y={0} stroke={t.axis} />
                    <Tooltip contentStyle={t.tooltip} formatter={(v: number, n: string) => [`${fmt(v)}%`, n]} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="mean" name="Average" fill={isDarkMode ? '#a78bfa' : '#7c3aed'} isAnimationActive={false} />
                    <Bar dataKey="median" name="Median" fill={isDarkMode ? '#fbbf24' : '#d97706'} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className={`mt-2 text-xs ${t.textSec}`}>
                {study.used.length} coups with growth data for all seven years. Coups tend to follow slow growth as well as cause it, so this is not a
                clean estimate of their effect; studies that allow for this still find that coups and political instability lower growth.
              </p>
              <details className="mt-1">
                <summary className={`cursor-pointer text-[11px] ${t.link}`}>Which coups</summary>
                <p className={`mt-1 text-[11px] ${t.textMuted}`}>{study.used.join(', ')}</p>
              </details>
              <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.powellThyne, SRC.alesina1996, SRC.fosu, SRC.wbData]} />
            </>
          )}
        </Card>
      </div>

      <Card isDarkMode={isDarkMode} id="measure-conflict">
        <CardTitle isDarkMode={isDarkMode} title="Battle deaths by region" sub="Deaths in fighting in state-based armed conflicts each year since 1989 (UCDP best estimate)." />
        {!conflict ? (
          <Loading isDarkMode={isDarkMode} />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2 h-72" role="img" aria-label="Battle-related deaths per year by region since 1989">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={conflictRows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke={t.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} />
                  <YAxis tick={{ fontSize: 11, fill: t.axis }} stroke={t.grid} width={52} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                  <Tooltip contentStyle={t.tooltip} formatter={(v: number, n: string) => [v.toLocaleString('en-GB'), n]} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {regions.map(r => (
                    <Area key={r} dataKey={r} stackId="r" stroke={REGION_COLORS[r] ?? '#6b7280'} fill={REGION_COLORS[r] ?? '#6b7280'} fillOpacity={0.55} isAnimationActive={false} />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div>
              <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>Deadliest conflicts, {snap!.conflict!.asOf}</h4>
              <ol className={`space-y-1.5 text-xs ${t.textSec}`}>
                {conflict.latest.slice(0, 8).map(c => (
                  <li key={c.conflict} className="flex justify-between gap-2">
                    <span className="truncate" title={c.conflict}>
                      {c.location
                        .replace(/\s*\([^)]*\)/g, '')
                        .split(/,\s*/)
                        .join(' and ')}
                    </span>
                    <span className="shrink-0 tabular-nums">{c.deaths.toLocaleString('en-GB')}</span>
                  </li>
                ))}
              </ol>
              <p className={`mt-2 text-[11px] ${t.textMuted}`}>
                War destroys output long after the fighting: a civil war costs a typical country about 2 percentage points of growth a year (Collier).
                {' '}{snap!.conflict!.source}.
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

// ── IMF programmes and defaults ─────────────────────────────────

function ImfPanel({ isDarkMode }: { isDarkMode: boolean }) {
  const t = tone(isDarkMode);
  const [showAll, setShowAll] = useState(false);
  const imf = [...IMF_PROGRAMMES].sort((a, b) => b.year - a.year || b.sizeUsdBn - a.sizeUsdBn);
  const defaults = [...SOVEREIGN_DEFAULTS_2000_2024].sort((a, b) => b.year - a.year);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card isDarkMode={isDarkMode} id="measure-imf">
        <CardTitle isDarkMode={isDarkMode} title="IMF programmes" sub={`${IMF_PROGRAMMES.length} selected arrangements since 1997, with what followed politically.`} />
        <ul className="space-y-2">
          {(showAll ? imf : imf.slice(0, 12)).map(p => (
            <li key={p.country + p.year + p.type} className={`rounded-lg border p-2 text-xs ${t.inset}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`font-semibold ${t.textPrimary}`}>
                  {caseCountryName(p.country as CaseCountry)} <span className={`font-normal ${t.textMuted}`}>{p.year} · {p.type}</span>
                </span>
                <span className={`tabular-nums ${t.textSec}`}>${fmt(p.sizeUsdBn, 1)}bn</span>
              </div>
              <p className={`mt-0.5 ${t.textMuted}`}>{p.note}</p>
            </li>
          ))}
        </ul>
        {imf.length > 12 && (
          <button type="button" className={`mt-2 text-xs ${t.link}`} onClick={() => setShowAll(s => !s)}>
            {showAll ? 'Show fewer' : `Show all ${imf.length}`}
          </button>
        )}
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          SBA stand-by arrangement; EFF extended fund facility; ECF extended credit facility (for low-income countries); FCL flexible credit line
          (precautionary); RFI rapid financing instrument.
        </p>
        <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.imfLending, SRC.kentikelenis]} />
      </Card>
      <Card isDarkMode={isDarkMode} id="measure-defaults">
        <CardTitle isDarkMode={isDarkMode} title="Sovereign defaults since 2000" sub="Missed payments and distressed restructurings, with the approximate debt affected." />
        <div className="max-h-[560px] overflow-y-auto">
          <table className={`w-full text-xs ${t.textSec}`}>
            <thead className={t.textMuted}>
              <tr>
                <th scope="col" className="py-1 text-left font-medium">Year</th>
                <th scope="col" className="py-1 text-left font-medium">Country</th>
                <th scope="col" className="py-1 text-right font-medium">Debt ($bn)</th>
                <th scope="col" className="py-1 pl-3 text-left font-medium">Note</th>
              </tr>
            </thead>
            <tbody>
              {defaults.map(d => (
                <tr key={d.country + d.year} className={`border-t align-top ${t.border}`}>
                  <td className="py-1 tabular-nums">{d.year}</td>
                  <td className="py-1">{d.country}</td>
                  <td className="py-1 text-right tabular-nums">{d.amountUsdBn === null ? '–' : fmt(d.amountUsdBn, d.amountUsdBn < 10 ? 1 : 0)}</td>
                  <td className={`py-1 pl-3 ${t.textMuted}`}>{d.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          Defaults often bring down the government that presides over them, and the IMF programme that follows can bring protests of its own.
          From the Debt Ledger&apos;s table.
        </p>
        <SourceList className="mt-2" isDarkMode={isDarkMode} sources={[SRC.rrBook]} />
      </Card>
    </div>
  );
}
