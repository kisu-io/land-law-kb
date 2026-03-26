#!/usr/bin/env node
import 'dotenv/config';
import { runCrawlers } from '../src/crawler/index.js';

const source = process.argv[2] || 'all';
console.log(`Starting crawl: ${source}`);

runCrawlers(source)
  .then(results => {
    console.log('Crawl results:');
    for (const [name, stats] of Object.entries(results)) {
      console.log(`  ${name}:`, stats);
    }
    process.exit(0);
  })
  .catch(err => {
    console.error('Crawl failed:', err.message);
    process.exit(1);
  });
