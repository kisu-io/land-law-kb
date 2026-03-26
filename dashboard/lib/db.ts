import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DB_PATH || path.join(process.cwd(), '..', 'data', 'land-law.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(dbPath, { readonly: true });
    _db.pragma('journal_mode = WAL');
  }
  return _db;
}
