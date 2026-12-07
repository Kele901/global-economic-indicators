'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CURATED_LAST_UPDATED, IMF_PROGRAMMES, casesForCountry } from '../../services/dominoCurated';
import { SOVEREIGN_DEFAULTS_2000_2024 } from '../../services/debtCurated';
import { POLITICS_BY_KEY, REGIME_COLORS, REGIME_LABELS } from '../../services/politicsCurated';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_ISO3, COUNTRY_KEYS, COUNTRY_KEY_TO_SLUG, type CountryKey } from '../../utils/countryMappings';
import { electionsToWatch, incumbentSwing, latestMisery, miseryIndex, populistShare, trustFor } from '../../utils/domino/measures';
import { latestPoint, type DominoSnapshot, type MonthPoint } from '../../lib/dominoSnapshot';
import { Card, CardTitle, fmt, signed, tone, type DominoAnnualData } from './shared';

const THIS_YEAR = Number(CURATED_LAST_UPDATED.slice(0, 4));
const COUNTRIES_BY_NAME = [...COUNTRY_KEYS].sort((a, b) => COUNTRY_DISPLAY_NAMES[a].localeCompare(COUNTRY_DISPLAY_NAMES[b]));

function monthsBack(m: string, n: number): string {
  const d = new Date(`${m}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString().slice(0, 7);
}

function formatDate(iso: string, approximate: boolean): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return approximate
    ? d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function unrestEvents(snap: DominoSnapshot | null, key: string, months = 12): { count: number; last: string | null } | null {
  const u = snap?.unrest;
  if (!u || !u.data.series[key]) return null;
  const from = monthsBack(u.asOf, months - 1);
  const ev = u.data.events[key] ?? [];
  return { count: ev.filter(m => m >= from && m <= u.asOf).length, last: ev[ev.length - 1] ?? null };
}

function Spark({ points, color }: { points: MonthPoint[]; color: string }) {
  if (points.length < 3) return null;
  const vals = points.map(([, v]) => v);
  const min = Math.min(...vals);
  const span = Math.max(...vals) - min || 1;
  const d = vals
    .map((v, i) => `${i ? 'L' : 'M'}${((i / (vals.length - 1)) * 100).toFixed(2)},${(29 - ((v - min) / span) * 26).toFixed(2)}`)
    .join(' ');
  return (
    <svg className="mt-1 block h-8 w-full overflow-visible" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

interface Gauge {
  label: string;
  value: string;
  sub: string;
  spark?: MonthPoint[];
}

interface Props {
  isDarkMode: boolean;
  data: DominoAnnualData;
  snap: DominoSnapshot | null;
  country: CountryKey | null;
  setCountry: (c: CountryKey | null) => void;
  onOpenCase: (slug: string) => void;
}

export default function PressureGauges({ isDarkMode, data, snap, country, setCountry, onOpenCase }: Props) {
  const t = tone(isDarkMode);
  const key: CountryKey = country ?? 'UK';
  const profile = POLITICS_BY_KEY[key];
  const [asOf] = useState(() => {
    const today = new Date().toISOString().slice(0, 10);
    return today > CURATED_LAST_UPDATED ? today : CURATED_LAST_UPDATED;
  });

  const gauges = useMemo<Gauge[]>(() => {
    const out: Gauge[] = [];
    const misery = latestMisery(miseryIndex(data.inflationRates, data.unemploymentRates, key), THIS_YEAR);
    out.push({
      label: 'Misery index',
      value: misery ? fmt(misery.misery) : '–',
      sub: misery ? `${misery.year}: inflation ${fmt(misery.inflation)}% + unemployment ${fmt(misery.unemployment)}%; ${signed(misery.change5y)} over 5 years` : 'No recent inflation and unemployment data',
    });

    const unrest = snap?.unrest?.data.series[key];
    const ev = unrestEvents(snap, key);
    const lastU = latestPoint(unrest);
    out.push({
      label: 'Unrest index',
      value: lastU ? fmt(lastU[1], 0) : snap ? '–' : '…',
      sub: ev && lastU ? `${lastU[0]}; ${ev.count} month${ev.count === 1 ? '' : 's'} with a major event in the past year${ev.last ? `, last ${ev.last}` : ''}` : snap ? 'Not covered by the IMF index' : 'Loading',
      spark: unrest?.points.slice(-36),
    });

    const epu = snap?.epu?.data[key];
    if (epu) {
      const last = latestPoint(epu)!;
      out.push({ label: 'Policy uncertainty', value: fmt(last[1], 0), sub: `${last[0]}; long-run average about 100`, spark: epu.points.slice(-36) });
    }

    const yields = snap?.yields?.data[key];
    if (yields) {
      const last = latestPoint(yields)!;
      const yearAgo = yields.points.find(([m]) => m === monthsBack(last[0], 12));
      out.push({
        label: '10-year bond yield',
        value: `${fmt(last[1], 2)}%`,
        sub: `${last[0]}${yearAgo ? `; ${signed(last[1] - yearAgo[1], 2)} points on a year earlier` : ''}`,
        spark: yields.points.slice(-36),
      });
    }

    const swing = incumbentSwing(key).slice(-1)[0];
    out.push({
      label: 'Governing party\u2019s last swing',
      value: swing ? `${signed(swing.swing)} pts` : '–',
      sub: swing ? `${swing.year} ${swing.type}: ${swing.party} ${swing.prevPct}% to ${swing.pct}%` : 'No comparable elections',
    });

    const pop = populistShare(key).slice(-1)[0];
    if (pop) out.push({ label: 'Populist vote', value: `${fmt(pop.share)}%`, sub: `${pop.year}: ${pop.parties.map(p => p.abbr).join(', ') || 'none'} (PopuList)` });

    const trust = trustFor(key);
    if (trust !== null) out.push({ label: 'Trust in government', value: `${fmt(trust, 0)}%`, sub: 'OECD Trust Survey 2023 (OECD average 39%)' });

    const coups = snap?.coups?.data.featured.filter(c => c.key === key) ?? [];
    out.push({
      label: 'Coup attempts since 1961',
      value: snap ? String(coups.length) : '…',
      sub: coups.length ? `Last ${coups[coups.length - 1].date.slice(0, 7)} (${coups[coups.length - 1].successful ? 'succeeded' : 'failed'})` : snap ? 'None recorded' : 'Loading',
    });

    const conflict = snap?.conflict?.data.byCountry[key];
    const lastC = conflict?.[conflict.length - 1];
    out.push({
      label: 'Battle deaths',
      value: lastC ? lastC[1].toLocaleString('en-GB') : snap ? '0' : '…',
      sub: lastC ? `${lastC[0]}, in conflicts it is a main party to (UCDP)` : snap ? 'No state-based conflict recorded since 2000' : 'Loading',
    });

    const imf = IMF_PROGRAMMES.filter(p => p.country === key);
    out.push({
      label: 'IMF programmes listed',
      value: String(imf.length),
      sub: imf.length ? `Latest ${imf[imf.length - 1].year} (${imf[imf.length - 1].type})` : 'None in the selection since 1997',
    });

    const defaults = SOVEREIGN_DEFAULTS_2000_2024.filter(d => d.iso3 === COUNTRY_ISO3[key]);
    out.push({
      label: 'Defaults since 2000',
      value: String(defaults.length),
      sub: defaults.length ? defaults.map(d => d.year).join(', ') : 'None',
    });
    return out;
  }, [data, snap, key]);

  const watch = useMemo(() => electionsToWatch(data, asOf, 18), [data, asOf]);
  const cases = casesForCountry(key);
  const next = profile?.leadership.nextElection;

  return (
    <div className="space-y-4">
      <Card isDarkMode={isDarkMode}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <label className={`flex items-center gap-2 text-xs ${t.textMuted}`}>
              Country
              <select className={`rounded-md border px-2 py-1.5 text-sm ${t.input}`} value={key} onChange={e => setCountry(e.target.value as CountryKey)}>
                {COUNTRIES_BY_NAME.map(k => (
                  <option key={k} value={k}>{COUNTRY_DISPLAY_NAMES[k]}</option>
                ))}
              </select>
            </label>
            {profile && (
              <p className={`mt-2 flex flex-wrap items-center gap-2 text-xs ${t.textSec}`}>
                <span className="inline-flex items-center gap-1">
                  <span aria-hidden className="h-2 w-2 rounded-full" style={{ backgroundColor: REGIME_COLORS[profile.system.regime] }} />
                  {REGIME_LABELS[profile.system.regime]}
                </span>
                {next?.date && (
                  <span>
                    · Next national vote: {next.type}, {formatDate(next.date, !!next.approximate)}
                  </span>
                )}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <Link className={t.link} href={`/politics-ledger/${COUNTRY_KEY_TO_SLUG[key]}`}>Political profile</Link>
            <Link className={t.link} href={`/country/${COUNTRY_KEY_TO_SLUG[key]}`}>Economic profile</Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {gauges.map(g => (
            <div key={g.label} className={`rounded-lg border p-3 ${t.inset}`}>
              <div className={`text-[11px] uppercase tracking-wider ${t.textMuted}`}>{g.label}</div>
              <div className={`mt-0.5 text-xl font-semibold tabular-nums ${t.textPrimary}`}>{g.value}</div>
              {g.spark && <Spark points={g.spark} color={isDarkMode ? '#a78bfa' : '#7c3aed'} />}
              <div className={`mt-0.5 text-[11px] leading-snug ${t.textMuted}`}>{g.sub}</div>
            </div>
          ))}
        </div>

        {cases.length > 0 && (
          <p className={`mt-3 text-xs ${t.textSec}`}>
            Case studies:{' '}
            {cases.map((c, i) => (
              <span key={c.slug}>
                {i > 0 && ', '}
                <button type="button" className={t.link} onClick={() => onOpenCase(c.slug)}>
                  {c.title}
                </button>
              </span>
            ))}
          </p>
        )}
        <p className={`mt-3 text-[11px] ${t.textMuted}`}>
          Each reading stands alone. They are not added up into a risk score: the research gives no reliable weights, and countries with several
          pressures often stay stable for years. Sparklines show the last three years.
        </p>
      </Card>

      <Card isDarkMode={isDarkMode} id="elections-to-watch">
        <CardTitle
          isDarkMode={isDarkMode}
          title="Elections to watch"
          sub={`National elections due in the next 18 months (from ${formatDate(asOf, false)}), with the pressures the research links to incumbents losing. Not a forecast.`}
        />
        {watch.length === 0 ? (
          <p className={`text-sm ${t.textMuted}`}>No national elections are scheduled in the next 18 months.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={`w-full min-w-[760px] text-xs ${t.textSec}`}>
              <caption className="sr-only">Upcoming national elections with inflation, misery index, the governing party&apos;s last swing, populist vote, trust and unrest</caption>
              <thead className={t.textMuted}>
                <tr>
                  <th scope="col" className="py-1.5 text-left font-medium">Date</th>
                  <th scope="col" className="py-1.5 text-left font-medium">Country</th>
                  <th scope="col" className="py-1.5 text-left font-medium">Election</th>
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">Inflation</th>
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">Misery (5-yr change)</th>
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">Last incumbent swing</th>
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">Populist vote</th>
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">Trust</th>
                  <th scope="col" className="py-1.5 pl-3 text-right font-medium">Unrest months (12m)</th>
                </tr>
              </thead>
              <tbody>
                {watch.map(w => {
                  const ev = unrestEvents(snap, w.key);
                  return (
                    <tr key={w.key + w.date} className={`border-t ${t.border} ${w.key === key ? (isDarkMode ? 'bg-violet-500/10' : 'bg-violet-50') : ''}`}>
                      <td className="py-1.5 whitespace-nowrap tabular-nums">
                        {formatDate(w.date, w.approximate)}
                        {w.approximate && <span className={t.textMuted}> (approx.)</span>}
                      </td>
                      <td className="py-1.5">
                        <button type="button" className={`text-left ${t.link}`} onClick={() => setCountry(w.key)}>
                          {w.country}
                        </button>
                        {w.regime && (
                          <span className="ml-1 inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: REGIME_COLORS[w.regime] }} title={REGIME_LABELS[w.regime]}>
                            <span className="sr-only">{REGIME_LABELS[w.regime]}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-1.5">{w.type}</td>
                      <td className="py-1.5 pl-3 text-right tabular-nums">{w.inflation ? `${fmt(w.inflation.value)}% (${w.inflation.year})` : '–'}</td>
                      <td className="py-1.5 pl-3 text-right tabular-nums">{w.misery ? `${fmt(w.misery.value)} (${signed(w.misery.change5y)})` : '–'}</td>
                      <td className="py-1.5 pl-3 text-right tabular-nums">{w.lastSwing ? `${signed(w.lastSwing.swing)} (${w.lastSwing.abbr}, ${w.lastSwing.year})` : '–'}</td>
                      <td className="py-1.5 pl-3 text-right tabular-nums">{w.populist ? `${fmt(w.populist.share)}%` : '–'}</td>
                      <td className="py-1.5 pl-3 text-right tabular-nums">{w.trust !== null ? `${fmt(w.trust, 0)}%` : '–'}</td>
                      <td className="py-1.5 pl-3 text-right tabular-nums">{ev ? ev.count : snap ? '–' : '…'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          Dots show regime type. Governing parties lose vote share at most elections; high inflation and a rising misery index tend to make the
          losses larger in democracies. In autocracies, elections rarely change who governs. Dates from the Politics Ledger.
        </p>
      </Card>
    </div>
  );
}
