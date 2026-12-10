import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

/**
 * Postgres (Neon) access for the web app.
 *
 * The client is created lazily and reused across requests in a module-scope
 * singleton so hot reloads and serverless invocations don't open a new
 * connection pool every time. `prepare: false` is required for Neon's pooled
 * connection string (PgBouncer transaction mode).
 */

let client: postgres.Sql | null = null;
let db: PostgresJsDatabase | null = null;

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string to apps/web/.env.local (see .env.example).",
    );
  }
  if (!db) {
    client = postgres(url, { prepare: false, max: 10 });
    // drizzle-orm v1 takes the client inside the config object and replaced
    // `schema` with `relations` (defineRelations). This project has no
    // relational-query definitions yet, so the client alone is sufficient.
    db = drizzle({ client });
  }
  return db;
}
