#!/usr/bin/env node
import 'dotenv/config';
import { query } from '../src/rag/index.js';

const question = process.argv.slice(2).join(' ');
if (!question) {
  console.error('Usage: node scripts/query.js "Your question here"');
  process.exit(1);
}

console.log(`Question: ${question}\n`);

query(question)
  .then(({ answer, sources, cached }) => {
    if (cached) console.log('[Cached answer]\n');
    console.log('Answer:\n', answer);
    if (sources.length > 0) {
      console.log('\nSources:');
      for (const s of sources) {
        console.log(`  - [${s.doc_number || 'N/A'}] ${s.title}`);
      }
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Query failed:', err.message);
    process.exit(1);
  });
