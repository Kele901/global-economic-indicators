import { COUNTRY_KEYS } from '../utils/countryMappings';

// Canonical site identity. Every place that needs an absolute URL — metadataBase,
// the sitemap, robots, OG tags, citations — reads from here so they cannot drift
// apart again. Override with NEXT_PUBLIC_SITE_URL for preview deployments.

// The apex domain 307-redirects to www on Vercel, and X will not follow a
// redirect when fetching twitter:image, so absolute URLs must use www.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.globaleconindicators.info')
  .replace(/\/$/, '')
  .replace(/^https:\/\/globaleconindicators\.info$/, 'https://www.globaleconindicators.info');

export const SITE_NAME = 'Global Economic Indicators';

export const SITE_TAGLINE =
  'Interest rates, inflation, trade, debt and energy across the world economy.';

export const SITE_DESCRIPTION =
  `Interest rates, inflation, growth, jobs, government debt and house prices for ${COUNTRY_KEYS.length} economies, charted from World Bank, IMF, BIS, OECD and FRED data refreshed daily, with plain-English guides to what the numbers mean.`;

// Used by the contact page when no hosted form endpoint is configured.
export const CONTACT_EMAIL = 'hello@globaleconindicators.info';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

// schema.org publisher for Article structured data.
export const PUBLISHER_JSONLD = {
  '@type': 'Organization',
  name: SITE_NAME,
  url: absoluteUrl('/'),
  logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') },
};
