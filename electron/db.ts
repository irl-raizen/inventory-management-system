import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'node:path';

export function setupDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'inventory.db');
  console.log("Setting up DB at", dbPath);
  const db = new Database(dbPath, { verbose: console.log });

  // Initialize schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      itemId TEXT NOT NULL,
      itemName TEXT NOT NULL,
      primaryCategory TEXT NOT NULL,
      subCategory TEXT,
      description TEXT,
      quantityAvailable INTEGER NOT NULL,
      minThreshold INTEGER NOT NULL,
      unit TEXT NOT NULL,
      condition TEXT NOT NULL,
      expiryDate TEXT,
      supplierName TEXT,
      dateReceived TEXT,
      storageLocation TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stock_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      recordedAt TEXT NOT NULL,
      Groceries INTEGER NOT NULL DEFAULT 0,
      Stationery INTEGER NOT NULL DEFAULT 0,
      Utensils INTEGER NOT NULL DEFAULT 0,
      Miscellaneous INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      details TEXT,
      itemId TEXT,
      category TEXT,
      timestamp TEXT NOT NULL
    );
  `);

  return db;
}

let dbInstance: Database.Database | null = null;

export function getDb() {
  if (!dbInstance) {
    dbInstance = setupDatabase();
  }
  return dbInstance;
}
