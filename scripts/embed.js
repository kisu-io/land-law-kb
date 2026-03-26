#!/usr/bin/env node
import 'dotenv/config';
import { embedAllDocuments } from '../src/embeddings/index.js';

embedAllDocuments()
  .then(count => {
    console.log(`Done. Total chunks embedded: ${count}`);
    process.exit(0);
  })
  .catch(err => {
    console.error('Embedding failed:', err.message);
    process.exit(1);
  });
