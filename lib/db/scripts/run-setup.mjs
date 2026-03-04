#!/usr/bin/env node
/**
 * Database setup runner.
 * Reads lib/db/scripts/setup.sql and runs it against your configured database.
 *
 * Usage:
 *   node lib/db/scripts/run-setup.mjs
 *
 * Env vars:
 *   DATABASE_URL   — PostgreSQL connection string (optional)
 *                    If not set, runs against local.db (SQLite)
 *   SQLITE_DB_PATH — Override SQLite file path (default: ./local.db)
 *   DATABASE_SSL   — Set to "false" to disable SSL for PG (default: enabled)
 */

import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SQL_PATH = join(__dirname, "setup.sql");
const sql = readFileSync(SQL_PATH, "utf8");

const USE_PG = !!process.env.DATABASE_URL;

if (USE_PG) {
  await runPg(sql);
} else {
  await runSqlite(sql);
}

// ─── PostgreSQL ───────────────────────────────────────────────

async function runPg(sql) {
  const { default: pg } = await import("pg");
  const { Pool } = pg;

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl:
      process.env.DATABASE_SSL === "false"
        ? false
        : { rejectUnauthorized: false },
  });

  console.log("▶ Running setup against PostgreSQL…");
  console.log(`  URL: ${redactUrl(process.env.DATABASE_URL)}`);

  try {
    const client = await pool.connect();
    try {
      await client.query(sql);
      console.log("✓ PostgreSQL setup complete.");
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

// ─── SQLite ───────────────────────────────────────────────────

async function runSqlite(sql) {
  const { createRequire } = await import("module");
  const require = createRequire(import.meta.url);

  let Database;
  try {
    Database = require("better-sqlite3");
  } catch {
    console.error(
      "✗ better-sqlite3 is not installed. Run: npm install better-sqlite3"
    );
    process.exit(1);
  }

  const dbPath =
    process.env.SQLITE_DB_PATH ?? join(process.cwd(), "local.db");

  console.log("▶ Running setup against SQLite…");
  console.log(`  File: ${dbPath}`);

  // SQLite doesn't support all PG-specific syntax —
  // strip out PG-only parts for the local fallback.
  const sqliteSql = adaptForSqlite(sql);

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  try {
    db.exec(sqliteSql);
    console.log("✓ SQLite setup complete.");
    console.log(`  Database file: ${dbPath}`);
  } finally {
    db.close();
  }
}

// ─── Helpers ──────────────────────────────────────────────────

/** Strip PG-specific statements that SQLite doesn't support. */
function adaptForSqlite(sql) {
  return (
    sql
      // Remove CREATE EXTENSION lines
      .replace(/CREATE EXTENSION[^;]+;/g, "")
      // Remove CREATE OR REPLACE FUNCTION...END $$ LANGUAGE plpgsql; blocks
      .replace(/CREATE OR REPLACE FUNCTION[\s\S]*?\$\$ LANGUAGE plpgsql;/g, "")
      // Remove DROP TRIGGER / CREATE TRIGGER lines
      .replace(/DROP TRIGGER[^;]+;/g, "")
      .replace(/CREATE TRIGGER[\s\S]*?FUNCTION\s+\w+\(\);/g, "")
      // Replace UUID default
      .replace(/DEFAULT gen_random_uuid\(\)/g, "DEFAULT (lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))),2) || '-' || substr('89ab',abs(random()) % 4 + 1, 1) || substr(lower(hex(randomblob(2))),2) || '-' || lower(hex(randomblob(6))))")
      // Replace TIMESTAMPTZ with TEXT (SQLite has no native timestamp type)
      .replace(/TIMESTAMPTZ/g, "TEXT")
      // Replace DO $$ ... END $$ blocks (PG anonymous blocks)
      .replace(/DO \$\$[\s\S]*?\$\$;/g, "")
  );
}

function redactUrl(url) {
  try {
    const u = new URL(url);
    u.password = "****";
    return u.toString();
  } catch {
    return "(invalid URL)";
  }
}
