import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';
import { COUNTRY_COUNT } from '../lib/siteStats';

export const metadata: Metadata = withOgImage('/technology', {
  title: 'Technology & Innovation | Global Economic Indicators',
  description: `Compare R&D spending, patent applications, high-tech exports, AI development, venture capital, digital economy metrics, and innovation rankings across ${COUNTRY_COUNT} economies, plus an interactive power network of about 140 companies from energy and metals to chips, cars, AI and payments.`,
});

export default function TechnologyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
