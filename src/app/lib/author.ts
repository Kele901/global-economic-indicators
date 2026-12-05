import { absoluteUrl } from './site';

// The site's sole author. Bylines, the About page and Article JSON-LD all read
// from here.
export const AUTHOR = {
  name: 'Kelechi Okoye-Ahaneku',
  url: '/about#author',
  role: 'Founder and author',
  shortBio:
    'Kelechi Okoye-Ahaneku holds a Master\u2019s in International Relations, works in IT, and built this site to make official economic data easier to compare and understand.',
  bio: [
    'Kelechi Okoye-Ahaneku holds a Master\u2019s degree in International Relations. Studying how states, markets and institutions shape one another left a lasting curiosity about how the world works: why some economies prosper while others stall, how politics moves money, and how both shape people\u2019s lives. Years of working in information technology supplied the tools to pursue those questions through data. Global Economic Indicators is the result: official statistics from the World Bank, IMF and central banks, brought together so they are easy to compare and understand.',
    'Kelechi writes the guides, Insights articles and ledger chapters, and builds the data pipeline and charts. The aim is to present official statistics accurately, explain what they do and do not show, and say plainly where figures are estimates or have been compiled by hand.',
  ],
} as const;

export const AUTHOR_JSONLD = {
  '@type': 'Person',
  name: AUTHOR.name,
  url: absoluteUrl(AUTHOR.url),
  jobTitle: AUTHOR.role,
} as const;
