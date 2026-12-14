import { describe, expect, it } from 'vitest';
import {
  EMBED_HEIGHT_MESSAGE,
  EMBED_RECIPES,
  EMBED_WIDGETS,
  customiseRecipe,
  embedSnippets,
  recipeCounts,
  recipePath,
} from '../embedRecipes';
import { ALL_METRICS } from '../../utils/metricCategories';
import { COUNTRY_KEYS, COUNTRY_SLUGS } from '../../utils/countryMappings';
import { resolveCountryKey, resolveCountryList, resolveMetricKey } from '../../utils/embedKeys';

const METRIC_KEYS = new Set(ALL_METRICS.map(m => m.key));

describe('embed recipes', () => {
  it('have unique ids', () => {
    const ids = EMBED_RECIPES.map(r => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('chart recipes use real metric and country keys', () => {
    for (const r of EMBED_RECIPES.filter(r => !r.widget)) {
      expect(METRIC_KEYS.has(r.metric ?? ''), `${r.id} metric ${r.metric}`).toBe(true);
      expect(r.countries?.length, r.id).toBeGreaterThan(0);
      for (const c of r.countries ?? []) {
        expect((COUNTRY_KEYS as readonly string[]).includes(c), `${r.id} country ${c}`).toBe(true);
      }
    }
  });

  it('widget recipes name a known widget and a valid country slug', () => {
    for (const r of EMBED_RECIPES.filter(r => r.widget)) {
      const ledger = r.ledger ?? 'politics';
      expect(EMBED_WIDGETS[ledger].includes(r.widget!), `${r.id} widget ${r.widget}`).toBe(true);
      if (r.country) expect(COUNTRY_SLUGS[r.country], `${r.id} country ${r.country}`).toBeDefined();
    }
  });

  it('build embed paths', () => {
    const chart = EMBED_RECIPES.find(r => r.id === 'g7-gdp-growth')!;
    expect(recipePath(chart)).toBe('/embed/chart?metric=gdpGrowth&countries=USA%2CUK%2CJapan%2CGermany%2CFrance%2CItaly%2CCanada&period=10&theme=light');
    const widget = EMBED_RECIPES.find(r => r.id === 'politics-hemicycle')!;
    expect(recipePath(widget)).toBe('/embed/politics/hemicycle?country=germany&theme=light');
    const gauges = EMBED_RECIPES.find(r => r.id === 'domino-gauges')!;
    expect(recipePath(gauges)).toBe('/embed/domino/gauges?country=uk&theme=light');
  });

  it('include climate, energy and Domino Ledger recipes', () => {
    const metrics = EMBED_RECIPES.map(r => r.metric);
    expect(metrics).toEqual(expect.arrayContaining(['co2Emissions', 'renewableEnergy', 'elecFromCoal']));
    expect(recipeCounts()).toEqual({ chart: 9, politics: 3, development: 3, domino: 2 });
  });

  it('apply gallery customisations only where they make sense', () => {
    const chart = EMBED_RECIPES.find(r => r.id === 'g7-gdp-growth')!;
    const c = customiseRecipe(chart, { theme: 'dark', period: '20', country: 'japan' });
    expect(recipePath(c)).toContain('period=20');
    expect(recipePath(c)).toContain('theme=dark');
    expect(c.country).toBeUndefined();

    const map = EMBED_RECIPES.find(r => r.id === 'politics-regime-map')!;
    expect(recipePath(customiseRecipe(map, { country: 'japan', period: '5' }))).toBe('/embed/politics/regime-map?theme=light');
    const gauges = EMBED_RECIPES.find(r => r.id === 'domino-gauges')!;
    expect(recipePath(customiseRecipe(gauges, { country: 'japan' }))).toBe('/embed/domino/gauges?country=japan&theme=light');
  });

  it('build fixed and origin-checked responsive snippets', () => {
    const r = EMBED_RECIPES.find(r => r.id === 'g7-gdp-growth')!;
    const { fixed, responsive } = embedSnippets('https://example.org', r);
    expect(fixed).toMatch(/^<iframe src="https:\/\/example\.org\/embed\/chart\?metric=gdpGrowth&amp;countries=/);
    expect(fixed).toContain('width="640" height="400"');
    expect(responsive).toContain('data-gei-embed width="100%"');
    expect(responsive).toContain(`e.origin !== "https://example.org"`);
    expect(responsive).toContain(`e.data.type !== "${EMBED_HEIGHT_MESSAGE}"`);
  });
});

describe('embed key resolution', () => {
  it('matches countries in any case, by name, slug or ISO code', () => {
    expect(resolveCountryKey('JAPAN')).toBe('Japan');
    expect(resolveCountryKey('south-korea')).toBe('SouthKorea');
    expect(resolveCountryKey('South Korea')).toBe('SouthKorea');
    expect(resolveCountryKey('GB')).toBe('UK');
    expect(resolveCountryKey('deu')).toBe('Germany');
    expect(resolveCountryKey('EU')).toBeNull();
    expect(resolveCountryKey('')).toBeNull();
  });

  it('matches metric keys in any case and common aliases', () => {
    expect(resolveMetricKey('gdpgrowth')).toBe('gdpGrowth');
    expect(resolveMetricKey('inflation')).toBe('inflationRates');
    expect(resolveMetricKey('unemployment')).toBe('unemploymentRates');
    expect(resolveMetricKey('currencyStrength')).toBeNull();
  });

  it('splits country lists into known keys and unknown entries', () => {
    expect(resolveCountryList('USA, JAPAN,EU,usa,,China')).toEqual({ keys: ['USA', 'Japan', 'China'], unknown: ['EU'] });
  });
});
