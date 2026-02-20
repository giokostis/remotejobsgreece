import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
};

// Strip sslmode from connection string — we configure SSL explicitly
const connectionString = (process.env.DATABASE_URL || "").replace(
  /[?&]sslmode=[^&]*/g,
  ""
);

const pool =
  globalForDb.pool ??
  new Pool({
    connectionString,
    max: 10,
    ssl: {
      rejectUnauthorized: false,
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
}

export const db = drizzle(pool, { schema });
