import { createHash } from 'crypto';
import db from './index.js';

export function hashContent(content) {
  return createHash('sha256').update(content).digest('hex');
}

export function insertDocument(doc) {
  const hash = hashContent(doc.content);
  const stmt = db.prepare(`
    INSERT INTO documents (doc_number, title, doc_type, issuing_body, issue_date, effective_date,
      status, content, content_hash, source, source_url, topics)
    VALUES (@doc_number, @title, @doc_type, @issuing_body, @issue_date, @effective_date,
      @status, @content, @content_hash, @source, @source_url, @topics)
    ON CONFLICT(doc_number) DO UPDATE SET
      title = excluded.title,
      content = excluded.content,
      content_hash = excluded.content_hash,
      status = excluded.status,
      updated_at = datetime('now')
    WHERE excluded.content_hash != documents.content_hash
  `);

  const topics = Array.isArray(doc.topics) ? JSON.stringify(doc.topics) : doc.topics;
  const result = stmt.run({ ...doc, content_hash: hash, topics });
  return { id: result.lastInsertRowid, changes: result.changes, hash };
}

export function findById(id) {
  return db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
}

export function findByDocNumber(docNumber) {
  return db.prepare('SELECT * FROM documents WHERE doc_number = ?').get(docNumber);
}

export function findByHash(hash) {
  return db.prepare('SELECT id FROM documents WHERE content_hash = ?').get(hash);
}

export function listDocuments({ page = 1, limit = 20, type, status, source, q } = {}) {
  const offset = (page - 1) * limit;
  const conditions = [];
  const params = [];

  if (type) { conditions.push('doc_type = ?'); params.push(type); }
  if (status) { conditions.push('status = ?'); params.push(status); }
  if (source) { conditions.push('source = ?'); params.push(source); }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';

  if (q) {
    // Full-text search
    const ftsResults = db.prepare(`
      SELECT d.id FROM documents_fts fts
      JOIN documents d ON d.id = fts.rowid
      WHERE documents_fts MATCH ?
      ${conditions.length ? 'AND ' + conditions.join(' AND ') : ''}
      ORDER BY rank
      LIMIT ? OFFSET ?
    `).all(q, limit, offset);

    const ids = ftsResults.map(r => r.id);
    if (ids.length === 0) return { documents: [], total: 0, page, limit };

    const docs = db.prepare(`
      SELECT id, doc_number, title, doc_type, issuing_body, issue_date, effective_date, status, source, source_url, topics, crawled_at
      FROM documents WHERE id IN (${ids.map(() => '?').join(',')})
    `).all(...ids);

    const total = db.prepare(`
      SELECT COUNT(*) as count FROM documents_fts WHERE documents_fts MATCH ?
    `).get(q).count;

    return { documents: docs, total, page, limit };
  }

  const docs = db.prepare(`
    SELECT id, doc_number, title, doc_type, issuing_body, issue_date, effective_date, status, source, source_url, topics, crawled_at
    FROM documents ${where}
    ORDER BY crawled_at DESC
    LIMIT ? OFFSET ?
  `).all(...params, limit, offset);

  const total = db.prepare(`SELECT COUNT(*) as count FROM documents ${where}`).get(...params).count;

  return { documents: docs, total, page, limit };
}

export function getStats() {
  const total = db.prepare('SELECT COUNT(*) as count FROM documents').get().count;
  const byType = db.prepare(`
    SELECT doc_type, COUNT(*) as count FROM documents GROUP BY doc_type
  `).all();
  const bySource = db.prepare(`
    SELECT source, COUNT(*) as count FROM documents GROUP BY source
  `).all();
  const byStatus = db.prepare(`
    SELECT status, COUNT(*) as count FROM documents GROUP BY status
  `).all();
  const recentCrawls = db.prepare(`
    SELECT * FROM crawl_log ORDER BY started_at DESC LIMIT 5
  `).all();

  return { total, byType, bySource, byStatus, recentCrawls };
}
