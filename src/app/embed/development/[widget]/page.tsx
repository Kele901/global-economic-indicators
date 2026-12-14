import type { Metadata } from 'next';
import DevelopmentEmbedClient from './DevelopmentEmbedClient';
import { embedMetadata } from '../../../lib/oembed';

type Props = { params: { widget: string }; searchParams: Record<string, string | string[] | undefined> };

export function generateMetadata({ params, searchParams }: Props): Metadata {
  return embedMetadata(`/embed/development/${params.widget}`, searchParams);
}

export default function EmbedDevelopmentPage() {
  return <DevelopmentEmbedClient />;
}
