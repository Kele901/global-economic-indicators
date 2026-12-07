'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import DataDownloadButton from '../DataDownloadButton';
import { CASES, CURATED_LAST_UPDATED, EVIDENCE_LABELS, EVIDENCE_ORDER, LINKS, SRC, caseCountryName, type Source } from '../../services/dominoCurated';
import type { DominoSnapshot } from '../../lib/dominoSnapshot';
import { Card, CardTitle, EVIDENCE_STYLE, SourceList, tone } from './shared';

const EVIDENCE_DETAIL: Record<string, string> = {
  strong: 'Found by many studies across countries and decades, usually with methods that go beyond simple correlation, and accepted by most researchers in the field.',
  mixed: 'Found often, but it depends on the setting: the regime type, the country\'s income, how the shock is cushioned. Some careful studies find no effect.',
  disputed: 'Researchers disagree about whether the link exists at all, or the best-known evidence has been challenged. Shown because the claim is widely made.',
};

interface Props {
  isDarkMode: boolean;
  snap: DominoSnapshot | null;
  snapshotLabel: string;
}

export default function MethodSources({ isDarkMode, snap, snapshotLabel }: Props) {
  const t = tone(isDarkMode);
  const counts = EVIDENCE_ORDER.map(e => ({ e, n: LINKS.filter(l => l.evidence === e).length }));

  const measures = [
    { measure: 'Misery index', source: 'World Bank and IMF inflation and unemployment', coverage: '47 countries, annual', asOf: snapshotLabel },
    { measure: 'Governing party swing', source: 'Politics Ledger vote histories', coverage: 'National elections since about 2000', asOf: CURATED_LAST_UPDATED },
    { measure: 'Populist vote share', source: 'PopuList classification applied to Politics Ledger votes', coverage: '18 European countries', asOf: CURATED_LAST_UPDATED },
    { measure: 'Real wage growth', source: 'ILO and OECD, via the Labour Ledger', coverage: '2019–2023', asOf: '2023' },
    { measure: 'Food price index', source: snap?.food?.source ?? 'FAO Food Price Index', coverage: 'World, monthly since 1990', asOf: snap?.food?.asOf ?? '…' },
    { measure: 'Social unrest index', source: snap?.unrest?.source ?? 'IMF Reported Social Unrest Index', coverage: `${snap?.unrest ? Object.keys(snap.unrest.data.series).length : '…'} countries, monthly since 2010`, asOf: snap?.unrest?.asOf ?? '…' },
    { measure: 'Policy uncertainty', source: snap?.epu?.source ?? 'Baker, Bloom and Davis via FRED', coverage: 'Global and 8 countries or regions, monthly', asOf: snap?.epu?.asOf ?? '…' },
    { measure: '10-year bond yields', source: snap?.yields?.source ?? 'OECD via FRED', coverage: `${snap?.yields ? Object.keys(snap.yields.data).length : '…'} countries, monthly`, asOf: snap?.yields?.asOf ?? '…' },
    { measure: 'Central bank independence', source: 'Politics Ledger checks-and-balances ratings', coverage: '47 countries, 0 to 4', asOf: CURATED_LAST_UPDATED },
    { measure: 'Coup attempts', source: snap?.coups?.source ?? 'Powell and Thyne', coverage: 'World, since 1950', asOf: snap?.coups?.asOf ?? '…' },
    { measure: 'Battle deaths', source: snap?.conflict?.source ?? 'UCDP', coverage: 'World, since 1989', asOf: snap?.conflict?.asOf ?? '…' },
    { measure: 'IMF programmes', source: 'IMF lending arrangements and press releases (selection)', coverage: 'Since 1997', asOf: CURATED_LAST_UPDATED },
    { measure: 'Sovereign defaults', source: 'Debt Ledger table', coverage: '2000–2024', asOf: '2024' },
    { measure: 'Sanctions and fuel subsidy reforms', source: 'Curated episodes, with the Global Sanctions Database and IMF', coverage: 'Selected episodes since 1962', asOf: CURATED_LAST_UPDATED },
    { measure: 'Trust in government', source: 'OECD Trust Survey', coverage: '18 OECD countries', asOf: '2023' },
  ];

  const bibliography = useMemo(() => {
    const seen = new Map<string, Source>();
    for (const s of [...LINKS.flatMap(l => l.sources), ...CASES.flatMap(c => c.sources), ...Object.values(SRC)]) {
      if (!seen.has(s.text)) seen.set(s.text, s);
    }
    return Array.from(seen.values()).sort((a, b) => a.text.localeCompare(b.text));
  }, []);

  const monthlyRows = () => {
    if (!snap) return [];
    const rows: Record<string, unknown>[] = [];
    const push = (measure: string, sections: Record<string, { label: string; points: [string, number][] } | undefined> | undefined) => {
      for (const [key, s] of Object.entries(sections ?? {})) for (const [month, value] of s?.points ?? []) rows.push({ measure, series: s?.label ?? key, month, value });
    };
    push('Economic Policy Uncertainty', snap.epu?.data);
    push('10-year government bond yield (%)', snap.yields?.data);
    push('Commodity prices', snap.food?.data);
    push('Reported Social Unrest Index', snap.unrest?.data.series);
    return rows;
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card isDarkMode={isDarkMode}>
          <CardTitle isDarkMode={isDarkMode} title="What the ratings mean" />
          <ul className="space-y-3">
            {counts.map(({ e, n }) => (
              <li key={e} className="text-sm">
                <span className="flex items-center gap-2">
                  <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: EVIDENCE_STYLE[e].dot }} />
                  <span className={`font-semibold ${t.textPrimary}`}>{EVIDENCE_LABELS[e].label}</span>
                  <span className={`text-xs ${t.textMuted}`}>{n} link{n === 1 ? '' : 's'}</span>
                </span>
                <span className={`mt-0.5 block text-xs ${t.textSec}`}>{EVIDENCE_DETAIL[e]}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card isDarkMode={isDarkMode}>
          <CardTitle isDarkMode={isDarkMode} title="Why correlation is not causation" />
          <ul className={`list-disc space-y-1.5 pl-4 text-sm ${t.textSec}`}>
            <li><span className="font-medium">Reverse causation.</span> Slow growth makes coups more likely, and coups slow growth. A chart of the two can&apos;t tell which came first.</li>
            <li><span className="font-medium">Common causes.</span> A war can raise food prices and cause unrest at the same time, without one causing the other.</li>
            <li><span className="font-medium">Survivor bias.</span> We remember the dominoes that fell. That is why every link lists cases where they stayed standing.</li>
            <li><span className="font-medium">Few cases.</span> There are only so many elections, coups and defaults, so patterns in small samples can be chance.</li>
          </ul>
        </Card>
        <Card isDarkMode={isDarkMode}>
          <CardTitle isDarkMode={isDarkMode} title="What the ledger does not do" />
          <ul className={`list-disc space-y-1.5 pl-4 text-sm ${t.textSec}`}>
            <li>It does not score countries for risk or add pressures together.</li>
            <li>It does not forecast elections, coups or crises.</li>
            <li>It does not put numbers on hypothetical chains: a lag or a direction is the most the research supports.</li>
            <li>It is reviewed by hand. Every link and case shows the date it was last checked; links are re-reviewed at least every 18 months.</li>
          </ul>
          <p className={`mt-3 text-xs ${t.textMuted}`}>
            For the research behind each link, read the{' '}
            <Link className={t.link} href="/guides/political-economy-cause-and-effect">
              guide to economics and politics
            </Link>
            .
          </p>
        </Card>
      </div>

      <Card isDarkMode={isDarkMode}>
        <CardTitle
          isDarkMode={isDarkMode}
          title="Every measure on this page"
          right={
            <DataDownloadButton
              isDarkMode={isDarkMode}
              filename="domino-ledger-monthly"
              label="Monthly data"
              shareTitle="Domino Ledger monthly measures"
              getData={monthlyRows}
            />
          }
        />
        <div className="overflow-x-auto">
          <table className={`w-full min-w-[640px] text-xs ${t.textSec}`}>
            <thead className={t.textMuted}>
              <tr>
                <th scope="col" className="py-1.5 text-left font-medium">Measure</th>
                <th scope="col" className="py-1.5 text-left font-medium">Source</th>
                <th scope="col" className="py-1.5 text-left font-medium">Coverage</th>
                <th scope="col" className="py-1.5 text-left font-medium">Latest</th>
              </tr>
            </thead>
            <tbody>
              {measures.map(m => (
                <tr key={m.measure} className={`border-t align-top ${t.border}`}>
                  <td className={`py-1.5 pr-3 font-medium ${t.textPrimary}`}>{m.measure}</td>
                  <td className="py-1.5 pr-3">{m.source}</td>
                  <td className="py-1.5 pr-3">{m.coverage}</td>
                  <td className="py-1.5 tabular-nums">{m.asOf}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={`mt-2 text-[11px] ${t.textMuted}`}>
          Monthly measures are refreshed by the site&apos;s daily data job; if a source is unavailable, the last good copy is kept and its date shown
          here. Case studies cover {Array.from(new Set(CASES.flatMap(c => c.countries))).map(caseCountryName).length} countries.
        </p>
      </Card>

      <Card isDarkMode={isDarkMode}>
        <details>
          <summary className={`cursor-pointer text-sm font-semibold ${t.textPrimary}`}>All {bibliography.length} sources</summary>
          <SourceList className="mt-3 columns-1 gap-6 md:columns-2" isDarkMode={isDarkMode} sources={bibliography} />
        </details>
      </Card>
    </div>
  );
}
