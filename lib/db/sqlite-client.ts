/**
 * SQLite adapter using `better-sqlite3`.
 * Used as local fallback when DATABASE_URL is NOT set.
 *
 * better-sqlite3 is synchronous; we wrap in Promise to match the DbClient interface.
 * This file must only be imported in server-side code (API routes, server components).
 */
import path from "path";
import type { DbClient } from "./types";

// Lazily required so Next.js doesn't try to bundle the native module
// next.config.ts marks better-sqlite3 as serverExternalPackages.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Database = require("better-sqlite3");

const DB_PATH =
  process.env.SQLITE_DB_PATH ?? path.join(process.cwd(), "local.db");

let db: ReturnType<typeof Database> | null = null;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH, { verbose: undefined });
    // Enable WAL mode for better concurrent read performance
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    console.log(`[db/sqlite] Connected to ${DB_PATH}`);
  }
  return db;
}

/**
 * SQLite uses ? as placeholders; PG uses $1, $2, ...
 * This converts PG-style placeholders so the same SQL works on both adapters.
 */
function normaliseSql(sql: string): string {
  let i = 0;
  return sql.replace(/\$\d+/g, () => {
    i++;
    return "?";
  });
}

export const sqliteClient: DbClient = {
  async query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T[]> {
    const stmt = getDb().prepare(normaliseSql(sql));
    return stmt.all(...(params ?? [])) as T[];
  },

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | null> {
    const stmt = getDb().prepare(normaliseSql(sql));
    return (stmt.get(...(params ?? [])) as T) ?? null;
  },

  async execute(sql: string, params?: unknown[]): Promise<void> {
    const stmt = getDb().prepare(normaliseSql(sql));
    stmt.run(...(params ?? []));
  },

  async executeRaw(sql: string): Promise<void> {
    getDb().exec(sql);
  },
};
