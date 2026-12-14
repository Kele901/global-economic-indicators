'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useSearchParams } from 'next/navigation';
import SocialShareMenu from '../../../components/SocialShareMenu';
import type { DominoAnnualData } from '../../../components/domino/shared';
import { useDominoSnapshot } from '../../../lib/dominoSnapshot';
import { COUNTRY_DISPLAY_NAMES, type CountryKey } from '../../../utils/countryMappings';
import { resolveCountryKey } from '../../../utils/embedKeys';
import { EMBED_WIDGETS } from '../../../data/embedRecipes';
import { absoluteUrl } from '../../../lib/site';
import { slugify } from '../../../lib/share';

const PressureGauges = dynamic(() => import('../../../components/domino/PressureGauges'), { ssr: false });
const UncertaintyPanel = dynamic(
  () => import('../../../components/domino/PoliticsToEcon').then(m => m.UncertaintyPanel),
  { ssr: false },
);

function DominoWidget({ data }: { data: DominoAnnualData | null }) {
  const params = useParams();
  const searchParams = useSearchParams();
  const widget = (params?.widget as string) || 'gauges';
  const isDark = searchParams?.get('theme') === 'dark';
  const [country, setCountry] = useState<CountryKey | null>(
    () => resolveCountryKey(searchParams?.get('country') ?? '') ?? 'UK',
  );
  const { data: snap } = useDominoSnapshot();
  const [showShare, setShowShare] = useState(false);

  useEffect(() => {
    try {
      setShowShare(window.top === window.self || window.top?.location.origin !== window.location.origin);
    } catch {
      setShowShare(true);
    }
  }, []);

  const openCase = useCallback((slug: string) => {
    window.open(absoluteUrl(`/domino-ledger?case=${encodeURIComponent(slug)}`), '_blank', 'noopener,noreferrer');
  }, []);

  let title: string;
  let body: React.ReactNode;
  if (widget === 'gauges' && data) {
    title = `${COUNTRY_DISPLAY_NAMES[country ?? 'UK']}: pressure gauges`;
    body = <PressureGauges isDarkMode={isDark} data={data} snap={snap} country={country} setCountry={setCountry} onOpenCase={openCase} />;
  } else if (widget === 'epu') {
    title = 'Economic Policy Uncertainty';
    body = <UncertaintyPanel isDarkMode={isDark} snap={snap} />;
  } else {
    title = 'Widget not found';
    body = <p className="text-sm text-gray-500">Unknown widget. Try one of: {EMBED_WIDGETS.domino.join(', ')}.</p>;
  }

  return (
    <div id={slugify(title)} className={`p-3 ${isDark ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
      <div className={`flex items-start gap-2 flex-wrap mb-2 ${widget === 'epu' ? 'justify-end' : 'justify-between'}`}>
        {/* The uncertainty panel carries its own heading. */}
        {widget !== 'epu' && <h3 className="text-sm font-semibold">{title}</h3>}
        {showShare && <SocialShareMenu title={title} isDarkMode={isDark} iconOnly />}
      </div>
      {body}
    </div>
  );
}

export default function DominoEmbedClient({ data }: { data: DominoAnnualData | null }) {
  return (
    <Suspense fallback={<div className="h-[300px]" />}>
      <DominoWidget data={data} />
    </Suspense>
  );
}
