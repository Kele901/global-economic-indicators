import type { Metadata } from 'next';
import { EMBED_WIDGETS, EMBED_WIDGET_TITLES, COUNTRY_WIDGETS, type EmbedLedger, type EmbedWidget } from '../data/embedRecipes';
import { COUNTRY_DISPLAY_NAMES } from '../utils/countryMappings';
import { getMetricByKey } from '../utils/metricCategories';
import { resolveCountryKey, resolveCountryList, resolveMetricKey } from '../utils/embedKeys';
import { SITE_NAME, SITE_URL, absoluteUrl } from './site';

// oEmbed (https://oembed.com) lets platforms turn a pasted /embed/... link
// into the iframe automatically. Only this site's own embed pages are served.

export const OEMBED_TYPE = 'application/json+oembed';

const CHART_SIZE: [number, number] = [640, 400];
const WIDGET_SIZES: Record<EmbedWidget, [number, number]> = {
  'regime-map': [720, 520],
  hemicycle: [640, 460],
  elections: [640, 520],
  bubble: [720, 560],
  'hdi-map': [720, 560],
  'profile-card': [480, 340],
  gauges: [720, 640],
  epu: [720, 560],
};

const PATH_RE = /^\/embed\/(?:(chart)|(politics|development|domino)\/([a-z-]+))\/?$/;

export interface ParsedEmbed {
  /** The embed URL without credentials or fragment. */
  url: string;
  kind: 'chart' | EmbedLedger;
  widget?: EmbedWidget;
  title: string;
  width: number;
  height: number;
}

/** Hosts whose /embed/ pages may be served: the canonical site (with or without www) plus any extras, such as the request host. */
export function allowedHosts(extra: (string | null | undefined)[] = []): Set<string> {
  const site = new URL(SITE_URL).host;
  const apex = site.replace(/^www\./, '');
  return new Set([site, apex, `www.${apex}`, ...extra.filter((h): h is string => !!h)]);
}

const isLocal = (host: string) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);

function chartTitle(q: URLSearchParams): string {
  const metric = resolveMetricKey(q.get('metric') ?? '') ?? 'gdpGrowth';
  const label = getMetricByKey(metric)?.label ?? metric;
  const names = resolveCountryList(q.get('countries') ?? '').keys.map(k => COUNTRY_DISPLAY_NAMES[k]);
  if (!names.length) return label;
  const shown = names.length > 4 ? `${names.slice(0, 4).join(', ')} and ${names.length - 4} more` : names.join(', ');
  return `${label}: ${shown}`;
}

function widgetTitle(widget: EmbedWidget, q: URLSearchParams): string {
  const base = EMBED_WIDGET_TITLES[widget];
  const key = COUNTRY_WIDGETS.includes(widget) ? resolveCountryKey(q.get('country') ?? '') : null;
  return key ? `${base}: ${COUNTRY_DISPLAY_NAMES[key]}` : base;
}

/** Validates a URL as one of this site's embed pages, or returns null. */
export function parseEmbedUrl(raw: string, hosts: Set<string>): ParsedEmbed | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (!hosts.has(u.host)) return null;
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && isLocal(u.host))) return null;
  if (u.username || u.password) return null;
  const m = u.pathname.match(PATH_RE);
  if (!m) return null;

  const url = `${u.origin}${u.pathname}${u.search}`;
  if (m[1]) {
    return { url, kind: 'chart', title: chartTitle(u.searchParams), width: CHART_SIZE[0], height: CHART_SIZE[1] };
  }
  const ledger = m[2] as EmbedLedger;
  const widget = m[3] as EmbedWidget;
  if (!EMBED_WIDGETS[ledger].includes(widget)) return null;
  const [width, height] = WIDGET_SIZES[widget];
  return { url, kind: ledger, widget, title: widgetTitle(widget, u.searchParams), width, height };
}

const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Scales the default size down to fit maxwidth/maxheight, keeping the aspect ratio. */
function fit(width: number, height: number, maxwidth?: number, maxheight?: number): [number, number] {
  let scale = 1;
  if (maxwidth && maxwidth > 0) scale = Math.min(scale, maxwidth / width);
  if (maxheight && maxheight > 0) scale = Math.min(scale, maxheight / height);
  return [Math.round(width * scale), Math.round(height * scale)];
}

export function oembedResponse(p: ParsedEmbed, maxwidth?: number, maxheight?: number) {
  const [width, height] = fit(p.width, p.height, maxwidth, maxheight);
  return {
    version: '1.0',
    type: 'rich',
    title: p.title,
    provider_name: SITE_NAME,
    provider_url: `${SITE_URL}/`,
    cache_age: 3600,
    width,
    height,
    html: `<iframe src="${escapeAttr(p.url)}" width="${width}" height="${height}" title="${escapeAttr(p.title)}" loading="lazy" style="border:0;border-radius:8px;max-width:100%"></iframe>`,
  };
}

type SearchParams = Record<string, string | string[] | undefined>;

/** Page metadata for an embed page: its title and the oEmbed discovery link. */
export function embedMetadata(pathname: string, searchParams: SearchParams = {}): Metadata {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (typeof v === 'string') q.set(k, v);
    else if (Array.isArray(v) && v[0] !== undefined) q.set(k, v[0]);
  }
  const query = q.toString();
  const pageUrl = absoluteUrl(`${pathname}${query ? `?${query}` : ''}`);
  const parsed = parseEmbedUrl(pageUrl, allowedHosts());
  if (!parsed) return {};
  return {
    title: `${parsed.title} | ${SITE_NAME}`,
    alternates: {
      types: {
        [OEMBED_TYPE]: [{ url: absoluteUrl(`/api/oembed?url=${encodeURIComponent(pageUrl)}&format=json`), title: parsed.title }],
      },
    },
  };
}
