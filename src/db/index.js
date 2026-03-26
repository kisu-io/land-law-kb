import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));

const dbPath = process.env.DB_PATH || './data/land-law.db';

// Ensure data directory exists
const dataDir = dirname(dbPath);
mkdirSync(dataDir, { recursive: true });

export const db = new Database(dbPath);

// Enable WAL mode and foreign keys
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');
db.pragma('cache_size = -64000'); // 64MB cache

// Run schema migrations — exec handles multiple statements
const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
try {
  db.exec(schema);
} catch (err) {
  if (!err.message.includes('already exists')) throw err;
}

export default db;
