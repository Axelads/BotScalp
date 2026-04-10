import { NextResponse } from 'next/server';
import db from '@/src/core/db';

export async function GET(request, { params }) {
  try {
    const agent = db.getAgentById(parseInt(params.id));
    if (!agent) return NextResponse.json({ error: 'Agent introuvable' }, { status: 404 });
    return NextResponse.json(agent);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const body = await request.json();
    const id = parseInt(params.id);

    const existing = db.getAgentById(id);
    if (!existing) return NextResponse.json({ error: 'Agent introuvable' }, { status: 404 });

    const fields = {};
    const VALID_SOURCES = ['leboncoin', 'vinted', 'dealabs'];
    if (body.source && !VALID_SOURCES.includes(body.source)) delete body.source;
    const allowed = ['name', 'keyword', 'price_min', 'price_max', 'location', 'category_id', 'interval_min', 'active', 'source'];

    for (const key of allowed) {
      if (body[key] !== undefined) {
        if (['price_min', 'price_max', 'category_id', 'interval_min', 'active'].includes(key)) {
          fields[key] = body[key] === null ? null : parseInt(body[key]);
        } else {
          fields[key] = String(body[key]).trim();
        }
      }
    }

    const updated = db.updateAgent(id, fields);
    return NextResponse.json(updated);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const id = parseInt(params.id);
    const existing = db.getAgentById(id);
    if (!existing) return NextResponse.json({ error: 'Agent introuvable' }, { status: 404 });

    db.deleteAgent(id);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
