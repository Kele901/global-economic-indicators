import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';
import { ALL_METRICS } from '../utils/metricCategories';

const HEATMAP_METRIC_COUNT = new Set(ALL_METRICS.map(metric => metric.key)).size;

export const metadata: Metadata = withOgImage('/global-heatmap', {
  title: 'Global Heatmap | Global Economic Indicators',
  description:
    `World map shaded by any of ${HEATMAP_METRIC_COUNT} economic, defence, climate and natural-resource indicators. Toggle categories and compare countries at a glance.`,
  keywords:
    'global heatmap, choropleth, world map, economic indicators, GDP, inflation, unemployment, defence spending, climate emissions, resource rents',
  alternates: { canonical: '/global-heatmap' },
  openGraph: {
    type: 'website',
    title: `Global Heatmap: ${HEATMAP_METRIC_COUNT} indicators on one world map`,
    description:
      'One-click category toggles across economic, defence, climate and natural-resource data.',
  },
});

export default function GlobalHeatmapLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
