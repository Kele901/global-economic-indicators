import { describe, expect, it } from 'vitest';
import {
  crossCountryMatrix,
  describeCorrelation,
  firstDifferences,
  fisherInterval,
  median,
  pairForCountry,
  pairSeries,
  rollingCorrelation,
  strengthBand,
  yearSeries,
} from '../correlationEngine';
import type { CountryData } from '../../services/worldbank';

const rows = (vals: Record<number, Record<string, number | null | ''>>): CountryData[] =>
  Object.entries(vals).map(([year, v]) => ({ year, ...v }) as unknown as CountryData);

describe('yearSeries', () => {
  it('skips missing and blank values instead of reading them as zero', () => {
    const data = rows({ 2000: { USA: 1 }, 2001: { USA: null }, 2002: { USA: '' }, 2003: { USA: 0 } });
    expect(yearSeries(data, 'USA')).toEqual([[2000, 1], [2003, 0]]);
    expect(yearSeries(undefined, 'USA')).toEqual([]);
  });
});

describe('firstDifferences', () => {
  it('only differences consecutive years', () => {
    expect(firstDifferences([[2000, 1], [2001, 3], [2003, 4], [2004, 2]])).toEqual([[2001, 2], [2004, -2]]);
  });
});

describe('pairSeries', () => {
  it('pairs A in year t with B in year t + lag', () => {
    const a: [number, number][] = [[2000, 1], [2001, 2], [2002, 3]];
    const b: [number, number][] = [[2001, 10], [2002, 20], [2003, 30]];
    expect(pairSeries(a, b, 1)).toEqual({ years: [2000, 2001, 2002], xs: [1, 2, 3], ys: [10, 20, 30] });
    expect(pairSeries(a, b, 0).years).toEqual([2001, 2002]);
  });

  it('can correlate changes instead of levels', () => {
    const data = rows({ 2000: { X: 1 }, 2001: { X: 2 }, 2002: { X: 4 } });
    expect(pairForCountry(data, data, 'X', 0, true)).toEqual({ years: [2001, 2002], xs: [1, 2], ys: [1, 2] });
  });
});

describe('fisherInterval', () => {
  it('gives a range that excludes zero for a strong, long sample', () => {
    const i = fisherInterval(0.6, 30);
    expect(i.low).toBeGreaterThan(0.29);
    expect(i.high).toBeLessThan(0.8);
    expect(i.significant).toBe(true);
  });

  it('is wide and not significant for a short sample', () => {
    const i = fisherInterval(0.5, 6);
    expect(i.low).toBeLessThan(0);
    expect(i.significant).toBe(false);
    expect(fisherInterval(0.9, 3)).toEqual({ low: -1, high: 1, significant: false });
  });

  it('copes with perfect correlations', () => {
    expect(fisherInterval(1, 20).high).toBeLessThanOrEqual(1);
  });
});

describe('rollingCorrelation', () => {
  it('produces one value per full window, labelled by its last year', () => {
    const years = Array.from({ length: 12 }, (_, i) => 2000 + i);
    const xs = years.map((_, i) => i);
    const out = rollingCorrelation(xs, xs.map(x => 2 * x), years, 10);
    expect(out.map(p => p.year)).toEqual([2009, 2010, 2011]);
    expect(out[0].r).toBeCloseTo(1, 10);
  });
});

describe('crossCountryMatrix', () => {
  const years = [2000, 2001, 2002, 2003, 2004, 2005];
  const data = {
    a: rows(Object.fromEntries(years.map((y, i) => [y, { P: i, Q: i, R: i }]))),
    b: rows(Object.fromEntries(years.map((y, i) => [y, { P: i * 2, Q: -i, R: i * 3 }]))),
    c: rows({ 2000: { P: 1 } }),
  };

  it('takes the median r across countries with enough data', () => {
    const [ab, ac] = crossCountryMatrix(data, ['a', 'b', 'c'], ['P', 'Q', 'R']);
    expect(ab).toMatchObject({ a: 'a', b: 'b', countries: 3, n: 6 });
    expect(ab.r).toBeCloseTo(1, 10);
    expect(ac).toMatchObject({ r: null, countries: 0 });
  });

  it('reports a single country when given one', () => {
    expect(crossCountryMatrix(data, ['a', 'b'], ['Q'])[0].r).toBeCloseTo(-1, 10);
  });

  it('computes medians', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([1, 2, 3, 4])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe('describeCorrelation', () => {
  it('describes a cross-country result in plain English', () => {
    const s = describeCorrelation({ a: 'inflation', b: 'growth', r: -0.42, lag: 1, across: { countries: 31, agreeing: 12 } });
    expect(s).toBe(
      'Across 31 countries, higher inflation tended to come with lower growth a year later (moderate, median r = −0.42). '
      + '12 of 31 countries show a clear link in this direction. Correlation is not proof of cause.',
    );
  });

  it('warns about short samples and chance results for one country', () => {
    const short = describeCorrelation({ a: 'x', b: 'y', r: 0.8, lag: 0, country: { name: 'Chile', n: 7, interval: fisherInterval(0.8, 7) } });
    expect(short).toContain('In Chile, higher x tended to come with higher y in the same year (very strong, r = 0.80, 7 years).');
    expect(short).toContain('only 7 years');
    const chance = describeCorrelation({ a: 'x', b: 'y', r: 0.25, lag: -2, country: { name: 'Peru', n: 20, interval: fisherInterval(0.25, 20) } });
    expect(chance).toContain('2 years earlier');
    expect(chance).toContain('could be chance');
    expect(describeCorrelation({ a: 'x', b: 'y', r: 0.5, lag: 0, country: { name: 'United Kingdom', n: 30, interval: fisherInterval(0.5, 30) } }))
      .toMatch(/^In the United Kingdom,/);
  });

  it('uses rises and falls in changes mode, and says when there is no link', () => {
    expect(describeCorrelation({ a: 'x', b: 'y', r: -0.5, lag: 0, changes: true, across: { countries: 5, agreeing: 2 } }))
      .toContain('rises in x tended to come with falls in y');
    expect(describeCorrelation({ a: 'x', b: 'y', r: 0.05, lag: 0, across: { countries: 5, agreeing: 0 } }))
      .toContain('showed no meaningful link');
  });

  it('bands strength by |r|', () => {
    expect([0.05, -0.2, 0.4, -0.6, 0.9].map(strengthBand)).toEqual(['no meaningful', 'weak', 'moderate', 'strong', 'very strong']);
  });
});
