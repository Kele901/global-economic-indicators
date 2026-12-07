import type { CountryKey } from '../../utils/countryMappings';
import type { CheckAxis } from '../politicsCurated/checks';
import type { RegimeType } from '../politicsCurated/types';

export type FactorGroup = 'shock' | 'economy' | 'finance' | 'society' | 'politics' | 'policy';

/** Ids of the measures charted on the page; a factor with one links to its chart. */
export type MeasureId =
  | 'misery'
  | 'food'
  | 'fuel'
  | 'wages'
  | 'epu'
  | 'yields'
  | 'imf'
  | 'defaults'
  | 'sanctions'
  | 'unrest'
  | 'swing'
  | 'coups'
  | 'conflict'
  | 'trust'
  | 'populist'
  | 'cbi';

export interface Factor {
  id: string;
  label: string;
  group: FactorGroup;
  description: string;
  measureId?: MeasureId;
}

export type Evidence = 'strong' | 'mixed' | 'disputed';
export type Effect = 'raises' | 'lowers' | 'triggers';
export type Direction = 'econ-to-pol' | 'pol-to-econ' | 'econ' | 'pol';

export interface Source {
  text: string;
  url?: string;
}

export interface Counterexample {
  text: string;
  why: string;
  caseSlug?: string;
}

export interface Link {
  id: string;
  from: string;
  to: string;
  effect: Effect;
  /** Plain-English statement of the link, e.g. "Higher food prices raise the risk of unrest". */
  summary: string;
  mechanism: string;
  lag: string;
  evidence: Evidence;
  direction: Direction;
  appliesTo: RegimeType[] | 'all';
  examples: string[];
  counterexamples: Counterexample[];
  /** Set when no clear counterexample is known, saying why. */
  noCounterexample?: string;
  lastReviewed: string;
  sources: Source[];
}

export interface DominoStep {
  link: string;
  note: string;
}

export interface DominoBranch {
  /** Index of the step after which the branch splits off; -1 splits from the starting domino. */
  afterStep: number;
  label: string;
  steps: DominoStep[];
}

export interface CircuitBreaker {
  label: string;
  text: string;
  /** Checks-and-balances axis that measures this breaker for a country. */
  check?: CheckAxis;
}

export interface DominoQuiz {
  caseSlug?: string;
  setup: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Domino {
  id: string;
  title: string;
  starter: string;
  /** How the starting domino moves, e.g. "falls by half". */
  trigger: string;
  summary: string;
  steps: DominoStep[];
  branches: DominoBranch[];
  breakers: CircuitBreaker[];
  /** Final factor of the main chain, used as the default outcome in reverse mode. */
  outcome: string;
  example: string;
  quiz: DominoQuiz;
}

/** Countries that appear only in case studies, outside the 47 featured economies. */
export type CaseOnlyCountry = 'SriLanka' | 'Tunisia' | 'Kazakhstan';
export type CaseCountry = CountryKey | CaseOnlyCountry;

export interface CaseEvent {
  date: string;
  text: string;
  /** Factor this event moved, linking the timeline to the map. */
  factor?: string;
}

export type CaseMetric = 'inflationRates' | 'gdpGrowth' | 'unemploymentRates' | 'governmentDebt' | 'interestRates';

/** An annual series drawn from the site's World Bank / IMF snapshot. */
export interface CaseSeries {
  metric: CaseMetric;
  country: CountryKey;
  label: string;
}

export interface CaseChart {
  title: string;
  unit: string;
  from: number;
  to: number;
  series: CaseSeries[];
  /** Hand-entered annual points for countries or periods the snapshot doesn't cover. */
  curated?: { year: number; values: Record<string, number> }[];
  curatedLabels?: Record<string, string>;
  markers: { year: number; label: string }[];
  note?: string;
}

export interface CaseStudy {
  slug: string;
  title: string;
  era: 'recent' | 'historical';
  countries: CaseCountry[];
  period: string;
  start: string;
  end: string;
  direction: Direction;
  summary: string;
  events: CaseEvent[];
  chart: CaseChart;
  lessons: string[];
  counterpoints: string[];
  links: string[];
  lastReviewed: string;
  sources: Source[];
}

export interface ImfProgramme {
  country: CaseCountry | string;
  iso3: string;
  year: number;
  type: 'SBA' | 'EFF' | 'ECF' | 'FCL' | 'PLL' | 'RFI' | 'ECF/EFF';
  sizeUsdBn: number;
  note: string;
}

export interface SanctionEpisode {
  target: string;
  iso3: string;
  start: string;
  senders: string;
  measures: string;
  effects: string;
  outcome: string;
}

export interface FuelReform {
  country: string;
  iso3: string;
  date: string;
  change: string;
  reaction: string;
  outcome: 'reversed' | 'partly reversed' | 'kept';
  cushion?: string;
}

export interface TrustReading {
  key: CountryKey;
  pct: number;
  year: number;
}

export interface PopulistParty {
  key: CountryKey;
  /** Party abbreviation as used in the politics ledger's vote history. */
  abbr: string;
  name: string;
  /** Election years the classification applies to, when an abbreviation covers predecessor or successor parties. */
  fromYear?: number;
  untilYear?: number;
}
