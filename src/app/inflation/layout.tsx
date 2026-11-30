import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';
import { COUNTRY_COUNT } from '../lib/siteStats';

export const metadata: Metadata = withOgImage('/inflation', {
  title: 'Inflation Tracker | Global Economic Indicators',
  description: `Consumer price inflation for ${COUNTRY_COUNT} economies back to 1960: compare rates, see which countries are running hot, and understand how price rises erode purchasing power.`,
});

export default function InflationLayout({ children }: { children: React.ReactNode }) {
  return children;
}
