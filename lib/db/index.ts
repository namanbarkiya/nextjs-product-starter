/**
 * Unified DB entry point.
 *
 * Usage in API routes / server components:
 *
 *   import { db, dbAdapter } from "@/lib/db";
 *
 *   const rows = await db.query<MyType>("SELECT * FROM items WHERE id = $1", [id]);
 *
 * Adapter selection (checked once at startup):
 *   DATABASE_URL set  → PostgreSQL via `pg`
 *   DATABASE_URL unset → SQLite via `better-sqlite3` (writes to ./local.db)
 *
 * DO NOT import this file in client components.
 */
import type { DbClient, DbAdapter } from "./types";

const USE_PG = !!process.env.DATABASE_URL;

// Lazy singletons — only the selected adapter is ever imported.
let _client: DbClient | null = null;

function getClient(): DbClient {
  if (_client) return _client;

  if (USE_PG) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { pgClient } = require("./pg-client") as typeof import("./pg-client");
    _client = pgClient;
  } else {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { sqliteClient } = require("./sqlite-client") as typeof import("./sqlite-client");
    _client = sqliteClient;
  }

  return _client!;
}

/**
 * The active database client.
 * All methods are async and work identically regardless of adapter.
 */
export const db: DbClient = {
  query: (...args) => getClient().query(...args),
  queryOne: (...args) => getClient().queryOne(...args),
  execute: (...args) => getClient().execute(...args),
  executeRaw: (...args) => getClient().executeRaw(...args),
};

/** Which adapter is currently active. */
export const dbAdapter: DbAdapter = USE_PG ? "pg" : "sqlite";

export type { DbClient, DbAdapter } from "./types";
