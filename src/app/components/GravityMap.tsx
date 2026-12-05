'use client';

import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ComposableMap, Geographies, Geography, Line, Marker } from 'react-simple-maps';
import type { GravityEra } from '../data/gravityEras';
import { CONTINENTS, CONTINENT_COLORS, formatCoord, type GravityPoint, type ShareRow } from '../lib/gravity';

const GEO_URL = '/data/geo/countries-110m.json';
const PLAY_INTERVAL_MS = 2500;

type LabelPos = { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' };

// Hand-placed so the labels on the crowded northern part of the trail don't overlap.
const TRAIL_LABELS: Record<number, LabelPos & { text?: string }> = {
  1: { dx: 0, dy: 16, anchor: 'middle', text: '1–1700' },
  1820: { dx: 8, dy: 4, anchor: 'start' },
  1870: { dx: 6, dy: 14, anchor: 'start' },
  1900: { dx: 2, dy: 15, anchor: 'middle' },
  1950: { dx: -8, dy: 4, anchor: 'end' },
  1980: { dx: -4, dy: -9, anchor: 'end' },
  2000: { dx: 4, dy: -9, anchor: 'start' },
};

interface Props {
  eras: GravityEra[];
  centroid: GravityPoint[];
  /** Share row quoted for each era, keyed by era year. */
  eraShares: Record<number, ShareRow>;
}

const WorldOutline = memo(function WorldOutline() {
  return (
    <Geographies geography={GEO_URL}>
      {({ geographies }) =>
        geographies.map(geo => (
          <Geography
            key={geo.rsmKey}
            geography={geo}
            className="fill-slate-200 stroke-white dark:fill-slate-700 dark:stroke-slate-800"
            strokeWidth={0.4}
            style={{ default: { outline: 'none' }, hover: { outline: 'none' }, pressed: { outline: 'none' } }}
          />
        ))
      }
    </Geographies>
  );
});

function ShareBar({ row }: { row: ShareRow }) {
  return (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full" aria-hidden>
        {CONTINENTS.map(c => (
          <div key={c} style={{ width: `${row[c]}%`, backgroundColor: CONTINENT_COLORS[c], opacity: row.illustrative ? 0.5 : 1 }} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-700 dark:text-gray-300">
        {CONTINENTS.map(c => (
          <li key={c} className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: CONTINENT_COLORS[c] }} aria-hidden />
            {c} {row[c] < 1 ? '<1' : Math.round(row[c])}%
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function GravityMap({ eras, centroid, eraShares }: Props) {
  const [index, setIndex] = useState(eras.length - 1);
  const [playing, setPlaying] = useState(false);
  const stepperRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const era = eras[index];
  const latestYear = centroid[centroid.length - 1].year;
  const share = eraShares[era.year];
  const eraPoint = era.shareYear !== undefined ? centroid.find(p => p.year === era.shareYear) : undefined;

  const go = useCallback((next: number) => setIndex(Math.max(0, Math.min(eras.length - 1, next))), [eras.length]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setIndex(i => {
        if (i >= eras.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, PLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [playing, eras.length]);

  // `#era-1500` selects that era and brings the map into view, so other parts
  // of the page (and shared links) can point at a particular era.
  useEffect(() => {
    const selectFrom = (hash: string, scroll: boolean) => {
      const match = hash.match(/^#era-(-?\d+)$/);
      const i = match ? eras.findIndex(e => e.year === Number(match[1])) : -1;
      if (i < 0) return;
      setPlaying(false);
      setIndex(i);
      if (scroll) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        rootRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      }
    };
    const onHashChange = () => selectFrom(window.location.hash, true);
    // Clicking a link to the hash already in the URL fires no hashchange.
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element | null)?.closest?.('a')?.getAttribute('href');
      if (href && href === window.location.hash) selectFrom(href, true);
    };
    selectFrom(window.location.hash, true);
    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('click', onClick);
    };
  }, [eras]);

  const togglePlay = () => {
    if (!playing && index === eras.length - 1) setIndex(0);
    setPlaying(p => !p);
  };

  const onStepperKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: eras.length - 1 };
    if (!(e.key in moves)) return;
    e.preventDefault();
    setPlaying(false);
    const next = Math.max(0, Math.min(eras.length - 1, moves[e.key]));
    go(next);
    stepperRef.current?.querySelectorAll<HTMLButtonElement>('button[data-era]')[next]?.focus();
  };

  const benchmark = (p: GravityPoint) => p.year < 1950 || p.year % 10 === 0 || p.year === latestYear;
  const trailLabel = (p: GravityPoint): (LabelPos & { text: string }) | undefined => {
    if (p.year === latestYear) return { dx: 8, dy: 4, anchor: 'start', text: `${p.year}` };
    const pos = TRAIL_LABELS[p.year];
    return pos && { ...pos, text: pos.text ?? `${p.year}` };
  };

  const btn =
    'inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-40 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700';

  return (
    <div ref={rootRef} className="scroll-mt-24">
      <figure className="overflow-hidden rounded-xl border border-gray-200 bg-sky-50 dark:border-gray-700 dark:bg-slate-900">
        <ComposableMap
          projection="geoEqualEarth"
          projectionConfig={{ scale: 235, center: [18, 44] }}
          width={800}
          height={400}
          className="h-auto w-full"
          role="img"
          aria-label={`World map showing the calculated economic centre of gravity moving from Central Asia in 1 CE, west to the North Atlantic by 1950 and back east to ${centroid[centroid.length - 1].nearest.place} by ${latestYear}. Selected era: ${era.label}, ${era.centres}.`}
        >
          <WorldOutline />

          {eras.map((e, i) => {
            const active = i === index;
            const size = active ? 6 : 3.5;
            return (
              <Marker key={e.year} coordinates={[e.lon, e.lat]}>
                <rect
                  x={-size}
                  y={-size}
                  width={size * 2}
                  height={size * 2}
                  transform="rotate(45)"
                  className={active ? 'fill-amber-500 stroke-white dark:stroke-slate-900' : 'fill-slate-400 stroke-white dark:fill-slate-500 dark:stroke-slate-900'}
                  strokeWidth={1}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setPlaying(false);
                    go(i);
                  }}
                >
                  <title>{`${e.label}: ${e.centres} (leading centres)`}</title>
                </rect>
              </Marker>
            );
          })}

          <Line
            coordinates={centroid.map(p => [p.lon, p.lat] as [number, number])}
            className="stroke-blue-600 dark:stroke-blue-400"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {centroid.filter(benchmark).map(p => {
            const label = trailLabel(p);
            const highlighted = eraPoint?.year === p.year;
            return (
              <Marker key={p.year} coordinates={[p.lon, p.lat]}>
                {highlighted && <circle r={9} className="fill-none stroke-amber-500" strokeWidth={2} />}
                <circle
                  r={label ? 3.5 : 2}
                  className="fill-blue-600 stroke-white dark:fill-blue-400 dark:stroke-slate-900"
                  strokeWidth={label ? 1.5 : 0.75}
                >
                  <title>{`${p.year}: ${formatCoord(p)}, about ${p.nearest.km.toLocaleString('en-GB')} km from ${p.nearest.place}`}</title>
                </circle>
                {label && (
                  <text
                    x={label.dx}
                    y={label.dy}
                    textAnchor={label.anchor}
                    className="fill-gray-900 stroke-sky-50 dark:fill-gray-100 dark:stroke-slate-900"
                    style={{ fontSize: 12, fontWeight: 600, paintOrder: 'stroke', strokeWidth: 3 }}
                  >
                    {label.text}
                  </text>
                )}
              </Marker>
            );
          })}
        </ComposableMap>
        <figcaption className="flex flex-wrap gap-x-6 gap-y-1 border-t border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          <span className="flex items-center gap-2">
            <svg width="28" height="10" aria-hidden>
              <line x1="0" y1="5" x2="28" y2="5" className="stroke-blue-600 dark:stroke-blue-400" strokeWidth="2" />
              <circle cx="14" cy="5" r="3.5" className="fill-blue-600 dark:fill-blue-400" />
            </svg>
            Calculated centre of gravity (GDP-weighted)
          </span>
          <span className="flex items-center gap-2">
            <svg width="12" height="12" aria-hidden>
              <rect x="2" y="2" width="8" height="8" transform="rotate(45 6 6)" className="fill-slate-400 dark:fill-slate-500" />
            </svg>
            Leading centres of each era (curated)
          </span>
        </figcaption>
      </figure>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={() => { setPlaying(false); go(index - 1); }} disabled={index === 0}>
          <span aria-hidden>←</span>&nbsp;Previous
        </button>
        <button type="button" className={btn} onClick={togglePlay} aria-pressed={playing}>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className={btn} onClick={() => { setPlaying(false); go(index + 1); }} disabled={index === eras.length - 1}>
          Next&nbsp;<span aria-hidden>→</span>
        </button>
        <span className="ml-auto text-sm text-gray-600 dark:text-gray-400" aria-live="polite">
          Era {index + 1} of {eras.length}: {era.label}
        </span>
      </div>

      <div
        ref={stepperRef}
        role="group"
        aria-label="Choose an era (left and right arrow keys move between eras)"
        onKeyDown={onStepperKey}
        className="mt-3 flex flex-wrap gap-1.5"
      >
        {eras.map((e, i) => (
          <button
            key={e.year}
            type="button"
            data-era
            aria-pressed={i === index}
            onClick={() => { setPlaying(false); go(i); }}
            className={`shrink-0 rounded-full border px-3 py-1 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              i === index
                ? 'border-amber-500 bg-amber-500 font-semibold text-gray-900'
                : 'border-gray-300 bg-white text-gray-700 hover:border-blue-400 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200'
            }`}
          >
            {e.label}
          </button>
        ))}
      </div>

      <article className="mt-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-6 dark:border-gray-700 dark:bg-gray-800" aria-live="polite">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {era.label}: {era.centres}
          </h3>
          {era.illustrative && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
              Illustrative: no GDP estimates before 1 CE
            </span>
          )}
        </div>
        <p className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-300">{era.description}</p>

        {share && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium text-gray-900 dark:text-gray-100">
              {share.illustrative ? 'Illustrative shape of world output' : `Share of world output, ${share.year}`}
            </p>
            <ShareBar row={share} />
          </div>
        )}
        {eraPoint && (
          <p className="mt-3 text-sm text-gray-700 dark:text-gray-300">
            Calculated centre of gravity in {eraPoint.year}: {formatCoord(eraPoint)}, about{' '}
            {eraPoint.nearest.km.toLocaleString('en-GB')} km from {eraPoint.nearest.place}.
          </p>
        )}

        <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          {(
            [
              ['Main cities', era.details.mainCities],
              ['Key trade', era.details.keyTrade],
              ['Innovations', era.details.innovations],
              ['Economic system', era.details.economicSystem],
              ['Population', era.population],
              ['Key figures', era.keyFigures],
            ] as const
          )
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k}>
                <dt className="font-medium text-gray-900 dark:text-gray-100">{k}</dt>
                <dd className="text-gray-700 dark:text-gray-300">{v}</dd>
              </div>
            ))}
        </dl>
        <p className="mt-4 border-t border-gray-200 pt-3 text-sm leading-relaxed text-gray-700 dark:border-gray-700 dark:text-gray-300">
          {era.historicalContext}
        </p>
      </article>
    </div>
  );
}
