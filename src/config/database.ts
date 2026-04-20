import { Database } from "bun:sqlite";
import { mkdirSync } from "fs";

// ── Singleton DB connection ──────────────────────────────────────────────────
let _db: Database | null = null;

export function getDb(): Database {
  if (_db) return _db;

  const url = Bun.env.DATABASE_URL ?? "./data/ecom.db";
  const dir = url.includes("/") ? url.split("/").slice(0, -1).join("/") : ".";
  mkdirSync(dir, { recursive: true });

  _db = new Database(url, { create: true });
  _db.run("PRAGMA journal_mode = WAL");
  _db.run("PRAGMA foreign_keys = ON");

  return _db;
}

// ── Schema migrations (run once on startup) ──────────────────────────────────
export function runMigrations(): void {
  const db = getDb();

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      email      TEXT UNIQUE NOT NULL,
      password   TEXT NOT NULL,
      name       TEXT NOT NULL,
      role       TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name        TEXT NOT NULL,
      description TEXT,
      price       REAL NOT NULL CHECK (price >= 0),
      stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      category    TEXT NOT NULL,
      image_url   TEXT,
      is_active   INTEGER NOT NULL DEFAULT 1,
      created_at  TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id      TEXT NOT NULL REFERENCES users(id),
      status       TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','confirmed','shipped','delivered','cancelled')),
      total_amount REAL NOT NULL DEFAULT 0,
      shipping_address TEXT NOT NULL,
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id         TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_id   TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      quantity   INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE INDEX IF NOT EXISTS idx_orders_user_id     ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_order  ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_products_category  ON products(category);
  `);

  console.log("✅ Migrations complete");
}
