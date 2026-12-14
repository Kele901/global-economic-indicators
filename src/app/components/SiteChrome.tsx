'use client';

import { usePathname } from 'next/navigation';

/** Renders the site navbar and footer everywhere except embed routes, which are framed on other sites. */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname?.startsWith('/embed/')) return null;
  return <>{children}</>;
}
