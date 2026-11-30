import { NextRequest, NextResponse } from 'next/server';
import { fetchBisDataset } from '../_lib/bisClient';
import { memoizeUpstream } from '../_lib/upstreamCache';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const dataset = searchParams.get('dataset') || 'WS_CBPOL';
  const country = searchParams.get('country') || 'US';
  const startPeriod = searchParams.get('startPeriod') || '1990';

  if (!/^[A-Z_]+$/i.test(dataset) || !/^[A-Z0-9]{2,3}$/i.test(country) || !/^\d{4}(-\d{2})?$/.test(startPeriod)) {
    return NextResponse.json({ error: 'Invalid parameter format' }, { status: 400 });
  }

  try {
    const data = await memoizeUpstream(
      `bis:${dataset}:${country}:${startPeriod}`,
      () => fetchBisDataset(dataset, country, startPeriod),
      { tag: 'bis', revalidate: 21600 },
    );
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400',
      },
    });
  } catch (error: any) {
    console.error('[BIS API Route] Error:', {
      dataset,
      country,
      message: error.message,
      status: error.response?.status,
    });

    return NextResponse.json(
      {
        error: 'Failed to fetch BIS data',
        details: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
      },
      { status: error.response?.status || 500 },
    );
  }
}
