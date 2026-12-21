import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// DATABASE_URL is only required when a query actually runs, not at import time,
// so `next build` succeeds on hosts that only provide env vars at runtime.
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl && process.env.NEXT_PHASE !== "phase-production-build") {
  console.warn("[TradePilot] DATABASE_URL is not set. Database requests will fail until it is configured.");
}

const isServerless = process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
const needsSsl =
  Boolean(databaseUrl) &&
  /sslmode=require|ssl=true|neon\.tech|supabase\.(co|com)|ondigitalocean\.com|render\.com/i.test(
    databaseUrl as string,
  );

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    // Serverless hosts run many isolated instances; keep each pool tiny and use
    // the provider's pooled (-pooler) connection string to avoid exhausting connections.
    max: isServerless ? 1 : 10,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
