'use client';

import type { ReactNode } from 'react';
import type { GlobalData } from '../../services/worldbank';
import {
  CASE_BY_SLUG,
  EVIDENCE_LABELS,
  FACTOR_BY_ID,
  type Direction,
  type Evidence,
  type Link,
  type Source,
} from '../../services/dominoCurated';
import { REGIME_LABELS, type RegimeType } from '../../services/politicsCurated';

export type DominoAnnualData = Pick<GlobalData, 'inflationRates' | 'unemploymentRates' | 'gdpGrowth' | 'governmentDebt' | 'interestRates'>;

export function tone(isDarkMode: boolean) {
  return {
    card: isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200',
    inset: isDarkMode ? 'bg-gray-900/60 border-gray-700' : 'bg-gray-50 border-gray-200',
    textPrimary: isDarkMode ? 'text-white' : 'text-gray-900',
    textSec: isDarkMode ? 'text-gray-300' : 'text-gray-600',
    textMuted: isDarkMode ? 'text-gray-400' : 'text-gray-500',
    border: isDarkMode ? 'border-gray-700' : 'border-gray-200',
    link: isDarkMode
      ? 'text-violet-300 hover:text-violet-200 underline decoration-violet-300/50 underline-offset-2 hover:decoration-violet-200'
      : 'text-violet-700 hover:text-violet-800 underline decoration-violet-700/40 underline-offset-2 hover:decoration-violet-800',
    input: isDarkMode ? 'bg-gray-900 border-gray-600 text-gray-100' : 'bg-white border-gray-300 text-gray-900',
    chip: isDarkMode
      ? 'border-gray-600 text-gray-300 hover:border-violet-400 hover:text-white'
      : 'border-gray-300 text-gray-700 hover:border-violet-500 hover:text-gray-900',
    chipOn: isDarkMode ? 'border-violet-400 bg-violet-500/20 text-white' : 'border-violet-600 bg-violet-50 text-violet-900',
    grid: isDarkMode ? '#374151' : '#e5e7eb',
    axis: isDarkMode ? '#9ca3af' : '#6b7280',
    tooltip: {
      backgroundColor: isDarkMode ? '#1f2937' : '#ffffff',
      border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
      borderRadius: 8,
      fontSize: 12,
      color: isDarkMode ? '#f3f4f6' : '#111827',
    },
  };
}

export const EVIDENCE_STYLE: Record<Evidence, { dot: string; light: string; dark: string; stroke: string; dash?: string }> = {
  strong: { dot: '#059669', light: 'bg-emerald-50 text-emerald-800 border-emerald-200', dark: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40', stroke: '#059669' },
  mixed: { dot: '#d97706', light: 'bg-amber-50 text-amber-800 border-amber-200', dark: 'bg-amber-500/15 text-amber-300 border-amber-500/40', stroke: '#d97706' },
  disputed: { dot: '#e11d48', light: 'bg-rose-50 text-rose-800 border-rose-200', dark: 'bg-rose-500/15 text-rose-300 border-rose-500/40', stroke: '#e11d48', dash: '5 4' },
};

export const DIRECTION_LABELS: Record<Direction, string> = {
  'econ-to-pol': 'Economy to politics',
  'pol-to-econ': 'Politics to economy',
  econ: 'Within the economy',
  pol: 'Within politics',
};

export const DIRECTION_COLORS: Record<Direction, string> = {
  'econ-to-pol': '#d97706',
  'pol-to-econ': '#7c3aed',
  econ: '#0284c7',
  pol: '#64748b',
};

export const EFFECT_WORDS: Record<Link['effect'], string> = {
  raises: 'raises',
  lowers: 'lowers',
  triggers: 'can trigger',
};

export function factorLabel(id: string): string {
  return FACTOR_BY_ID[id]?.label ?? id;
}

export function EvidenceBadge({ evidence, isDarkMode, className = '' }: { evidence: Evidence; isDarkMode: boolean; className?: string }) {
  const s = EVIDENCE_STYLE[evidence];
  return (
    <span
      title={EVIDENCE_LABELS[evidence].hint}
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${isDarkMode ? s.dark : s.light} ${className}`}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
      {EVIDENCE_LABELS[evidence].label} evidence
    </span>
  );
}

export function DirectionBadge({ direction, isDarkMode }: { direction: Direction; isDarkMode: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${isDarkMode ? 'border-gray-600 text-gray-300' : 'border-gray-300 text-gray-600'}`}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: DIRECTION_COLORS[direction] }} />
      {DIRECTION_LABELS[direction]}
    </span>
  );
}

export function regimeText(appliesTo: Link['appliesTo']): string {
  if (appliesTo === 'all') return 'All regime types';
  const set = new Set<RegimeType>(appliesTo);
  if (set.size === 2 && set.has('liberal-democracy') && set.has('electoral-democracy')) return 'Democracies';
  if (set.size === 2 && set.has('electoral-autocracy') && set.has('closed-autocracy')) return 'Autocracies';
  return appliesTo.map(r => REGIME_LABELS[r]).join(', ');
}

export function SourceList({ sources, isDarkMode, className = '' }: { sources: Source[]; isDarkMode: boolean; className?: string }) {
  const t = tone(isDarkMode);
  return (
    <ul className={`space-y-1 text-xs ${t.textMuted} ${className}`}>
      {sources.map(s => (
        <li key={s.text + (s.url ?? '')}>
          {s.url ? (
            <a href={s.url} target="_blank" rel="noopener noreferrer" className={t.link}>
              {s.text}
            </a>
          ) : (
            s.text
          )}
        </li>
      ))}
    </ul>
  );
}

function Label({ children, isDarkMode }: { children: ReactNode; isDarkMode: boolean }) {
  return <div className={`text-[10px] uppercase tracking-wider font-semibold mb-0.5 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>{children}</div>;
}

/** Full detail for one link: mechanism, lag, evidence, scope, counterexamples and sources. */
export function LinkDetail({
  link,
  isDarkMode,
  onOpenCase,
  compact = false,
}: {
  link: Link;
  isDarkMode: boolean;
  onOpenCase?: (slug: string) => void;
  compact?: boolean;
}) {
  const t = tone(isDarkMode);
  return (
    <div className={`space-y-3 text-sm ${t.textSec}`}>
      {!compact && <p className={`font-medium ${t.textPrimary}`}>{link.summary}</p>}
      <div className="flex flex-wrap gap-1.5">
        <EvidenceBadge evidence={link.evidence} isDarkMode={isDarkMode} />
        <DirectionBadge direction={link.direction} isDarkMode={isDarkMode} />
      </div>
      <div>
        <Label isDarkMode={isDarkMode}>How it works</Label>
        <p>{link.mechanism}</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <Label isDarkMode={isDarkMode}>Typical delay</Label>
          <p>{link.lag}</p>
        </div>
        <div>
          <Label isDarkMode={isDarkMode}>Applies to</Label>
          <p>{regimeText(link.appliesTo)}</p>
        </div>
      </div>
      {link.examples.length > 0 && (
        <div>
          <Label isDarkMode={isDarkMode}>Seen in</Label>
          <div className="flex flex-wrap gap-1.5">
            {link.examples.map(slug => {
              const c = CASE_BY_SLUG[slug];
              if (!c) return null;
              return onOpenCase ? (
                <button key={slug} type="button" onClick={() => onOpenCase(slug)} className={`rounded-full border px-2 py-0.5 text-xs ${t.chip}`}>
                  {c.title}
                </button>
              ) : (
                <span key={slug} className={`rounded-full border px-2 py-0.5 text-xs ${t.chip}`}>{c.title}</span>
              );
            })}
          </div>
        </div>
      )}
      <div>
        <Label isDarkMode={isDarkMode}>When the domino didn&apos;t fall</Label>
        {link.counterexamples.length > 0 ? (
          <ul className="space-y-2">
            {link.counterexamples.map(c => (
              <li key={c.text} className={`rounded-lg border p-2 ${t.inset}`}>
                <p>{c.text}</p>
                <p className={`mt-1 text-xs ${t.textMuted}`}>
                  <span className="font-semibold">Why: </span>
                  {c.why}
                  {c.caseSlug && onOpenCase && CASE_BY_SLUG[c.caseSlug] && (
                    <>
                      {' '}
                      <button type="button" className={t.link} onClick={() => onOpenCase(c.caseSlug!)}>
                        See the case study
                      </button>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`text-xs ${t.textMuted}`}>{link.noCounterexample}</p>
        )}
      </div>
      <div>
        <Label isDarkMode={isDarkMode}>Sources</Label>
        <SourceList sources={link.sources} isDarkMode={isDarkMode} />
      </div>
      <p className={`text-[11px] ${t.textMuted}`}>Last reviewed {link.lastReviewed}</p>
    </div>
  );
}

/** Small segmented control used for filters and tabs. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  isDarkMode,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  isDarkMode: boolean;
}) {
  const t = tone(isDarkMode);
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1">
      <span className={`mr-1 text-xs ${t.textMuted}`}>{label}</span>
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${value === o.value ? t.chipOn : t.chip}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Accessible tab strip; panels are rendered by the caller. */
export function Tabs<T extends string>({
  id,
  label,
  value,
  tabs,
  onChange,
  isDarkMode,
}: {
  id: string;
  label: string;
  value: T;
  tabs: { value: T; label: string }[];
  onChange: (v: T) => void;
  isDarkMode: boolean;
}) {
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    onChange(next.value);
    document.getElementById(`${id}-tab-${next.value}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className={`mb-4 flex gap-1 overflow-x-auto border-b ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
      {tabs.map((tab, i) => {
        const on = tab.value === value;
        return (
          <button
            key={tab.value}
            id={`${id}-tab-${tab.value}`}
            role="tab"
            type="button"
            aria-selected={on}
            aria-controls={`${id}-panel`}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(tab.value)}
            onKeyDown={e => onKey(e, i)}
            className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors ${
              on
                ? isDarkMode
                  ? 'border-violet-400 text-white font-medium'
                  : 'border-violet-600 text-violet-900 font-medium'
                : isDarkMode
                  ? 'border-transparent text-gray-400 hover:text-gray-200'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function Card({ children, isDarkMode, className = '', id }: { children: ReactNode; isDarkMode: boolean; className?: string; id?: string }) {
  return (
    <div id={id} className={`rounded-xl border p-4 sm:p-5 ${tone(isDarkMode).card} ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ title, sub, isDarkMode, right }: { title: string; sub?: ReactNode; isDarkMode: boolean; right?: ReactNode }) {
  const t = tone(isDarkMode);
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 className={`text-base font-semibold ${t.textPrimary}`}>{title}</h3>
        {sub && <p className={`mt-0.5 text-xs ${t.textMuted}`}>{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/** Pearson correlation, for labelling scatters. */
export function correlation(xs: number[], ys: number[]): number | null {
  const n = xs.length;
  if (n < 3) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : null;
}

export function fmt(v: number | null | undefined, dp = 1, suffix = ''): string {
  return v === null || v === undefined || !Number.isFinite(v) ? '–' : `${v.toFixed(dp)}${suffix}`;
}

export function signed(v: number | null | undefined, dp = 1, suffix = ''): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '–';
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(dp)}${suffix}`;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
