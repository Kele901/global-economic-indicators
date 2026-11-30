import JsonLd from './JsonLd';
import { getGuide } from '../data/guides';
import { absoluteUrl, PUBLISHER_JSONLD } from '../lib/site';
import { AUTHOR_JSONLD } from '../lib/author';

export default function GuideJsonLd({ slug }: { slug: string }) {
  const guide = getGuide(slug);
  if (!guide) return null;
  const url = absoluteUrl(`/guides/${guide.slug}`);

  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: guide.title,
        description: guide.blurb,
        url,
        mainEntityOfPage: url,
        datePublished: guide.published,
        dateModified: guide.updated,
        author: AUTHOR_JSONLD,
        publisher: PUBLISHER_JSONLD,
        articleSection: guide.topic,
        timeRequired: `PT${guide.minutes}M`,
        educationalLevel: guide.level,
        inLanguage: 'en',
      }}
    />
  );
}
