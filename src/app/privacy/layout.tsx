import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';

export const metadata: Metadata = withOgImage('/privacy', {
  title: 'Privacy Policy | Global Economic Indicators',
  description: 'How Global Economic Indicators uses Google Analytics, Google AdSense and Vercel Analytics, the consent choices available, and your rights under UK GDPR.',
});

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
