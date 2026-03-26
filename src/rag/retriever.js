import { searchByFTS, getAllChunksWithEmbeddings, cosineSimilarity, bufferToFloat32Array } from '../db/chunks.js';
import { embedSingle } from '../embeddings/embedder.js';
import { logger } from '../utils/logger.js';

const TOP_K = 8;

export async function retrieve(question) {
  // Stage 1: FTS keyword search for candidates
  const keywords = question.replace(/[?!.,]/g, ' ').trim();
  const candidates = searchByFTS(keywords, 200);
  logger.debug(`FTS candidates: ${candidates.length}`);

  if (candidates.length === 0) {
    // Fallback: load all chunks and do pure vector search
    return await vectorSearch(question, getAllChunksWithEmbeddings());
  }

  // Stage 2: Re-rank by vector similarity
  const withEmbeddings = candidates.filter(c => c.embedding);
  if (withEmbeddings.length === 0) {
    // No embeddings yet, return FTS results directly
    return candidates.slice(0, TOP_K);
  }

  return await vectorSearch(question, withEmbeddings);
}

async function vectorSearch(question, chunks) {
  const queryEmbedding = await embedSingle(question);

  const scored = chunks.map(chunk => {
    const embedding = bufferToFloat32Array(chunk.embedding);
    const score = cosineSimilarity(queryEmbedding, embedding);
    return { ...chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Deduplicate by document — take at most 2 chunks per document
  const seen = new Map();
  const results = [];
  for (const chunk of scored) {
    const count = seen.get(chunk.document_id) || 0;
    if (count < 2) {
      results.push(chunk);
      seen.set(chunk.document_id, count + 1);
    }
    if (results.length >= TOP_K) break;
  }

  return results;
}
