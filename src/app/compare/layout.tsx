import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';
import { COUNTRY_COUNT, CORE_SOURCE_LIST } from '../lib/siteStats';

export const metadata: Metadata = withOgImage('/compare', {
  title: 'Country Comparison | Global Economic Indicators',
  description: `Put up to four of ${COUNTRY_COUNT} economies side by side on growth, inflation, jobs, debt, trade and development, and see how all of them rank over time. Data from ${CORE_SOURCE_LIST}.`,
});

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
