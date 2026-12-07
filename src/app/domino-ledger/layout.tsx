import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';
import { absoluteUrl } from '../lib/site';
import { CURATED_LAST_UPDATED } from '../services/dominoCurated';
import JsonLd from '../components/JsonLd';

export const revalidate = 3600;

export const metadata: Metadata = withOgImage('/domino-ledger', {
  title: 'Domino Ledger | Global Economic Indicators',
  description:
    'How economic shocks topple governments, and how political decisions move markets. A cause-and-effect map of 36 factors, ten step-by-step dominoes, 16 case studies from Weimar Germany to Sri Lanka, and live measures of policy uncertainty, unrest, coups, conflict and bond yields.',
  keywords:
    'economics and politics, cause and effect, domino effect, misery index, economic voting, food prices and unrest, policy uncertainty, sanctions, coups, IMF programmes, populism, elections to watch',
  alternates: { canonical: '/domino-ledger' },
  openGraph: {
    type: 'article',
    title: 'Domino Ledger: how economics and politics knock each other over',
    description:
      'Follow a shock from oil prices to protests to a fallen government, or from a coup to sanctions to recession. Every link graded by the strength of its evidence.',
  },
});

const DATASET = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'Domino Ledger: links between economic measures and political events',
  description:
    'Curated cause-and-effect links between economic and political factors, each with a mechanism, typical delay, evidence rating, counterexamples and sources, plus case studies, IMF programmes, sanctions episodes and fuel subsidy reforms, and monthly policy uncertainty, bond yield, food price, social unrest, coup and conflict series.',
  url: absoluteUrl('/domino-ledger'),
  dateModified: CURATED_LAST_UPDATED,
  isAccessibleForFree: true,
  creator: { '@type': 'Organization', name: 'Global Economic Indicators' },
  spatialCoverage: { '@type': 'Place', name: 'World' },
  temporalCoverage: `1923/${CURATED_LAST_UPDATED.slice(0, 4)}`,
  variableMeasured: [
    'Misery index',
    'Incumbent vote swing',
    'Populist vote share',
    'Economic Policy Uncertainty Index',
    'Reported Social Unrest Index',
    'FAO Food Price Index',
    '10-year government bond yield',
    'Coup attempts',
    'Battle-related deaths',
  ],
};

export default function DominoLedgerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={DATASET} />
      {children}
    </>
  );
}
