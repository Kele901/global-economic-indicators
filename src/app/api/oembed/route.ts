import { NextRequest, NextResponse } from 'next/server';
import { allowedHosts, oembedResponse, parseEmbedUrl } from '../../lib/oembed';

// oEmbed endpoint for this site's /embed/ pages. Any other URL gets a 404,
// as the oEmbed spec asks for URLs the provider has no response for.

const toInt = (v: string | null) => {
  const n = v ? parseInt(v, 10) : NaN;
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const raw = q.get('url');
  if (!raw) return NextResponse.json({ error: 'Missing url parameter' }, { status: 400 });

  const format = q.get('format');
  if (format && format !== 'json') {
    return NextResponse.json({ error: 'Only format=json is supported' }, { status: 501 });
  }

  const host = req.headers.get('host') ?? '';
  const parsed = parseEmbedUrl(raw, allowedHosts([/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? host : null]));
  if (!parsed) return NextResponse.json({ error: 'Not an embeddable URL on this site' }, { status: 404 });

  return NextResponse.json(oembedResponse(parsed, toInt(q.get('maxwidth')), toInt(q.get('maxheight'))), {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
