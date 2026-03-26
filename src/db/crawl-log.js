import db from './index.js';

export function startCrawl(source) {
  const result = db.prepare(`
    INSERT INTO crawl_log (source, status) VALUES (?, 'running')
  `).run(source);
  return result.lastInsertRowid;
}

export function updateCrawl(id, updates) {
  const fields = Object.keys(updates).map(k => `${k} = ?`).join(', ');
  db.prepare(`UPDATE crawl_log SET ${fields} WHERE id = ?`).run(...Object.values(updates), id);
}

export function finishCrawl(id, stats) {
  db.prepare(`
    UPDATE crawl_log SET
      finished_at = datetime('now'),
      documents_found = ?,
      documents_new = ?,
      documents_updated = ?,
      errors = ?,
      status = 'completed'
    WHERE id = ?
  `).run(stats.found, stats.new, stats.updated, stats.errors, id);
}

export function failCrawl(id, stats = {}) {
  db.prepare(`
    UPDATE crawl_log SET
      finished_at = datetime('now'),
      documents_found = ?,
      errors = ?,
      status = 'failed'
    WHERE id = ?
  `).run(stats.found || 0, stats.errors || 0, id);
}
