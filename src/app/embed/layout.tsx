import type { Metadata } from 'next';
import { SITE_URL } from '../lib/site';
import EmbedAutoHeight from '../components/EmbedAutoHeight';

export const metadata: Metadata = {
  title: 'Economic Chart Widget | Global Economic Indicators',
  robots: 'noindex',
};

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return (
    <EmbedAutoHeight>
      {children}
      <div className="text-center py-1">
        <a
          href={SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-gray-400 hover:text-blue-500 transition-colors"
        >
          Powered by Global Economic Indicators
        </a>
      </div>
    </EmbedAutoHeight>
  );
}
