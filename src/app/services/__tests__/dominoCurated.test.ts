import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  CASES,
  CASE_BY_SLUG,
  CASE_ONLY_COUNTRIES,
  CURATED_LAST_UPDATED,
  DOMINOES,
  EVIDENCE_ORDER,
  FACTORS,
  FACTOR_BY_ID,
  FUEL_REFORMS,
  GROUP_ORDER,
  IMF_PROGRAMMES,
  LINKS,
  LINK_BY_ID,
  POPULIST_PARTIES,
  SANCTION_EPISODES,
  SRC,
  TRUST_READINGS,
} from '../dominoCurated';
import { REGIME_ORDER } from '../politicsCurated';
import { COUNTRY_KEYS } from '../../utils/countryMappings';
import { branchOrigin, buildChain } from '../../utils/domino/graph';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isIsoDate = (s: string) => ISO_DATE.test(s) && !Number.isNaN(Date.parse(s));
const isCountry = (k: string) => (COUNTRY_KEYS as readonly string[]).includes(k);
const isCaseCountry = (k: string) => isCountry(k) || k in CASE_ONLY_COUNTRIES;
const monthsBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / (30.44 * 24 * 3600 * 1000);

describe('dominoCurated factors and links', () => {
  it('has unique factor ids in known groups', () => {
    const ids = FACTORS.map(f => f.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const f of FACTORS) expect(GROUP_ORDER).toContain(f.group);
  });

  it('has unique link ids joining existing factors', () => {
    const ids = LINKS.map(l => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of LINKS) {
      expect(FACTOR_BY_ID[l.from], `${l.id} from`).toBeDefined();
      expect(FACTOR_BY_ID[l.to], `${l.id} to`).toBeDefined();
      expect(l.from).not.toBe(l.to);
    }
  });

  it('gives every link a mechanism, lag, valid evidence rating and sources', () => {
    for (const l of LINKS) {
      expect(l.summary.length, l.id).toBeGreaterThan(10);
      expect(l.mechanism.length, l.id).toBeGreaterThan(20);
      expect(l.lag.length, l.id).toBeGreaterThan(2);
      expect(EVIDENCE_ORDER).toContain(l.evidence);
      expect(l.sources.length, l.id).toBeGreaterThan(0);
      for (const s of l.sources) {
        expect(s.text.length).toBeGreaterThan(10);
        if (s.url) expect(s.url).toMatch(/^https:\/\//);
      }
    }
  });

  it('gives every link valid regimes and either counterexamples or a reason there are none', () => {
    for (const l of LINKS) {
      if (l.appliesTo !== 'all') {
        expect(l.appliesTo.length, l.id).toBeGreaterThan(0);
        for (const r of l.appliesTo) expect(REGIME_ORDER).toContain(r);
      }
      const hasCounter = l.counterexamples.length > 0 || (l.noCounterexample?.length ?? 0) > 10;
      expect(hasCounter, `${l.id} needs a counterexample or a noCounterexample note`).toBe(true);
      for (const c of l.counterexamples) {
        expect(c.text.length).toBeGreaterThan(10);
        expect(c.why.length).toBeGreaterThan(10);
        if (c.caseSlug) expect(CASE_BY_SLUG[c.caseSlug], `${l.id} counterexample case`).toBeDefined();
      }
    }
  });

  it('links examples to existing case studies', () => {
    for (const l of LINKS) for (const slug of l.examples) expect(CASE_BY_SLUG[slug], `${l.id} example ${slug}`).toBeDefined();
  });

  it('keeps every review date valid and within 18 months of the curated date', () => {
    for (const item of [...LINKS, ...CASES]) {
      expect(isIsoDate(item.lastReviewed)).toBe(true);
      expect(item.lastReviewed <= CURATED_LAST_UPDATED).toBe(true);
      expect(monthsBetween(item.lastReviewed, CURATED_LAST_UPDATED)).toBeLessThanOrEqual(18);
    }
  });

  it('uses https links in the bibliography', () => {
    for (const s of Object.values(SRC)) if (s.url) expect(s.url).toMatch(/^https:\/\//);
  });
});

describe('dominoCurated dominoes', () => {
  it('has unique ids and an existing starter and outcome', () => {
    const ids = DOMINOES.map(d => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of DOMINOES) {
      expect(FACTOR_BY_ID[d.starter], d.id).toBeDefined();
      expect(FACTOR_BY_ID[d.outcome], d.id).toBeDefined();
    }
  });

  it('chains every main sequence from the starter through existing links', () => {
    for (const d of DOMINOES) {
      expect(d.steps.length + d.branches.length, d.id).toBeGreaterThanOrEqual(3);
      const chain = buildChain(d.steps, LINK_BY_ID, d.starter);
      expect(chain, `${d.id} main chain should connect`).not.toBeNull();
      expect(chain![chain!.length - 1].to, `${d.id} ends at its outcome`).toBe(d.outcome);
    }
  });

  it('starts every branch where its parent step ends', () => {
    for (const d of DOMINOES) {
      for (const b of d.branches) {
        expect(b.afterStep).toBeGreaterThanOrEqual(-1);
        expect(b.afterStep).toBeLessThan(d.steps.length);
        const origin = branchOrigin(d, b.afterStep, LINK_BY_ID);
        expect(origin, `${d.id} / ${b.label}`).not.toBeNull();
        expect(buildChain(b.steps, LINK_BY_ID, origin!), `${d.id} / ${b.label} should connect`).not.toBeNull();
      }
    }
  });

  it('has circuit breakers and a well-formed quiz', () => {
    for (const d of DOMINOES) {
      expect(d.breakers.length, d.id).toBeGreaterThan(0);
      const q = d.quiz;
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      if (q.caseSlug) expect(CASE_BY_SLUG[q.caseSlug], `${d.id} quiz case`).toBeDefined();
    }
  });
});

describe('dominoCurated case studies', () => {
  it('has 16 cases with unique slugs, recent and historical', () => {
    expect(CASES.length).toBe(16);
    expect(new Set(CASES.map(c => c.slug)).size).toBe(CASES.length);
    expect(CASES.filter(c => c.era === 'historical').length).toBeGreaterThanOrEqual(4);
  });

  it('uses valid countries, dates, links and sources', () => {
    for (const c of CASES) {
      expect(c.countries.length, c.slug).toBeGreaterThan(0);
      for (const k of c.countries) expect(isCaseCountry(k), `${c.slug} country ${k}`).toBe(true);
      expect(isIsoDate(c.start), `${c.slug} start`).toBe(true);
      expect(isIsoDate(c.end), `${c.slug} end`).toBe(true);
      expect(c.start <= c.end).toBe(true);
      expect(c.events.length).toBeGreaterThan(2);
      for (const e of c.events) {
        expect(isIsoDate(e.date), `${c.slug} event ${e.date}`).toBe(true);
        if (e.factor) expect(FACTOR_BY_ID[e.factor], `${c.slug} event factor ${e.factor}`).toBeDefined();
      }
      for (const id of c.links) expect(LINK_BY_ID[id], `${c.slug} link ${id}`).toBeDefined();
      expect(c.sources.length).toBeGreaterThan(0);
      expect(c.lessons.length).toBeGreaterThan(0);
      expect(c.counterpoints.length).toBeGreaterThan(0);
    }
  });

  it('charts only valid countries in sensible year ranges', () => {
    for (const c of CASES) {
      expect(c.chart.from).toBeLessThan(c.chart.to);
      for (const s of c.chart.series) expect(isCountry(s.country), `${c.slug} series ${s.country}`).toBe(true);
      expect(c.chart.series.length + Object.keys(c.chart.curatedLabels ?? {}).length).toBeGreaterThan(0);
      for (const m of c.chart.markers) {
        expect(m.year).toBeGreaterThanOrEqual(c.chart.from);
        expect(m.year).toBeLessThanOrEqual(c.chart.to);
      }
    }
  });
});

describe('dominoCurated events', () => {
  it('has plausible IMF programmes, sanctions, fuel reforms, trust and populist parties', () => {
    for (const p of IMF_PROGRAMMES) {
      expect(p.iso3).toMatch(/^[A-Z]{3}$/);
      expect(p.year).toBeGreaterThanOrEqual(1997);
      expect(p.sizeUsdBn).toBeGreaterThan(0);
    }
    for (const s of SANCTION_EPISODES) expect(s.iso3).toMatch(/^[A-Z]{3}$/);
    for (const f of FUEL_REFORMS) {
      expect(f.iso3).toMatch(/^[A-Z]{3}$/);
      expect(['reversed', 'partly reversed', 'kept']).toContain(f.outcome);
    }
    for (const t of TRUST_READINGS) {
      expect(isCountry(t.key)).toBe(true);
      expect(t.pct).toBeGreaterThan(0);
      expect(t.pct).toBeLessThan(100);
    }
    for (const p of POPULIST_PARTIES) expect(isCountry(p.key)).toBe(true);
  });
});

describe('domino.json snapshot', () => {
  const snap = JSON.parse(readFileSync(resolve(process.cwd(), 'public/data/snapshots/domino.json'), 'utf8'));

  it('has the expected sections', () => {
    expect(typeof snap.generatedAt).toBe('string');
    for (const key of ['epu', 'yields', 'food', 'unrest', 'coups', 'conflict']) expect(snap[key], key).toBeDefined();
  });

  it('stores monthly series as [YYYY-MM, value] pairs', () => {
    const series = Object.values(snap.epu.data) as { label: string; points: [string, number][] }[];
    expect(series.length).toBeGreaterThan(0);
    for (const s of series) {
      expect(s.points.length).toBeGreaterThan(12);
      for (const [m, v] of s.points.slice(-24)) {
        expect(m).toMatch(/^\d{4}-\d{2}$/);
        expect(Number.isFinite(v)).toBe(true);
      }
    }
  });

  it('has featured coups and conflict deaths by country', () => {
    expect(Array.isArray(snap.coups.data.featured)).toBe(true);
    for (const c of snap.coups.data.featured) {
      expect(isCountry(c.key)).toBe(true);
      expect(typeof c.successful).toBe('boolean');
    }
    for (const [k, rows] of Object.entries(snap.conflict.data.byCountry) as [string, [number, number][]][]) {
      expect(isCountry(k)).toBe(true);
      for (const [y, d] of rows) {
        expect(y).toBeGreaterThanOrEqual(2000);
        expect(d).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('keys unrest series by site country or case-only country', () => {
    for (const k of Object.keys(snap.unrest.data.series)) expect(isCaseCountry(k), k).toBe(true);
  });
});
