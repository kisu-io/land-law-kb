import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q') || '';
  const limit = Math.min(parseInt(req.nextUrl.searchParams.get('limit') || '20'), 50);

  if (!q.trim()) return NextResponse.json({ results: [], total: 0 });

  try {
    const db = getDb();
    const results = db.prepare(`
      SELECT d.id, d.doc_number, d.title, d.doc_type, d.status, d.issuing_body, d.issue_date, d.source
      FROM documents_fts fts
      JOIN documents d ON d.id = fts.rowid
      WHERE documents_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `).all(q, limit);

    return NextResponse.json({ results, total: results.length });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
