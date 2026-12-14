import type { Metadata } from 'next';
import PoliticsEmbedClient from './PoliticsEmbedClient';
import { embedMetadata } from '../../../lib/oembed';

type Props = { params: { widget: string }; searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ params, searchParams }: Props): Metadata {
  return embedMetadata(`/embed/politics/${params.widget}`, searchParams);
}

export default function EmbedPoliticsPage() {
  return <PoliticsEmbedClient />;
}
