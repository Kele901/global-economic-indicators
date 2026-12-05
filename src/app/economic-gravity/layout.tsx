import type { Metadata } from 'next';
import { withOgImage } from '../lib/og';

export const metadata: Metadata = withOgImage('/economic-gravity', {
  title: 'Economic Centre of Gravity Through History | Global Economic Indicators',
  description: "Where is the world economy's centre of gravity? A GDP-weighted calculation from Maddison and World Bank data tracks its journey from Asia to the North Atlantic and back east, from 1 CE to today.",
});

export default function EconomicGravityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
