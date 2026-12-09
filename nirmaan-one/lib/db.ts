import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & { nirmaanPool?: Pool };

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not configured");
}

export const pool =
  globalForDb.nirmaanPool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== "production") globalForDb.nirmaanPool = pool;
