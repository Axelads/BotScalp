import { NextResponse } from 'next/server';
import db from '@/src/core/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get('agentId');
    const limit = parseInt(searchParams.get('limit') || '30');

    const listings = db.getRecentListings({
      agentId: agentId ? parseInt(agentId) : undefined,
      limit,
    });

    return NextResponse.json(listings);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
