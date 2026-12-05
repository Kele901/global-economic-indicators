'use client';

import InfoPanel from '../components/InfoPanel';
import RelatedPages from '../components/RelatedPages';
import { economicMetrics } from '../data/economicMetrics';
import { useLocalStorage } from '../hooks/useLocalStorage';

// Client-side pieces of the server-rendered page that still take a
// dark-mode prop.

export function GravityInfo({ metric }: { metric: 'economicCenterOfGravity' | 'gdpShareByRegion' }) {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  return <InfoPanel metric={economicMetrics[metric]} isDarkMode={isDarkMode} position="top-right" size="small" />;
}

export function GravityRelated() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  return <RelatedPages currentPath="/economic-gravity" isDarkMode={isDarkMode} />;
}
