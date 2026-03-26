import db from './index.js';

export function insertChunks(documentId, chunks) {
  const stmt = db.prepare(`
    INSERT INTO chunks (document_id, chunk_index, content)
    VALUES (?, ?, ?)
    ON CONFLICT(document_id, chunk_index) DO UPDATE SET content = excluded.content, embedding = NULL
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      stmt.run(documentId, item.index, item.content);
    }
  });

  insertMany(chunks.map((content, index) => ({ index, content })));
}

export function updateEmbedding(chunkId, embedding) {
  // Store Float32Array as Buffer/BLOB
  const buf = Buffer.from(embedding.buffer);
  db.prepare('UPDATE chunks SET embedding = ? WHERE id = ?').run(buf, chunkId);
}

export function getChunksWithoutEmbeddings(limit = 100) {
  return db.prepare(`
    SELECT c.id, c.document_id, c.chunk_index, c.content,
           d.title, d.doc_number, d.doc_type
    FROM chunks c
    JOIN documents d ON d.id = c.document_id
    WHERE c.embedding IS NULL
    LIMIT ?
  `).all(limit);
}

export function getChunksByDocument(documentId) {
  return db.prepare('SELECT * FROM chunks WHERE document_id = ? ORDER BY chunk_index').all(documentId);
}

export function searchByFTS(query, limit = 200) {
  // Get chunks from FTS-matching documents
  return db.prepare(`
    SELECT c.id, c.document_id, c.chunk_index, c.content, c.embedding,
           d.title, d.doc_number, d.doc_type, d.issuing_body, d.issue_date, d.status, d.source_url
    FROM chunks c
    JOIN documents d ON d.id = c.document_id
    WHERE c.document_id IN (
      SELECT rowid FROM documents_fts WHERE documents_fts MATCH ?
      LIMIT 20
    )
    ORDER BY c.document_id, c.chunk_index
    LIMIT ?
  `).all(query, limit);
}

export function getAllChunksWithEmbeddings() {
  return db.prepare(`
    SELECT c.id, c.document_id, c.chunk_index, c.content, c.embedding,
           d.title, d.doc_number, d.doc_type, d.issuing_body, d.issue_date, d.status, d.source_url
    FROM chunks c
    JOIN documents d ON d.id = c.document_id
    WHERE c.embedding IS NOT NULL
  `).all();
}

export function cosineSimilarity(a, b) {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB) + 1e-10);
}

export function bufferToFloat32Array(buf) {
  return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
}
