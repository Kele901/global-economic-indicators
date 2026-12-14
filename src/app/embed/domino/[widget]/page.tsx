import type { Metadata } from 'next';
import DominoEmbedClient from './DominoEmbedClient';
import { embedMetadata } from '../../../lib/oembed';
import { pickSeries } from '../../../../server/snapshot';

type Props = { params: { widget: string }; searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ params, searchParams }: Props): Metadata {
  return embedMetadata(`/embed/domino/${params.widget}`, searchParams);
}

export default function EmbedDominoPage({ params }: Props) {
  const data = params.widget === 'gauges'
    ? pickSeries(['inflationRates', 'unemploymentRates', 'gdpGrowth', 'governmentDebt', 'interestRates'])
    : null;
  return <DominoEmbedClient data={data} />;
}
