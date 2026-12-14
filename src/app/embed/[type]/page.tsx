import type { Metadata } from 'next';
import EmbedChartClient from './EmbedChartClient';
import { embedMetadata } from '../../lib/oembed';

type Props = { params: { type: string }; searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ params, searchParams }: Props): Metadata {
  return embedMetadata(`/embed/${params.type}`, searchParams);
}

export default function EmbedChartPage() {
  return <EmbedChartClient />;
}
