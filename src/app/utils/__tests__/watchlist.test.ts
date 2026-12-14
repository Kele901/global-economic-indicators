import { describe, expect, it } from 'vitest';
import {
  EMPTY_STATE,
  MAX_ITEMS,
  changeSinceVisit,
  decodeShare,
  encodeShare,
  exportJson,
  extremeNote,
  formatReading,
  isTriggered,
  makeItem,
  mergeDrafts,
  newlyTriggered,
  parseImport,
  parseState,
  toNotify,
  yearOnYear,
  type Reading,
  type WatchlistItem,
} from '../watchlist';
import { WATCHLIST_PRESETS } from '../../data/watchlistPresets';

const annual = (over: Partial<WatchlistItem> = {}): WatchlistItem => ({
  id: 'a', country: 'USA', metric: 'inflationRates', addedAt: 0, ...over,
});
const monthly = (over: Partial<WatchlistItem> = {}): WatchlistItem => ({
  id: 'm', country: 'UK', metric: 'bondYield10y', source: 'monthly', addedAt: 0, ...over,
});

describe('alerts', () => {
  it('triggers strictly above or below the threshold', () => {
    const above = annual({ threshold: { direction: 'above', value: 3 } });
    expect(isTriggered(above, 3.1)).toBe(true);
    expect(isTriggered(above, 3)).toBe(false);
    expect(isTriggered(above, null)).toBe(false);
    expect(isTriggered(annual({ threshold: { direction: 'below', value: 0 } }), -0.5)).toBe(true);
    expect(isTriggered(annual(), 99)).toBe(false);
  });

  it('formats monthly readings with their own units', () => {
    expect(formatReading(monthly(), 4.567)).toBe('4.57%');
    expect(formatReading(monthly({ metric: 'policyUncertainty' }), 212.4)).toBe('212');
  });
});

describe('changes over time', () => {
  it('compares annual readings with the previous year', () => {
    const r: Reading = { history: [['2023', 4.1], ['2024', 2.9]] };
    expect(yearOnYear(annual(), r)).toEqual({ value: expect.closeTo(-1.2, 5), from: '2023' });
  });

  it('compares monthly readings with the same month a year earlier', () => {
    const r: Reading = { history: [['2025-10', 4], ['2026-09', 4.4], ['2026-10', 4.5]] };
    expect(yearOnYear(monthly(), r)).toEqual({ value: 0.5, from: '2025-10' });
    expect(yearOnYear(monthly(), { history: [['2026-10', 4.5]] })).toBeNull();
  });

  it('notes multi-year highs and record lows', () => {
    const rising: Reading = { history: [['2018', 5], ['2019', 1], ['2020', 1], ['2021', 1], ['2022', 1], ['2023', 1], ['2024', 1], ['2025', 4]] };
    expect(extremeNote(annual(), rising)).toBe('Highest in 6 years');
    const falling: Reading = { history: [['2019', 5], ['2020', 4], ['2021', 3], ['2022', 2], ['2023', 1], ['2024', 0]] };
    expect(extremeNote(annual(), falling)).toBe('Lowest since records here began (2019)');
    expect(extremeNote(annual(), { history: [['2024', 1], ['2025', 2]] })).toBeNull();
  });

  it('reports the change since the last visit and flags new periods', () => {
    const prev = { ...EMPTY_STATE, values: { a: { period: '2024', value: 3 } } };
    expect(changeSinceVisit('a', { period: '2025', value: 3.5 }, prev)).toEqual({ value: 0.5, newReading: true, since: '2024' });
    expect(changeSinceVisit('a', { period: '2024', value: 3 }, prev)?.value).toBe(0);
    expect(changeSinceVisit('b', { period: '2025', value: 1 }, prev)).toBeNull();
  });
});

describe('visit state', () => {
  it('survives corrupt storage', () => {
    expect(parseState('{nope')).toEqual(EMPTY_STATE);
    expect(parseState(JSON.stringify({ triggered: ['x', 3], lastVisit: 5 }))).toEqual({ ...EMPTY_STATE, triggered: ['x'] });
  });

  it('finds alerts that are new since the last visit', () => {
    expect(newlyTriggered(['a', 'b'], { ...EMPTY_STATE, triggered: ['a'] })).toEqual(['b']);
  });

  it('announces each alert once until it stops triggering', () => {
    const first = toNotify(['a', 'b'], EMPTY_STATE);
    expect(first.announce).toEqual(['a', 'b']);
    const second = toNotify(['b'], { ...EMPTY_STATE, notified: first.notified });
    expect(second).toEqual({ announce: [], notified: ['b'] });
    expect(toNotify(['a', 'b'], { ...EMPTY_STATE, notified: second.notified }).announce).toEqual(['a']);
  });
});

describe('import, export and share links', () => {
  const items = [
    makeItem({ country: 'USA', metric: 'inflationRates', threshold: { direction: 'above', value: 3 } }, 1, 0),
    makeItem({ country: 'Italy', metric: 'bondYield10y', source: 'monthly', threshold: { direction: 'below', value: 2.5 } }, 1, 1),
    makeItem({ country: 'Japan', metric: 'governmentDebt' }, 1, 2),
  ];

  it('round-trips an export through import', () => {
    expect(parseImport(exportJson(items))).toEqual([
      { country: 'USA', metric: 'inflationRates', threshold: { direction: 'above', value: 3 } },
      { country: 'Italy', metric: 'bondYield10y', source: 'monthly', threshold: { direction: 'below', value: 2.5 } },
      { country: 'Japan', metric: 'governmentDebt' },
    ]);
  });

  it('skips invalid rows on import and rejects non-watchlist files', () => {
    expect(parseImport('[{"country":"Atlantis","metric":"inflationRates"},{"country":"UK","metric":"gdpGrowth"}]'))
      .toEqual([{ country: 'UK', metric: 'gdpGrowth' }]);
    expect(parseImport('{"hello":1}')).toBeNull();
    expect(parseImport('not json')).toBeNull();
  });

  it('round-trips a share link', () => {
    const param = encodeShare(items);
    expect(param).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeShare(param)).toEqual(parseImport(exportJson(items)));
  });

  it('rejects tampered or oversized share links', () => {
    expect(decodeShare('')).toBeNull();
    expect(decodeShare('<script>')).toBeNull();
    expect(decodeShare('a'.repeat(4001))).toBeNull();
    const bad = Buffer.from(JSON.stringify([['USA', 'notAMetric', 0]])).toString('base64url');
    expect(decodeShare(bad)).toBeNull();
  });

  it('merges without duplicates and respects the cap', () => {
    const merged = mergeDrafts(items, [{ country: 'USA', metric: 'inflationRates' }, { country: 'UK', metric: 'gdpGrowth' }], 2);
    expect(merged).toHaveLength(4);
    const many = Array.from({ length: 40 }, (_, i) => ({ country: i % 2 ? 'USA' : 'UK', metric: ['gdpGrowth', 'inflationRates', 'governmentDebt', 'unemploymentRates', 'interestRates'][i % 5] }));
    expect(mergeDrafts([], many).length).toBeLessThanOrEqual(MAX_ITEMS);
  });
});

describe('presets', () => {
  it('only contain valid items that fit in the list', () => {
    for (const p of WATCHLIST_PRESETS) {
      expect(p.items.length).toBeLessThanOrEqual(MAX_ITEMS);
      expect(parseImport(JSON.stringify(p.items))).toEqual(p.items);
    }
  });
});
