'use client';

import { useMemo, useState } from 'react';
import {
  DOMINOES,
  FACTOR_BY_ID,
  FACTORS,
  GROUP_COLORS,
  GROUP_LABELS,
  GROUP_ORDER,
  LINK_BY_ID,
  LINKS,
  linkApplies,
  type Direction,
  type Evidence,
  type Link,
  type MeasureId,
} from '../../services/dominoCurated';
import { REGIME_LABELS, REGIME_ORDER, type RegimeType } from '../../services/politicsCurated';
import { dominoFactors, layeredLayout, pathEvidence, paths } from '../../utils/domino/graph';
import {
  DIRECTION_COLORS,
  DIRECTION_LABELS,
  EFFECT_WORDS,
  EVIDENCE_STYLE,
  EvidenceBadge,
  LinkDetail,
  Segmented,
  factorLabel,
  tone,
} from './shared';
import type { DirectionFilter, EvidenceFilter } from '../../domino-ledger/DominoLedgerClient';

const W = 900;
const H = 620;
const PAD_X = 66;
const NODE_R = 8;
const RANK: Record<Evidence, number> = { strong: 0, mixed: 1, disputed: 2 };

const MEASURE_NAMES: Record<MeasureId, string> = {
  misery: 'misery index',
  food: 'food prices',
  fuel: 'fuel subsidy reforms',
  wages: 'real wages',
  epu: 'policy uncertainty',
  yields: 'bond yields',
  imf: 'IMF programmes',
  defaults: 'sovereign defaults',
  sanctions: 'sanctions',
  unrest: 'unrest index',
  swing: 'incumbent swing',
  coups: 'coups',
  conflict: 'battle deaths',
  trust: 'trust in government',
  populist: 'populist vote',
  cbi: 'central bank independence',
};

function wrap(label: string, max = 17): string[] {
  const words = label.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) {
      lines.push(cur);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

function edgePath(a: { x: number; y: number }, b: { x: number; y: number }) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(0.22 * len, 90);
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const trim = (px: number, py: number, qx: number, qy: number, by: number) => {
    const l = Math.hypot(qx - px, qy - py) || 1;
    return { x: qx - ((qx - px) / l) * by, y: qy - ((qy - py) / l) * by };
  };
  const start = trim(cx, cy, a.x, a.y, NODE_R + 2);
  const end = trim(cx, cy, b.x, b.y, NODE_R + 5);
  return `M${start.x.toFixed(1)},${start.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${end.x.toFixed(1)},${end.y.toFixed(1)}`;
}

interface Props {
  isDarkMode: boolean;
  factor: string | null;
  setFactor: (id: string | null) => void;
  direction: DirectionFilter;
  setDirection: (d: DirectionFilter) => void;
  evidence: EvidenceFilter;
  setEvidence: (e: EvidenceFilter) => void;
  regime: RegimeType | null;
  setRegime: (r: RegimeType | null) => void;
  onOpenCase: (slug: string) => void;
  onOpenMeasure: (id: MeasureId) => void;
}

export default function CauseEffectMap({
  isDarkMode,
  factor,
  setFactor,
  direction,
  setDirection,
  evidence,
  setEvidence,
  regime,
  setRegime,
  onOpenCase,
  onOpenMeasure,
}: Props) {
  const t = tone(isDarkMode);
  const [view, setView] = useState<'diagram' | 'list'>('diagram');
  const [hover, setHover] = useState<string | null>(null);
  const [pathFrom, setPathFrom] = useState('oil-price');
  const [pathTo, setPathTo] = useState('government-falls');
  const [depth, setDepth] = useState(3);
  const [shownPath, setShownPath] = useState<string[] | null>(null);

  const layout = useMemo(() => layeredLayout(FACTORS, LINKS, GROUP_ORDER, { width: W, height: H, padX: PAD_X, padY: 58 }), []);

  const visible = useMemo(
    () =>
      LINKS.filter(
        l =>
          (direction === 'all' || l.direction === direction) &&
          (evidence === 'all' || RANK[l.evidence] <= RANK[evidence]) &&
          linkApplies(l, regime),
      ),
    [direction, evidence, regime],
  );
  const visibleIds = useMemo(() => new Set(visible.map(l => l.id)), [visible]);
  const degree = useMemo(() => {
    const d: Record<string, number> = {};
    for (const l of visible) {
      d[l.from] = (d[l.from] ?? 0) + 1;
      d[l.to] = (d[l.to] ?? 0) + 1;
    }
    return d;
  }, [visible]);

  const active = hover ?? factor;
  const pathSet = shownPath ? new Set(shownPath) : null;
  const pathNodes = shownPath ? new Set(shownPath.flatMap(id => [LINK_BY_ID[id].from, LINK_BY_ID[id].to])) : null;
  const neighbourSet = useMemo(() => {
    if (!active) return null;
    const s = new Set([active]);
    for (const l of visible) {
      if (l.from === active) s.add(l.to);
      if (l.to === active) s.add(l.from);
    }
    return s;
  }, [active, visible]);

  const found = useMemo(() => paths(pathFrom, pathTo, visible, depth), [pathFrom, pathTo, visible, depth]);

  const selected = factor ? FACTOR_BY_ID[factor] : null;
  const incoming = selected ? visible.filter(l => l.to === selected.id) : [];
  const outgoing = selected ? visible.filter(l => l.from === selected.id) : [];
  const inDominoes = selected ? DOMINOES.filter(d => dominoFactors(d, LINK_BY_ID).includes(selected.id)) : [];
  const hubs = useMemo(
    () =>
      Object.entries(degree)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id]) => id),
    [degree],
  );

  const edgeOpacity = (l: Link) => {
    if (pathSet) return pathSet.has(l.id) ? 1 : 0.07;
    if (!active) return 0.55;
    return l.from === active || l.to === active ? 1 : 0.07;
  };
  const nodeOpacity = (id: string) => {
    if (!degree[id]) return 0.25;
    if (pathNodes) return pathNodes.has(id) ? 1 : 0.3;
    if (!neighbourSet) return 1;
    return neighbourSet.has(id) ? 1 : 0.3;
  };

  const sortedFactors = useMemo(() => [...FACTORS].sort((a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group)), []);

  const linkRow = (l: Link, side: 'from' | 'to') => (
    <details key={l.id} className={`group rounded-lg border ${t.inset}`}>
      <summary className="flex cursor-pointer list-none items-start gap-2 p-2.5 text-sm">
        <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: EVIDENCE_STYLE[l.evidence].dot }} />
        <span className="flex-1">
          <span className={t.textPrimary}>{l.summary}</span>
          <span className={`block text-xs ${t.textMuted}`}>
            {side === 'from' ? `From ${factorLabel(l.from)}` : `To ${factorLabel(l.to)}`} · {l.lag}
          </span>
        </span>
        <span aria-hidden className={`text-xs ${t.textMuted} transition-transform group-open:rotate-90`}>›</span>
      </summary>
      <div className="px-2.5 pb-3">
        <LinkDetail link={l} isDarkMode={isDarkMode} onOpenCase={onOpenCase} compact />
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={`text-xs ${t.link}`} onClick={() => setFactor(side === 'from' ? l.from : l.to)}>
            Go to {factorLabel(side === 'from' ? l.from : l.to)}
          </button>
        </div>
      </div>
    </details>
  );

  const selectCls = `rounded-md border px-2 py-1.5 text-sm ${t.input}`;

  return (
    <div>
      {/* Filters */}
      <div className={`mb-4 flex flex-col gap-2 rounded-xl border p-3 ${t.card}`}>
        <Segmented
          label="Direction"
          value={direction}
          onChange={v => setDirection(v)}
          isDarkMode={isDarkMode}
          options={[
            { value: 'all', label: 'All' },
            { value: 'econ-to-pol', label: DIRECTION_LABELS['econ-to-pol'] },
            { value: 'pol-to-econ', label: DIRECTION_LABELS['pol-to-econ'] },
            { value: 'econ', label: DIRECTION_LABELS.econ },
            { value: 'pol', label: DIRECTION_LABELS.pol },
          ]}
        />
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Segmented
            label="Evidence"
            value={evidence}
            onChange={v => setEvidence(v)}
            isDarkMode={isDarkMode}
            options={[
              { value: 'all', label: 'All' },
              { value: 'mixed', label: 'Strong and mixed' },
              { value: 'strong', label: 'Strong only' },
            ]}
          />
          <label className={`flex items-center gap-2 text-xs ${t.textMuted}`}>
            Regime type
            <select
              className={selectCls}
              value={regime ?? 'all'}
              onChange={e => setRegime(e.target.value === 'all' ? null : (e.target.value as RegimeType))}
            >
              <option value="all">Any regime</option>
              {REGIME_ORDER.map(r => (
                <option key={r} value={r}>
                  {REGIME_LABELS[r]}
                  {r === 'electoral-autocracy' ? ' (hybrid)' : ''}
                </option>
              ))}
            </select>
          </label>
          <Segmented<'diagram' | 'list'>
            label="View"
            value={view}
            onChange={setView}
            isDarkMode={isDarkMode}
            options={[
              { value: 'diagram', label: 'Diagram' },
              { value: 'list', label: 'List' },
            ]}
          />
        </div>
        <p className={`text-xs ${t.textMuted}`} aria-live="polite">
          Showing {visible.length} of {LINKS.length} links
          {regime ? ` that apply to ${REGIME_LABELS[regime].toLowerCase()}s` : ''}.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {view === 'diagram' ? (
            <div className={`rounded-xl border p-2 ${t.card}`}>
              <div className="overflow-x-auto">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="min-w-[720px] w-full h-auto"
                  role="group"
                  aria-label="Network of cause-and-effect links between economic and political factors. Use Tab to move between factors and Enter to select one, or switch to the list view."
                  onMouseLeave={() => setHover(null)}
                >
                  <defs>
                    {(Object.keys(DIRECTION_COLORS) as Direction[]).map(d => (
                      <marker key={d} id={`dl-arrow-${d}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M0,0 L10,5 L0,10 z" fill={DIRECTION_COLORS[d]} />
                      </marker>
                    ))}
                  </defs>
                  {GROUP_ORDER.map((g, i) => {
                    const x = PAD_X + (i * (W - PAD_X * 2)) / (GROUP_ORDER.length - 1);
                    return (
                      <text key={g} x={x} y={20} textAnchor="middle" fontSize={12} fontWeight={600} fill={GROUP_COLORS[g]}>
                        {GROUP_LABELS[g]}
                      </text>
                    );
                  })}
                  <g>
                    {visible.map(l => {
                      const a = layout[l.from];
                      const b = layout[l.to];
                      if (!a || !b) return null;
                      const s = EVIDENCE_STYLE[l.evidence];
                      const op = edgeOpacity(l);
                      return (
                        <path
                          key={l.id}
                          d={edgePath(a, b)}
                          fill="none"
                          stroke={DIRECTION_COLORS[l.direction]}
                          strokeWidth={l.evidence === 'strong' ? 2 : 1.4}
                          strokeDasharray={s.dash}
                          strokeOpacity={op}
                          markerEnd={op > 0.2 ? `url(#dl-arrow-${l.direction})` : undefined}
                        >
                          <title>{l.summary}</title>
                        </path>
                      );
                    })}
                  </g>
                  <g>
                    {sortedFactors.map(f => {
                      const p = layout[f.id];
                      if (!p) return null;
                      const lines = wrap(f.label);
                      const on = factor === f.id;
                      const deg = degree[f.id] ?? 0;
                      return (
                        <g
                          key={f.id}
                          transform={`translate(${p.x},${p.y})`}
                          opacity={nodeOpacity(f.id)}
                          role="button"
                          tabIndex={deg ? 0 : -1}
                          aria-pressed={on}
                          aria-label={`${f.label}, ${GROUP_LABELS[f.group]}: ${deg} visible link${deg === 1 ? '' : 's'}`}
                          className="cursor-pointer outline-none [&:focus-visible>circle.ring]:opacity-100"
                          onClick={() => setFactor(on ? null : f.id)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setFactor(on ? null : f.id);
                            }
                          }}
                          onMouseEnter={() => setHover(f.id)}
                          onMouseLeave={() => setHover(null)}
                          onFocus={() => setHover(f.id)}
                          onBlur={() => setHover(null)}
                        >
                          <circle className="ring" r={NODE_R + 6} fill="none" stroke={isDarkMode ? '#c4b5fd' : '#7c3aed'} strokeWidth={2} opacity={0} />
                          <circle
                            r={on ? NODE_R + 2 : NODE_R}
                            fill={GROUP_COLORS[f.group]}
                            stroke={on ? (isDarkMode ? '#fff' : '#111827') : isDarkMode ? '#111827' : '#fff'}
                            strokeWidth={on ? 3 : 2}
                          />
                          <text
                            textAnchor="middle"
                            fontSize={11.5}
                            fontWeight={on ? 700 : 500}
                            fill={isDarkMode ? '#e5e7eb' : '#1f2937'}
                            paintOrder="stroke"
                            stroke={isDarkMode ? '#1f2937' : '#ffffff'}
                            strokeWidth={3}
                          >
                            {lines.map((line, i) => (
                              <tspan key={line} x={0} y={NODE_R + 13 + i * 12}>
                                {i < lines.length - 1 ? `${line} ` : line}
                              </tspan>
                            ))}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                </svg>
              </div>
              <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pb-1 pt-2 text-[11px] ${t.textMuted}`}>
                {(Object.keys(DIRECTION_COLORS) as Direction[]).map(d => (
                  <span key={d} className="inline-flex items-center gap-1.5">
                    <span aria-hidden className="h-0.5 w-4" style={{ backgroundColor: DIRECTION_COLORS[d] }} />
                    {DIRECTION_LABELS[d]}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden className="h-0 w-4 border-t-2 border-dashed" style={{ borderColor: EVIDENCE_STYLE.disputed.stroke }} />
                  Disputed (dashed); strong links are thicker
                </span>
                <span className="sm:hidden">Scroll sideways, or use the list view.</span>
              </div>
            </div>
          ) : (
            <div className={`rounded-xl border p-3 ${t.card}`}>
              <ul className="space-y-4">
                {GROUP_ORDER.map(g => {
                  const factors = FACTORS.filter(f => f.group === g && visible.some(l => l.from === f.id));
                  if (!factors.length) return null;
                  return (
                    <li key={g}>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider" style={{ color: GROUP_COLORS[g] }}>
                        {GROUP_LABELS[g]}
                      </h3>
                      <ul className="space-y-3">
                        {factors.map(f => (
                          <li key={f.id}>
                            <button type="button" className={`mb-1 text-sm font-semibold ${t.link}`} onClick={() => setFactor(f.id)}>
                              {f.label}
                            </button>
                            <div className="space-y-1.5">{visible.filter(l => l.from === f.id).map(l => linkRow(l, 'to'))}</div>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Side panel */}
        <aside className={`rounded-xl border p-4 lg:max-h-[760px] lg:overflow-y-auto ${t.card}`} aria-live="polite">
          {selected ? (
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: GROUP_COLORS[selected.group] }}>
                  {GROUP_LABELS[selected.group]}
                </span>
                <button type="button" className={`text-xs ${t.link}`} onClick={() => setFactor(null)}>
                  Clear
                </button>
              </div>
              <h3 className={`text-lg font-bold ${t.textPrimary}`}>{selected.label}</h3>
              <p className={`mt-1 text-sm ${t.textSec}`}>{selected.description}</p>
              {selected.measureId && (
                <button type="button" className={`mt-2 text-sm ${t.link}`} onClick={() => onOpenMeasure(selected.measureId!)}>
                  See the {MEASURE_NAMES[selected.measureId]} chart
                </button>
              )}
              <h4 className={`mt-4 mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>What drives it ({incoming.length})</h4>
              <div className="space-y-1.5">{incoming.length ? incoming.map(l => linkRow(l, 'from')) : <p className={`text-sm ${t.textMuted}`}>No links with the current filters.</p>}</div>
              <h4 className={`mt-4 mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>What it drives ({outgoing.length})</h4>
              <div className="space-y-1.5">{outgoing.length ? outgoing.map(l => linkRow(l, 'to')) : <p className={`text-sm ${t.textMuted}`}>No links with the current filters.</p>}</div>
              {inDominoes.length > 0 && (
                <p className={`mt-4 text-xs ${t.textMuted}`}>Appears in the dominoes: {inDominoes.map(d => d.title).join('; ')}.</p>
              )}
            </div>
          ) : (
            <div>
              <h3 className={`text-base font-semibold ${t.textPrimary}`}>Pick a factor</h3>
              <p className={`mt-1 text-sm ${t.textSec}`}>
                Click or tab to any factor on the map to see the links into and out of it: how each one works, how long it takes, how strong the
                evidence is and when it failed to happen.
              </p>
              <h4 className={`mt-4 mb-2 text-xs font-semibold uppercase tracking-wider ${t.textMuted}`}>Most connected</h4>
              <div className="flex flex-wrap gap-1.5">
                {hubs.map(id => (
                  <button key={id} type="button" onClick={() => setFactor(id)} className={`rounded-full border px-2.5 py-1 text-xs ${t.chip}`}>
                    {factorLabel(id)} ({degree[id]})
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Path finder */}
      <div className={`mt-4 rounded-xl border p-4 ${t.card}`}>
        <h3 className={`text-base font-semibold ${t.textPrimary}`}>Find the indirect paths</h3>
        <p className={`mt-0.5 mb-3 text-xs ${t.textMuted}`}>
          How can one factor lead to another? Paths use only the links shown with the current filters, shortest first. Each path is rated by its weakest link.
        </p>
        <div className="flex flex-wrap items-end gap-3">
          <label className={`flex flex-col gap-1 text-xs ${t.textMuted}`}>
            From
            <select className={selectCls} value={pathFrom} onChange={e => { setPathFrom(e.target.value); setShownPath(null); }}>
              {sortedFactors.map(f => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </label>
          <label className={`flex flex-col gap-1 text-xs ${t.textMuted}`}>
            To
            <select className={selectCls} value={pathTo} onChange={e => { setPathTo(e.target.value); setShownPath(null); }}>
              {sortedFactors.map(f => (
                <option key={f.id} value={f.id}>{f.label}</option>
              ))}
            </select>
          </label>
          <label className={`flex flex-col gap-1 text-xs ${t.textMuted}`}>
            Up to
            <select className={selectCls} value={depth} onChange={e => { setDepth(Number(e.target.value)); setShownPath(null); }}>
              {[2, 3, 4].map(n => (
                <option key={n} value={n}>{n} steps</option>
              ))}
            </select>
          </label>
          {shownPath && (
            <button type="button" className={`text-sm ${t.link}`} onClick={() => setShownPath(null)}>
              Clear highlighted path
            </button>
          )}
        </div>
        <div className="mt-3" aria-live="polite">
          {pathFrom === pathTo ? (
            <p className={`text-sm ${t.textMuted}`}>Pick two different factors.</p>
          ) : found.length === 0 ? (
            <p className={`text-sm ${t.textMuted}`}>No path of {depth} steps or fewer with the current filters.</p>
          ) : (
            <>
              <p className={`mb-2 text-xs ${t.textMuted}`}>
                {found.length} path{found.length === 1 ? '' : 's'} found{found.length > 8 ? '; showing the first 8' : ''}.
              </p>
              <ol className="space-y-2">
                {found.slice(0, 8).map(p => {
                  const ids = p.map(l => l.id);
                  const on = shownPath?.join() === ids.join();
                  return (
                    <li key={ids.join()} className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border p-2 text-sm ${on ? t.chipOn : t.inset}`}>
                      <span className={t.textPrimary}>{factorLabel(p[0].from)}</span>
                      {p.map(l => (
                        <span key={l.id} className="inline-flex items-center gap-2">
                          <span className={`text-xs ${t.textMuted}`}>{EFFECT_WORDS[l.effect]} →</span>
                          <span className={t.textPrimary}>{factorLabel(l.to)}</span>
                        </span>
                      ))}
                      <span className="ml-auto flex items-center gap-2">
                        <EvidenceBadge evidence={pathEvidence(p)} isDarkMode={isDarkMode} />
                        {view === 'diagram' && (
                          <button type="button" className={`text-xs ${t.link}`} aria-pressed={on} onClick={() => setShownPath(on ? null : ids)}>
                            {on ? 'Hide' : 'Show on map'}
                          </button>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
