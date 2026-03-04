/**
 * GET /api/db-status
 * Returns which database adapter is active and whether a test query succeeds.
 * Useful for verifying DB configuration during development.
 */
import { NextResponse } from "next/server";
import { db, dbAdapter } from "@/lib/db";

export async function GET() {
  try {
    await db.query("SELECT 1");
    return NextResponse.json({ adapter: dbAdapter, connected: true });
  } catch (error) {
    return NextResponse.json(
      {
        adapter: dbAdapter,
        connected: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
