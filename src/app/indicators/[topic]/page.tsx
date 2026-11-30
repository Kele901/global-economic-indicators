import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import GlobalInterestRateApp from '../../components/GlobalInterestRateApp';
import { METRIC_GROUPS, getMetricGroup, dataKeysFor } from '../../data/dashboardMetrics';
import { getSnapshotMeta, pickSeries } from '../../../server/snapshot';
import { withOgImage } from '../../lib/og';
import { COUNTRY_KEYS } from '../../utils/countryMappings';

export const dynamicParams = false;

export function generateStaticParams() {
  return METRIC_GROUPS.map(group => ({ topic: group.slug }));
}

export function generateMetadata({ params }: { params: { topic: string } }): Metadata {
  const group = getMetricGroup(params.topic);
  if (!group) return {};
  return withOgImage(`/indicators/${group.slug}`, {
    title: `${group.title}: ${group.metrics.length} charts for ${COUNTRY_KEYS.length} economies | Global Economic Indicators`,
    description: group.description,
    alternates: { canonical: `/indicators/${group.slug}` },
  });
}

export default function IndicatorTopicPage({ params }: { params: { topic: string } }) {
  const group = getMetricGroup(params.topic);
  if (!group) notFound();
  const keys = group.metrics.map(metric => metric.key);

  return (
    <main className="min-h-screen p-4">
      <GlobalInterestRateApp
        pageKey={`topic:${group.slug}`}
        title={group.title}
        intro={group.description}
        initialData={pickSeries(dataKeysFor(keys))}
        metrics={keys}
        meta={getSnapshotMeta()}
        currentTopic={group.slug}
      />
    </main>
  );
}
