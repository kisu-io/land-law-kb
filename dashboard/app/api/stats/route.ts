import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    const total = (db.prepare('SELECT COUNT(*) as c FROM documents').get() as any).c;
    const byType = db.prepare('SELECT doc_type, COUNT(*) as count FROM documents GROUP BY doc_type').all();
    const bySource = db.prepare('SELECT source, COUNT(*) as count FROM documents GROUP BY source').all();
    const byStatus = db.prepare('SELECT status, COUNT(*) as count FROM documents GROUP BY status').all();
    const recentCrawls = db.prepare('SELECT * FROM crawl_log ORDER BY started_at DESC LIMIT 5').all();
    const chunksTotal = (db.prepare('SELECT COUNT(*) as c FROM chunks').get() as any).c;
    const chunksEmbedded = (db.prepare('SELECT COUNT(*) as c FROM chunks WHERE embedding IS NOT NULL').get() as any).c;

    return NextResponse.json({ total, byType, bySource, byStatus, recentCrawls, chunks: { total: chunksTotal, embedded: chunksEmbedded } });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
