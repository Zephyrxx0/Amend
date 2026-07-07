import { NextResponse, NextRequest } from 'next/server';
import { logError } from '@/lib/logger';
import { heatmapLimiter } from '@/lib/rate-limit';
import { computePss } from '@/lib/services/pss.service';

export async function GET(request: NextRequest, { params }: { params: Promise<{ zoneId: string }> }) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'anonymous';
  if (!heatmapLimiter.check(`pss:${ip}`)) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const { zoneId } = await params;
  if (!zoneId) {
    return NextResponse.json({ error: 'zoneId is required' }, { status: 400 });
  }

  try {
    const result = await computePss(zoneId);
    return NextResponse.json(result);
  } catch (error) {
    logError('Failed to compute PSS', error);
    return NextResponse.json({ error: 'Failed to compute PSS' }, { status: 500 });
  }
}
