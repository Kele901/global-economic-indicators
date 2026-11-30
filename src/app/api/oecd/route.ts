import { NextRequest, NextResponse } from 'next/server';
import { memoizeUpstream } from '../_lib/upstreamCache';
import { fetchOecdDataset } from '../../../server/upstream/oecd';
import { UpstreamError } from '../../../server/upstream/http';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const dataset = searchParams.get('dataset');
  const startPeriod = searchParams.get('startPeriod') || '1990';

  if (!dataset) {
    return NextResponse.json({ error: 'Missing required parameter: dataset' }, { status: 400 });
  }

  try {
    const data = await memoizeUpstream(
      `oecd:${dataset}:${startPeriod}`,
      () => fetchOecdDataset(dataset, startPeriod),
      { tag: 'oecd', revalidate: 21600 },
    );
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400',
      },
    });
  } catch (error) {
    const status = error instanceof UpstreamError ? error.status : 500;
    console.error('[OECD API Route] Error:', { dataset, message: (error as Error).message, status });
    return NextResponse.json(
      { error: 'Failed to fetch OECD data', details: (error as Error).message, status },
      { status },
    );
  }
}
