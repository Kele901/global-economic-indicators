import { describe, it, expect } from 'vitest';
import { FACTORS, GROUP_ORDER, LINKS, type Link } from '../../services/dominoCurated';
import { incumbentSwing, latestMisery, miseryIndex, electionsToWatch, populistShare } from '../domino/measures';
import { layeredLayout, pathEvidence, paths, upstream } from '../domino/graph';
import { parseDominoState, serializeDominoState } from '../domino/urlState';
import type { CountryData } from '../../services/worldbank';

const link = (id: string, from: string, to: string, evidence: Link['evidence'] = 'strong'): Link => ({
  id,
  from,
  to,
  evidence,
  effect: 'raises',
  summary: '',
  mechanism: '',
  lag: '',
  direction: 'econ',
  appliesTo: 'all',
  examples: [],
  counterexamples: [],
  lastReviewed: '2026-12-06',
  sources: [],
});

describe('misery index', () => {
  const inflation = [
    { year: 2019, UK: 1.8 },
    { year: 2024, UK: 2.5 },
    { year: 2025, UK: 3.9 },
  ] as unknown as CountryData[];
  const unemployment = [
    { year: 2019, UK: 3.8 },
    { year: 2024, UK: 4.3 },
    { year: 2025, UK: 4.7 },
  ] as unknown as CountryData[];

  it('adds inflation and unemployment for years with both', () => {
    const pts = miseryIndex(inflation, unemployment, 'UK');
    expect(pts.map(p => p.year)).toEqual([2019, 2024, 2025]);
    expect(pts[2].misery).toBeCloseTo(8.6, 5);
  });

  it('returns the latest reading with its five-year change', () => {
    const latest = latestMisery(miseryIndex(inflation, unemployment, 'UK'), 2025)!;
    expect(latest.year).toBe(2025);
    expect(latest.change5y).toBeNull();
    const at2024 = latestMisery(miseryIndex(inflation, unemployment, 'UK'), 2024)!;
    expect(at2024.change5y).toBeCloseTo(6.8 - 5.6, 5);
  });

  it('handles missing data', () => {
    expect(miseryIndex(undefined, unemployment, 'UK')).toEqual([]);
    expect(latestMisery([], 2025)).toBeNull();
  });
});

describe('incumbent swing and populist share', () => {
  it('finds the 2024 UK Conservative loss', () => {
    const uk2024 = incumbentSwing('UK').find(s => s.year === 2024);
    expect(uk2024).toBeDefined();
    expect(uk2024!.swing).toBeCloseTo(-19.9, 1);
  });

  it('computes swings as the change in vote share', () => {
    for (const s of incumbentSwing('Germany')) expect(s.swing).toBeCloseTo(s.pct - s.prevPct, 1);
  });

  it('keeps populist shares between 0 and 100', () => {
    for (const p of populistShare('Italy')) {
      expect(p.share).toBeGreaterThanOrEqual(0);
      expect(p.share).toBeLessThanOrEqual(100);
    }
  });
});

describe('elections to watch', () => {
  it('lists only elections after the reference date and within the window', () => {
    const asOf = '2026-12-06';
    const rows = electionsToWatch({}, asOf, 18);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.date > asOf).toBe(true);
      expect(r.date <= '2028-06-06').toBe(true);
    }
    const dates = rows.map(r => r.date);
    expect([...dates].sort()).toEqual(dates);
  });
});

describe('graph helpers', () => {
  const sample = [link('a-b', 'a', 'b'), link('b-c', 'b', 'c', 'mixed'), link('a-c', 'a', 'c'), link('c-d', 'c', 'd', 'disputed')];

  it('finds direct and indirect paths, shortest first', () => {
    const found = paths('a', 'c', sample, 3);
    expect(found.map(p => p.map(l => l.id))).toEqual([['a-c'], ['a-b', 'b-c']]);
    expect(paths('a', 'a', sample)).toEqual([]);
    expect(paths('d', 'a', sample)).toEqual([]);
  });

  it('respects the depth limit', () => {
    expect(paths('a', 'd', sample, 1)).toEqual([]);
    expect(paths('a', 'd', sample, 3).length).toBe(2);
  });

  it('rates a path by its weakest link', () => {
    expect(pathEvidence([sample[0]])).toBe('strong');
    expect(pathEvidence([sample[0], sample[1]])).toBe('mixed');
    expect(pathEvidence([sample[2], sample[3]])).toBe('disputed');
  });

  it('walks causes upstream by depth', () => {
    const up = upstream('d', sample, 3);
    const depth = Object.fromEntries(up.map(u => [u.factor, u.depth]));
    expect(depth.c).toBe(1);
    expect(depth.a).toBe(2);
    expect(depth.b).toBe(2);
    expect(depth.d).toBeUndefined();
  });

  it('finds real chains in the curated map', () => {
    expect(paths('oil-price', 'government-falls', LINKS, 4).length).toBeGreaterThan(0);
  });

  it('places every factor inside the canvas', () => {
    const pos = layeredLayout(FACTORS, LINKS, GROUP_ORDER, { width: 900, height: 620, padX: 66, padY: 58 });
    for (const f of FACTORS) {
      const p = pos[f.id];
      expect(p, f.id).toBeDefined();
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(900);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(620);
    }
  });
});

describe('URL state', () => {
  it('round-trips known keys in a stable order', () => {
    const state = { domino: 'oil-collapse', case: 'uk-2022', country: 'UK', regime: 'liberal-democracy' };
    const qs = serializeDominoState(state);
    expect(qs).toBe('?domino=oil-collapse&case=uk-2022&country=UK&regime=liberal-democracy');
    expect(parseDominoState(qs)).toEqual(state);
  });

  it('drops unknown keys and unsafe values', () => {
    expect(parseDominoState('?domino=<script>&foo=bar&case=ok-1')).toEqual({ case: 'ok-1' });
    expect(serializeDominoState({})).toBe('');
  });
});
