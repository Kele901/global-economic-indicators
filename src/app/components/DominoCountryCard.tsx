'use client';

import Link from 'next/link';
import { IMF_PROGRAMMES, casesForCountry } from '../services/dominoCurated';
import { SOVEREIGN_DEFAULTS_2000_2024 } from '../services/debtCurated';
import { POLITICS_BY_KEY } from '../services/politicsCurated';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_ISO3, type CountryKey } from '../utils/countryMappings';
import { incumbentSwing } from '../utils/domino/measures';
import { latestPoint, useDominoSnapshot } from '../lib/dominoSnapshot';
import LazyMount from './LazyMount';

interface Props {
  countryKey: CountryKey;
  isDarkMode: boolean;
  className?: string;
}

const TAKES_THE = new Set<CountryKey>(['UK', 'USA', 'Netherlands', 'Philippines', 'UAE']);

function signed(v: number): string {
  return `${v > 0 ? '+' : v < 0 ? '\u2212' : ''}${Math.abs(v).toFixed(1)}`;
}

function UnrestLine({ countryKey, className, muted }: { countryKey: CountryKey; className: string; muted: string }) {
  const { data } = useDominoSnapshot();
  const u = data?.unrest;
  const series = u?.data.series[countryKey];
  const last = latestPoint(series);
  if (!u || !last) return null;
  const events = u.data.events[countryKey] ?? [];
  const lastEvent = events[events.length - 1];
  return (
    <p className={className}>
      <span className={muted}>Unrest index ({last[0]}):</span> {Math.round(last[1])}
      {lastEvent ? `; last major unrest event flagged ${lastEvent}` : '; no major unrest event flagged since 2010'}
    </p>
  );
}

// Compact summary of a country's links in the Domino Ledger. Renders nothing
// when the ledger has no country-specific content.
export default function DominoCountryCard({ countryKey, isDarkMode, className = '' }: Props) {
  const name = COUNTRY_DISPLAY_NAMES[countryKey];
  const cases = casesForCountry(countryKey);
  const imf = IMF_PROGRAMMES.filter(p => p.country === countryKey);
  const defaults = SOVEREIGN_DEFAULTS_2000_2024.filter(d => d.iso3 === COUNTRY_ISO3[countryKey]);
  const swing = incumbentSwing(countryKey).slice(-1)[0];
  const next = POLITICS_BY_KEY[countryKey]?.leadership.nextElection;
  if (!cases.length && !imf.length && !defaults.length && !swing) return null;

  const card = isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const text = isDarkMode ? 'text-gray-300' : 'text-gray-700';
  const muted = isDarkMode ? 'text-gray-400' : 'text-gray-500';
  const link = isDarkMode
    ? 'text-violet-300 hover:text-violet-200 underline decoration-violet-300/50 underline-offset-2'
    : 'text-violet-700 hover:text-violet-800 underline decoration-violet-700/40 underline-offset-2';

  return (
    <section aria-labelledby={`domino-card-${countryKey}`} className={`rounded-xl border p-4 sm:p-5 ${card} ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className={`text-[11px] uppercase tracking-[0.2em] ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`}>Domino Ledger</div>
          <h2 id={`domino-card-${countryKey}`} className={`mt-0.5 text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
            How economics and politics have collided in {TAKES_THE.has(countryKey) ? `the ${name}` : name}
          </h2>
        </div>
        <Link href={`/domino-ledger?country=${countryKey}`} className={`text-sm font-medium ${link}`}>
          See {name}&apos;s pressure gauges {'\u2192'}
        </Link>
      </div>

      <ul className={`mt-3 space-y-1.5 text-sm ${text}`}>
        {cases.length > 0 && (
          <li>
            <span className={muted}>Case stud{cases.length === 1 ? 'y' : 'ies'}:</span>{' '}
            {cases.map((c, i) => (
              <span key={c.slug}>
                {i > 0 && ', '}
                <Link href={`/domino-ledger?case=${c.slug}`} className={link}>
                  {c.title}
                </Link>
              </span>
            ))}
          </li>
        )}
        {swing && (
          <li>
            <span className={muted}>Governing party at the last national vote ({swing.year}):</span> {swing.party} {signed(swing.swing)} points
          </li>
        )}
        {next?.date && (
          <li>
            <span className={muted}>Next national vote:</span> {next.type}, {next.approximate ? next.date.slice(0, 7) : next.date}
          </li>
        )}
        {imf.length > 0 && (
          <li>
            <span className={muted}>IMF programmes since 1997:</span> {imf.map(p => `${p.year} ${p.type}`).join(', ')}
          </li>
        )}
        {defaults.length > 0 && (
          <li>
            <span className={muted}>Sovereign defaults since 2000:</span> {defaults.map(d => d.year).join(', ')}
          </li>
        )}
      </ul>
      <LazyMount minHeightClassName="min-h-0" isDarkMode={isDarkMode}>
        <UnrestLine countryKey={countryKey} className={`mt-1.5 text-sm ${text}`} muted={muted} />
      </LazyMount>
      <p className={`mt-3 text-[11px] ${muted}`}>
        Descriptive readings only, not a forecast. The ledger traces how shocks spread between the economy and politics, with the evidence for each link.
      </p>
    </section>
  );
}
