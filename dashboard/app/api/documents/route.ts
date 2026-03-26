import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const s = req.nextUrl.searchParams;
  const page = Math.max(1, parseInt(s.get('page') || '1'));
  const limit = Math.min(parseInt(s.get('limit') || '20'), 100);
  const offset = (page - 1) * limit;
  const type = s.get('type');
  const status = s.get('status');
  const source = s.get('source');
  const q = s.get('q');

  try {
    const db = getDb();
    const conditions: string[] = [];
    const args: any[] = [];

    if (type) { conditions.push('doc_type = ?'); args.push(type); }
    if (status) { conditions.push('status = ?'); args.push(status); }
    if (source) { conditions.push('source = ?'); args.push(source); }

    const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

    if (q) {
      const ftsArgs = [q, ...args, limit, offset];
      const docs = db.prepare(`
        SELECT d.id, d.doc_number, d.title, d.doc_type, d.status, d.issuing_body, d.issue_date, d.source
        FROM documents_fts fts JOIN documents d ON d.id = fts.rowid
        WHERE documents_fts MATCH ? ${conditions.length ? 'AND ' + conditions.join(' AND ') : ''}
        ORDER BY rank LIMIT ? OFFSET ?
      `).all(...ftsArgs);

      const total = (db.prepare(`SELECT COUNT(*) as c FROM documents_fts WHERE documents_fts MATCH ?`).get(q) as any).c;
      return NextResponse.json({ documents: docs, total, page, limit });
    }

    const docs = db.prepare(`
      SELECT id, doc_number, title, doc_type, status, issuing_body, issue_date, source
      FROM documents ${where} ORDER BY crawled_at DESC LIMIT ? OFFSET ?
    `).all(...args, limit, offset);

    const total = (db.prepare(`SELECT COUNT(*) as c FROM documents ${where}`).get(...args) as any).c;
    return NextResponse.json({ documents: docs, total, page, limit });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
