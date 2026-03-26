import db from '../db/index.js';
import { retrieve } from './retriever.js';
import { askClaude } from './claude.js';
import { SYSTEM_PROMPT, buildUserMessage } from './prompt.js';
import { logger } from '../utils/logger.js';

export async function query(question, { channel = 'web', userId = null } = {}) {
  logger.info('RAG query', { question: question.slice(0, 100), channel });

  // Check cache for near-identical recent questions
  const cached = db.prepare(`
    SELECT answer, sources FROM qa_history
    WHERE question = ? AND created_at > datetime('now', '-1 hour')
    ORDER BY created_at DESC LIMIT 1
  `).get(question);

  if (cached) {
    logger.debug('Cache hit');
    return { answer: cached.answer, sources: JSON.parse(cached.sources || '[]'), cached: true };
  }

  // Retrieve relevant chunks
  const chunks = await retrieve(question);
  if (chunks.length === 0) {
    const answer = 'Không tìm thấy văn bản pháp luật liên quan đến câu hỏi của bạn trong cơ sở dữ liệu.';
    return { answer, sources: [], cached: false };
  }

  // Generate answer
  const userMessage = buildUserMessage(question, chunks);
  const answer = await askClaude(SYSTEM_PROMPT, userMessage);

  // Extract unique source documents
  const sources = [...new Map(chunks.map(c => [c.document_id, {
    id: c.document_id,
    doc_number: c.doc_number,
    title: c.title,
    doc_type: c.doc_type,
    status: c.status,
    source_url: c.source_url,
  }])).values()];

  // Save to history
  db.prepare(`
    INSERT INTO qa_history (question, answer, sources, channel, user_id)
    VALUES (?, ?, ?, ?, ?)
  `).run(question, answer, JSON.stringify(sources), channel, userId);

  return { answer, sources, cached: false };
}
