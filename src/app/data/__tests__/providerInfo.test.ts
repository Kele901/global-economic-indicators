import { describe, expect, it } from 'vitest';
import { HEALTH_PROBES, PROVIDER_INFO, citeDataset, expectedNextUpdate } from '../providerInfo';
import { DATA_SOURCES, type DataSourceEntry } from '../dataProvenance';

const entry = (over: Partial<DataSourceEntry>): DataSourceEntry => ({
  id: 'x', name: 'Test series', category: 'macro', provider: 'World Bank', refreshCadence: 'annual', live: false,
  lastUpdated: '2026-03-15', sourceUrl: 'https://example.org/x', ...over,
});

describe('PROVIDER_INFO', () => {
  it('has a licence and link for every provider in the registry', () => {
    for (const s of DATA_SOURCES) {
      const info = PROVIDER_INFO[s.provider];
      expect(info.licence.length).toBeGreaterThan(0);
      expect(info.licenceUrl).toMatch(/^(https:\/\/|\/)/);
    }
  });

  it('maps health probes to registered providers', () => {
    expect(Object.keys(HEALTH_PROBES).sort()).toEqual(['eia', 'frankfurter', 'fred', 'worldBank']);
    for (const p of Object.values(HEALTH_PROBES)) for (const prov of p.providers) expect(PROVIDER_INFO[prov]).toBeDefined();
  });
});

describe('citeDataset', () => {
  const now = new Date('2026-12-14T10:00:00Z');

  it('cites a curated snapshot by its publication year', () => {
    expect(citeDataset(entry({ provider: 'UNDP' }), now))
      .toBe('United Nations Development Programme. (2026). Test series [Data set]. Retrieved 14 December 2026, from https://example.org/x');
  });

  it('cites live feeds by the access year and falls back to the site URL', () => {
    const s = citeDataset(entry({ live: true, lastUpdated: 'live', sourceUrl: undefined }), now);
    expect(s).toMatch(/^World Bank\. \(2026\)\. Test series \[Data set\]\. Retrieved 14 December 2026, from https?:\/\/.+\/data-sources$/);
  });
});

describe('expectedNextUpdate', () => {
  it('adds the refresh cadence to the last update', () => {
    expect(expectedNextUpdate(entry({ refreshCadence: 'quarterly' }))?.toISOString().slice(0, 10)).toBe('2026-06-15');
    expect(expectedNextUpdate(entry({ refreshCadence: 'annual' }))?.toISOString().slice(0, 10)).toBe('2027-03-15');
  });

  it('returns null for live feeds and irregular snapshots', () => {
    expect(expectedNextUpdate(entry({ live: true, lastUpdated: 'live' }))).toBeNull();
    expect(expectedNextUpdate(entry({ refreshCadence: 'irregular' }))).toBeNull();
  });
});
