import { NextRequest, NextResponse } from 'next/server';
import { memoizeUpstream } from '../_lib/upstreamCache';
import { fetchFredObservations } from '../../../server/upstream/fred';
import { UpstreamError } from '../../../server/upstream/http';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const seriesId = searchParams.get('series_id');
  const startDate = searchParams.get('observation_start') || '1960-01-01';
  const endDate = searchParams.get('observation_end') || '2026-12-31';

  if (!seriesId) {
    return NextResponse.json({ error: 'Missing series_id parameter' }, { status: 400 });
  }

  try {
    const data = await memoizeUpstream(
      `fred:${seriesId}:${startDate}:${endDate}`,
      () => fetchFredObservations({ seriesId, observationStart: startDate, observationEnd: endDate }),
      { tag: 'fred', revalidate: 300 },
    );

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    const status = error instanceof UpstreamError ? error.status : 500;
    console.error('[FRED API Route] Error:', { seriesId, message: (error as Error).message, status });
    return NextResponse.json(
      { error: 'Failed to fetch FRED data', details: (error as Error).message },
      { status },
    );
  }
}
