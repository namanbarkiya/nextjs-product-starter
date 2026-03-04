/**
 * PostgreSQL adapter using the `pg` package.
 * Used when DATABASE_URL is set in the environment.
 *
 * Never import this file on the client side.
 */
import { Pool } from "pg";
import type { DbClient } from "./types";

let pool: Pool | null = null;

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ssl:
        process.env.DATABASE_SSL === "false"
          ? false
          : { rejectUnauthorized: false },
    });

    pool.on("error", (err) => {
      console.error("[db/pg] Unexpected pool error:", err);
    });
  }
  return pool;
}

export const pgClient: DbClient = {
  async query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T[]> {
    const result = await getPool().query(sql, params);
    return result.rows as T[];
  },

  async queryOne<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | null> {
    const result = await getPool().query(sql, params);
    return (result.rows[0] as T) ?? null;
  },

  async execute(sql: string, params?: unknown[]): Promise<void> {
    await getPool().query(sql, params);
  },

  async executeRaw(sql: string): Promise<void> {
    await getPool().query(sql);
  },
};
