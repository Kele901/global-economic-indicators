'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CASE_BY_SLUG,
  DOMINO_BY_ID,
  DOMINOES,
  FACTOR_BY_ID,
  FACTORS,
  GROUP_COLORS,
  GROUP_LABELS,
  GROUP_ORDER,
  LINK_BY_ID,
  LINKS,
  type DominoStep,
} from '../../services/dominoCurated';
import { CHECKS_BY_KEY, CHECK_LABELS } from '../../services/politicsCurated';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_KEYS, type CountryKey } from '../../utils/countryMappings';
import { pathEvidence, upstream } from '../../utils/domino/graph';
import { EvidenceBadge, LinkDetail, Segmented, factorLabel, prefersReducedMotion, tone } from './shared';

interface Props {
  isDarkMode: boolean;
  dominoId: string;
  setDominoId: (id: string) => void;
  country: CountryKey | null;
  setCountry: (c: CountryKey | null) => void;
  onOpenCase: (slug: string) => void;
  onOpenFactor: (id: string) => void;
}

const PLAY_MS = 1700;
const COUNTRIES_BY_NAME = [...COUNTRY_KEYS].sort((a, b) => COUNTRY_DISPLAY_NAMES[a].localeCompare(COUNTRY_DISPLAY_NAMES[b]));

function breakerStrength(score: number): { label: string; cls: string } {
  if (score >= 3) return { label: 'Strong', cls: 'text-emerald-600 dark:text-emerald-400' };
  if (score === 2) return { label: 'Partial', cls: 'text-amber-600 dark:text-amber-400' };
  return { label: 'Weak', cls: 'text-rose-600 dark:text-rose-400' };
}

export default function DominoExplorer({ isDarkMode, dominoId, setDominoId, country, setCountry, onOpenCase, onOpenFactor }: Props) {
  const t = tone(isDarkMode);
  const domino = DOMINO_BY_ID[dominoId] ?? DOMINOES[0];
  const [revealed, setRevealed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<'forward' | 'reverse'>('forward');
  const [target, setTarget] = useState(domino.outcome);
  const [choice, setChoice] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  const total = domino.steps.length;

  useEffect(() => {
    setRevealed(0);
    setPlaying(false);
    setChoice(null);
    setTarget(domino.outcome);
  }, [domino]);

  useEffect(() => {
    if (!playing) return;
    if (revealed >= total) {
      setPlaying(false);
      return;
    }
    timer.current = window.setTimeout(() => setRevealed(r => Math.min(total, r + 1)), revealed === 0 ? 300 : PLAY_MS);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [playing, revealed, total]);

  const play = () => {
    if (prefersReducedMotion()) {
      setRevealed(total);
      return;
    }
    if (revealed >= total) setRevealed(0);
    setPlaying(p => !p);
  };
  const step = (by: number) => {
    setPlaying(false);
    setRevealed(r => Math.max(0, Math.min(total, r + by)));
  };

  const onKeys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    }
  };

  const reverse = useMemo(() => upstream(target, LINKS, 3), [target]);
  const starters = useMemo(() => new Map(DOMINOES.map(d => [d.starter, d])), []);
  const exampleCase = CASE_BY_SLUG[domino.example];
  const announce = revealed === 0 ? `Start: ${factorLabel(domino.starter)}` : `Step ${revealed} of ${total}: ${factorLabel(LINK_BY_ID[domino.steps[revealed - 1].link].to)}`;

const btn = `rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-40 aria-disabled:opacity-40 aria-disabled:cursor-not-allowed ${t.chip}`;
const btnPrimary = `rounded-lg px-3 py-1.5 text-sm font-medium text-white transition-colors aria-disabled:opacity-50 aria-disabled:cursor-not-allowed ${isDarkMode ? 'bg-violet-600 hover:bg-violet-500' : 'bg-violet-600 hover:bg-violet-700'}`;

  const tile = (factorId: string, note: string, opts: { link?: string; index?: number; small?: boolean }) => {
    const f = FACTOR_BY_ID[factorId];
    const link = opts.link ? LINK_BY_ID[opts.link] : null;
    return (
      <div
        className={`domino-fall rounded-xl border-l-4 border ${t.card} ${opts.small ? 'p-2.5' : 'p-3 sm:p-4'}`}
        style={{ borderLeftColor: f ? GROUP_COLORS[f.group] : undefined }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {opts.index !== undefined && (
              <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${isDarkMode ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-700'}`}>
                {opts.index}
              </span>
            )}
            <button type="button" className={`text-left font-semibold ${opts.small ? 'text-sm' : 'text-base'} ${t.textPrimary} hover:underline`} onClick={() => onOpenFactor(factorId)}>
              {f?.label ?? factorId}
            </button>
            {f && <span className="text-[10px] uppercase tracking-wider" style={{ color: GROUP_COLORS[f.group] }}>{GROUP_LABELS[f.group]}</span>}
          </div>
          {link && <EvidenceBadge evidence={link.evidence} isDarkMode={isDarkMode} />}
        </div>
        <p className={`mt-1 text-sm ${t.textSec}`}>{note}</p>
        {link && (
          <details className="mt-2">
            <summary className={`cursor-pointer text-xs ${t.link}`}>How it works, how long it takes, and when it didn&apos;t happen</summary>
            <div className="mt-2">
              <LinkDetail link={link} isDarkMode={isDarkMode} onOpenCase={onOpenCase} />
            </div>
          </details>
        )}
      </div>
    );
  };

  const branchBox = (afterStep: number) =>
    domino.branches
      .filter(b => b.afterStep === afterStep)
      .map(b => (
        <div key={b.label} className={`domino-fall ml-4 sm:ml-10 mt-2 rounded-xl border border-dashed p-3 ${isDarkMode ? 'border-violet-500/50 bg-violet-500/5' : 'border-violet-300 bg-violet-50/60'}`}>
          <div className={`mb-2 text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-violet-300' : 'text-violet-700'}`}>Fork: {b.label}</div>
          <ol className="space-y-2">
            {b.steps.map((s: DominoStep) => (
              <li key={s.link}>{tile(LINK_BY_ID[s.link]?.to ?? '', s.note, { link: s.link, small: true })}</li>
            ))}
          </ol>
        </div>
      ));

  const checks = country ? CHECKS_BY_KEY[country] : null;

  return (
    <div>
      {/* Picker */}
      <div role="group" aria-label="Choose a starting domino" className="mb-4 flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
        {DOMINOES.map(d => (
          <button
            key={d.id}
            type="button"
            aria-pressed={d.id === domino.id}
            onClick={() => setDominoId(d.id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition-colors ${d.id === domino.id ? t.chipOn : t.chip}`}
          >
            {d.title}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className={`rounded-xl border p-4 ${t.card}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-xl">
                <h3 className={`text-xl font-bold ${t.textPrimary}`}>{domino.title}</h3>
                <p className={`mt-1 text-sm ${t.textSec}`}>{domino.summary}</p>
                {exampleCase && (
                  <p className={`mt-1 text-xs ${t.textMuted}`}>
                    Real example:{' '}
                    <button type="button" className={t.link} onClick={() => onOpenCase(exampleCase.slug)}>
                      {exampleCase.title}
                    </button>
                  </p>
                )}
              </div>
              <Segmented
                label="Direction"
                value={mode}
                onChange={m => {
                  setPlaying(false);
                  setMode(m);
                }}
                isDarkMode={isDarkMode}
                options={[
                  { value: 'forward', label: 'Forward' },
                  { value: 'reverse', label: 'Reverse' },
                ]}
              />
            </div>

            {mode === 'forward' ? (
              <>
                <div role="group" aria-label="Domino controls. Left and right arrow keys step back and forward." onKeyDown={onKeys} className="mt-4 flex flex-wrap items-center gap-2">
                  <button type="button" className={btn} onClick={() => step(-1)} aria-disabled={revealed === 0}>
                    Back
                  </button>
                  <button type="button" className={btnPrimary} onClick={() => step(1)} aria-disabled={revealed >= total}>
                    {revealed === 0 ? 'Knock over the first domino' : revealed >= total ? 'All fallen' : 'Next domino'}
                  </button>
                  <button type="button" className={btn} onClick={play} aria-pressed={playing}>
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <button type="button" className={btn} onClick={() => { setPlaying(false); setRevealed(total); }} aria-disabled={revealed >= total}>
                    Show all
                  </button>
                  <button type="button" className={btn} onClick={() => { setPlaying(false); setRevealed(0); }} aria-disabled={revealed === 0}>
                    Reset
                  </button>
                  <span className={`ml-auto text-xs tabular-nums ${t.textMuted}`}>
                    Step {revealed} of {total}
                  </span>
                </div>
                <p className="sr-only" aria-live="polite">{announce}</p>

                <ol className="mt-4 space-y-2">
                  <li>
                    {tile(domino.starter, domino.trigger, { index: 0 })}
                    {branchBox(-1)}
                  </li>
                  {domino.steps.slice(0, revealed).map((s, i) => {
                    const l = LINK_BY_ID[s.link];
                    return (
                      <li key={s.link}>
                        <div aria-hidden className={`ml-6 h-4 w-0.5 ${isDarkMode ? 'bg-gray-600' : 'bg-gray-300'}`} />
                        {tile(l.to, s.note, { link: s.link, index: i + 1 })}
                        {branchBox(i)}
                      </li>
                    );
                  })}
                </ol>
                {revealed === total && (
                  <p className={`mt-3 text-sm ${t.textSec}`}>
                    The chain is only as strong as its weakest link:{' '}
                    <EvidenceBadge evidence={pathEvidence(domino.steps.map(s => LINK_BY_ID[s.link]))} isDarkMode={isDarkMode} />
                  </p>
                )}
              </>
            ) : (
              <div className="mt-4">
                <label className={`flex flex-wrap items-center gap-2 text-sm ${t.textSec}`}>
                  Trace back from
                  <select className={`rounded-md border px-2 py-1.5 text-sm ${t.input}`} value={target} onChange={e => setTarget(e.target.value)}>
                    {GROUP_ORDER.map(g => (
                      <optgroup key={g} label={GROUP_LABELS[g]}>
                        {FACTORS.filter(f => f.group === g).map(f => (
                          <option key={f.id} value={f.id}>{f.label}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
                <p className={`mt-2 text-xs ${t.textMuted}`}>
                  Everything in the ledger that can lead to {factorLabel(target).toLowerCase()} within three steps, with one route for each, best evidenced first.
                </p>
                {reverse.length === 0 ? (
                  <p className={`mt-3 text-sm ${t.textMuted}`}>Nothing in the ledger leads to this factor.</p>
                ) : (
                  <div className="mt-3 space-y-4">
                    {[1, 2, 3].map(d => {
                      const rows = reverse.filter(r => r.depth === d);
                      if (!rows.length) return null;
                      return (
                        <div key={d}>
                          <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>
                            {d === 1 ? 'Direct causes' : d === 2 ? 'Two steps back' : 'Three steps back'} ({rows.length})
                          </h4>
                          <ul className="space-y-1.5">
                            {rows.map(r => {
                              const starter = starters.get(r.factor);
                              return (
                                <li key={r.factor} className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border p-2 text-sm ${t.inset}`}>
                                  <button type="button" className={`font-medium ${t.link}`} onClick={() => onOpenFactor(r.factor)}>
                                    {factorLabel(r.factor)}
                                  </button>
                                  {r.via.length > 1 && (
                                    <span className={`text-xs ${t.textMuted}`}>
                                      via {r.via.slice(0, -1).map(l => factorLabel(l.to)).join(', then ')}
                                    </span>
                                  )}
                                  <span className="ml-auto flex items-center gap-2">
                                    <EvidenceBadge evidence={pathEvidence(r.via)} isDarkMode={isDarkMode} />
                                    {starter && starter.id !== domino.id && (
                                      <button type="button" className={`text-xs ${t.link}`} onClick={() => { setMode('forward'); setDominoId(starter.id); }}>
                                        Play this domino
                                      </button>
                                    )}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {/* Circuit breakers */}
          <div className={`rounded-xl border p-4 ${t.card}`}>
            <h3 className={`text-base font-semibold ${t.textPrimary}`}>Circuit breakers</h3>
            <p className={`mt-0.5 text-xs ${t.textMuted}`}>What can stop this chain. Pick a country to see how strong its institutional breakers are.</p>
            <label className={`mt-3 flex items-center gap-2 text-xs ${t.textMuted}`}>
              Country
              <select
                className={`flex-1 rounded-md border px-2 py-1.5 text-sm ${t.input}`}
                value={country ?? ''}
                onChange={e => setCountry(e.target.value ? (e.target.value as CountryKey) : null)}
              >
                <option value="">None selected</option>
                {COUNTRIES_BY_NAME.map(k => (
                  <option key={k} value={k}>{COUNTRY_DISPLAY_NAMES[k]}</option>
                ))}
              </select>
            </label>
            <ul className="mt-3 space-y-3">
              {domino.breakers.map(b => {
                const score = checks && b.check ? checks[b.check] : null;
                const s = score !== null ? breakerStrength(score) : null;
                return (
                  <li key={b.label} className="text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-medium ${t.textPrimary}`}>{b.label}</span>
                      {score !== null && s && (
                        <span className="flex items-center gap-1.5" title={`${CHECK_LABELS[b.check!].label}: ${score} of 4`}>
                          <span aria-hidden className="flex gap-0.5">
                            {[1, 2, 3, 4].map(i => (
                              <span key={i} className={`h-2 w-2 rounded-full ${i <= score ? 'bg-violet-500' : isDarkMode ? 'bg-gray-600' : 'bg-gray-200'}`} />
                            ))}
                          </span>
                          <span className={`text-xs font-semibold ${s.cls}`}>
                            {s.label}
                            <span className="sr-only"> ({score} of 4)</span>
                          </span>
                        </span>
                      )}
                    </div>
                    <p className={`text-xs ${t.textSec}`}>{b.text}</p>
                    {b.check && country && (
                      <p className={`text-[11px] ${t.textMuted}`}>
                        {COUNTRY_DISPLAY_NAMES[country]}: {CHECK_LABELS[b.check].hint.toLowerCase()}, scored {score} of 4.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className={`mt-3 text-[11px] ${t.textMuted}`}>
              Scores come from the Politics Ledger&apos;s checks-and-balances ratings (0 to 4). Breakers without a score depend on policy choices rather
              than institutions.
            </p>
          </div>

          {/* Quiz */}
          <div className={`rounded-xl border p-4 ${t.card}`}>
            <h3 className={`text-base font-semibold ${t.textPrimary}`}>Guess the next domino</h3>
            <p className={`mt-1 text-sm ${t.textSec}`}>{domino.quiz.setup}</p>
            <p className={`mt-2 text-sm font-medium ${t.textPrimary}`}>{domino.quiz.question}</p>
            <div role="group" aria-label="Answers" className="mt-2 space-y-1.5">
              {domino.quiz.options.map((o, i) => {
                const picked = choice === i;
                const right = i === domino.quiz.answer;
                const cls =
                  choice === null
                    ? t.chip
                    : right
                      ? isDarkMode
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                        : 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : picked
                        ? isDarkMode
                          ? 'border-rose-500 bg-rose-500/15 text-rose-200'
                          : 'border-rose-500 bg-rose-50 text-rose-900'
                        : `${t.chip} opacity-60`;
                return (
                  <button
                    key={o}
                    type="button"
                    disabled={choice !== null}
                    aria-pressed={picked}
                    onClick={() => setChoice(i)}
                    className={`block w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors ${cls}`}
                  >
                    {o}
                    {choice !== null && right && <span className="sr-only"> (correct answer)</span>}
                  </button>
                );
              })}
            </div>
            <div aria-live="polite">
              {choice !== null && (
                <div className="mt-3 text-sm">
                  <p className={`font-semibold ${choice === domino.quiz.answer ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {choice === domino.quiz.answer ? 'Right.' : 'Not quite.'}
                  </p>
                  <p className={`mt-1 ${t.textSec}`}>{domino.quiz.explanation}</p>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {domino.quiz.caseSlug && CASE_BY_SLUG[domino.quiz.caseSlug] && (
                      <button type="button" className={`text-xs ${t.link}`} onClick={() => onOpenCase(domino.quiz.caseSlug!)}>
                        Read the case study
                      </button>
                    )}
                    <button type="button" className={`text-xs ${t.link}`} onClick={() => setChoice(null)}>
                      Try again
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
