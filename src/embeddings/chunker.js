const CHUNK_SIZE = 700;
const OVERLAP = 100;

/**
 * Split document content into overlapping chunks.
 * Splits on paragraph boundaries where possible.
 * Prepends title + doc_number to each chunk for context.
 */
export function chunkDocument(doc) {
  const prefix = `[${doc.doc_number || doc.title}] `;
  const text = doc.content;

  // Split on double newlines (paragraph boundaries)
  const paragraphs = text.split(/\n{2,}/).map(p => p.trim()).filter(p => p.length > 0);

  const chunks = [];
  let current = prefix;

  for (const para of paragraphs) {
    // If adding this paragraph exceeds chunk size, flush current chunk
    if (current.length + para.length > CHUNK_SIZE && current.length > prefix.length) {
      chunks.push(current.trim());
      // Start new chunk with overlap: take last OVERLAP chars of previous chunk
      const overlap = current.slice(-OVERLAP);
      current = prefix + overlap + '\n' + para + '\n';
    } else {
      current += para + '\n';
    }
  }

  // Flush remaining
  if (current.trim().length > prefix.trim().length + 10) {
    chunks.push(current.trim());
  }

  return chunks;
}
