import db from '../db/index.js';
import { insertChunks, updateEmbedding, getChunksWithoutEmbeddings } from '../db/chunks.js';
import { chunkDocument } from './chunker.js';
import { embedTexts } from './embedder.js';
import { logger } from '../utils/logger.js';

const BATCH_SIZE = 20;

export async function embedAllDocuments() {
  // First, chunk any documents that don't have chunks yet
  const unprocessed = db.prepare(`
    SELECT d.* FROM documents d
    LEFT JOIN chunks c ON c.document_id = d.id
    WHERE c.id IS NULL
  `).all();

  logger.info(`Chunking ${unprocessed.length} documents`);
  for (const doc of unprocessed) {
    const chunks = chunkDocument(doc);
    if (chunks.length > 0) insertChunks(doc.id, chunks);
  }

  // Now embed chunks without embeddings
  let total = 0;
  while (true) {
    const pending = getChunksWithoutEmbeddings(BATCH_SIZE);
    if (pending.length === 0) break;

    logger.info(`Embedding batch of ${pending.length} chunks`);
    const texts = pending.map(c => c.content);
    const embeddings = await embedTexts(texts);

    for (let i = 0; i < pending.length; i++) {
      updateEmbedding(pending[i].id, embeddings[i]);
    }

    total += pending.length;
    logger.info(`Embedded ${total} chunks so far`);
  }

  logger.info(`Embedding complete. Total chunks embedded: ${total}`);
  return total;
}

export async function embedDocument(docId) {
  const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(docId);
  if (!doc) throw new Error(`Document ${docId} not found`);

  const chunks = chunkDocument(doc);
  insertChunks(doc.id, chunks);

  const pending = getChunksWithoutEmbeddings(1000);
  const mine = pending.filter(c => c.document_id === docId);

  if (mine.length > 0) {
    const embeddings = await embedTexts(mine.map(c => c.content));
    for (let i = 0; i < mine.length; i++) {
      updateEmbedding(mine[i].id, embeddings[i]);
    }
  }

  return chunks.length;
}
