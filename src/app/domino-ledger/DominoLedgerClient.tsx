'use client';

// Domino Ledger: how economic measures and political events knock each other
// over. Curated links, dominoes and case studies live in services/dominoCurated;
// annual series arrive from the data snapshot as props, and the monthly
// measures (policy uncertainty, yields, food prices, unrest, coups, conflict)
// are loaded in the browser from /data/snapshots/domino.json.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useLocalStorage } from '../hooks/useLocalStorage';
import PageTakeaways from '../components/PageTakeaways';
import ThemeToggle from '../components/ThemeToggle';
import StalenessBanner from '../components/StalenessBanner';
import DataDownloadButton from '../components/DataDownloadButton';
import Breadcrumbs from '../components/Breadcrumbs';
import RelatedPages from '../components/RelatedPages';
import ChartMeta from '../components/ChartMeta';
import DataQualityBadge from '../components/DataQualityBadge';
import LazyMount from '../components/LazyMount';
import ChapterNav from '../components/ChapterNav';
import SocialShareMenu from '../components/SocialShareMenu';
import { slugify } from '../lib/share';
import {
  CASE_BY_SLUG,
  CASES,
  CURATED_LAST_UPDATED,
  DOMINO_BY_ID,
  DOMINOES,
  EVIDENCE_LABELS,
  EVIDENCE_ORDER,
  FACTOR_BY_ID,
  LINKS,
  type Direction,
  type MeasureId,
} from '../services/dominoCurated';
import { POLITICS_PROFILES, REGIME_ORDER, type RegimeType } from '../services/politicsCurated';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_KEYS, type CountryKey } from '../utils/countryMappings';
import { incumbentSwing, miseryIndex } from '../utils/domino/measures';
import { parseDominoState, serializeDominoState, type DominoUrlState } from '../utils/domino/urlState';
import { useDominoSnapshot } from '../lib/dominoSnapshot';
import { DIRECTION_COLORS, DIRECTION_LABELS, EVIDENCE_STYLE, regimeText, tone, type DominoAnnualData } from '../components/domino/shared';
import type { EconTab } from '../components/domino/EconToPolitics';
import type { PolTab } from '../components/domino/PoliticsToEcon';

const CauseEffectMap = dynamic(() => import('../components/domino/CauseEffectMap'), { ssr: false });
const DominoExplorer = dynamic(() => import('../components/domino/DominoExplorer'), { ssr: false });
const CaseStudies = dynamic(() => import('../components/domino/CaseStudies'), { ssr: false });
const EconToPolitics = dynamic(() => import('../components/domino/EconToPolitics'), { ssr: false });
const PoliticsToEcon = dynamic(() => import('../components/domino/PoliticsToEcon'), { ssr: false });
const PressureGauges = dynamic(() => import('../components/domino/PressureGauges'), { ssr: false });
const MethodSources = dynamic(() => import('../components/domino/MethodSources'), { ssr: false });

export type EvidenceFilter = 'all' | 'strong' | 'mixed';
export type DirectionFilter = 'all' | Direction;

const DEFAULT_DOMINO = 'oil-collapse';
const DEFAULT_CASE = 'uk-2022';

const NAV = ['Start here', 'The map', 'Dominoes', 'Case studies', 'Economy to politics', 'Politics to economy', 'Pressures', 'Method'].map((label, i) => ({
  id: `chapter-${i + 1}`,
  label,
}));

const MEASURE_TABS: Record<MeasureId, { chapter: 5 | 6; tab: EconTab | PolTab }> = {
  misery: { chapter: 5, tab: 'misery' },
  swing: { chapter: 5, tab: 'misery' },
  wages: { chapter: 5, tab: 'wages' },
  food: { chapter: 5, tab: 'food' },
  fuel: { chapter: 5, tab: 'food' },
  unrest: { chapter: 5, tab: 'food' },
  populist: { chapter: 5, tab: 'populism' },
  trust: { chapter: 5, tab: 'populism' },
  epu: { chapter: 6, tab: 'uncertainty' },
  yields: { chapter: 6, tab: 'bonds' },
  cbi: { chapter: 6, tab: 'cbi' },
  sanctions: { chapter: 6, tab: 'sanctions' },
  coups: { chapter: 6, tab: 'coups' },
  conflict: { chapter: 6, tab: 'coups' },
  imf: { chapter: 6, tab: 'imf' },
  defaults: { chapter: 6, tab: 'imf' },
};

const isCountry = (v: string | undefined): v is CountryKey => !!v && (COUNTRY_KEYS as readonly string[]).includes(v);
const isRegime = (v: string | undefined): v is RegimeType => !!v && (REGIME_ORDER as string[]).includes(v);
const isDirection = (v: string | undefined): v is Direction => v === 'econ-to-pol' || v === 'pol-to-econ' || v === 'econ' || v === 'pol';

function ChapterHeader({ isDarkMode, chapter, title, subtitle }: { isDarkMode: boolean; chapter: string; title: string; subtitle: string }) {
  return (
    <div id={slugify(title)} className="mb-6">
      <div className={`text-[11px] uppercase tracking-[0.2em] mb-2 ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`}>{chapter}</div>
      <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
        <h2 className={`text-2xl sm:text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{title}</h2>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <SocialShareMenu title={title} isDarkMode={isDarkMode} />
        </div>
      </div>
      <p className={`text-sm sm:text-base max-w-3xl ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>{subtitle}</p>
    </div>
  );
}

export default function DominoLedgerClient({ data, snapshotLabel }: { data: DominoAnnualData; snapshotLabel: string }) {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const { data: snap } = useDominoSnapshot();

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  // ── Shareable view state ───────────────────────────────────────
  const [dominoId, setDominoId] = useState(DEFAULT_DOMINO);
  const [caseSlug, setCaseSlug] = useState(DEFAULT_CASE);
  const [country, setCountry] = useState<CountryKey | null>(null);
  const [factor, setFactor] = useState<string | null>(null);
  const [direction, setDirection] = useState<DirectionFilter>('all');
  const [evidence, setEvidence] = useState<EvidenceFilter>('all');
  const [regime, setRegime] = useState<RegimeType | null>(null);
  const [econTab, setEconTab] = useState<EconTab>('misery');
  const [polTab, setPolTab] = useState<PolTab>('uncertainty');
  const hydrated = useRef(false);

  useEffect(() => {
    const s = parseDominoState(window.location.search);
    if (s.domino && DOMINO_BY_ID[s.domino]) setDominoId(s.domino);
    if (s.case && CASE_BY_SLUG[s.case]) setCaseSlug(s.case);
    if (isCountry(s.country)) setCountry(s.country);
    if (s.factor && FACTOR_BY_ID[s.factor]) setFactor(s.factor);
    if (isDirection(s.direction)) setDirection(s.direction);
    if (s.evidence === 'strong' || s.evidence === 'mixed') setEvidence(s.evidence);
    if (isRegime(s.regime)) setRegime(s.regime);
    hydrated.current = true;
    if (!window.location.hash) {
      const target = s.case ? 'chapter-4' : s.domino ? 'chapter-3' : s.factor || s.direction || s.evidence || s.regime ? 'chapter-2' : s.country ? 'chapter-7' : null;
      if (target) window.setTimeout(() => document.getElementById(target)?.scrollIntoView({ block: 'start' }), 300);
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const state: DominoUrlState = {
      domino: dominoId !== DEFAULT_DOMINO ? dominoId : undefined,
      case: caseSlug !== DEFAULT_CASE ? caseSlug : undefined,
      country: country ?? undefined,
      factor: factor ?? undefined,
      direction: direction !== 'all' ? direction : undefined,
      evidence: evidence !== 'all' ? evidence : undefined,
      regime: regime ?? undefined,
    };
    const url = `${window.location.pathname}${serializeDominoState(state)}${window.location.hash}`;
    window.history.replaceState(window.history.state, '', url);
  }, [dominoId, caseSlug, country, factor, direction, evidence, regime]);

  const openCase = useCallback((slug: string) => {
    if (!CASE_BY_SLUG[slug]) return;
    setCaseSlug(slug);
    document.getElementById('chapter-4')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openFactor = useCallback((id: string) => {
    if (!FACTOR_BY_ID[id]) return;
    setFactor(id);
    document.getElementById('chapter-2')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openMeasure = useCallback((id: MeasureId) => {
    const m = MEASURE_TABS[id];
    if (m.chapter === 5) setEconTab(m.tab as EconTab);
    else setPolTab(m.tab as PolTab);
    document.getElementById(`chapter-${m.chapter}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openDomino = useCallback((id: string) => {
    if (!DOMINO_BY_ID[id]) return;
    setDominoId(id);
    document.getElementById('chapter-3')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  // ── Hero figures ───────────────────────────────────────────────
  const hero = useMemo(() => {
    const thisYear = Number(CURATED_LAST_UPDATED.slice(0, 4));
    const swings = POLITICS_PROFILES.flatMap(p => incumbentSwing(p.key).filter(s => s.year >= 2020));
    const lost = swings.filter(s => s.swing < 0).length;
    let topMisery: { key: CountryKey; year: number; value: number } | null = null;
    for (const key of COUNTRY_KEYS) {
      const pts = miseryIndex(data.inflationRates, data.unemploymentRates, key).filter(p => p.year <= thisYear && p.year >= thisYear - 2);
      const last = pts[pts.length - 1];
      if (last && (!topMisery || last.misery > topMisery.value)) topMisery = { key, year: last.year, value: last.misery };
    }
    return { swings: swings.length, lost, topMisery, strong: LINKS.filter(l => l.evidence === 'strong').length };
  }, [data]);

  const live = useMemo(() => {
    if (!snap) return null;
    const unrest = snap.unrest?.data;
    let unrestCountries: number | null = null;
    let unrestWindow = '';
    if (unrest && snap.unrest) {
      const asOf = snap.unrest.asOf;
      const d = new Date(`${asOf}-01T00:00:00Z`);
      d.setUTCMonth(d.getUTCMonth() - 11);
      const from = d.toISOString().slice(0, 7);
      unrestCountries = Object.values(unrest.events).filter(months => months.some(m => m >= from && m <= asOf)).length;
      unrestWindow = `${from} to ${asOf}`;
    }
    const coups = snap.coups?.data.recent.filter(c => c.date >= '2020-01-01') ?? null;
    return {
      unrestCountries,
      unrestTotal: unrest ? Object.keys(unrest.series).length : 0,
      unrestWindow,
      coups: coups?.length ?? null,
      coupsSuccessful: coups?.filter(c => c.successful).length ?? null,
    };
  }, [snap]);

  const pageBg = isDarkMode ? 'bg-gray-900' : 'bg-gray-50';
  const heroBg = isDarkMode
    ? 'bg-gradient-to-br from-gray-800 via-gray-800 to-violet-900/30 border-gray-700'
    : 'bg-gradient-to-br from-violet-50 via-white to-amber-50 border-violet-100';
  const t = tone(isDarkMode);

  const kpis = [
    {
      label: 'Incumbents losing ground',
      value: hero.swings ? `${hero.lost} of ${hero.swings}` : '–',
      sub: 'elections since 2020 where the governing party\u2019s vote share fell',
    },
    {
      label: 'Highest misery index',
      value: hero.topMisery ? hero.topMisery.value.toFixed(0) : '–',
      sub: hero.topMisery ? `${COUNTRY_DISPLAY_NAMES[hero.topMisery.key]}, ${hero.topMisery.year} (inflation plus unemployment)` : 'inflation plus unemployment',
    },
    {
      label: 'Countries with major unrest',
      value: live?.unrestCountries != null ? `${live.unrestCountries} of ${live.unrestTotal}` : '…',
      sub: live?.unrestWindow ? `IMF unrest index flags, ${live.unrestWindow}` : 'IMF Reported Social Unrest Index, last 12 months',
    },
    {
      label: 'Coup attempts since 2020',
      value: live?.coups != null ? String(live.coups) : '…',
      sub: live?.coupsSuccessful != null ? `${live.coupsSuccessful} succeeded, worldwide (Powell and Thyne)` : 'worldwide (Powell and Thyne)',
    },
    {
      label: 'Cause-and-effect links',
      value: String(LINKS.length),
      sub: `${hero.strong} rated strong evidence; each with counterexamples`,
    },
    {
      label: 'Case studies',
      value: String(CASES.length),
      sub: `${CASES.filter(c => c.era === 'historical').length} historical, from Weimar Germany to the 1997 Asian crisis`,
    },
  ];

  return (
    <div className={`min-h-screen transition-colors duration-200 ${pageBg}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <Breadcrumbs isDarkMode={isDarkMode} />
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between mb-6">
          <div>
            <div className={`text-[11px] uppercase tracking-[0.2em] mb-2 ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`}>The Domino Ledger</div>
            <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 ${t.textPrimary}`}>How Economics and Politics Knock Each Other Over</h1>
            <p className={`text-base sm:text-lg max-w-3xl ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
              An oil price collapse drains a country&apos;s dollars, the currency falls, bread gets dearer and crowds fill the square. A coup brings
              sanctions, and sanctions bring recession. Follow the chains in both directions, with the strength of the evidence for every link and the
              cases where the dominoes stayed standing.
            </p>
          </div>
          <ThemeToggle isDarkMode={isDarkMode} className="self-end sm:self-auto" />
        </div>

        <StalenessBanner
          lastUpdated={CURATED_LAST_UPDATED}
          label="cause-and-effect links, dominoes, case studies, IMF programmes, sanctions and fuel subsidy reforms"
          isDarkMode={isDarkMode}
        />

        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <ChartMeta sourceId="domino-ledger-curated" isDarkMode={isDarkMode} />
          <ChartMeta sourceId="domino-snapshot" isDarkMode={isDarkMode} />
          <DataQualityBadge flag="curated" isDarkMode={isDarkMode} />
        </div>
        <PageTakeaways page="domino" isDarkMode={isDarkMode} />

        <div id={slugify('Domino Ledger key figures')} className={`rounded-2xl border p-4 sm:p-6 mb-10 ${heroBg}`}>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {kpis.map(k => (
              <div key={k.label} className={`p-3 rounded-lg border ${t.card}`}>
                <div className={`text-[11px] uppercase tracking-wider ${t.textMuted}`}>{k.label}</div>
                <div className={`text-xl font-semibold tabular-nums mt-0.5 ${t.textPrimary}`}>{k.value}</div>
                <div className={`text-[11px] leading-snug ${t.textMuted}`}>{k.sub}</div>
              </div>
            ))}
          </div>
          <div className={`mt-4 flex items-center justify-between gap-3 flex-wrap text-xs ${t.textMuted}`}>
            <div className="flex-1 min-w-[240px]">
              Descriptive readings only: the ledger never combines them into a risk score or predicts an outcome. Annual data from the daily World Bank
              and IMF snapshot ({snapshotLabel}); monthly measures from the Domino snapshot
              {snap ? `, built ${snap.generatedAt.slice(0, 10)}` : ''}.
            </div>
            <DataDownloadButton
              isDarkMode={isDarkMode}
              filename="domino-ledger-links"
              shareTitle="Domino Ledger key figures"
              label="Links"
              getData={() =>
                LINKS.map(l => ({
                  id: l.id,
                  from: FACTOR_BY_ID[l.from]?.label ?? l.from,
                  effect: l.effect,
                  to: FACTOR_BY_ID[l.to]?.label ?? l.to,
                  summary: l.summary,
                  direction: DIRECTION_LABELS[l.direction],
                  evidence: l.evidence,
                  lag: l.lag,
                  appliesTo: regimeText(l.appliesTo),
                  counterexamples: l.counterexamples.map(c => c.text).join(' | ') || l.noCounterexample || '',
                  sources: l.sources.map(s => s.url ?? s.text).join(' | '),
                  lastReviewed: l.lastReviewed,
                }))
              }
            />
          </div>
        </div>

        <ChapterNav isDarkMode={isDarkMode} chapters={NAV} accent="violet" />

        {/* Chapter 1: Start here */}
        <section id="chapter-1" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 1"
            title="How to read the ledger"
            subtitle="Each domino is a link between two factors that research has found, with how it works, how long it usually takes and how sure we can be. None of them is a law: every link comes with cases where it didn't happen."
          />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <h3 className={`font-semibold mb-2 ${t.textPrimary}`}>Two directions</h3>
              <ul className={`space-y-2 text-sm ${t.textSec}`}>
                {(['econ-to-pol', 'pol-to-econ', 'econ', 'pol'] as Direction[]).map(d => (
                  <li key={d} className="flex gap-2">
                    <span aria-hidden className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: DIRECTION_COLORS[d] }} />
                    <span>
                      <span className={`font-medium ${t.textPrimary}`}>{DIRECTION_LABELS[d]}</span>{' '}
                      {d === 'econ-to-pol' && 'such as inflation costing a government re-election.'}
                      {d === 'pol-to-econ' && 'such as sanctions shrinking an economy.'}
                      {d === 'econ' && 'such as a falling currency raising prices.'}
                      {d === 'pol' && 'such as a coup bringing sanctions.'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <h3 className={`font-semibold mb-2 ${t.textPrimary}`}>How sure we are</h3>
              <ul className={`space-y-2 text-sm ${t.textSec}`}>
                {EVIDENCE_ORDER.map(e => (
                  <li key={e} className="flex gap-2">
                    <span
                      aria-hidden
                      className="mt-2 h-0.5 w-5 shrink-0"
                      style={{
                        backgroundColor: EVIDENCE_STYLE[e].dash ? 'transparent' : EVIDENCE_STYLE[e].stroke,
                        borderTop: EVIDENCE_STYLE[e].dash ? `2px dashed ${EVIDENCE_STYLE[e].stroke}` : undefined,
                      }}
                    />
                    <span>
                      <span className={`font-medium ${t.textPrimary}`}>{EVIDENCE_LABELS[e].label}:</span> {EVIDENCE_LABELS[e].hint.toLowerCase()}.
                    </span>
                  </li>
                ))}
              </ul>
              <p className={`mt-2 text-xs ${t.textMuted}`}>A chain is only as strong as its weakest link.</p>
            </div>
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <h3 className={`font-semibold mb-2 ${t.textPrimary}`}>The regime matters</h3>
              <p className={`text-sm ${t.textSec}`}>
                Economic pain tends to cost a democracy&apos;s government the next election. In an autocracy there is often no election to lose, so the
                same pain is more likely to show up as protests, repression or a coup. Filter the map by regime type to see which links apply.
              </p>
            </div>
            <div className={`rounded-xl border p-4 ${t.card}`}>
              <h3 className={`font-semibold mb-2 ${t.textPrimary}`}>Evidence, not prophecy</h3>
              <p className={`text-sm ${t.textSec}`}>
                Charts show what happened alongside what the research says, which is correlation unless a study shows more. The ledger does not score
                countries or forecast elections. Start with{' '}
                <button type="button" className={t.link} onClick={() => openDomino(DEFAULT_DOMINO)}>
                  an oil price collapse
                </button>{' '}
                or read the{' '}
                <Link href="/guides/political-economy-cause-and-effect" className={t.link}>
                  guide to the research
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Chapter 2: The map */}
        <section id="chapter-2" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 2"
            title="The cause-and-effect map"
            subtitle={`${LINKS.length} links between ${Object.keys(FACTOR_BY_ID).length} factors, arranged from outside shocks on the left to policy responses on the right. Pick a factor to see what drives it and what it drives, or find the indirect paths between any two.`}
          />
          <CauseEffectMap
            isDarkMode={isDarkMode}
            factor={factor}
            setFactor={setFactor}
            direction={direction}
            setDirection={setDirection}
            evidence={evidence}
            setEvidence={setEvidence}
            regime={regime}
            setRegime={setRegime}
            onOpenCase={openCase}
            onOpenMeasure={openMeasure}
          />
        </section>

        {/* Chapter 3: Dominoes */}
        <section id="chapter-3" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 3"
            title="Watch the dominoes fall"
            subtitle={`${DOMINOES.length} chains that each start with a single shock. Step through them one domino at a time, see where they fork, check which circuit breakers a country has, or run them backwards from an outcome.`}
          />
          <DominoExplorer
            isDarkMode={isDarkMode}
            dominoId={dominoId}
            setDominoId={setDominoId}
            country={country}
            setCountry={setCountry}
            onOpenCase={openCase}
            onOpenFactor={openFactor}
          />
        </section>

        {/* Chapter 4: Case studies */}
        <section id="chapter-4" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 4"
            title="Case studies"
            subtitle={`${CASES.filter(c => c.era === 'recent').length} recent episodes and ${CASES.filter(c => c.era === 'historical').length} historical ones, each with a dated timeline, the data around the event, the lessons, and what the simple story leaves out.`}
          />
          <LazyMount isDarkMode={isDarkMode}>
            <CaseStudies isDarkMode={isDarkMode} data={data} caseSlug={caseSlug} setCaseSlug={setCaseSlug} onOpenFactor={openFactor} />
          </LazyMount>
        </section>

        {/* Chapter 5: Economy to politics */}
        <section id="chapter-5" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 5"
            title="From economy to politics"
            subtitle="The measures that research links to political upheaval: the misery index and the vote, real wages, food and fuel prices against unrest, and the long rise of populist parties."
          />
          <LazyMount isDarkMode={isDarkMode}>
            <EconToPolitics isDarkMode={isDarkMode} data={data} snap={snap} tab={econTab} setTab={setEconTab} country={country} />
          </LazyMount>
        </section>

        {/* Chapter 6: Politics to economy */}
        <section id="chapter-6" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 6"
            title="From politics to economy"
            subtitle="Political shocks move markets too: policy uncertainty, bond yields around elections and budgets, central bank independence, sanctions, coups, wars and IMF rescues."
          />
          <LazyMount isDarkMode={isDarkMode}>
            <PoliticsToEcon isDarkMode={isDarkMode} data={data} snap={snap} tab={polTab} setTab={setPolTab} />
          </LazyMount>
        </section>

        {/* Chapter 7: Pressures */}
        <section id="chapter-7" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 7"
            title="Pressure gauges and elections to watch"
            subtitle="Pick a country to see its readings side by side, then scan the national elections due in the next 18 months. These are the pressures the research links to upheaval, not a forecast: many countries carry several and stay calm."
          />
          <LazyMount isDarkMode={isDarkMode}>
            <PressureGauges isDarkMode={isDarkMode} data={data} snap={snap} country={country} setCountry={setCountry} onOpenCase={openCase} />
          </LazyMount>
        </section>

        {/* Chapter 8: Method */}
        <section id="chapter-8" className="mb-14 scroll-mt-16">
          <ChapterHeader
            isDarkMode={isDarkMode}
            chapter="Chapter 8"
            title="Method and sources"
            subtitle="What the evidence ratings mean, why correlation is not causation, and where every measure comes from."
          />
          <LazyMount isDarkMode={isDarkMode}>
            <MethodSources isDarkMode={isDarkMode} snap={snap} snapshotLabel={snapshotLabel} />
          </LazyMount>
        </section>

        <RelatedPages currentPath="/domino-ledger" isDarkMode={isDarkMode} />

        <footer className={`mt-16 pt-6 border-t text-xs ${t.textMuted} ${t.border}`}>
          Links, dominoes and case studies curated from peer-reviewed research and official sources, last reviewed {CURATED_LAST_UPDATED}. Annual
          inflation, unemployment, growth, debt and interest rates from the World Bank and IMF ({snapshotLabel}). Monthly policy uncertainty (Baker,
          Bloom and Davis), 10-year yields (OECD via FRED), FAO food prices, the IMF Reported Social Unrest Index, Powell and Thyne coups and UCDP
          battle deaths from the Domino snapshot. Politics data from the <Link href="/politics-ledger" className={t.link}>Politics Ledger</Link>.
        </footer>
      </div>
    </div>
  );
}
