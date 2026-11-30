import { Metadata } from 'next';
import { withOgImage } from '../lib/og';

export const metadata: Metadata = withOgImage('/cultural-capital', {
  title: 'Cultural Capital Dashboard | Global Economic Indicators',
  description: 'Compare cultural capital across countries with 30+ metrics. Explore UNESCO heritage, intangible cultural heritage, music and gaming revenue, streaming originals, book publishing, IP trade flows, library density, performing arts, language diversity, endangered languages, cultural participation, passport strength rankings, and more.',
  keywords: 'cultural capital, UNESCO heritage sites, intangible heritage, creative economy, cultural tourism, soft power, museums, film production, music revenue, gaming revenue, streaming originals, book publishing, library density, performing arts, language diversity, endangered languages, IP trade, cultural participation, passport strength, Henley Passport Index, visa-free travel, passport ranking, passport power',
  // Rendered entirely in the browser, so the HTML has no standing content yet.
  robots: { index: false, follow: true },
});

export default function CulturalCapitalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
