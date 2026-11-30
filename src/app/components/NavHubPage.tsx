import type { Metadata } from 'next';
import Link from 'next/link';
import { getHubGroup, NAV_GROUPS } from '../lib/navigation';
import { withOgImage } from '../lib/og';

export function hubMetadata(href: string): Metadata {
  const { hub, children } = getHubGroup(href);
  return withOgImage(href, {
    title: `${hub.title} | Global Economic Indicators`,
    description: `${hub.intro} ${children.length} pages: ${children.map(c => c.label).join(', ')}.`.slice(0, 300),
    alternates: { canonical: href },
  });
}

export default function NavHubPage({ href }: { href: string }) {
  const { hub, children } = getHubGroup(href);
  const otherHubs = NAV_GROUPS.filter(g => g.hub && g.hub.href !== href).map(g => g.hub!);

  return (
    <div className="min-h-screen p-4">
      <div className="w-full max-w-4xl mx-auto p-3 sm:p-4">
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">{hub.title}</h1>
        <p className="text-sm sm:text-base text-gray-700 dark:text-gray-200 mb-6">{hub.intro}</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {children.map(child => (
            <li key={child.href}>
              <Link
                href={child.href}
                className="block h-full rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
              >
                <span className="block font-semibold text-blue-700 dark:text-blue-400">{child.label}</span>
                {child.description && (
                  <span className="block mt-1 text-sm text-gray-600 dark:text-gray-300">{child.description}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
        <nav aria-label="Other sections" className="mt-8 text-sm text-gray-600 dark:text-gray-400">
          More sections:{' '}
          {otherHubs.map((h, i) => (
            <span key={h.href}>
              {i > 0 && ' · '}
              <Link href={h.href} className="text-blue-600 dark:text-blue-400 hover:underline">{h.title}</Link>
            </span>
          ))}
          {' · '}
          <Link href="/indicators" className="text-blue-600 dark:text-blue-400 hover:underline">All indicators</Link>
        </nav>
      </div>
    </div>
  );
}
