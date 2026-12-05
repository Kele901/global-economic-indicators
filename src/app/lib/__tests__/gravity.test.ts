import { describe, expect, it } from 'vitest';
import { ANALYSIS_PERIODS, GRAVITY_ERAS, historyTakeaways } from '../../data/gravityEras';
import { bearing, compass, formatKm, periodStats, pointIn } from '../gravity';

describe('bearing and compass', () => {
  it('points the right way', () => {
    expect(compass(bearing({ lat: 0, lon: 0 }, { lat: 10, lon: 0 }))).toBe('north');
    expect(compass(bearing({ lat: 0, lon: 0 }, { lat: 0, lon: 10 }))).toBe('east');
    expect(compass(bearing({ lat: 0, lon: 0 }, { lat: -10, lon: -10 }))).toBe('south-west');
    expect(compass(bearing({ lat: 0, lon: 0 }, { lat: 10, lon: -10 }))).toBe('north-west');
  });
});

describe('periodStats', () => {
  it('gives only the end when there is no start year', () => {
    const stats = periodStats(undefined, 1);
    expect(stats.start).toBeUndefined();
    expect(stats.end.point.year).toBe(1);
  });

  it('measures the move between two years', () => {
    const stats = periodStats(1980, 2000);
    expect(stats.start?.point).toEqual(pointIn(1980));
    expect(stats.km).toBeGreaterThan(0);
    expect(stats.direction).toMatch(/north|south|east|west/);
  });

  it('formats distances to the nearest 10 km', () => {
    expect(formatKm(3434.6)).toBe('3,430 km');
  });
});

describe('history periods', () => {
  it('each link to an era on the map and have unique slugs', () => {
    const eraYears = new Set(GRAVITY_ERAS.map(e => e.year));
    for (const p of ANALYSIS_PERIODS) expect(eraYears.has(p.mapEra)).toBe(true);
    expect(new Set(ANALYSIS_PERIODS.map(p => p.slug)).size).toBe(ANALYSIS_PERIODS.length);
  });

  it('run end to start without gaps', () => {
    for (let i = 1; i < ANALYSIS_PERIODS.length; i++) {
      expect(ANALYSIS_PERIODS[i].startYear).toBe(ANALYSIS_PERIODS[i - 1].endYear);
    }
  });

  it('explain every event and carry data and reading sources', () => {
    for (const p of ANALYSIS_PERIODS) {
      expect(p.events.every(e => e.why.length > 0)).toBe(true);
      expect(p.sources.some(s => s.kind === 'data')).toBe(true);
      expect(p.sources.some(s => s.kind === 'history')).toBe(true);
    }
  });

  it('sum up in five points', () => {
    expect(historyTakeaways()).toHaveLength(5);
  });
});
