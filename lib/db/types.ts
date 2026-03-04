/**
 * Unified database client interface.
 * Implemented by both the PG and SQLite adapters.
 */
export interface DbClient {
  /**
   * Run a SELECT-style query and return all matching rows.
   * Use $1/$2/... placeholders for PG; ? for SQLite (adapter normalises internally).
   */
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T[]>;

  /** Like query() but returns the first row or null. */
  queryOne<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | null>;

  /** Run INSERT / UPDATE / DELETE with no return value. */
  execute(sql: string, params?: unknown[]): Promise<void>;

  /** Run a block of raw SQL (e.g. migration scripts). No params. */
  executeRaw(sql: string): Promise<void>;
}

export type DbAdapter = "pg" | "sqlite";
