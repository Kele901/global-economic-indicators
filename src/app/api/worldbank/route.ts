import { NextRequest, NextResponse } from 'next/server';
import { memoizeUpstream } from '../_lib/upstreamCache';
import { fetchWorldBankIndicator } from '../../../server/upstream/worldbank';
import { UpstreamError } from '../../../server/upstream/http';

// The upstream module uses Node's `https` and `dns`, which the Edge runtime
// doesn't ship.
export const runtime = 'nodejs';

// The public World Bank API fronts a WAF that blocks browser requests for
// some series (notably MS.MIL.*), so the browser talks to this proxy instead.
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const countries = searchParams.get('countries');
  const indicator = searchParams.get('indicator');
  const date = searchParams.get('date') || '1960:2026';
  const source = searchParams.get('source');
  const perPage = searchParams.get('per_page') || '20000';

  if (!countries || !indicator) {
    return NextResponse.json({ error: 'Missing required parameters: countries, indicator' }, { status: 400 });
  }

  try {
    const data = await memoizeUpstream(
      `wb:${countries}:${indicator}:${date}:${perPage}:${source ?? ''}`,
      () => fetchWorldBankIndicator({ countries, indicator, date, perPage, source }),
      { tag: 'worldbank', revalidate: 1800 },
    );

    return NextResponse.json(data, {
      headers: {
        // WB indicators refresh at most once a year.
        'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    const status = error instanceof UpstreamError ? error.status : 500;
    console.error('[WorldBank Proxy] Error:', { message: (error as Error).message, status });
    return NextResponse.json(
      { error: status === 400 ? 'Invalid parameter format' : 'Failed to fetch World Bank data', details: (error as Error).message },
      { status },
    );
  }
}
