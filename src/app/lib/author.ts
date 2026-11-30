import { absoluteUrl } from './site';

// The site's sole author. Bylines, the About page and Article JSON-LD all read
// from here.
export const AUTHOR = {
  name: 'Kelechi Okoye-Ahaneku',
  url: '/about#author',
  role: 'Founder and author',
  shortBio:
    'Kelechi Okoye-Ahaneku works in IT, is studying for the Cisco CCNA, and built this site to make official economic data easier to read.',
  bio: [
    'Kelechi Okoye-Ahaneku works in information technology and is currently studying for the Cisco CCNA networking certification. A long-standing interest in economics, and frustration at how hard it is to compare countries using the raw databases published by the World Bank, IMF and central banks, led to building Global Economic Indicators.',
    'Kelechi writes the guides, Insights articles and ledger chapters, and builds the data pipeline and charts. The aim is to present official statistics accurately, explain what they do and do not show, and say plainly where figures are estimates or have been compiled by hand.',
  ],
} as const;

export const AUTHOR_JSONLD = {
  '@type': 'Person',
  name: AUTHOR.name,
  url: absoluteUrl(AUTHOR.url),
  jobTitle: AUTHOR.role,
} as const;
