import { postJson } from '../utils/http.js';
import { logger } from '../utils/logger.js';

const PROVIDER = process.env.EMBEDDING_PROVIDER || 'voyage';

// Voyage AI embeddings (multilingual, handles Vietnamese well)
async function embedVoyage(texts) {
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) throw new Error('VOYAGE_API_KEY not set');

  const response = await postJson(
    'https://api.voyageai.com/v1/embeddings',
    { input: texts, model: 'voyage-3' },
    { Authorization: `Bearer ${apiKey}` }
  );

  return response.data.map(d => new Float32Array(d.embedding));
}

// TF-IDF fallback — no external API needed
// Returns lower-quality embeddings but works offline
function tokenize(text) {
  return text.toLowerCase()
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1);
}

let _corpus = null;
let _idf = null;

export function buildTfidfCorpus(allChunkTexts) {
  const vocab = new Map();
  const df = new Map(); // document frequency

  for (const text of allChunkTexts) {
    const tokens = new Set(tokenize(text));
    for (const t of tokens) {
      if (!vocab.has(t)) vocab.set(t, vocab.size);
      df.set(t, (df.get(t) || 0) + 1);
    }
  }

  const N = allChunkTexts.length;
  const idf = new Map();
  for (const [t, freq] of df) {
    idf.set(t, Math.log((N + 1) / (freq + 1)) + 1);
  }

  _corpus = vocab;
  _idf = idf;
  return { vocab, idf };
}

function tfidfEmbed(text) {
  if (!_corpus) throw new Error('TF-IDF corpus not built. Call buildTfidfCorpus first.');
  const tokens = tokenize(text);
  const tf = new Map();
  for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);

  const vec = new Float32Array(_corpus.size);
  for (const [t, count] of tf) {
    const idx = _corpus.get(t);
    if (idx !== undefined) {
      vec[idx] = (count / tokens.length) * (_idf.get(t) || 1);
    }
  }

  // L2 normalize
  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm);
  if (norm > 0) for (let i = 0; i < vec.length; i++) vec[i] /= norm;

  return vec;
}

export async function embedTexts(texts) {
  if (PROVIDER === 'voyage') {
    try {
      return await embedVoyage(texts);
    } catch (err) {
      logger.warn('Voyage embedding failed, falling back to TF-IDF', { error: err.message });
    }
  }
  return texts.map(t => tfidfEmbed(t));
}

export async function embedSingle(text) {
  const results = await embedTexts([text]);
  return results[0];
}
