import type { CountryData } from '../../services/worldbank';
import type { CountryKey } from '../countryMappings';
import { COUNTRY_DISPLAY_NAMES } from '../countryMappings';
import {
  POLITICS_BY_KEY,
  POLITICS_HISTORY_BY_KEY,
  getUpcomingElections,
  type CountryHistory,
  type LeaderTerm,
  type RegimeType,
  type VoteResult,
} from '../../services/politicsCurated';
import { POPULIST_PARTIES, TRUST_READINGS } from '../../services/dominoCurated';

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// ── Misery index ────────────────────────────────────────────────

export interface MiseryPoint {
  year: number;
  inflation: number;
  unemployment: number;
  misery: number;
}

/** Arthur Okun's misery index: inflation plus unemployment, for each year both exist. */
export function miseryIndex(inflation: CountryData[] | undefined, unemployment: CountryData[] | undefined, country: string): MiseryPoint[] {
  if (!inflation || !unemployment) return [];
  const u = new Map<number, number>();
  for (const row of unemployment) {
    const v = num(row[country]);
    if (v !== null) u.set(row.year, v);
  }
  const out: MiseryPoint[] = [];
  for (const row of inflation) {
    const i = num(row[country]);
    const un = u.get(row.year);
    if (i === null || un === undefined) continue;
    out.push({ year: row.year, inflation: i, unemployment: un, misery: i + un });
  }
  return out.sort((a, b) => a.year - b.year);
}

/** Latest misery reading no later than `maxYear`, plus its change over five years. */
export function latestMisery(points: MiseryPoint[], maxYear: number): (MiseryPoint & { change5y: number | null }) | null {
  const upTo = points.filter(p => p.year <= maxYear);
  const last = upTo[upTo.length - 1];
  if (!last) return null;
  const prior = upTo.find(p => p.year === last.year - 5);
  return { ...last, change5y: prior ? last.misery - prior.misery : null };
}

// ── Incumbent swing ─────────────────────────────────────────────

// Leader party names that differ from the vote-history labels.
export const PARTY_ALIASES: Partial<Record<CountryKey, Record<string, string>>> = {
  France: { Renaissance: 'REN', LREM: 'REN', UMP: 'LR', 'RPR / UMP': 'LR', RPR: 'LR', Socialist: 'PS' },
  Germany: { CDU: 'UNION', CSU: 'UNION' },
  Italy: { 'Forza Italia': 'FI', PdL: 'FI', 'Independent (M5S)': 'M5S', 'The Olive Tree': 'PD', 'The Union': 'PD', DS: 'PD' },
  Netherlands: { PvdA: 'LAB' },
  USA: { Republican: 'GOP', Democratic: 'DEM' },
  Canada: { Liberal: 'LPC', Conservative: 'CPC' },
  Australia: { Labor: 'ALP', Liberal: 'COAL' },
  Japan: { LDP: 'LDP', DPJ: 'CDP' },
  Brazil: { PSL: 'BOL' },
  Chile: { Socialist: 'CL', 'Socialist / PPD': 'CL', 'Christian Democratic': 'CL', 'National Renewal': 'CR', 'Social Convergence': 'FA', 'Republican Party': 'REP' },
  Argentina: { Justicialist: 'PJ', 'Justicialist (FpV)': 'PJ', 'Justicialist (FdT)': 'PJ', 'PRO (Cambiemos)': 'PRO', 'La Libertad Avanza': 'LLA', 'UCR (Alianza)': 'UCR' },
  SouthKorea: { NCNP: 'DEM', 'Millennium Democratic / Uri': 'DEM', Democratic: 'DEM', 'Grand National': 'PPP', Saenuri: 'PPP', 'People Power': 'PPP' },
  Indonesia: { 'PDI-P': 'PDIP', Democratic: 'DEM', Gerindra: 'GER' },
  Kenya: { 'NARC / PNU': 'DP', Jubilee: 'JUB', UDA: 'UDA' },
};

export interface IncumbentSwing {
  year: number;
  type: string;
  leader: string;
  party: string;
  abbr: string;
  pct: number;
  prevPct: number;
  swing: number;
}

function leaderAt(h: CountryHistory, role: LeaderTerm['role'], date: string): LeaderTerm | undefined {
  return h.leaders.find(t => t.role === role && t.start <= date && (t.end === null || t.end > date));
}

function matchAbbr(key: CountryKey, party: string, vote: VoteResult): string | null {
  const alias = PARTY_ALIASES[key]?.[party];
  if (alias && vote.results.some(r => r.abbr === alias)) return alias;
  const p = party.toLowerCase();
  const hit = vote.results.find(r =>
    r.abbr.toLowerCase() === p
    || r.name.toLowerCase() === p
    || r.name.toLowerCase().startsWith(`${p} `)
    || r.name.toLowerCase().split(/[ /()-]+/).includes(p),
  );
  return hit?.abbr ?? null;
}

const voteKind = (type: string) => type.split(/[ (]/)[0].toLowerCase();

/**
 * Change in the governing party's vote share at each election, compared with
 * the previous election of the same kind. The governing party is that of the
 * leader in office on 1 January of the election year.
 */
export function incumbentSwing(key: CountryKey, history: CountryHistory | undefined = POLITICS_HISTORY_BY_KEY[key]): IncumbentSwing[] {
  if (!history || history.votes.length < 2) return [];
  const out: IncumbentSwing[] = [];
  history.votes.forEach((vote, i) => {
    if (vote.contested) return;
    const prev = history.votes.slice(0, i).reverse().find(v => voteKind(v.type) === voteKind(vote.type) && !v.contested);
    if (!prev) return;
    const date = `${vote.year}-01-01`;
    for (const role of ['hog', 'hos'] as const) {
      const leader = leaderAt(history, role, date);
      if (!leader?.party) continue;
      const abbr = matchAbbr(key, leader.party, vote);
      if (!abbr) continue;
      const now = vote.results.find(r => r.abbr === abbr);
      const before = prev.results.find(r => r.abbr === abbr);
      if (!now || !before) continue;
      out.push({ year: vote.year, type: vote.type, leader: leader.name, party: now.name, abbr, pct: now.pct, prevPct: before.pct, swing: +(now.pct - before.pct).toFixed(1) });
      return;
    }
  });
  return out;
}

// ── Populist vote share ─────────────────────────────────────────

export interface PopulistPoint {
  year: number;
  type: string;
  share: number;
  parties: { abbr: string; name: string; pct: number }[];
}

export function populistShare(key: CountryKey, history: CountryHistory | undefined = POLITICS_HISTORY_BY_KEY[key]): PopulistPoint[] {
  const parties = POPULIST_PARTIES.filter(p => p.key === key);
  if (!history || parties.length === 0) return [];
  return history.votes.map(v => {
    const hits = v.results.filter(r => parties.some(p => p.abbr === r.abbr && (!p.fromYear || v.year >= p.fromYear) && (!p.untilYear || v.year <= p.untilYear)));
    return {
      year: v.year,
      type: v.type,
      share: +hits.reduce((s, r) => s + r.pct, 0).toFixed(1),
      parties: hits.map(r => ({ abbr: r.abbr, name: r.name, pct: r.pct })),
    };
  });
}

export const POPULIST_COUNTRIES: CountryKey[] = Array.from(new Set(POPULIST_PARTIES.map(p => p.key)));

export function trustFor(key: CountryKey): number | null {
  return TRUST_READINGS.find(t => t.key === key)?.pct ?? null;
}

// ── Elections to watch ──────────────────────────────────────────

export interface WatchRow {
  key: CountryKey;
  country: string;
  date: string;
  type: string;
  approximate: boolean;
  regime: RegimeType | null;
  inflation: { year: number; value: number } | null;
  misery: { year: number; value: number; change5y: number | null } | null;
  lastSwing: IncumbentSwing | null;
  populist: PopulistPoint | null;
  trust: number | null;
}

export interface WatchData {
  inflationRates?: CountryData[];
  unemploymentRates?: CountryData[];
}

function addMonths(iso: string, months: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

/**
 * National elections due within `months` of `asOf`, with the pressures the
 * research links to incumbent defeat. Readings are shown side by side; they
 * are deliberately not combined into a score.
 */
export function electionsToWatch(data: WatchData, asOf: string, months = 18): WatchRow[] {
  const until = addMonths(asOf, months);
  const asOfYear = Number(asOf.slice(0, 4));
  return getUpcomingElections(asOf)
    .filter(e => e.date > asOf && e.date <= until)
    .map(e => {
      const misery = latestMisery(miseryIndex(data.inflationRates, data.unemploymentRates, e.key), asOfYear);
      const inflationPts = (data.inflationRates ?? []).filter(r => r.year <= asOfYear && num(r[e.key]) !== null);
      const lastInf = inflationPts[inflationPts.length - 1];
      const swings = incumbentSwing(e.key);
      const pop = populistShare(e.key);
      return {
        key: e.key,
        country: COUNTRY_DISPLAY_NAMES[e.key] ?? e.country,
        date: e.date,
        type: e.type,
        approximate: !!e.approximate,
        regime: POLITICS_BY_KEY[e.key]?.system.regime ?? null,
        inflation: lastInf ? { year: lastInf.year, value: lastInf[e.key] as number } : null,
        misery: misery ? { year: misery.year, value: misery.misery, change5y: misery.change5y } : null,
        lastSwing: swings[swings.length - 1] ?? null,
        populist: pop[pop.length - 1] ?? null,
        trust: trustFor(e.key),
      };
    });
}
