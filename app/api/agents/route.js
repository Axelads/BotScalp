import { NextResponse } from 'next/server';
import db from '@/src/core/db';

export async function GET() {
  try {
    const agents = db.getAllAgents();
    return NextResponse.json(agents);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, keyword, price_min, price_max, location, category_id, interval_min, source } = body;

    if (!name?.trim() || !keyword?.trim()) {
      return NextResponse.json({ error: 'name et keyword sont obligatoires' }, { status: 400 });
    }

    const VALID_SOURCES = ['leboncoin', 'vinted', 'dealabs'];
    const agent = db.createAgent({
      name: name.trim(),
      keyword: keyword.trim(),
      price_min: price_min ? parseInt(price_min) : 0,
      price_max: price_max ? parseInt(price_max) : 999999,
      location: location?.trim() || '',
      category_id: category_id ? parseInt(category_id) : null,
      interval_min: interval_min ? parseInt(interval_min) : 5,
      source: VALID_SOURCES.includes(source) ? source : 'leboncoin',
    });

    return NextResponse.json(agent, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
